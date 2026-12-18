import type { Database } from 'bun:sqlite';
import {
	getLimitBreakMaterialConvertMasterFromDatabase,
	type LimitBreakMaterialConvertMaster,
} from '../../master-data/shop-exchange-purchase-master.ts';
import type { ServerState } from '../../server-state-schema.ts';
import { readUserCardSeriesId } from '../../state/user-card-aggregate-state.ts';
import { findUserItemByItemId } from '../../state/user-inventory-aggregate.ts';
import { projectUserOwnedState } from './project-user-owned-state.ts';

export function surplusByRarity(
	requirements: readonly LimitBreakMaterialConvertMaster[],
	levels: ReadonlyMap<number, number>,
	owned: (item: number) => number,
) {
	const remaining = new Map<number, { rarity: number; cost: number }>();
	for (const m of requirements) {
		const level = levels.get(m.series);
		if (level === undefined) continue;
		const row = remaining.get(m.itemId) ?? { rarity: m.rarity, cost: 0 };
		if (m.step > level) row.cost += m.cost;
		remaining.set(m.itemId, row);
	}
	const result = new Map<number, Map<number, number>>();
	for (const [itemId, row] of remaining) {
		const count = owned(itemId) - row.cost;
		if (count <= 0) continue;
		const entries = result.get(row.rarity) ?? new Map<number, number>();
		entries.set(itemId, count);
		result.set(row.rarity, entries);
	}
	return result;
}
export function limitBreakSurplus(
	database: Database,
	state: ServerState,
	playerId: string,
) {
	const { inventory, cards } = projectUserOwnedState(database, state, playerId);
	const levels = new Map<number, number>();
	for (const card of cards?.userCardDataList ?? []) {
		if (typeof card.limit_break_times === 'number')
			levels.set(readUserCardSeriesId(card), card.limit_break_times);
	}
	return surplusByRarity(
		getLimitBreakMaterialConvertMasterFromDatabase(database),
		levels,
		(id) =>
			inventory ? (findUserItemByItemId(inventory, id)?.itemNum ?? 0) : 0,
	);
}
