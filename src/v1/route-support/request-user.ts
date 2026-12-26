import { detectResourceVersionPlatform } from '../../resource-versions.ts';
import type {
	RegisteredUserState,
	ServerState,
} from '../../server-state-schema.ts';

const usersBySessionTokenCache = new WeakMap<
	RegisteredUserState[],
	ReadonlyMap<string, RegisteredUserState>
>();

export function resolveRequestUser(
	headers: Headers,
	state: Pick<ServerState, 'registeredUsers'>,
): RegisteredUserState | undefined {
	const token = bearerToken(headers.get('authorization'));
	if (token === undefined) {
		return undefined;
	}
	const user = getUsersBySessionToken(state.registeredUsers).get(token);
	if (!user) return;
	const device = detectResourceVersionPlatform(headers, undefined);
	const platformType =
		headers.get('x-platform-type') === '3'
			? 3
			: device === 'ios'
				? 2
				: device === 'android'
					? 1
					: user.platformType;
	return platformType === undefined || platformType === user.platformType
		? user
		: { ...user, platformType };
}

function getUsersBySessionToken(
	registeredUsers: RegisteredUserState[],
): ReadonlyMap<string, RegisteredUserState> {
	const cached = usersBySessionTokenCache.get(registeredUsers);
	if (cached) {
		return cached;
	}
	const usersBySessionToken = new Map<string, RegisteredUserState>();
	for (const user of registeredUsers) {
		if (!usersBySessionToken.has(user.sessionToken)) {
			usersBySessionToken.set(user.sessionToken, user);
		}
	}
	usersBySessionTokenCache.set(registeredUsers, usersBySessionToken);
	return usersBySessionToken;
}

function bearerToken(value: string | null): string | undefined {
	if (value === null) {
		return undefined;
	}
	const [scheme, token] = value.split(' ');
	if (scheme !== 'Bearer' || token === undefined || token.length === 0) {
		return undefined;
	}
	return token;
}
