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

const product = {
	payment_items_id: 1,
	name: 'SIsCaチャージ',
	product_id: 'selfhost.test.sisca',
	tier: 0,
	price: 0,
	item_num: 0,
	paid_jewel: 0,
	free_jewel: 0,
	item_id: 0,
	limit_num: -1,
	buyable_num: -1,
	start_time: '1970-01-01T00:00:00Z',
	end_time: '9999-12-31T23:59:59Z',
	new_flag: false,
	is_visible_end_time: false,
};
const testReceipt = z
	.strictObject({
		confirmation: z.uuid(),
		paid_jewel: z.int().nonnegative(),
		free_jewel: z.int().nonnegative(),
	})
	.refine((r) => r.paid_jewel > 0 || r.free_jewel > 0);
const catalog: JewelShopGetListResponse = {
	bundle_id: 'selfhost.test',
	jewel_shop_item_info: [product],
};
const check = z.strictObject({
	shop_type: z.literal(1),
	product_id: z.literal(product.product_id),
});
const purchase = check.extend({
	receipt: z
		.string()
		.max(256)
		.transform((value, ctx) => {
			try {
				return JSON.parse(value) as unknown;
			} catch {
				ctx.addIssue({ code: 'custom', message: 'Invalid receipt' });
				return z.NEVER;
			}
		})
		.pipe(testReceipt),
});
type Confirmation = {
	receipt: string;
	productId: string;
	expires: number;
};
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
		if (!user.platformType) return c.json({ error: 'missingPlatform' }, 400);
		const key = `${user.playerId}:${user.platformType}`;
		const input = check.safeParse(await readJson(c.req.raw));
		if (!input.success) return c.json({ error: 'invalidJewelOrder' }, 400);
		const receipt = crypto.randomUUID();
		const expires = Date.now() + 60000;
		pending.set(key, {
			productId: input.data.product_id,
			receipt,
			expires,
		});
		setTimeout(() => {
			if (pending.get(key)?.receipt === receipt) pending.delete(key);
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
		if (!user.platformType) return c.json({ error: 'missingPlatform' }, 400);
		const key = `${user.playerId}:${user.platformType}`;
		const input = purchase.safeParse(await readJson(c.req.raw));
		if (!input.success) return c.json({ error: 'invalidJewelOrder' }, 400);
		const confirmation = pending.get(key);
		const { paid_jewel, free_jewel, confirmation: token } = input.data.receipt;
		if (
			!confirmation ||
			confirmation.expires <= Date.now() ||
			confirmation.productId !== product.product_id ||
			confirmation.receipt !== token
		)
			return c.json({ error: 'invalidPurchaseConfirmation' }, 409);
		const status = context.resolveUserStatus(c, user);
		const balance = createSiscaBalanceForUser(context.state, user, status);
		if (
			!Number.isSafeInteger(
				balance.free + balance.paid + paid_jewel + free_jewel,
			)
		)
			return c.json({ error: 'invalidJewelOrder' }, 400);
		pending.delete(key);
		const { payment_items_id, name, product_id, tier } = product;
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
