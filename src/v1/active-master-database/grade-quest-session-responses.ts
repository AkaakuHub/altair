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
	if (
		seriesId === 0 ||
		!gradeQuestAccess(database, userLive).some(
			(row) => row.seriesId === seriesId && !row.locked,
		)
	) {
		return undefined;
	}
	let gradeQuest = projectGradeQuest(database, userLive.currentGradeQuest);
	if (gradeQuest?.state.seriesId !== seriesId) {
		const initialized = initializeGradeQuest(database, seriesId);
		if (initialized === undefined) return undefined;
		initialized.masterReleaseId = masterReleaseId;
		userLive.currentGradeQuest = initialized;
		gradeQuest = projectGradeQuest(database, initialized);
	}
	if (gradeQuest === undefined) {
		return undefined;
	}
	return {
		body: createGradeQuestStateBody(database, gradeQuest, userLive),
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
