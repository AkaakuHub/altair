import { expect, test } from 'bun:test';
import { z } from 'zod';
import { createGameOpenApiDocument } from '../../src/apiDocumentation/document.ts';
import { createContractValidator } from '../../tools/apiDocumentation/contractValidation.ts';
import { createInMemoryServerStateStore } from '../support/inMemoryServerStateStore.ts';
import { createTestApp, postJson, registerNewUser } from '../test-app.ts';
import { createDocumentedRequest } from './documentedRequest.ts';

test('活動記録の取得と視聴結果がSwagger契約に適合する', async () => {
	const app = createTestApp({ requestLogEnabled: false });
	await registerNewUser(app);
	const request = createDocumentedRequest(app);
	const top = z
		.object({
			activity_record_monthly_info_list: z.array(
				z.object({
					adv_info_list: z.array(
						z.object({ adv_data_id: z.number(), watchable_status: z.number() }),
					),
				}),
			),
		})
		.parse(await request('post', '/v1/activity_record/get_top'));
	const adv = top.activity_record_monthly_info_list
		.flatMap((series) => series.adv_info_list)
		.find((entry) => entry.watchable_status === 1);
	if (adv === undefined)
		throw new Error('Activity record fixture has no playable ADV');
	await request('post', '/v1/activity_record/play_adv_data', {
		adv_data_id: adv.adv_data_id,
	});
});

test('デイリー選択・ステップアップミッション・WebViewのGETとPOSTが契約に適合する', async () => {
	const app = createTestApp({ requestLogEnabled: false });
	await registerNewUser(app);
	const request = createDocumentedRequest(app);
	await request('post', '/v1/out_quest_live/daily/get_stage_select');
	await request('post', '/v1/step_up_beginner_mission/get_list');
	const path = '/v1/webview/school_idol_connect_post/get_theme_list';
	expect(await request('post', path)).toEqual([]);
	const document = createGameOpenApiDocument(app.routes);
	const schema =
		document.paths[path]?.get?.responses['200']?.content?.['application/json']
			.schema;
	if (schema === undefined)
		throw new Error('WebView GET response contract is missing');
	const response = await app.request(path);
	expect(response.status).toBe(200);
	const body: unknown = await response.json();
	createContractValidator(document.components.schemas)(schema, body);
	expect(body).toEqual([]);
});

test('スクショウの初心者ミッションは達成済みの先頭を一度だけ受け取れる', async () => {
	const saved = createInMemoryServerStateStore();
	const app = createTestApp({
		requestLogEnabled: false,
		stateStore: saved.store,
	});
	await registerNewUser(app);
	const request = createDocumentedRequest(app);
	await request('post', '/v1/step_up_beginner_mission/get_list');
	const list =
		saved.getState().userStepUpBeginnerMissions[0]?.stepUpMissionList;
	const first = list?.[0],
		next = list?.[1];
	if (!first || !next) throw Error('Missing step up missions');
	const path = '/v1/step_up_beginner_mission/set_reward';
	const body = { mission_id: first.missionId };
	expect((await postJson(app, path, body)).status).toBe(400);
	next.isAchieved = true;
	expect(
		(await postJson(app, path, { mission_id: next.missionId })).status,
	).toBe(400);
	first.isAchieved = true;
	const result = await request('post', path, body);
	expect(
		z
			.object({
				received_reward_list: z
					.array(z.object({ reward_num: z.int().positive() }))
					.nonempty(),
			})
			.safeParse(result).success,
	).toBe(true);
	const state = saved.getState();
	expect(
		state.userStepUpBeginnerMissions[0]?.stepUpMissionList[0]?.isReceived,
	).toBe(true);
	const inventory = structuredClone(state.userInventories);
	expect((await postJson(app, path, body)).status).toBe(400);
	expect(saved.getState().userInventories).toEqual(inventory);
});

test('おすすめ編成の通知で初心者ミッションの進捗を一度だけ達成する', async () => {
	const app = createTestApp({ requestLogEnabled: false });
	await registerNewUser(app);
	const request = createDocumentedRequest(app);
	const progress = async () =>
		z
			.object({
				step_up_mission_list: z.array(
					z.object({
						mission_id: z.int(),
						achieved_num: z.int(),
						is_achieved: z.boolean(),
						is_received: z.boolean(),
					}),
				),
			})
			.parse(await request('post', '/v1/step_up_beginner_mission/get_list'))
			.step_up_mission_list;
	const before = await progress();
	await request('post', '/v1/user/deck/notify_auto_deck');
	const after = await progress();
	const changed = after.filter(
		(row, i) => row.achieved_num !== before[i]?.achieved_num,
	);
	expect(changed).toHaveLength(1);
	expect(changed[0]).toMatchObject({
		achieved_num: 1,
		is_achieved: true,
		is_received: false,
	});
	await request('post', '/v1/user/deck/notify_auto_deck');
	expect(await progress()).toEqual(after);
});
