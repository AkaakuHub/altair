import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Hono } from 'hono';
import { z } from 'zod';
import type { AdminRuntimeConfig } from '../../../../src/admin/configuration/runtimeConfig.ts';
import {
	type ServerState,
	serverStateSchema,
} from '../../../../src/server-state-schema.ts';
import {
	comparisonSummary,
	prepareComparisonAccounts,
} from '../../../../src/state/comparison-accounts.ts';
import { prepareComparisonDeck } from '../../../../src/state/comparison-deck.ts';
import { persistAdminState } from '../route-support/admin-route-helpers.ts';

const groupSchema = z.strictObject({
	source: z.string().regex(/^[A-Z0-9]{9}$/),
	members: z
		.array(
			z.strictObject({
				playerId: z.string().regex(/^[A-Z0-9]{9}$/),
				password: z.string().regex(/^[a-zA-Z0-9]{16,64}$/),
			}),
		)
		.min(1),
});

export function registerComparisonRoutes(
	app: Hono,
	config: AdminRuntimeConfig,
	state: ServerState,
) {
	if (!process.env.TAILNET_ADMIN_ORIGIN) return;
	app.post('/comparison-deck', async (c) => {
		const input = z
			.strictObject({
				source: groupSchema.shape.source,
				target: groupSchema.shape.source,
				deckId: z.string().min(1),
				targetDeckId: z.string().min(1),
			})
			.safeParse(await c.req.json());
		if (!input.success) return c.body(null, 400);
		const { source, deckId, target, targetDeckId } = input.data;
		const next = prepareComparisonDeck(
			state,
			source,
			deckId,
			target,
			targetDeckId,
		);
		if (!next) return c.body(null, 409);
		serverStateSchema.parse(next);
		persistAdminState(config, next);
		Object.assign(state, next);
		return c.body(null, 204);
	});
	const file = join(
		dirname(config.stateDbPath),
		'config',
		'comparison-accounts.json',
	);
	app.post('/comparison-accounts/:action', (c) => {
		const action = c.req.param('action');
		if (action !== 'sync' && action !== 'status') return c.notFound();
		try {
			const stats = statSync(file);
			if (
				!stats.isFile() ||
				(stats.mode & 0o077) !== 0 ||
				stats.uid !== process.getuid?.()
			)
				return c.body(null, 403);
			const group = groupSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
			if (action === 'sync') {
				const next = prepareComparisonAccounts(state, group);
				serverStateSchema.parse(next);
				persistAdminState(config, next);
				Object.assign(state, next);
			}
			return c.json(comparisonSummary(state, group));
		} catch {
			return c.text('comparison configuration or state unavailable', 409);
		}
	});
}
