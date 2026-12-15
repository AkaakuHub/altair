import { createHash, randomBytes } from 'node:crypto';
import type {
	AccountLinkState,
	ServerState,
} from '../../../../src/server-state-schema.ts';
import {
	authenticateGameAccount,
	findGameAccount,
} from '../../../../src/state/game-account.ts';
import { findRegisteredUser } from '../../../../src/state/registered-user-state.ts';

type Session = { link: AccountLinkState; device: string; expires: number };
export const lifetimeSeconds = 1800;
function key(token: string) {
	return createHash('sha256').update(token).digest('hex');
}

export function createControlSessions(state: ServerState) {
	const sessions = new Map<string, Session>();
	function revoke(token: string | undefined) {
		if (token) sessions.delete(key(token));
	}
	function resolve(token: string | undefined) {
		if (!token) return;
		const session = sessions.get(key(token));
		if (!session) return;
		const user = findRegisteredUser(state, session.link.playerId);
		if (
			session.expires <= Date.now() ||
			findGameAccount(state, session.link.playerId) !== session.link ||
			user?.deviceSpecificId !== session.device
		) {
			revoke(token);
			return;
		}
		return user;
	}
	function login(playerId: string, password: string) {
		const account = authenticateGameAccount(state, playerId, password);
		if (!account) return;
		const { user, link } = account;
		const now = Date.now();
		for (const [id, session] of sessions) {
			if (session.expires <= now || session.link.playerId === playerId)
				sessions.delete(id);
		}
		const token = randomBytes(32).toString('base64url');
		sessions.set(key(token), {
			link,
			device: user.deviceSpecificId,
			expires: now + lifetimeSeconds * 1000,
		});
		return { user, token };
	}
	return { login, resolve, revoke };
}
