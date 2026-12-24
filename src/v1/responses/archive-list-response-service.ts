import type { Database } from 'bun:sqlite';
import type { ArchiveGiftPointState } from '../../state/archive-gift-state.ts';
import { readArchiveListCatalog } from './archive-list-master-query.ts';
import { projectArchiveGiftProgress } from './archive-list-master-release-projection.ts';
import { parseArchiveListRequest } from './archive-list-request-parser.ts';
import { applyArchiveListRequest } from './archive-list-response-mapper.ts';

export function createArchiveListResponse(
	database: Database,
	archiveGiftPoints: readonly ArchiveGiftPointState[],
	playerId: string,
	request: unknown = {},
) {
	const catalog = readArchiveListCatalog(database);
	const options = parseArchiveListRequest(request);
	const select = (rows: typeof catalog.archives) =>
		applyArchiveListRequest(rows, options, {
			time: 'live_start_time',
			findPrizeMaster: catalog.findPrizeMaster,
		});
	const progress = (rows: typeof catalog.archives) =>
		projectArchiveGiftProgress(
			database,
			rows,
			archiveGiftPoints,
			playerId,
			catalog.findPrizeMaster,
		);
	const needsProgress =
		options.sort === 'star_count' ||
		(options.hasWithliveExtra === 1 &&
			(options.hasWithliveExtraAdmission === 1 ||
				options.hasWithliveExtraAdmission === 2));
	return {
		archive_list: needsProgress
			? select(progress(catalog.archives))
			: progress(select(catalog.archives)),
		filterable_characters: catalog.filterableCharacters,
		sortable_fields: catalog.sortableFields,
	};
}
