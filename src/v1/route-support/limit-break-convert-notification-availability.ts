import type { Database } from 'bun:sqlite';
import { getLimitBreakMaterialConvertRatesFromDatabase } from '../../master-data/shop-exchange-purchase-master.ts';
import type {
	RegisteredUserState,
	ServerState,
} from '../../server-state-schema.ts';
import { canReceiveItemFromDatabase } from './item-receive-availability.ts';
import { limitBreakSurplus } from './limit-break-surplus.ts';
import { projectUserOwnedState } from './project-user-owned-state.ts';

const ITEM_TYPE_ITEM = 1;

export function hasAvailableLimitBreakMaterialConvertFromDatabase(
	database: Database,
	state: ServerState,
	user: RegisteredUserState | undefined,
): boolean {
	if (!user) return false;
	const { inventory } = projectUserOwnedState(database, state, user.playerId);
	if (!inventory) return false;
	const materials = limitBreakSurplus(database, state, user.playerId);
	for (const rate of getLimitBreakMaterialConvertRatesFromDatabase(database)) {
		if (rate.materialNum <= 0 || rate.productItemType !== ITEM_TYPE_ITEM)
			continue;
		const items = materials.get(rate.rarity);
		if (!items) continue;
		const materialCount = [...items.values()].reduce((a, b) => a + b, 0);
		const convertCount = Math.floor(materialCount / rate.materialNum);
		if (
			convertCount > 0 &&
			canReceiveItemFromDatabase(
				database,
				inventory,
				rate.productItemId,
				convertCount * rate.productItemNum,
			)
		)
			return true;
	}
	return false;
}
