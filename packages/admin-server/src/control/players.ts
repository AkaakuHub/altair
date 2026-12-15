import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import type {
	RegisteredUserState,
	ServerState,
} from '../../../../src/server-state-schema.ts';
import type { ServerStateStore } from '../../../../src/server-state-store-port.ts';
import {
	ensureUserProfileSettings,
	findUserProfileSettings,
} from '../../../../src/state/profile-settings-state.ts';
import {
	findRegisteredUser,
	saveRegisteredUser,
} from '../../../../src/state/registered-user-state.ts';

export const profileInput = z.strictObject({
	playerName: z.string().trim().min(1).max(32),
	comment: z.string().trim().max(160),
});

export function createPlayerControl(
	state: ServerState,
	store: ServerStateStore,
) {
	const pending = new Map<
		string,
		{ user: RegisteredUserState; expires: number }
	>();
	function current(subject: string) {
		const matches = state.registeredUsers.filter(
			(user) => user.controlSubject === subject,
		);
		return matches.length === 1 ? matches[0] : undefined;
	}
	function persist(user: RegisteredUserState, comment?: string) {
		const next = { ...state };
		saveRegisteredUser(next, user);
		if (comment !== undefined) {
			next.userProfileSettings = state.userProfileSettings.filter(
				(p) => p.playerId !== user.playerId,
			);
			const settings = ensureUserProfileSettings(next, user.playerId).value;
			Object.assign(settings, findUserProfileSettings(state, user.playerId), {
				comment,
			});
		}
		store.write(next);
		state.registeredUsers = next.registeredUsers;
		state.userProfileSettings = next.userProfileSettings;
	}
	function profile(subject: string) {
		const user = current(subject);
		if (!user) return null;
		const { playerId, playerName, playerLevel } = user;
		return {
			playerId,
			playerName,
			playerLevel,
			comment: findUserProfileSettings(state, playerId)?.comment ?? '',
		};
	}
	return {
		profile,
		issue(playerId: string) {
			const user = findRegisteredUser(state, playerId);
			if (!user || user.controlSubject) return null;
			for (const [code, item] of pending)
				if (item.expires <= Date.now() || item.user.playerId === playerId)
					pending.delete(code);
			const code = randomBytes(24).toString('base64url');
			pending.set(code, { user, expires: Date.now() + 600_000 });
			return code;
		},
		link(subject: string, code: string) {
			const item = pending.get(code);
			if (
				!item ||
				item.expires <= Date.now() ||
				item.user !== findRegisteredUser(state, item.user.playerId) ||
				item.user.controlSubject ||
				state.registeredUsers.some((u) => u.controlSubject === subject)
			)
				return false;
			persist({
				...item.user,
				controlSubject: subject,
				sessionToken: randomUUID(),
			});
			pending.delete(code);
			return true;
		},
		revoke(playerId: string) {
			const user = findRegisteredUser(state, playerId);
			if (!user) return false;
			for (const [code, item] of pending)
				if (item.user.playerId === playerId) pending.delete(code);
			const updated = { ...user };
			updated.controlSubject = null;
			persist(updated);
			return true;
		},
		update(subject: string, input: z.infer<typeof profileInput>) {
			const user = current(subject);
			if (!user) return false;
			persist({ ...user, playerName: input.playerName }, input.comment);
			return true;
		},
	};
}
