import type { StepUpBeginnerMissionMaster } from './step-up-beginner-mission-master.ts';
import type { UserStepUpBeginnerMissionState } from './step-up-beginner-mission-state.ts';
import type { UserRhythmMusicScoreState } from './user-rhythm-game-types.ts';

export function syncStepUpRhythmProgress(
	state: UserStepUpBeginnerMissionState,
	masters: readonly StepUpBeginnerMissionMaster[],
	scores: readonly Pick<
		UserRhythmMusicScoreState,
		'clearCount' | 'highScore' | 'difficultyScores'
	>[],
) {
	let clears = 0;
	let best = 0;
	const difficulties = new Set<number>();
	for (const score of scores) {
		clears += score.clearCount;
		best = Math.max(best, score.highScore);
		for (const entry of score.difficultyScores) {
			if (
				typeof entry.clear_lamp === 'number' &&
				entry.clear_lamp > 0 &&
				typeof entry.difficulty === 'number'
			)
				difficulties.add(entry.difficulty);
		}
	}
	for (const progress of state.stepUpMissionList) {
		if (progress.isReceived || progress.isAchieved) continue;
		const mission = masters.find((m) => m.missionId === progress.missionId);
		if (!mission) continue;
		let value: number;
		switch (mission.conditionType) {
			case 901:
				value = clears;
				break;
			case 902:
				if (mission.conditionDetail === 1) value = Number(difficulties.has(1));
				else if (mission.conditionDetail === 21)
					value = Number([2, 3, 4].some((level) => difficulties.has(level)));
				else continue;
				break;
			case 911:
				value = best;
				break;
			default:
				continue;
		}
		progress.achievedNum = Math.max(
			progress.achievedNum,
			Math.min(mission.target, value),
		);
		progress.isAchieved = progress.achievedNum >= mission.target;
	}
}

export function recordStepUpAutoDeck(
	state: UserStepUpBeginnerMissionState,
	masters: readonly StepUpBeginnerMissionMaster[],
) {
	for (const mission of masters) {
		if (mission.conditionType !== 113) continue;
		const progress = state.stepUpMissionList.find(
			(row) => row.missionId === mission.missionId,
		);
		if (!progress || progress.isAchieved || progress.isReceived) continue;
		progress.achievedNum = Math.min(progress.achievedNum + 1, mission.target);
		progress.isAchieved = progress.achievedNum >= mission.target;
	}
}
