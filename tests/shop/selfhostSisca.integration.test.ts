import { expect, test } from 'bun:test';
import { z } from 'zod';
import { consumeSisca } from '../../src/state/sisca-state.ts';
import { createInMemoryServerStateStore } from '../support/inMemoryServerStateStore.ts';
import { createTestApp, postJson } from '../test-app.ts';

test.each([1, 2, 3])(
	'プラットフォーム%iで本人の購入を一度だけ反映し同じ残高から消費する',
	async (platform) => {
		const { store, getState } = createInMemoryServerStateStore();
		const app = createTestApp({ requestLogEnabled: false, stateStore: store });
		const list = '/v1/jewel_shop/get_list';
		const check = '/v1/shop/check_purchase';
		const buy = '/v1/jewel_shop/set_purchase';
		expect((await postJson(app, list, {})).ok).toBe(false);
		const registration = await postJson(app, '/v1/register/set_new_user', {
			name: 'テスト',
			platform_type: platform,
		});
		expect(registration.status).toBe(200);
		const device = z
			.object({ player_id: z.string(), device_specific_id: z.string() })
			.parse(await registration.json());
		const data = z
			.object({
				jewel_shop_item_info: z.array(
					z.object({
						product_id: z.string(),
						paid_jewel: z.int(),
						free_jewel: z.int(),
					}),
				),
			})
			.parse(await (await postJson(app, list, {})).json());
		const [item] = data.jewel_shop_item_info;
		expect(data.jewel_shop_item_info).toHaveLength(1);
		if (!item) throw Error();
		const order = { shop_type: 1, product_id: item.product_id };
		const before = getState().userStatuses[0];
		if (!before) throw Error();
		const { jewelPaidGoogle, jewelFree } = before;
		const confirmation = z.object({ receipt: z.uuid() });
		const { receipt: token } = confirmation.parse(
			await (await postJson(app, check, order)).json(),
		);
		const ticket = {
			receipt: JSON.stringify({
				confirmation: token,
				paid_jewel: 137,
				free_jewel: 52,
			}),
		};
		for (const [paid_jewel, free_jewel] of [
			[0, 0],
			[0, -1],
			[1.5, 1],
			[Number.MAX_SAFE_INTEGER, 2],
		]) {
			expect(
				(
					await postJson(app, buy, {
						...order,
						receipt: JSON.stringify({
							confirmation: token,
							paid_jewel,
							free_jewel,
						}),
					})
				).ok,
			).toBe(false);
		}
		expect(
			(
				await postJson(app, buy, {
					...order,
					...ticket,
					product_id: 0,
				})
			).ok,
		).toBe(false);
		expect(
			(await postJson(app, buy, { ...order, ...ticket, paid_jewel: 1000 })).ok,
		).toBe(false);
		const attempts = await Promise.all([
			postJson(app, buy, { ...order, ...ticket }),
			postJson(app, buy, { ...order, ...ticket }),
		]);
		expect(attempts.filter((r) => r.ok)).toHaveLength(1);
		expect(getState().userStatuses[0]).toMatchObject({
			jewelPaidGoogle: jewelPaidGoogle + (platform === 1 ? 137 : 0),
			jewelFree: jewelFree + 52,
			jewelPaidApple: platform === 2 ? 137 : 0,
			jewelPaidWeb: platform === 3 ? 137 : 0,
		});
		const login = await postJson(app, '/v1/user/login', device);
		expect(login.status).toBe(200);
		const home = await postJson(app, '/v1/home/get_home', {});
		expect(home.status).toBe(200);
		expect(Number(home.headers.get('x-sisca-paid'))).toBe(137);
		const state = getState();
		const user = state.registeredUsers[0];
		const status = state.userStatuses[0];
		if (!user || !status) throw Error();
		const access = { ensure: () => ({ value: status, created: false }) };
		expect(consumeSisca(state, user, 37, true, access)).toEqual({
			free: jewelFree + 52,
			paid: 100,
		});
		expect(status.jewelPaidWeb).toBe(platform === 3 ? 100 : 0);
		expect(status.jewelPaidApple).toBe(platform === 2 ? 100 : 0);
		expect(status.jewelPaidGoogle).toBe(platform === 1 ? 100 : 0);
	},
);

test('同一ユーザーが端末を切り替えても有償は3種類に分かれ無償だけ共有する', async () => {
	const { store, getState } = createInMemoryServerStateStore();
	const app = createTestApp({ requestLogEnabled: false, stateStore: store });
	await postJson(app, '/v1/register/set_new_user', {
		name: 'テスト',
		platform_type: 1,
	});
	const order = { shop_type: 1, product_id: 'selfhost.test.sisca' };
	const devices = [
		{ 'user-agent': 'inspix-android' },
		{ 'user-agent': 'inspix-ios' },
		{ 'user-agent': 'iPhone', 'x-platform-type': '3' },
	];
	const before = getState().userStatuses[0]?.jewelFree;
	if (before === undefined) throw Error();
	for (const [i, headers] of devices.entries()) {
		const check = await postJson(
			app,
			'/v1/shop/check_purchase',
			order,
			headers,
		);
		const { receipt: confirmation } = z
			.object({ receipt: z.uuid() })
			.parse(await check.json());
		const body = {
			...order,
			receipt: JSON.stringify({
				confirmation,
				paid_jewel: i + 1,
				free_jewel: 10,
			}),
		};
		const other = devices[(i + 1) % devices.length];
		expect(
			(await postJson(app, '/v1/jewel_shop/set_purchase', body, other)).status,
		).toBe(409);
		expect(
			(await postJson(app, '/v1/jewel_shop/set_purchase', body, headers))
				.status,
		).toBe(200);
	}
	for (const [i, headers] of devices.entries()) {
		const home = await postJson(app, '/v1/home/get_home', {}, headers);
		expect(Number(home.headers.get('x-sisca-paid'))).toBe(i + 1);
		expect(Number(home.headers.get('jewel_free'))).toBe(before + 30);
	}
	expect(getState().userStatuses[0]).toMatchObject({
		jewelPaidGoogle: 1,
		jewelPaidApple: 2,
		jewelPaidWeb: 3,
	});
	expect(getState().registeredUsers[0]?.platformType).toBe(1);
});
