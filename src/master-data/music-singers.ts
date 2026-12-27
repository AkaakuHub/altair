import musicSingers from './music-singers.json' with { type: 'json' };

const singers: Readonly<Record<number, number[]>> = musicSingers;

export function musicSingerIds(musicId: number) {
	const members = singers[musicId];
	if (!members) throw new Error(`Musics.SingerCharacterId: ${musicId}`);
	return members;
}
