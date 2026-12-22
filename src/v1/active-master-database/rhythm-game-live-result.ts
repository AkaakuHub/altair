import type { MissionConditions } from '../../master-data/rhythm-game-mission-conditions.ts';
import type { JsonRecord } from './types.ts';

export type RhythmGameScoreBefore = {
	highScore: number;
	highScoreAchievementStatus: number;
	musicMasteryExperience: number;
	clearCount: number;
	totalScoreAccumulated: number;
	difficultyScores: JsonRecord[];
};

export type RhythmGameTotals = {
	clearCount: number;
	scoreAccumulated: number;
	highScoreTotal: number;
};

export type RhythmGameFinishCalculation = {
	highScoreAfter: number;
	highScoreStatusAfter: number;
	maxComboBefore: number;
	maxComboAfter: number;
	comboStatusBefore: number;
	comboStatusAfter: number;
	technicalScoreBefore: number;
	technicalScoreAfter: number;
	musicMasteryExperienceAfter: number;
	difficultyScores: JsonRecord[];
	totalsAfter: RhythmGameTotals;
};

export function calculateRhythmGameFinish(input: {
	conditions: MissionConditions;
	scoreBefore: RhythmGameScoreBefore;
	totalsBefore: RhythmGameTotals;
	difficulty: number;
	score: number;
	technicalScore: number;
	totalNoteCount: number;
	judgementResults: number[];
	earnedMusicMasteryExperience: number;
}): RhythmGameFinishCalculation {
	const difficultyScores = input.scoreBefore.difficultyScores.map((score) => ({
		...score,
	}));
	let difficultyEntry = difficultyScores.find(
		(value) => numericValue(value.difficulty) === input.difficulty,
	);
	if (!difficultyEntry) {
		difficultyEntry = {
			difficulty: input.difficulty,
			best_combo: 0,
			combo_achievement_status: 0,
			clear_lamp: 0,
			technical_score: 0,
		};
		difficultyScores.push(difficultyEntry);
	}
	const maxComboBefore = numericValue(difficultyEntry.best_combo);
	const comboStatusBefore = numericValue(
		difficultyEntry.combo_achievement_status,
	);
	const technicalScoreBefore = numericValue(difficultyEntry.technical_score);
	const highScoreAfter = Math.max(input.scoreBefore.highScore, input.score);
	const combo = calculateMaxCombo(input.judgementResults);
	const maxComboAfter = Math.max(maxComboBefore, combo);
	const technicalScoreAfter = Math.max(
		technicalScoreBefore,
		input.technicalScore,
	);
	const highScoreStatusAfter = Math.max(
		input.scoreBefore.highScoreAchievementStatus,
		input.conditions.score.filter((value) => highScoreAfter >= value).length,
	);
	const comboStatusAfter = Math.max(
		comboStatusBefore,
		input.conditions.comboPercent.filter(
			(percent) =>
				maxComboAfter > 0 &&
				input.totalNoteCount > 0 &&
				maxComboAfter >=
					Math.trunc(Math.fround((input.totalNoteCount * percent) / 100)),
		).length,
	);
	difficultyEntry.best_combo = maxComboAfter;
	difficultyEntry.combo_achievement_status = comboStatusAfter;
	// APK 5.1.0 ScoreResolver.GetComboFlags / MusicScoreClearLamp
	const full =
		input.totalNoteCount > 0 &&
		input.judgementResults.length === input.totalNoteCount &&
		combo === input.totalNoteCount;
	const lamp = full
		? input.judgementResults.every((value) => value === 4 || value === 5)
			? 3
			: 2
		: 1;
	difficultyEntry.clear_lamp = Math.max(
		numericValue(difficultyEntry.clear_lamp),
		lamp,
	);
	difficultyEntry.technical_score = technicalScoreAfter;
	return {
		highScoreAfter,
		highScoreStatusAfter,
		maxComboBefore,
		maxComboAfter,
		comboStatusBefore,
		comboStatusAfter,
		technicalScoreBefore,
		technicalScoreAfter,
		musicMasteryExperienceAfter:
			input.scoreBefore.musicMasteryExperience +
			input.earnedMusicMasteryExperience,
		difficultyScores,
		totalsAfter: {
			clearCount: input.totalsBefore.clearCount + 1,
			scoreAccumulated: input.totalsBefore.scoreAccumulated + input.score,
			highScoreTotal:
				input.totalsBefore.highScoreTotal -
				input.scoreBefore.highScore +
				highScoreAfter,
		},
	};
}

function numericValue(value: unknown): number {
	return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function calculateMaxCombo(judgementResults: number[]): number {
	let currentCombo = 0;
	let bestCombo = 0;
	for (const judgementResult of judgementResults) {
		if (judgementResult >= 2) {
			currentCombo += 1;
			bestCombo = Math.max(bestCombo, currentCombo);
		} else {
			currentCombo = 0;
		}
	}
	return bestCombo;
}
