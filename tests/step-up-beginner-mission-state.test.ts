import { describe, expect, test } from 'bun:test';
import { ensureUserStepUpBeginnerMissionState } from '../src/state/step-up-beginner-mission-state.ts';

describe('step-up beginner mission state', () => {
	test('reports whether player-scoped state was created', () => {
		const state = { userStepUpBeginnerMissions: [] };

		const first = ensureUserStepUpBeginnerMissionState(state, 'player-a', []);
		const second = ensureUserStepUpBeginnerMissionState(state, 'player-a', []);

		expect(first.created).toBe(true);
		expect(second.created).toBe(false);
		expect(second.value).toBe(first.value);
		expect(state.userStepUpBeginnerMissions).toHaveLength(1);
	});
});

import { syncStepUpRhythmProgress } from '../src/state/step-up-rhythm-progress.ts';

test('クリア済みの難易度、曲別クリア回数と最高スコアを再集計しても進捗を重複させない', () => {
	const masters = [
		{ missionId: 1, conditionType: 902, conditionDetail: 1, target: 1 },
		{ missionId: 2, conditionType: 902, conditionDetail: 21, target: 1 },
		{ missionId: 3, conditionType: 901, conditionDetail: 0, target: 5 },
		{ missionId: 4, conditionType: 911, conditionDetail: 0, target: 1500000 },
		{ missionId: 5, conditionType: 31, conditionDetail: 0, target: 30 },
	];
	const { value } = ensureUserStepUpBeginnerMissionState(
		{ userStepUpBeginnerMissions: [] },
		'a',
		masters,
	);
	const scores = [
		{
			clearCount: 2,
			highScore: 1200000,
			difficultyScores: [
				{ difficulty: 1, clear_lamp: 0 },
				{ difficulty: 3, clear_lamp: 1 },
			],
		},
	];
	syncStepUpRhythmProgress(value, masters, scores);
	syncStepUpRhythmProgress(value, masters, scores);
	expect(value.stepUpMissionList.map((m) => m.achievedNum)).toEqual([
		0, 1, 2, 1200000, 0,
	]);
	scores.push({
		clearCount: 3,
		highScore: 1500000,
		difficultyScores: [{ difficulty: 1, clear_lamp: 1 }],
	});
	syncStepUpRhythmProgress(value, masters, scores);
	expect(value.stepUpMissionList.map((m) => m.isAchieved)).toEqual([
		true,
		true,
		true,
		true,
		false,
	]);
});
