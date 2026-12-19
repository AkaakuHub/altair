import type { Database } from 'bun:sqlite';
import type { GachaSeriesListResponse } from '../v1/response-types/gacha-response-types.ts';
import { getGachaPurchaseCostBySeriesIdFromDatabase } from './gacha-draw-master.ts';

type SeriesRow = {
	gacha_series_name: string;
	bg_type: number;
	start_time: string;
	end_time: string;
	gacha_exchange_point_id: number;
	pick_up_card_series_id_1: number;
	pick_up_card_series_id_2: number;
	pick_up_card_series_id_3: number;
	pick_up_card_series_id_4: number;
	pick_up_card_series_id_5: number;
	pick_up_card_series_id_6: number;
};
type TicketRow = {
	bg_type: number;
	exchange_ticket_name: string;
	description: string;
	end_time: string;
	is_visible_end_time: number;
};

export function getGachaPresentationMaster(
	database: Database,
	list: GachaSeriesListResponse,
) {
	const series = database.query<SeriesRow, [number]>(
		'SELECT gacha_series_name, bg_type, start_time, end_time, gacha_exchange_point_id, pick_up_card_series_id_1, pick_up_card_series_id_2, pick_up_card_series_id_3, pick_up_card_series_id_4, pick_up_card_series_id_5, pick_up_card_series_id_6 FROM master_gacha_series WHERE id = ?',
	);
	const tickets = database.query<TicketRow, [number]>(
		'SELECT bg_type, exchange_ticket_name, description, end_time, is_visible_end_time FROM master_select_ticket_series WHERE id = ?',
	);
	const cards = database.query<
		{ id: number; name: string; description: string; rarity: string },
		[number, number]
	>(
		'SELECT resolved_card_datas_id AS id, card_name AS name, description, rarity_name AS rarity FROM top_webview_gacha_rate_card WHERE gacha_series_id = ? AND resolved_card_series_id = ? GROUP BY resolved_card_datas_id ORDER BY MIN(rate_index * 100000 + card_index)',
	);
	return {
		series: list.gacha_series_list.map(({ gacha_series_id: id, card_list }) => {
			const record = series.get(id);
			if (!record) throw new Error(`Gacha series master is missing: ${id}`);
			const available = new Set(card_list);
			return {
				id,
				name: record.gacha_series_name,
				bgType: record.bg_type,
				start: record.start_time,
				end: record.end_time,
				exchangePoints: record.gacha_exchange_point_id !== 0,
				cards: [
					record.pick_up_card_series_id_1,
					record.pick_up_card_series_id_2,
					record.pick_up_card_series_id_3,
					record.pick_up_card_series_id_4,
					record.pick_up_card_series_id_5,
					record.pick_up_card_series_id_6,
				]
					.filter((cardSeriesId) => cardSeriesId > 0)
					.flatMap((cardSeriesId) =>
						cards
							.all(id, cardSeriesId)
							.filter((card) => available.has(card.id)),
					),
				offers: ([1, 2, 3] as const).flatMap((type) => {
					const cost = getGachaPurchaseCostBySeriesIdFromDatabase(
						database,
						id,
						type,
					);
					return cost
						? [{ type, cost: cost.price, count: cost.resultCount }]
						: [];
				}),
			};
		}),
		tickets: list.select_ticket_series_list.map(
			({ select_ticket_series_id: id }) => {
				const record = tickets.get(id);
				if (!record)
					throw new Error(`Select ticket series master is missing: ${id}`);
				return {
					id,
					bgType: record.bg_type,
					name: record.exchange_ticket_name,
					description: record.description,
					end: record.is_visible_end_time ? record.end_time : null,
				};
			},
		),
	};
}
