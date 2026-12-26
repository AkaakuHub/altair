import { Hono } from 'hono';
import { takeComparisonRhythmReplay } from '../../../application/comparison-rhythm-replay.ts';
import { projectCompatibleMusicProgresses } from '../../../application/music-progress-projection.ts';
import { runRewardClaimMutation } from '../../../application/reward-claim-service.ts';
import { getMusicIdentityFingerprints } from '../../../master-data/entity-identity-fingerprints.ts';
import {
	calculateRhythmGameMusicMasteryExperience,
	createRhythmGameDropRewards,
	getActiveRhythmGameCampaignTypes,
	getRhythmGameStaminaCost,
} from '../../../master-data/rhythm-game-rewards.ts';
import {
	calculateCurrentUserStamina,
	consumeUserStamina,
} from '../../../state/user-status-stamina.ts';
import {
	setRhythmGameFinish,
	setRhythmGameStart,
} from '../../active-master-database/rhythm-game-live-responses.ts';
import { readJson } from '../../http/read-json.ts';
import type {
	RhythmGameFinishRequest,
	RhythmGameFinishResponse,
	RhythmGameStartRequest,
	RhythmGameStartResponse,
} from '../../response-types/rhythm-game-live-response-types.ts';
import { typedEndpoint } from '../../route-support/endpoint-source.ts';
import { resolveMasterReleaseBoundSessionDatabase } from '../../route-support/master-release-bound-session.ts';
import { isJsonRecord } from '../../route-support/request-fields.ts';
import { ensureRouteUserLiveState } from '../../route-support/request-user-state.ts';
import { grantRhythmGameRewards } from '../../route-support/rhythm-game-rewards.ts';
import {
	getRequestUser,
	persistRouteState,
} from '../../route-support/route-state.ts';
import type { StateRouteContext } from '../../route-support/state-route-context.ts';
export function createRhythmGameLiveRoutes(
	routeContext: StateRouteContext,
): Hono {
	const app = new Hono();
	const { defaultHeaders, respondStored, state } = routeContext;
	typedEndpoint<RhythmGameStartRequest, RhythmGameStartResponse>({
		requiresSession: true,
	});
	app.post('/v1/rhythm_game_live/set_start', async (c) => {
		const user = getRequestUser(c, routeContext, 'stored');
		if (user instanceof Response) {
			return user;
		}
		const userLive = ensureRouteUserLiveState(
			routeContext,
			user.playerId,
		).value;
		const masterRelease = routeContext.resolveRequestMasterRelease(c, user);
		const body = await readJson(c.req.raw);
		const status = routeContext
			.resolveUserStatus(c, user)
			.ensure(state, user.playerId).value;
		const response = setRhythmGameStart(
			body,
			userLive,
			masterRelease.masterReleaseId,
			calculateCurrentUserStamina(status, routeContext.date.currentDate())
				.staminaNow,
		);
		if (!response)
			return routeContext.respondError(c, 'rhythmGamePlayPointInsufficient');
		persistRouteState(routeContext);
		return respondStored(c, defaultHeaders, response);
	});
	typedEndpoint<RhythmGameFinishRequest, RhythmGameFinishResponse>({
		requiresSession: true,
	});
	app.post('/v1/rhythm_game_live/set_finish', async (c) => {
		const user = getRequestUser(c, routeContext, 'stored');
		if (user instanceof Response) {
			return user;
		}
		const userLive = ensureRouteUserLiveState(
			routeContext,
			user.playerId,
		).value;
		const currentRhythmGame = userLive.currentRhythmGame;
		const body = await readJson(c.req.raw);
		if (
			!isJsonRecord(body) ||
			userLive.currentRhythmGame !== currentRhythmGame ||
			currentRhythmGame === null ||
			currentRhythmGame.consumeStaminaMagnification === undefined
		) {
			return routeContext.respondError(c, 'rhythmGameNotStarted');
		}
		const consumeStaminaMagnification =
			currentRhythmGame.consumeStaminaMagnification;
		const now = routeContext.date.currentDate().toISOString();
		const database = resolveMasterReleaseBoundSessionDatabase(
			c,
			routeContext,
			currentRhythmGame,
		);
		if (database instanceof Response) {
			return database;
		}
		const sourceMasterReleaseId = currentRhythmGame.masterReleaseId;
		if (sourceMasterReleaseId === undefined) {
			return routeContext.respondError(c, 'sessionMasterReleaseUnavailable');
		}
		const dropRewards = createRhythmGameDropRewards({
			database,
			musicId: currentRhythmGame.musicId,
			difficulty: currentRhythmGame.difficulty,
			magnification: consumeStaminaMagnification,
			now,
			random: Math.random,
		}).map((reward) => ({
			reward_type: reward.rewardType,
			reward_item_id: reward.rewardItemId,
			reward_num: reward.rewardNum,
		}));
		const insufficientStamina = Symbol('insufficientStamina');
		const invalidFinish = Symbol('invalidFinish');
		let response: ReturnType<typeof setRhythmGameFinish>;
		try {
			response = runRewardClaimMutation(state, () => {
				const consumed = consumeUserStamina(
					routeContext.resolveUserStatus(c, user).ensure(state, user.playerId)
						.value,
					getRhythmGameStaminaCost(consumeStaminaMagnification),
					routeContext.date.currentDate(),
				);
				if (!consumed) throw insufficientStamina;
				const recorded = Array.isArray(body.notes_result_list)
					? takeComparisonRhythmReplay(
							routeContext.config.stateDbPath,
							user.playerId,
							currentRhythmGame,
							body.notes_result_list.length,
						)
					: undefined;
				const finishResponse = setRhythmGameFinish(
					database,
					sourceMasterReleaseId,
					recorded ?? body,
					userLive,
					routeContext.date.nextGameDateBoundaryIsoDateTime(),
					dropRewards,
					calculateRhythmGameMusicMasteryExperience({
						database,
						musicId: currentRhythmGame.musicId,
						difficulty: currentRhythmGame.difficulty,
						magnification: consumeStaminaMagnification,
						now,
					}),
					getActiveRhythmGameCampaignTypes(database, now),
				);
				if (!finishResponse) throw invalidFinish;
				routeContext.resolveMissionProgress(c, user).apply({
					type: 'rhythmGameClear',
					playerId: user.playerId,
					userLive: {
						...userLive,
						rhythmMusicScores: projectCompatibleMusicProgresses(
							userLive.rhythmMusicScores,
							getMusicIdentityFingerprints(database),
						),
					},
				});
				grantRhythmGameRewards(
					c,
					routeContext,
					user,
					database,
					sourceMasterReleaseId,
					[
						...dropRewards,
						...finishResponse.body.music_score_mission_result.reward_list,
					],
					'rhythm_game_live_set_finish',
				);
				return finishResponse;
			});
		} catch (error) {
			if (error === insufficientStamina) {
				return routeContext.respondError(c, 'rhythmGamePlayPointInsufficient');
			}
			if (error === invalidFinish) {
				return routeContext.respondError(c, 'rhythmGameNotStarted');
			}
			throw error;
		}
		persistRouteState(routeContext);
		return respondStored(c, defaultHeaders, response);
	});

	return app;
}
