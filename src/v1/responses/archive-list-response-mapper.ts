import type { ArchivePrizeMaster } from '../../state/archive-prize-definition.ts';
import { isRecord, type JsonObject } from '../../state/json-state-utils.ts';
import type {
	ArchiveListCharacterRequest,
	ArchiveListRequest,
} from './archive-list-request-parser.ts';

type ArchiveSource =
	| { time: 'start_time' }
	| {
			time: 'live_start_time';
			findPrizeMaster: (archiveId: string) => ArchivePrizeMaster | undefined;
	  };

export function applyArchiveListRequest<T extends JsonObject>(
	archiveList: T[],
	request: ArchiveListRequest,
	source: ArchiveSource,
): T[] {
	const sortedArchiveList = archiveList
		.filter((archive) => archiveMatchesRequest(archive, request, source))
		.sort((left, right) =>
			compareArchiveListEntry(left, right, request, source.time),
		);
	return sliceArchiveList(sortedArchiveList, request);
}

function archiveMatchesRequest(
	archive: JsonObject,
	request: ArchiveListRequest,
	source: ArchiveSource,
): boolean {
	if (
		request.liveType !== undefined &&
		readNumberField(archive, 'live_type') !== request.liveType
	) {
		return false;
	}
	if (
		request.hasWithliveExtra === 1 &&
		readBooleanField(archive, 'has_extra') !== true
	) {
		return false;
	}
	if (
		request.hasWithliveExtra === 2 &&
		readBooleanField(archive, 'has_extra') !== false
	) {
		return false;
	}
	if (
		request.hasWithliveExtra === 1 &&
		request.hasWithliveExtraAdmission === 1 &&
		readBooleanField(archive, 'has_extra_admission') !== true
	) {
		return false;
	}
	if (
		request.hasWithliveExtra === 1 &&
		request.hasWithliveExtraAdmission === 2 &&
		readBooleanField(archive, 'has_extra_admission') !== false
	) {
		return false;
	}
	return archiveMatchesCharacters(archive, request.characters, source);
}

function archiveMatchesCharacters(
	archive: JsonObject,
	characters: readonly ArchiveListCharacterRequest[],
	source: ArchiveSource,
): boolean {
	const requestedAppearances = characters.filter(
		(character) => character.appearance === 1 || character.appearance === 2,
	);
	if (requestedAppearances.length === 0) {
		return true;
	}
	const characterIds = new Set(readArchiveCharacterIds(archive, source));
	return requestedAppearances.every((character) => {
		const appears = characterIds.has(character.characterId);
		if (character.appearance === 1) {
			return appears;
		}
		return !appears;
	});
}

function readArchiveCharacterIds(
	archive: JsonObject,
	source: ArchiveSource,
): number[] {
	const characterList = archive.character_list;
	const visibleCharacterIds = Array.isArray(characterList)
		? characterList
				.map((entry) =>
					isRecord(entry) ? readSafeInteger(entry.character_id) : undefined,
				)
				.filter(
					(characterId): characterId is number => characterId !== undefined,
				)
		: [];
	if (source.time === 'start_time' || visibleCharacterIds.length > 0) {
		return visibleCharacterIds;
	}
	const archiveId = readArchiveId(archive);
	return source.findPrizeMaster(archiveId)?.characterIds ?? [];
}

function compareArchiveListEntry(
	left: JsonObject,
	right: JsonObject,
	request: ArchiveListRequest,
	time: ArchiveSource['time'],
): number {
	if (request.sort === 'star_count') {
		const starCountCompare = compareNumber(
			readNumberField(left, 'earned_star_count') ?? 0,
			readNumberField(right, 'earned_star_count') ?? 0,
			request.order,
		);
		if (starCountCompare !== 0) {
			return starCountCompare;
		}
		return compareNumber(
			readIsoTime(left, time),
			readIsoTime(right, time),
			'desc',
		);
	}
	return compareNumber(
		readIsoTime(left, time),
		readIsoTime(right, time),
		request.order,
	);
}

function sliceArchiveList<T extends JsonObject>(
	archiveList: T[],
	request: ArchiveListRequest,
): T[] {
	if (request.limit === undefined) {
		return archiveList.slice(request.offset);
	}
	return archiveList.slice(request.offset, request.offset + request.limit);
}

function readArchiveId(archive: JsonObject): string {
	const archiveId = archive.archives_id;
	return typeof archiveId === 'string' ? archiveId : '';
}

function readSafeInteger(value: unknown): number | undefined {
	return typeof value === 'number' && Number.isSafeInteger(value)
		? value
		: undefined;
}

function readNumberField(
	archive: JsonObject,
	field: string,
): number | undefined {
	return readSafeInteger(archive[field]);
}

function readBooleanField(
	archive: JsonObject,
	field: string,
): boolean | undefined {
	const value = archive[field];
	return typeof value === 'boolean' ? value : undefined;
}

function readIsoTime(archive: JsonObject, field: string): number {
	const value = archive[field];
	if (typeof value !== 'string') {
		return 0;
	}
	const time = Date.parse(value);
	return Number.isFinite(time) ? time : 0;
}

function compareNumber(left: number, right: number, order: string | undefined) {
	const compare = left === right ? 0 : left < right ? -1 : 1;
	return order === 'asc' ? compare : -compare;
}
