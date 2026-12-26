import type { Database } from 'bun:sqlite';
import type { UserLiveState } from '../../state/user-live-state.ts';
import { gradeQuestAccess } from './grade-quest-list-response.ts';
import { getGradeQuestAddSkillIds } from './grade-quest-master.ts';
import {
	createGradeQuestStateBody,
	initializeGradeQuest,
	openGradeQuestSquares,
	projectGradeQuest,
} from './grade-quest-projection.ts';
import {
	parseGradeQuestActionRequest,
	parseGradeQuestAddSkillRequest,
	parseGradeQuestStartRequest,
} from './grade-quest-session-requests.ts';

export function setGradeQuestStart(
	database: Database,
	masterReleaseId: string,
	body: unknown,
	userLive: UserLiveState,
) {
	const seriesId = parseGradeQuestStartRequest(body);
	const current = userLive.currentGradeQuest;
	if (
		current &&
		(current.seriesId !== seriesId ||
			current.masterReleaseId !== masterReleaseId)
	)
		return undefined;
	if (
		seriesId === 0 ||
		!gradeQuestAccess(database, userLive).some(
			(row) => row.seriesId === seriesId && !row.locked,
		)
	) {
		return undefined;
	}
	const state = current ?? initializeGradeQuest(database, seriesId);
	if (!state) return undefined;
	const gradeQuest = projectGradeQuest(database, state);
	if (gradeQuest === undefined) {
		return undefined;
	}
	const response = createGradeQuestStateBody(database, gradeQuest, userLive);
	if (!current) {
		state.masterReleaseId = masterReleaseId;
		userLive.currentGradeQuest = state;
	}
	return {
		body: response,
		statusCode: 200,
	};
}

export function setGradeQuestAction(
	database: Database,
	body: unknown,
	userLive: UserLiveState,
) {
	const gradeQuest = projectGradeQuest(database, userLive.currentGradeQuest);
	if (gradeQuest === undefined) {
		return undefined;
	}
	const squareId = parseGradeQuestActionRequest(body);
	const square = gradeQuest.squares.find(
		(value) => value.squareId === squareId,
	);
	if (
		!square ||
		square.status !== 1 ||
		square.squareType === 3 ||
		square.squareType === 7 ||
		square.actionPointCost > gradeQuest.state.actionPoint
	)
		return undefined;
	const { squareType, targetId } = square;
	const offered =
		squareType === 4 ? getGradeQuestAddSkillIds(database, targetId) : null;
	if (offered?.length) gradeQuest.state.pendingSkillIds = offered;
	else delete gradeQuest.state.pendingSkillIds;
	square.status = 2;
	gradeQuest.state.currentSquareId = squareId;
	gradeQuest.state.actionPoint -= square.actionPointCost;
	openGradeQuestSquares(gradeQuest);
	return {
		body: {
			action_point: gradeQuest.state.actionPoint,
			square_type: squareType,
			add_skill_id_list: offered,
		},
		statusCode: 200,
	};
}

export function setGradeQuestAddSkill(
	database: Database,
	body: unknown,
	userLive: UserLiveState,
) {
	const gradeQuest = projectGradeQuest(database, userLive.currentGradeQuest);
	if (gradeQuest === undefined) {
		return undefined;
	}
	const request = parseGradeQuestAddSkillRequest(body);
	const square = gradeQuest.squares.find(
		(value) => value.squareId === request.gradeQuestSquareId,
	);
	if (
		!square ||
		square.status !== 2 ||
		square.squareId !== gradeQuest.state.currentSquareId
	)
		return undefined;
	if (request.gradeAddSkillsId !== 0) {
		if (
			square.squareType !== 4 ||
			!gradeQuest.state.pendingSkillIds?.includes(request.gradeAddSkillsId)
		)
			return undefined;
		gradeQuest.state.activeAddSkillIds.push(request.gradeAddSkillsId);
	}
	delete gradeQuest.state.pendingSkillIds;
	return {
		body: { action_point: gradeQuest.state.actionPoint },
		statusCode: 200,
	};
}
