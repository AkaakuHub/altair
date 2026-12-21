import { Hono } from 'hono';
import { prepareStepUpReward } from '../../../application/step-up-mission-reward.ts';
import { stepUpRewards } from '../../../master-data/step-up-beginner-mission-master-data.ts';
import { readJson } from '../../http/read-json.ts';
import type {
	StepUpBeginnerMissionSetRewardRequest,
	StepUpBeginnerMissionSetRewardResponse,
} from '../../response-types/app-content-response-types.ts';
import { apkDumpTypedEndpoint } from '../../route-support/endpoint-source.ts';
import { getNumberField } from '../../route-support/request-fields.ts';
import { createRewardMasterData } from '../../route-support/reward-master-data.ts';
import {
	getRequestUser,
	persistRouteState,
} from '../../route-support/route-state.ts';
import type { StateRouteContext } from '../../route-support/state-route-context.ts';

export function createStepUpMissionRoutes(ctx: StateRouteContext) {
	const app = new Hono();
	apkDumpTypedEndpoint<
		StepUpBeginnerMissionSetRewardRequest,
		StepUpBeginnerMissionSetRewardResponse
	>({ requiresSession: true });
	app.post('/v1/step_up_beginner_mission/set_reward', async (c) => {
		const missionId = getNumberField(await readJson(c.req.raw), 'mission_id');
		const user = getRequestUser(c, ctx);
		if (user instanceof Response) return user;
		if (
			missionId === undefined ||
			!Number.isSafeInteger(missionId) ||
			missionId <= 0
		)
			return ctx.respondError(c, 'stepUpBeginnerMissionInvalid');
		const master = ctx.resolveRequestMasterRelease(c, user);
		const now = ctx.date.currentDate().toISOString();
		const rewards = stepUpRewards(master.database, missionId, now);
		const changes = prepareStepUpReward(
			ctx.state,
			user,
			missionId,
			rewards,
			createRewardMasterData(master, ctx),
			ctx.resolveUserStatus(c, user),
			now,
		);
		if (!changes) return ctx.respondError(c, 'stepUpBeginnerMissionInvalid');
		persistRouteState({
			config: ctx.config,
			state: { ...ctx.state, ...changes },
		});
		Object.assign(ctx.state, changes);
		return c.json({
			received_reward_list: rewards.map((r) => ({
				reward_type: r.itemType,
				reward_item_id: r.itemId,
				reward_num: r.rewardNum,
			})),
		} satisfies StepUpBeginnerMissionSetRewardResponse);
	});
	return app;
}
