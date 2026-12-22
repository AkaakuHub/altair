import { describe, expect, test } from 'bun:test';
import { calculateRhythmGameFinish } from '../src/v1/active-master-database/rhythm-game-live-result.ts';

const conditions = {
	score: [500000, 1500000, 5000000, 10000000],
	comboPercent: [20, 40, 60, 100],
};

describe('rhythm game live result', () => {
	test('keeps prior records immutable and calculates broken combos', () => {
		const difficultyScores = [
			{
				difficulty: 2,
				best_combo: 25,
				combo_achievement_status: 0,
				clear_lamp: 0,
				technical_score: 100,
			},
		];
		const result = calculateRhythmGameFinish({
			conditions,
			scoreBefore: {
				highScore: 400000,
				highScoreAchievementStatus: 0,
				musicMasteryExperience: 10,
				clearCount: 2,
				totalScoreAccumulated: 700000,
				difficultyScores,
			},
			totalsBefore: {
				clearCount: 4,
				scoreAccumulated: 900000,
				highScoreTotal: 600000,
			},
			difficulty: 2,
			score: 500000,
			technicalScore: 90,
			totalNoteCount: 29,
			judgementResults: [2, 2, 1, ...Array.from({ length: 26 }, () => 2)],
			earnedMusicMasteryExperience: 7,
		});

		expect(result).toMatchObject({
			highScoreAfter: 500000,
			highScoreStatusAfter: 1,
			maxComboBefore: 25,
			maxComboAfter: 26,
			comboStatusAfter: 3,
			technicalScoreAfter: 100,
			musicMasteryExperienceAfter: 17,
			totalsAfter: {
				clearCount: 5,
				scoreAccumulated: 1400000,
				highScoreTotal: 700000,
			},
		});
		expect(difficultyScores[0]).toEqual({
			difficulty: 2,
			best_combo: 25,
			combo_achievement_status: 0,
			clear_lamp: 0,
			technical_score: 100,
		});
	});

	test('creates a difficulty result when it has not been played', () => {
		const result = calculateRhythmGameFinish({
			conditions,
			scoreBefore: {
				highScore: 0,
				highScoreAchievementStatus: 0,
				musicMasteryExperience: 0,
				clearCount: 0,
				totalScoreAccumulated: 0,
				difficultyScores: [],
			},
			totalsBefore: { clearCount: 0, scoreAccumulated: 0, highScoreTotal: 0 },
			difficulty: 4,
			score: 0,
			technicalScore: 12,
			totalNoteCount: 3,
			judgementResults: [],
			earnedMusicMasteryExperience: 0,
		});

		expect(result.difficultyScores).toEqual([
			{
				difficulty: 4,
				best_combo: 0,
				combo_achievement_status: 0,
				clear_lamp: 1,
				technical_score: 12,
			},
		]);
	});
});

test.each([
	{ previous: 0, notes: [4, 5, 4], expected: 3 },
	{ previous: 1, notes: [4, 2, 3], expected: 2 },
	{ previous: 3, notes: [0, 1, 0], expected: 3 },
	{ previous: 0, notes: [5, 5], expected: 1 },
	{ previous: 0, notes: [4, 1, 4], expected: 1 },
])(
	'clear lamp $previous with $notes gives $expected',
	({ previous, notes, expected }) => {
		const result = calculateRhythmGameFinish({
			conditions,
			scoreBefore: {
				highScore: 0,
				highScoreAchievementStatus: 0,
				musicMasteryExperience: 0,
				clearCount: 0,
				totalScoreAccumulated: 0,
				difficultyScores: [
					{
						difficulty: 2,
						clear_lamp: previous,
						best_combo: 0,
						combo_achievement_status: 0,
						technical_score: 0,
					},
				],
			},
			totalsBefore: { clearCount: 0, scoreAccumulated: 0, highScoreTotal: 0 },
			difficulty: 2,
			score: 0,
			technicalScore: 0,
			totalNoteCount: 3,
			judgementResults: [...notes],
			earnedMusicMasteryExperience: 0,
		});
		expect(result.difficultyScores[0]?.clear_lamp).toBe(expected);
	},
);

test.each([
	{ score: 3000000, combo: 118, rank: 2, status: 0 },
	{ score: 5000000, combo: 119, rank: 3, status: 1 },
	{ score: 10000000, combo: 599, rank: 4, status: 4 },
])(
	'mission thresholds for $score points and $combo notes',
	({ score, combo, rank, status }) => {
		const result = calculateRhythmGameFinish({
			conditions,
			scoreBefore: {
				highScore: 0,
				highScoreAchievementStatus: 0,
				musicMasteryExperience: 0,
				clearCount: 0,
				totalScoreAccumulated: 0,
				difficultyScores: [],
			},
			totalsBefore: { clearCount: 0, scoreAccumulated: 0, highScoreTotal: 0 },
			difficulty: 3,
			score,
			technicalScore: 0,
			totalNoteCount: 599,
			judgementResults: Array.from({ length: 599 }, (_, i) =>
				i < combo ? 4 : 0,
			),
			earnedMusicMasteryExperience: 0,
		});
		expect([result.highScoreStatusAfter, result.comboStatusAfter]).toEqual([
			rank,
			status,
		]);
	},
);
