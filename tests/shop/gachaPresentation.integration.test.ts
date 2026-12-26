import { Database } from 'bun:sqlite';
import { expect, test } from 'bun:test';
import { z } from 'zod';
import { getGachaPurchaseCostBySeriesIdFromDatabase } from '../../src/master-data/gacha-draw-master.ts';
import {
	getGachaHeaderSeriesFromDatabase,
	getGachaSeriesAdminSummaryFromDatabase,
} from '../../src/master-data/gacha-series-master.ts';
import { createInMemoryServerStateStore } from '../support/inMemoryServerStateStore.ts';
import {
	config,
	createTestApp,
	postJson,
	registerNewUser,
} from '../test-app.ts';

test('通知に使うシリーズとPARTY判定が全件一致する', () => {
	const database = config.activeMasterRepository?.selection.database;
	if (!database) throw Error('Master is missing');
	const expected = getGachaSeriesAdminSummaryFromDatabase(database).map(
		({ gachaSeriesId, isPartyGacha }) => ({ gachaSeriesId, isPartyGacha }),
	);
	expect(expected.length).toBeGreaterThan(0);
	expect(
		getGachaHeaderSeriesFromDatabase(database).sort(
			(a, b) => a.gachaSeriesId - b.gachaSeriesId,
		),
	).toEqual(expected.sort((a, b) => a.gachaSeriesId - b.gachaSeriesId));
});

test('有効なガチャの表示情報と抽選価格を同じマスターから返す', async () => {
	const saved = createInMemoryServerStateStore();
	const fixture = config.activeMasterRepository;
	if (!fixture) throw new Error('Master is missing');
	const database = Database.deserialize(fixture.selection.database.serialize());
	try {
		database.run(
			'ALTER TABLE master_gacha_series ADD COLUMN bg_type INTEGER NOT NULL DEFAULT 0',
		);
		database.run(
			'ALTER TABLE master_select_ticket_series ADD COLUMN bg_type INTEGER NOT NULL DEFAULT 1',
		);
		database.run(
			"ALTER TABLE master_select_ticket_series ADD COLUMN exchange_ticket_name TEXT NOT NULL DEFAULT ''",
		);
		database.run(
			"ALTER TABLE master_select_ticket_series ADD COLUMN description TEXT NOT NULL DEFAULT ''",
		);
		database.run(
			'ALTER TABLE master_select_ticket_series ADD COLUMN is_visible_end_time INTEGER NOT NULL DEFAULT 0',
		);
		const app = createTestApp({
			requestLogEnabled: false,
			stateStore: saved.store,
			activeMasterRepository: {
				...fixture,
				selection: { ...fixture.selection, database },
			},
		});
		await registerNewUser(app);
		const candidates = getGachaSeriesAdminSummaryFromDatabase(database)
			.filter(({ gachaSeriesId }) =>
				getGachaPurchaseCostBySeriesIdFromDatabase(database, gachaSeriesId, 1),
			)
			.slice(0, 2);
		expect(candidates).toHaveLength(2);
		const image = candidates[1];
		if (!image) throw new Error('Missing second series');
		database.run('UPDATE master_gacha_series SET bg_type = 1 WHERE id = ?', [
			image.gachaSeriesId,
		]);
		saved.getState().gachaSeriesActivations = candidates.map(
			({ gachaSeriesId }) => ({
				gachaSeriesId,
				isEnabled: true,
			}),
		);
		const response = await postJson(app, '/v1/selfhost/gacha/presentation', {});
		expect(response.status).toBe(200);
		const body = z
			.object({
				gacha_series_list: z.array(z.object({ gacha_series_id: z.int() })),
				presentation: z.object({
					series: z.array(
						z.object({
							id: z.int(),
							bgType: z.int(),
							offers: z.array(
								z.object({ type: z.int(), cost: z.int(), count: z.int() }),
							),
						}),
					),
				}),
			})
			.parse(await response.json());
		expect(body.presentation.series.map(({ id }) => id)).toEqual(
			body.gacha_series_list.map(({ gacha_series_id }) => gacha_series_id),
		);
		expect(body.presentation.series).toHaveLength(2);
		for (const row of body.presentation.series) {
			expect(row.bgType).toBe(row.id === image.gachaSeriesId ? 1 : 0);
			const cost = getGachaPurchaseCostBySeriesIdFromDatabase(
				database,
				row.id,
				1,
			);
			if (!cost) throw new Error('Expected a single offer');
			expect(row.offers.find(({ type }) => type === 1)).toEqual({
				type: 1,
				cost: cost.price,
				count: cost.resultCount,
			});
		}
	} finally {
		database.close(false);
	}
});
