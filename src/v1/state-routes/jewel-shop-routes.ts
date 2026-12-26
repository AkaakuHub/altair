import { Hono } from 'hono';
import { z } from 'zod';
import {
	addFreeSisca,
	addPaidSisca,
	createSiscaBalanceForUser,
} from '../../state/sisca-state.ts';
import { readJson } from '../http/read-json.ts';
import type { EmptyRequest } from '../response-types/empty-request.ts';
import type {
	JewelShopGetListResponse,
	JewelShopSetPurchaseRequest,
	JewelShopSetPurchaseResponse,
	ShopCheckPurchaseRequest,
	ShopCheckPurchaseResponse,
} from '../response-types/jewel-shop.ts';
import { apkDumpTypedEndpoint } from '../route-support/endpoint-source.ts';
import {
	getRequestUser,
	persistRouteState,
} from '../route-support/route-state.ts';
import type { StateRouteContext } from '../route-support/state-route-context.ts';

const products = [1, 10, 100, 1000, 10000].flatMap((amount, index) =>
	[false, true].map((paid) => ({
		payment_items_id: 2 * index + (paid ? 2 : 1),
		name: `${paid ? '有償' : '無償'}SIsCa×${amount}`,
		product_id: `selfhost.test.${paid ? 'paid' : 'free'}.${amount}`,
		tier: 0,
		price: 0,
		item_num: amount,
		paid_jewel: paid ? amount : 0,
		free_jewel: paid ? 0 : amount,
		item_id: 0,
		limit_num: -1,
		buyable_num: -1,
		start_time: '1970-01-01T00:00:00Z',
		end_time: '9999-12-31T23:59:59Z',
		new_flag: false,
		is_visible_end_time: false,
	})),
);
const catalog: JewelShopGetListResponse = {
	bundle_id: 'selfhost.test',
	jewel_shop_item_info: products,
};
const check = z.strictObject({
	shop_type: z.literal(1),
	product_id: z.string(),
});
const purchase = check.extend({ receipt: z.uuid() });
type Confirmation = { receipt: string; productId: string; expires: number };
export function createJewelShopRoutes(context: StateRouteContext) {
	const app = new Hono();
	const pending = new Map<string, Confirmation>();
	apkDumpTypedEndpoint<EmptyRequest, JewelShopGetListResponse>({
		requiresSession: true,
	});
	app.post('/v1/jewel_shop/get_list', (c) => {
		const user = getRequestUser(c, context);
		if (user instanceof Response) return user;
		return c.json(catalog);
	});
	apkDumpTypedEndpoint<ShopCheckPurchaseRequest, ShopCheckPurchaseResponse>({
		requiresSession: true,
	});
	app.post('/v1/shop/check_purchase', async (c) => {
		const user = getRequestUser(c, context);
		if (user instanceof Response) return user;
		const input = check.safeParse(await readJson(c.req.raw));
		if (
			!input.success ||
			!products.some((p) => p.product_id === input.data.product_id)
		)
			return c.json({ error: 'invalidJewelOrder' }, 400);
		const receipt = crypto.randomUUID();
		const expires = Date.now() + 60000;
		pending.set(user.playerId, {
			productId: input.data.product_id,
			receipt,
			expires,
		});
		setTimeout(() => {
			if (pending.get(user.playerId)?.receipt === receipt)
				pending.delete(user.playerId);
		}, 60000).unref();
		c.header('cache-control', 'private, no-store');
		return c.json({ receipt });
	});
	apkDumpTypedEndpoint<
		JewelShopSetPurchaseRequest,
		JewelShopSetPurchaseResponse
	>({
		requiresSession: true,
	});
	app.post('/v1/jewel_shop/set_purchase', async (c) => {
		const user = getRequestUser(c, context);
		if (user instanceof Response) return user;
		const input = purchase.safeParse(await readJson(c.req.raw));
		if (!input.success) return c.json({ error: 'invalidJewelOrder' }, 400);
		const confirmation = pending.get(user.playerId);
		const product = products.find(
			(p) => p.product_id === input.data.product_id,
		);
		if (
			!product ||
			!confirmation ||
			confirmation.expires <= Date.now() ||
			confirmation.productId !== product.product_id ||
			confirmation.receipt !== input.data.receipt
		)
			return c.json({ error: 'invalidPurchaseConfirmation' }, 409);
		const status = context.resolveUserStatus(c, user);
		const balance = createSiscaBalanceForUser(context.state, user, status);
		if (!Number.isSafeInteger(balance.free + balance.paid + product.item_num))
			return c.json({ error: 'invalidJewelOrder' }, 400);
		pending.delete(user.playerId);
		const { payment_items_id, name, product_id, tier, paid_jewel, free_jewel } =
			product;
		if (paid_jewel) addPaidSisca(context.state, user, paid_jewel, status);
		if (free_jewel)
			addFreeSisca(context.state, user.playerId, free_jewel, status);
		persistRouteState(context);
		context.applyResponseHeaders(c, context.defaultHeaders, { user });
		return c.json({
			result: true,
			payment_items_id,
			name,
			product_id,
			tier,
			paid_jewel,
			free_jewel,
		} satisfies JewelShopSetPurchaseResponse);
	});
	return app;
}
