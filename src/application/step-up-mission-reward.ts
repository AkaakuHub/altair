import type {
	RegisteredUserState,
	ServerState,
} from '../server-state-schema.ts';
import type { MissionRewardState } from '../state/mission-types.ts';
import {
	applyUserReward,
	canApplyUserRewards,
	type RewardMasterData,
} from '../state/reward-state.ts';
import type { UserStatusAccess } from '../state/user-status-port.ts';
import { appendRewardClaims } from './reward-claim-service.ts';

export function prepareStepUpReward(
	state: ServerState,
	user: RegisteredUserState,
	missionId: number,
	rewards: readonly MissionRewardState[],
	master: RewardMasterData,
	status: UserStatusAccess,
	now: string,
) {
	const { playerId } = user;
	const source = state.userStepUpBeginnerMissions.find(
		(row) => row.playerId === playerId,
	);
	if (!source || !rewards.length || rewards.some((r) => r.rewardType !== 2))
		return;
	const mission = structuredClone(source);
	const target = mission.stepUpMissionList.find((row) => !row.isReceived);
	if (!target?.isAchieved || target.missionId !== missionId) return;
	const grant = rewards.map(({ itemId, itemType, rewardNum }) => ({
		itemId,
		itemType,
		amount: rewardNum,
	}));
	if (!canApplyUserRewards(state, user, grant, master)) return;
	const rewardClaims = state.rewardClaims.slice();
	const accepted = appendRewardClaims({ rewardClaims }, [
		{
			playerId,
			claimKind: 'step-up-beginner-mission',
			stableClaimId: String(missionId),
			periodKey: 'lifetime',
			sourceMasterReleaseId: master.sourceMasterReleaseId,
			definitionMasterReleaseId: master.sourceMasterReleaseId,
			grantedAt: now,
		},
	]);
	if (!accepted.length) return;
	function copyPlayer<T extends { playerId: string }>(rows: T[]) {
		return rows.map((row) =>
			row.playerId === playerId ? structuredClone(row) : row,
		);
	}
	const changes = {
		rewardClaims,
		userStepUpBeginnerMissions: state.userStepUpBeginnerMissions.map((row) =>
			row === source ? mission : row,
		),
		userInventories: copyPlayer(state.userInventories),
		userStatuses: copyPlayer(state.userStatuses),
		userCards: copyPlayer(state.userCards),
	};
	const candidate = { ...state, ...changes };
	for (const reward of grant)
		applyUserReward(
			candidate,
			user,
			reward,
			master,
			status,
			'step_up_beginner_mission',
		);
	target.isReceived = true;
	return changes;
}
