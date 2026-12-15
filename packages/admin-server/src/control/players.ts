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
import { saveRegisteredUser } from '../../../../src/state/registered-user-state.ts';

export const profileInput = z.strictObject({
	playerName: z.string().trim().min(1).max(32),
	comment: z.string().trim().max(160),
});

export function createPlayerControl(
	state: ServerState,
	store: ServerStateStore,
) {
	function profile({ playerId, playerName, playerLevel }: RegisteredUserState) {
		return {
			playerId,
			playerName,
			playerLevel,
			comment: findUserProfileSettings(state, playerId)?.comment ?? '',
		};
	}
	function update(
		user: RegisteredUserState,
		input: z.infer<typeof profileInput>,
	) {
		const next = {
			...state,
			userProfileSettings: state.userProfileSettings.map((settings) =>
				settings.playerId === user.playerId ? { ...settings } : settings,
			),
		};
		const updated = { ...user, playerName: input.playerName };
		saveRegisteredUser(next, updated);
		ensureUserProfileSettings(next, user.playerId).value.comment =
			input.comment;
		store.write(next);
		state.registeredUsers = next.registeredUsers;
		state.userProfileSettings = next.userProfileSettings;
		return profile(updated);
	}
	return { profile, update };
}
