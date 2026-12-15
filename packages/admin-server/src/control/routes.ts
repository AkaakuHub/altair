import { zValidator } from '@hono/zod-validator';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { z } from 'zod';
import type { AppRouteWiring } from '../../../../src/server-composition/app-route-wiring.ts';
import { createPlayerControl, profileInput } from './players.ts';

export function registerControl(
	app: Hono,
	{ state, runtimeConfig }: Pick<AppRouteWiring, 'state' | 'runtimeConfig'>,
) {
	const players = createPlayerControl(state, runtimeConfig.stateStore);
	const api = new Hono<{ Variables: { subject: string } }>();
	const limit = bodyLimit({ maxSize: 4096 });
	const player = zValidator(
		'json',
		z.strictObject({ playerId: z.string().min(1) }),
		(result, c) => {
			if (!result.success) return c.body(null, 400);
		},
	);
	api.use(
		'*',
		async (c, next) => (c.get('subject') ? next() : c.body(null, 403)),
		limit,
	);
	api.get('/me', (c) => c.json(players.profile(c.get('subject'))));
	api.put('/me', zValidator('json', profileInput), (c) => {
		const subject = c.get('subject');
		if (!players.update(subject, c.req.valid('json'))) return c.body(null, 403);
		return c.json(players.profile(subject));
	});
	api.post(
		'/link',
		zValidator('json', z.strictObject({ code: z.string().length(32) })),
		(c) => {
			const subject = c.get('subject');
			if (!players.link(subject, c.req.valid('json').code))
				return c.body(null, 403);
			return c.json(players.profile(subject));
		},
	);
	app.route('/control/api', api);
	app.post('/admin/control/issue', limit, player, (c) => {
		const code = players.issue(c.req.valid('json').playerId);
		return code ? c.json({ code }) : c.body(null, 409);
	});
	app.post('/admin/control/revoke', limit, player, (c) =>
		players.revoke(c.req.valid('json').playerId)
			? c.body(null, 204)
			: c.body(null, 404),
	);
}
