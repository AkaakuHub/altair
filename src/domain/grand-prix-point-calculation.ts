import { grandPrixStageRule } from '../master-data/grand-prix-stage-rules.ts';
export type GrandPrixPointBonusTargetType = 1 | 3 | 4 | 5;

export type GrandPrixPointBonusInput = Readonly<{
	targetType: GrandPrixPointBonusTargetType;
	bonusValue: number;
}>;

export type GrandPrixPointCalculation = Readonly<{
	basePoint: number;
	dailyPoint: number;
	limitBreakBonusCount: number;
	limitBreakFactorFixed4: number;
	multiplicativeBonuses: readonly GrandPrixPointBonusInput[];
}>;

export const grandPrixPointCalculationContract = {
	fixedScale: 10_000,
	scoreDivisor: 1_000,
	limitBreakTargetType: 1,
	multiplicativeTargetTypes: [3, 4, 5],
	baseRounding: 'floor-before-bonuses',
	resultRounding: 'ceil-after-all-bonuses',
} as const;

export function calculateGrandPrixPoint(
	score: number | bigint,
	bonuses: readonly GrandPrixPointBonusInput[],
): GrandPrixPointCalculation {
	if (typeof score === 'bigint') {
		if (score < 0n || score > 9_223_372_036_854_775_807n)
			throw new Error('Grand Prix score must be a nonnegative Int64');
	} else requireNonnegativeSafeInteger(score, 'score');
	const basePoint =
		BigInt(score) / BigInt(grandPrixPointCalculationContract.scoreDivisor);
	let limitBreakFactorFixed4 = grandPrixPointCalculationContract.fixedScale;
	const multiplicativeBonuses: GrandPrixPointBonusInput[] = [];
	for (const bonus of bonuses) {
		requirePositiveSafeInteger(bonus.bonusValue, 'bonusValue');
		if (bonus.targetType === 1) {
			limitBreakFactorFixed4 +=
				bonus.bonusValue - grandPrixPointCalculationContract.fixedScale;
		} else if (isMultiplicativeTargetType(bonus.targetType)) {
			multiplicativeBonuses.push(bonus);
		} else {
			throw new Error(
				`Unsupported Grand Prix point bonus type: ${String(bonus.targetType)}`,
			);
		}
	}
	if (!Number.isSafeInteger(limitBreakFactorFixed4)) {
		throw new Error('Limit-break aggregate factor must be a safe integer');
	}
	if (limitBreakFactorFixed4 <= 0) {
		throw new Error('Limit-break aggregate factor must be positive');
	}
	let numerator = basePoint * BigInt(limitBreakFactorFixed4);
	let denominator = BigInt(grandPrixPointCalculationContract.fixedScale);
	for (const bonus of multiplicativeBonuses) {
		numerator *= BigInt(bonus.bonusValue);
		denominator *= BigInt(grandPrixPointCalculationContract.fixedScale);
	}
	const dailyPoint = dividePositiveCeiling(numerator, denominator);
	if (dailyPoint > BigInt(Number.MAX_SAFE_INTEGER)) {
		throw new Error('Grand Prix point exceeds the safe integer range');
	}
	return {
		basePoint: Number(basePoint),
		dailyPoint: Number(dailyPoint),
		limitBreakBonusCount: bonuses.length - multiplicativeBonuses.length,
		limitBreakFactorFixed4,
		multiplicativeBonuses,
	};
}

function isMultiplicativeTargetType(value: number): value is 3 | 4 | 5 {
	return value === 3 || value === 4 || value === 5;
}

function dividePositiveCeiling(numerator: bigint, denominator: bigint): bigint {
	return (numerator + denominator - 1n) / denominator;
}

function requireNonnegativeSafeInteger(value: number, field: string): void {
	if (!Number.isSafeInteger(value) || value < 0) {
		throw new Error(`${field} must be a nonnegative safe integer`);
	}
}

function requirePositiveSafeInteger(value: number, field: string): void {
	if (!Number.isSafeInteger(value) || value <= 0) {
		throw new Error(`${field} must be a positive safe integer`);
	}
}

const singerFactors = new Map([
	[1, 30000],
	[2, 23300],
	[3, 19000],
	[4, 16100],
	[6, 12300],
	[8, 10000],
	[9, 9100],
	[11, 7700],
]);

export function grandPrixPlayBonus(attempt: number) {
	requirePositiveSafeInteger(attempt, 'attempt');
	return attempt <= 3 ? 10000 : Math.max(5000, 9500 - (attempt - 4) * 300);
}

export function grandPrixStageBonuses(input: {
	rank: number;
	stars: number;
	singers: number;
	attempt: number;
	startTime: string;
	unlimited: boolean;
}) {
	const rankBonus = grandPrixStageRule(input.rank).scoreBonuses[input.stars];
	if (rankBonus === undefined) throw new Error('Invalid clear status');
	const bonuses = [
		{
			target_type: 3,
			target_detail: input.rank,
			target_num: input.stars,
			bonus_value: rankBonus,
		},
	];
	if (input.startTime >= '2025-08-01') {
		const factor = singerFactors.get(input.singers);
		if (!factor) throw new Error(`Unsupported singer count: ${input.singers}`);
		bonuses.push({
			target_type: 4,
			target_detail: 0,
			target_num: input.singers,
			bonus_value: factor,
		});
	}
	if (input.unlimited)
		bonuses.push({
			target_type: 5,
			target_detail: 0,
			target_num: input.attempt,
			bonus_value: grandPrixPlayBonus(input.attempt),
		});
	return bonuses;
}
