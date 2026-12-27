import type { Database } from 'bun:sqlite';
import type { JsonObject } from '../../state/json-state-utils.ts';
import {
	findUserCard,
	type UserCardCollectionState,
} from '../../state/user-card-aggregate-state.ts';
import { isJsonRecord } from '../route-support/request-fields.ts';
import type { GrandPrixCardBonusTarget } from './grand-prix-point-bonus.ts';
import { numberValue } from './json-utils.ts';

export function grandPrixMainCards(
	database: Database,
	deck: JsonObject,
	cards: UserCardCollectionState | undefined,
	singers: readonly number[],
): GrandPrixCardBonusTarget[] {
	if (!cards || !Array.isArray(deck.deck_cards_list)) return [];
	const byMember = new Map<number, GrandPrixCardBonusTarget>();
	const member = database.query<{ characters_id: number }, [number]>(
		'SELECT characters_id FROM master_card_datas WHERE id=?',
	);
	for (const slot of deck.deck_cards_list) {
		if (
			!isJsonRecord(slot) ||
			typeof slot.d_card_datas_id !== 'string' ||
			!slot.d_card_datas_id
		)
			continue;
		const card = findUserCard(cards, slot.d_card_datas_id);
		if (!card) continue;
		const cardId = numberValue(card.card_datas_id);
		const character = member.get(cardId);
		if (character)
			byMember.set(character.characters_id, {
				cardId,
				limitBreakCount: numberValue(card.limit_break_times),
			});
	}
	return singers
		.map((id) => byMember.get(id))
		.filter((card) => card !== undefined);
}
