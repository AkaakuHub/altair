import { expect, test } from 'bun:test';
import { z } from 'zod';
import { createInMemoryServerStateStore } from '../support/inMemoryServerStateStore.ts';
import { createTestApp, postJson, registerNewUser } from '../test-app.ts';

test('自己ホストの購入確認は本人の商品に限り一度だけ反映する', async () => {
	const { store, getState } = createInMemoryServerStateStore();
	const app = createTestApp({ requestLogEnabled: false, stateStore: store });
	const list = '/v1/jewel_shop/get_list';
	const check = '/v1/shop/check_purchase';
	const buy = '/v1/jewel_shop/set_purchase';
	expect((await postJson(app, list, {})).ok).toBe(false);
	await registerNewUser(app);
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
		jewelPaidGoogle: jewelPaidGoogle + 137,
		jewelFree: jewelFree + 52,
		jewelPaidApple: 0,
	});
});
