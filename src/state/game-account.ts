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

export function gameAccountRevision(state: ServerState, playerId: string) {
	return state.accountLinks.findLast(
		(link) =>
			link.provider === accountLinkProvider && link.playerId === playerId,
	);
}

export function authenticateGameAccount(
	state: ServerState,
	playerId: string,
	token: string,
) {
	if (!playerId || !token) return;
	const revision = gameAccountRevision(state, playerId);
	if (!revision) return;
	const now = Date.now();
	const recent = failures.get(revision);
	const limit =
		recent && recent.until > now ? recent : { until: now + 60_000, count: 0 };
	if (limit.count >= 5) return;
	const candidate = digest(token);
	const link = state.accountLinks.find(
		(item) =>
			item.provider === accountLinkProvider &&
			item.playerId === playerId &&
			timingSafeEqual(digest(item.idToken), candidate),
	);
	if (!link) {
		limit.count++;
		failures.set(revision, limit);
		return;
	}
	failures.delete(revision);
	const user = findRegisteredUser(state, playerId);
	if (user) return { user, link, revision };
}
