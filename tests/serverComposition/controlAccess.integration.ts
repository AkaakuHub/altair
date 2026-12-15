import { expect, test } from 'bun:test';
import { generateKeyPair, SignJWT } from 'jose';
import { z } from 'zod';
import {
	controlAccess,
	protectAdmin,
} from '../../packages/admin-server/src/control/access.ts';
import { createAdminApp } from '../../packages/admin-server/src/server.ts';
import { createNoopServerStateStore } from '../../src/server-state-store-port.ts';
import { config, registerNewUser } from '../test-app.ts';

test('Accessの対象と本人を検証して管理操作と各プレイヤーの変更を分離する', async () => {
	const origin = 'https://test.example';
	const keys = await generateKeyPair('RS256');
	const access = controlAccess(
		{
			CONTROL_ORIGIN: origin,
			CONTROL_TEAM: 'test',
			CONTROL_MEMBER_AUD: 'members',
			CONTROL_OWNER_AUD: 'admin',
		},
		async () => keys.publicKey,
	);
	const base = createAdminApp(
		{
			...config,
			requestLogEnabled: false,
			stateStore: createNoopServerStateStore(),
		},
		() => ({ runtimeSwitchLauncher: { launch: () => Promise.resolve() } }),
	);
	const a = await registerNewUser(base);
	const b = await registerNewUser(base);
	const app = protectAdmin(base, access);
	async function sign(subject: string, audience: string, exp = '1h') {
		return new SignJWT({ type: 'app', email: 'test@example.org' })
			.setProtectedHeader({ alg: 'RS256' })
			.setSubject(subject)
			.setIssuer('https://test.cloudflareaccess.com')
			.setIssuedAt()
			.setExpirationTime(exp)
			.setAudience([audience])
			.sign(keys.privateKey);
	}
	const owner = await sign('alice', 'admin');
	const alice = await sign('alice', 'members');
	const bob = await sign('bob', 'members');
	function call(path: string, token: string, body?: object, source = origin) {
		return app.request(origin + path, {
			method: body ? (path === '/control/api/me' ? 'PUT' : 'POST') : 'GET',
			headers: {
				'cf-access-jwt-assertion': token,
				origin: source,
				'content-type': 'application/json',
			},
			...(body ? { body: JSON.stringify(body) } : {}),
		});
	}
	for (const path of [
		'/admin',
		'/admin/state.json',
		'/control/server',
		'/control/server/ui/index.html',
	]) {
		expect((await call(path, '')).status).toBe(401);
		expect((await call(path, alice)).status).toBe(403);
	}
	const me = '/control/api/me';
	const link = '/control/api/link';
	const issue = '/admin/control/issue';
	expect((await call(me, await sign('alice', 'members', '-1h'))).status).toBe(
		403,
	);
	expect((await call(me, `${bob}x`)).status).toBe(403);
	expect(
		(
			await call(
				issue,
				owner,
				{ playerId: a.player_id },
				'https://other.example',
			)
		).status,
	).toBe(403);
	async function invite(playerId: string) {
		return z
			.object({ code: z.string() })
			.parse(await (await call(issue, owner, { playerId })).json());
	}
	const expired = await invite(a.player_id);
	const first = await invite(a.player_id);
	expect((await call(link, bob, expired)).status).toBe(403);
	expect((await call(link, alice, first)).status).toBe(200);
	expect((await call(link, bob, first)).status).toBe(403);
	expect(await (await call(me, bob)).json()).toBeNull();
	expect((await call(link, bob, await invite(b.player_id))).status).toBe(200);
	const login = '/v1/user/login';
	expect(
		(
			await call(login, '', {
				player_id: a.player_id,
				device_specific_id: b.device_specific_id,
			})
		).status,
	).toBe(401);
	expect(
		(
			await call(login, '', {
				player_id: a.player_id,
				device_specific_id: a.device_specific_id,
			})
		).status,
	).toBe(200);
	const profile = { playerName: 'Changed', comment: 'test' };
	expect(
		(await call(me, alice, { ...profile, playerId: b.player_id })).status,
	).toBe(400);
	expect((await call(me, alice, profile)).status).toBe(200);
	const read = z.strictObject({
		playerId: z.string(),
		playerLevel: z.number(),

		playerName: z.string(),
		comment: z.string(),
	});
	expect(read.parse(await (await call(me, alice)).json())).toMatchObject({
		...profile,
		playerId: a.player_id,
	});
	const second = read.parse(await (await call(me, bob)).json());
	expect(second.playerId).toBe(b.player_id);
	expect(second.playerName).not.toBe(profile.playerName);
	expect(
		(await call('/admin/control/revoke', owner, { playerId: a.player_id }))
			.status,
	).toBe(204);
	expect((await call(me, alice, profile)).status).toBe(403);
	expect((await call(login, '', { player_id: a.player_id })).status).toBe(401);
});
