import type { ServerStateScope } from '../../server-state-store-port.ts';
import { ensureUserLiveState } from '../../state/user-live-state.ts';
import { persistRouteState } from './route-state.ts';
import type { StateRouteContext } from './state-route-context.ts';

export function prepareQuestLiveWrite(
	context: Pick<StateRouteContext, 'config' | 'state'>,
	playerId: string,
) {
	const original = context.state;
	const state = { ...original };
	const { value, created } = ensureUserLiveState(state, playerId);
	const index = state.userLives.indexOf(value);
	const current = value.currentQuestLive;
	const draft = current && { ...current };
	const userLive = { ...value, currentQuestLive: draft };
	if (!created) state.userLives = state.userLives.slice();
	state.userLives[index] = userLive;
	function commit() {
		const scopes: ServerStateScope[] = [
			current === null
				? ['userLives', index]
				: ['userLives', index, 'currentQuestLive'],
		];
		for (const key of ['userDecks', 'userCards', 'userStatuses'] as const) {
			if (state[key] !== original[key])
				scopes.push([key, original[key].length]);
		}
		persistRouteState({ config: context.config, state }, scopes);
		if (current && userLive.currentQuestLive === draft) {
			Object.assign(current, draft);
			userLive.currentQuestLive = current;
		}
		value.currentQuestLive = userLive.currentQuestLive;
		state.userLives[index] = value;
		if (created) original.userLives = state.userLives;
		original.userDecks = state.userDecks;
		original.userCards = state.userCards;
		original.userStatuses = state.userStatuses;
	}
	return { state, userLive, commit };
}
