import { expect, test } from 'bun:test';
import { z } from 'zod';
import { createInMemoryServerStateStore } from '../support/inMemoryServerStateStore.ts';
import { createTestApp, postJson, registerNewUser } from '../test-app.ts';

test('本人の無償と有償のSIsCaを別々に加算する', async () => {
	const { store, getState } = createInMemoryServerStateStore();
	const app = createTestApp({ requestLogEnabled: false, stateStore: store });
	const path = '/v1/selfhost/sisca/add';
	expect((await postJson(app, path, { free: 2, paid: 3 })).ok).toBe(false);
	await registerNewUser(app);
	const balance = z.object({ free: z.number(), paid: z.number() });
	const first = await postJson(app, path, { free: 2, paid: 0 });
	expect(first.status).toBe(200);
	const before = balance.parse(await first.json());
	expect((await postJson(app, path, { free: -1, paid: 4 })).status).toBe(400);
	const next = await postJson(app, path, { free: 0, paid: 3 });
	expect(next.status).toBe(200);
	expect(await next.json()).toEqual({
		free: before.free,
		paid: before.paid + 3,
	});
	const free = await postJson(app, path, { free: 5, paid: 0 });
	expect(free.status).toBe(200);
	expect(await free.json()).toEqual({
		free: before.free + 5,
		paid: before.paid + 3,
	});
	expect(getState().userStatuses[0]).toMatchObject({
		jewelFree: before.free + 5,
		jewelPaidGoogle: before.paid + 3,
		jewelPaidApple: 0,
	});
});
