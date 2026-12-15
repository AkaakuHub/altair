import { createHash, timingSafeEqual } from 'node:crypto';
import type { AccountLinkState, ServerState } from '../server-state-schema.ts';
import { findRegisteredUser } from './registered-user-state.ts';

export const accountLinkProvider = 1;
const failures = new WeakMap<
	AccountLinkState,
	{ until: number; count: number }
>();
function digest(value: string) {
	return createHash('sha256').update(value).digest();
}

export function authenticateGameAccount(
	state: ServerState,
	playerId: string,
	token: string,
) {
	if (!playerId || !token) return;
	const links = state.accountLinks.filter(
		(link) =>
			link.provider === accountLinkProvider && link.playerId === playerId,
	);
	const first = links[0];
	if (!first) return;
	const now = Date.now();
	const recent = failures.get(first);
	const limit =
		recent && recent.until > now ? recent : { until: now + 60_000, count: 0 };
	if (limit.count >= 5) return;
	const candidate = digest(token);
	const link = links.find((item) =>
		timingSafeEqual(digest(item.idToken), candidate),
	);
	if (!link) {
		limit.count++;
		failures.set(first, limit);
		return;
	}
	failures.delete(first);
	const user = findRegisteredUser(state, playerId);
	if (user) return { user, link };
}
