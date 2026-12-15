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

export function findGameAccount(state: ServerState, playerId: string) {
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
	const link = findGameAccount(state, playerId);
	if (!link) return;
	const now = Date.now();
	const recent = failures.get(link);
	const limit =
		recent && recent.until > now ? recent : { until: now + 60_000, count: 0 };
	if (limit.count >= 5) return;
	if (!timingSafeEqual(digest(link.idToken), digest(token))) {
		limit.count++;
		failures.set(link, limit);
		return;
	}
	failures.delete(link);
	const user = findRegisteredUser(state, playerId);
	if (user) return { user, link };
}

export function latestAccountLinks(links: readonly AccountLinkState[]) {
	const latest = new Map<string, AccountLinkState>();
	for (const link of links)
		latest.set(`${link.provider}:${link.playerId}`, link);
	return [...latest.values()];
}

export function saveAccountLink(state: ServerState, link: AccountLinkState) {
	state.accountLinks = latestAccountLinks([...state.accountLinks, link]);
}
