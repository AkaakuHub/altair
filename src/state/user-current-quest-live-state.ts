import { isJsonObject, isRecord, type JsonObject } from './json-state-utils.ts';

export type UserCurrentQuestLiveState = {
	masterReleaseId?: string;
	questLiveId: string;
	questLiveType: number;
	stageId: number;
	musicId: number;
	isChallengeMode: boolean;
	isRehearsal?: boolean;
	deckData: JsonObject;
	characterBonus: JsonObject;
	startTime: string;
	score: number;
	score2?: string;
	playReport: string;
	grandPrixResultClaimed?: true;
	gradeResultPending?: true;
	gradeAddSkillIds?: number[];
};

export function isQuestScoreText(score: number, text: unknown): text is string {
	return (
		typeof text === 'string' &&
		/^(0|[1-9]\d{0,18})$/.test(text) &&
		BigInt(text) <= 9_223_372_036_854_775_807n &&
		Number(text) === score
	);
}

export function isUserCurrentQuestLiveState(
	value: unknown,
): value is UserCurrentQuestLiveState {
	if (!isRecord(value)) return false;
	return (
		(value.masterReleaseId === undefined ||
			typeof value.masterReleaseId === 'string') &&
		typeof value.questLiveId === 'string' &&
		typeof value.questLiveType === 'number' &&
		typeof value.stageId === 'number' &&
		typeof value.musicId === 'number' &&
		typeof value.isChallengeMode === 'boolean' &&
		(value.isRehearsal === undefined ||
			typeof value.isRehearsal === 'boolean') &&
		isJsonObject(value.deckData) &&
		isJsonObject(value.characterBonus) &&
		typeof value.startTime === 'string' &&
		typeof value.score === 'number' &&
		(value.score2 === undefined ||
			isQuestScoreText(value.score, value.score2)) &&
		typeof value.playReport === 'string' &&
		(value.gradeAddSkillIds === undefined ||
			(value.questLiveType === 4 &&
				Array.isArray(value.gradeAddSkillIds) &&
				value.gradeAddSkillIds.every(
					(id) => Number.isSafeInteger(id) && id > 0,
				))) &&
		(value.grandPrixResultClaimed === undefined ||
			(value.questLiveType === 6 && value.grandPrixResultClaimed === true)) &&
		(value.gradeResultPending === undefined ||
			value.gradeResultPending === true)
	);
}
