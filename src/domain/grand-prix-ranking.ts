import points from '../master-data/grand-prix-daily-points.json' with {
	type: 'json',
};

type RankingInput = { id: string; point: number };
export function assignGrandPrixRanks<T extends RankingInput>(
	rankings: readonly T[],
): Array<T & { rank: number }> {
	const sorted = [...rankings].sort(
		(left, right) =>
			right.point - left.point || left.id.localeCompare(right.id),
	);
	let previousPoint: number | undefined;
	let previousRank = 0;
	return sorted.map((ranking, index) => {
		const rank =
			ranking.point === previousPoint && previousRank > 0
				? previousRank
				: index + 1;
		previousPoint = ranking.point;
		previousRank = rank;
		return { ...ranking, rank };
	});
}

export function grandPrixDailyScore(rank: number, total: number) {
	if (
		!Number.isSafeInteger(rank) ||
		rank < 1 ||
		rank > total ||
		!Number.isSafeInteger(total)
	)
		throw new Error('Invalid Grand Prix rank');
	const absolute = points.find(
		(p) => p.calculationType === 1 && rank >= p.minRank && rank <= p.maxRank,
	);
	const value = absolute ? rank : Math.ceil((rank * 10000) / total);
	const rule =
		absolute ??
		points.find(
			(p) =>
				p.calculationType === 2 && value >= p.minRank && value <= p.maxRank,
		);
	if (!rule) throw new Error('GrandPrixDailyPoints');
	return {
		score: rule.basePoint + (rule.maxRank - value) * rule.additionalPoint,
		rank: value,
		displayType: absolute ? 3 : 4,
	};
}
