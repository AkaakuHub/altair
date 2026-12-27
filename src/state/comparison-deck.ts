import type { ServerState } from '../server-state-schema.ts';
import {
	findUserCard,
	findUserCardIndexBySeries,
	findUserCards,
	readUserCardSeriesId,
} from './user-card-aggregate-state.ts';
import { findUserDeckById } from './user-deck-aggregate.ts';
import { modifyUserDeckList } from './user-deck-mutation.ts';

export function prepareComparisonDeck(
	state: ServerState,
	source: string,
	deckId: string,
	target: string,
	targetDeckId: string,
) {
	const original = state.userDecks.find((row) => row.playerId === source);
	const sourceCards = findUserCards(state, source);
	const deck = original && findUserDeckById(original, deckId);
	const dest = state.userDecks.find((row) => row.playerId === target);
	const current = dest && findUserDeckById(dest, targetDeckId);
	const owned = findUserCards(state, target);
	if (
		!sourceCards ||
		!deck ||
		!dest ||
		!owned ||
		source === target ||
		!current ||
		current.generationsId !== deck.generationsId
	)
		return;
	const cards = { ...owned, userCardDataList: [...owned.userCardDataList] };
	const decks = { ...dest, decks: [...dest.decks] };
	const refs = new Map<string, string>();
	function resolve(id: string) {
		if (!id) return '';
		const known = refs.get(id);
		if (known) return known;
		const card = sourceCards && findUserCard(sourceCards, id);
		if (!card) throw Error('missing source card');
		const slot = findUserCardIndexBySeries(cards, readUserCardSeriesId(card));
		const old = cards.userCardDataList[slot];
		if (
			old &&
			(old.card_datas_id > card.card_datas_id ||
				Number(old.style_level) > Number(card.style_level) ||
				Number(old.limit_break_times) > Number(card.limit_break_times))
		)
			throw Error('card downgrade');
		const copy: typeof card = {
			...structuredClone(card),
			d_card_datas_id: old?.d_card_datas_id ?? crypto.randomUUID(),
		};
		if (old) {
			if (old.display_card_id !== undefined)
				copy.display_card_id = old.display_card_id;
			if (old.character_bonus !== undefined)
				copy.character_bonus = old.character_bonus;
			if (old.member_fan_level !== undefined)
				copy.member_fan_level = old.member_fan_level;
			cards.userCardDataList[slot] = copy;
		} else cards.userCardDataList.push(copy);
		refs.set(id, copy.d_card_datas_id);
		return copy.d_card_datas_id;
	}
	const slots = deck.deckCardsList.map((c) => ({
		slot_no: c.slot_no,
		d_card_datas_id: 'd_card_datas_id' in c ? resolve(c.d_card_datas_id) : '',
		side_style1_d_card_datas_id:
			'side_style1_d_card_datas_id' in c
				? resolve(c.side_style1_d_card_datas_id)
				: '',
		side_style2_d_card_datas_id:
			'side_style2_d_card_datas_id' in c
				? resolve(c.side_style2_d_card_datas_id)
				: '',
	}));
	if (!refs.size || (deck.aceCard && !refs.has(deck.aceCard))) return;
	const changed = modifyUserDeckList(
		decks,
		{
			modify_deck_list: [
				{
					d_deck_datas_id: current.deckDataId,
					deck_no: current.deckNo,
					generations_id: deck.generationsId,
					deck_name: deck.deckName,
					ace_card: resolve(deck.aceCard),
					deck_cards_list: slots,
				},
			],
		},
		new Set(cards.userCardDataList.map((c) => c.d_card_datas_id)),
	);
	if (changed?.length !== 1) return;
	return {
		...state,
		userCards: state.userCards.map((row) => (row === owned ? cards : row)),
		userDecks: state.userDecks.map((row) => (row === dest ? decks : row)),
	};
}
