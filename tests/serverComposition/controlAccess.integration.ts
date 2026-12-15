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
	const unrelated = await sign('alice', 'unrelated');
	function call(
		path: string,
		cookie = '',
		body?: object,
		token = '',
		source = origin,
		version?: string,
	) {
		return app.request(origin + path, {
			method: body ? (path === '/control/api/me' ? 'PUT' : 'POST') : 'GET',
			headers: {
				'cf-access-jwt-assertion': token,
				origin: source,
				cookie,
				...(version ? { 'if-match': version } : {}),
				'content-type': 'application/json',
			},
			...(body ? { body: JSON.stringify(body) } : {}),
		});
	}
	const admin = '/admin/state.json?page=users';
	expect((await call(admin, '', undefined, owner)).status).toBe(200);
	expect(
		(await call(admin, '', undefined, await sign('alice', 'admin', '-1h')))
			.status,
	).toBe(403);
	expect((await call(admin, '', undefined, `${owner}x`)).status).toBe(403);
	expect(
		(await call('/admin/reset', '', {}, owner, 'https://other.example')).status,
	).toBe(403);
	const me = '/control/api/me';
	const login = '/control/api/login';
	async function setPassword(user: typeof a, password: string) {
		const linked = await app.request(`${origin}/v1/account/set_connect_data`, {
			method: 'POST',
			headers: {
				authorization: `Bearer ${user.session_token}`,
				'content-type': 'application/json',
			},
			body: JSON.stringify({ provider: 1, id_token: password }),
		});
		expect(linked.status).toBe(200);
	}
	async function setup(user: typeof a, password: string) {
		await setPassword(user, password);
		const response = await call(login, '', {
			playerId: user.player_id,
			password,
		});
		expect(response.status).toBe(200);
		return (
			z.string().parse(response.headers.get('set-cookie')).split(';')[0] ?? ''
		);
	}
	const alice = await setup(a, 'first');
	const bob = await setup(b, 'second');
	expect(
		(await call(login, '', { playerId: b.player_id, password: 'first' }))
			.status,
	).toBe(401);
	expect(
		(
			await call(
				login,
				'',
				{ playerId: a.player_id, password: 'first' },
				'',
				'https://other.example',
			)
		).status,
	).toBe(403);
	for (const path of [
		'/admin',
		admin,
		'/control/server',
		'/control/server/ui/index.html',
	]) {
		expect((await call(path, alice)).status).toBe(401);
		expect((await call(path, bob, undefined, unrelated)).status).toBe(403);
	}
	expect(await (await call(me)).json()).toBeNull();
	expect(
		(
			await call('/v1/user/login', '', {
				player_id: a.player_id,
				device_specific_id: b.device_specific_id,
			})
		).status,
	).toBe(401);
	const profile = { playerName: 'Changed', comment: 'test' };
	expect(
		(await call(me, alice, { ...profile, playerId: b.player_id })).status,
	).toBe(400);
	const version = z.string().parse((await call(me, alice)).headers.get('etag'));
	expect((await call(me, alice, profile)).status).toBe(428);
	expect((await call(me, bob, profile, '', origin, version)).status).toBe(412);
	expect((await call(me, alice, profile, '', origin, version)).status).toBe(
		200,
	);
	expect((await call(me, alice, profile, '', origin, version)).status).toBe(
		412,
	);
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
	expect((await call('/control/api/logout', alice, {})).status).toBe(204);
	expect((await call(me, alice, profile)).status).toBe(401);
	expect(read.parse(await (await call(me, bob)).json()).playerId).toBe(
		b.player_id,
	);
	expect(
		(
			await call('/v1/user/login', '', {
				player_id: a.player_id,
				device_specific_id: a.device_specific_id,
			})
		).status,
	).toBe(200);
	await setPassword(b, 'updated');
	expect(await (await call(me, bob)).json()).toBeNull();
	expect((await call(me, bob, profile)).status).toBe(401);
	expect(
		(await call(login, '', { playerId: b.player_id, password: 'second' }))
			.status,
	).toBe(401);
	expect(
		(
			await call('/v1/account/connect', '', {
				player_id: b.player_id,
				provider: 1,
				id_token: 'second',
			})
		).status,
	).toBe(400);
	const updated = await call(login, '', {
		playerId: b.player_id,
		password: 'updated',
	});
	expect(updated.status).toBe(200);
	const current = z
		.string()
		.parse(updated.headers.get('set-cookie'))
		.split(';')[0];
	expect(
		(
			await call('/v1/account/connect', '', {
				player_id: b.player_id,
				provider: 1,
				id_token: 'updated',
			})
		).status,
	).toBe(200);
	expect(await (await call(me, current)).json()).toBeNull();
});
