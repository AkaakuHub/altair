import { lstatSync, readFileSync, unlinkSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { z } from 'zod';

const group = z.object({
	source: z.string(),
	members: z.array(z.object({ playerId: z.string() })),
});
const replay = z.object({
	playerId: z.string(),
	expires: z.int(),
	musicId: z.int(),
	difficulty: z.int(),
	magnification: z.int(),
	result: z.object({
		score: z.int().nonnegative(),
		technical_score: z.int().nonnegative(),
		notes_result_list: z
			.array(z.object({ judgement_result: z.int() }))
			.nonempty(),
	}),
});
function read(path: string) {
	const stat = lstatSync(path, { throwIfNoEntry: false });
	if (
		!stat?.isFile() ||
		stat.uid !== process.getuid?.() ||
		(stat.mode & 0o077) !== 0
	)
		return;
	try {
		return JSON.parse(readFileSync(path, 'utf8')) as unknown;
	} catch {
		return;
	}
}
export function takeComparisonRhythmReplay(
	stateDbPath: string,
	playerId: string,
	session: {
		musicId: number;
		difficulty: number;
		consumeStaminaMagnification?: number;
	},
	noteCount: number,
) {
	const dir = join(dirname(stateDbPath), 'config');
	const path = join(dir, 'comparison-rhythm-replay.json');
	const data = read(path);
	if (!data) return;
	const entry = replay.safeParse(data).data;
	if (
		!entry ||
		entry.playerId !== playerId ||
		entry.expires <= Date.now() ||
		entry.musicId !== session.musicId ||
		entry.difficulty !== session.difficulty ||
		entry.magnification !== session.consumeStaminaMagnification ||
		entry.result.notes_result_list.length !== noteCount
	)
		return;
	const accounts = group.safeParse(
		read(join(dir, 'comparison-accounts.json')),
	).data;
	if (
		!accounts ||
		accounts.source === playerId ||
		!accounts.members.some((m) => m.playerId === playerId)
	)
		return;
	unlinkSync(path);
	return entry.result;
}
