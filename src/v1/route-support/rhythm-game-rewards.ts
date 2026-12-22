import type { Database } from 'bun:sqlite';
import type { Context } from 'hono';
import type { RegisteredUserState } from '../../server-state-schema.ts';
import {
	applyUserReward,
	canApplyUserRewards,
} from '../../state/reward-state.ts';
import { createRewardMasterData } from './reward-master-data.ts';
import type { StateRouteContext } from './state-route-context.ts';

export function grantRhythmGameRewards(
	c: Context,
	routeContext: StateRouteContext,
	user: RegisteredUserState,
	database: Database,
	masterReleaseId: string,
	items: readonly {
		reward_type: number;
		reward_item_id: number;
		reward_num: number;
	}[],
	source: string,
) {
	if (!items.length) return;
	const { state } = routeContext;
	const master = createRewardMasterData(
		{ database, masterReleaseId },
		routeContext,
	);
	const rewards = items.map((item) => ({
		itemId: item.reward_item_id,
		itemType: item.reward_type,
		amount: item.reward_num,
	}));
	if (!canApplyUserRewards(state, user, rewards, master))
		throw new Error('rhythm game finish rewards are incompatible');
	const status = routeContext.resolveUserStatus(c, user);
	for (const reward of rewards)
		applyUserReward(state, user, reward, master, status, source);
}
