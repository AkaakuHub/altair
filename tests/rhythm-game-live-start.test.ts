import { expect, test } from 'bun:test';
import { setRhythmGameStart } from '../src/v1/active-master-database/rhythm-game-live-responses.ts';

test('a retry cannot replace the current session when play points are insufficient', () => {
	const live = { currentRhythmGame: null };
	const body = { music_id: 105102, consume_stamina_magnification: 5 };
	expect(setRhythmGameStart(body, live, 'release', 50)?.statusCode).toBe(200);
	const started = live.currentRhythmGame;
	expect(started).not.toBeNull();
	expect(setRhythmGameStart(body, live, 'release', 45)).toBeNull();
	expect(live.currentRhythmGame).toBe(started);
});

test('zero-cost play remains available without play points', () => {
	const live = { currentRhythmGame: null };
	const body = { music_id: 105102, consume_stamina_magnification: 0 };
	expect(setRhythmGameStart(body, live, 'release', 0)?.statusCode).toBe(200);
});
