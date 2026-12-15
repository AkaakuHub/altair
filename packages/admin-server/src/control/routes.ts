import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import type { AppRouteWiring } from '../../../../src/server-composition/app-route-wiring.ts';
import { createPlayerControl, profileInput } from './players.ts';
import { createControlSessions, lifetimeSeconds } from './sessions.ts';

const cookie = '__Host-control';
const options = {
	path: '/',
	secure: true,
	httpOnly: true,
	sameSite: 'Strict',
} as const;
const credentials = z.strictObject({
	playerId: z.string().trim().min(1).max(64),
	password: z.string().min(1).max(2048),
});

export function registerControl(
	app: Hono,
	{ state, runtimeConfig }: Pick<AppRouteWiring, 'state' | 'runtimeConfig'>,
) {
	const players = createPlayerControl(state, runtimeConfig.stateStore);
	const sessions = createControlSessions(state);
	const api = new Hono();
	api.use('*', bodyLimit({ maxSize: 4096 }));
	api.post(
		'/login',
		zValidator('json', credentials, (result, c) => {
			if (!result.success) return c.body(null, 400);
		}),
		(c) => {
			const { playerId, password } = c.req.valid('json');
			const session = sessions.login(playerId, password);
			if (!session) return c.body(null, 401);
			sessions.revoke(getCookie(c, cookie));
			setCookie(c, cookie, session.token, {
				...options,
				maxAge: lifetimeSeconds,
			});
			return c.json(players.profile(session.user));
		},
	);
	api.post('/logout', (c) => {
		sessions.revoke(getCookie(c, cookie));
		deleteCookie(c, cookie, options);
		return c.body(null, 204);
	});
	api.get('/me', (c) => {
		const user = sessions.resolve(getCookie(c, cookie));
		return c.json(user ? players.profile(user) : null);
	});
	api.put('/me', zValidator('json', profileInput), (c) => {
		const user = sessions.resolve(getCookie(c, cookie));
		if (!user) return c.body(null, 401);
		return c.json(players.update(user, c.req.valid('json')));
	});
	app.route('/control/api', api);
}
