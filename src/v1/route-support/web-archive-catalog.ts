import type { Context } from 'hono';
import { resolveOfficialAssetUrl } from '../../asset-url-rewrite.ts';
import { getRequestUser } from './route-state.ts';
import type { StateRouteContext } from './state-route-context.ts';

export function webArchiveCatalog(
	c: Context,
	context: StateRouteContext,
	id?: string,
) {
	const user = getRequestUser(c, context);
	if (user instanceof Response) return user;
	const { database } = context.resolveRequestMasterRelease(c, user);
	c.header('Cache-Control', 'private, no-store');
	type Row = Record<string, string | number | null>;
	const rows =
		id === undefined
			? database
					.query<
						Row,
						[]
					>(`SELECT list.archives_id, list.name, list.live_type, list.live_start_time,
 list.thumbnail_image_url, list.external_link, json_extract(list.response_json, '$.external_fix_link') AS external_fix_link,
 list.is_publish_video_url, list.video_url, detail.archive_url 
 FROM archive_list AS list LEFT JOIN archive_detail AS detail ON detail.archives_id = list.archives_id
 ORDER BY list.live_start_time DESC, list.archives_id`)
					.all()
			: database
					.query<
						Row,
						[string]
					>(`SELECT list.archives_id, list.name, list.live_type, list.live_start_time,
 list.thumbnail_image_url, list.external_link, json_extract(list.response_json, '$.external_fix_link') AS external_fix_link,
 list.is_publish_video_url, list.video_url, detail.archive_url ,list.description, list.total_playing_time_second,
 detail.live_location_id, detail.is_horizontal, detail.characters, detail.costume_ids, detail.timeline_ids,
 detail.selectable_camera_types, detail.current_camera_type, detail.ticket_rank
 FROM archive_list AS list LEFT JOIN archive_detail AS detail ON detail.archives_id = list.archives_id
 WHERE list.archives_id = ?`)
					.all(id);
	if (id !== undefined && rows.length === 0) return c.notFound();
	for (const row of rows) {
		for (const key of [
			'archive_url',
			'external_link',
			'external_fix_link',
			'video_url',
		]) {
			const url = row[key];
			if (key === 'video_url' && row.is_publish_video_url !== 1) row[key] = '';
			else if (typeof url === 'string' && url)
				row[key] = resolveOfficialAssetUrl(url);
		}
	}
	const characters =
		id === undefined
			? []
			: database
					.query<{ id: number; name: string }, []>(
						`SELECT id, name_last || name_first AS name FROM master_characters`,
					)
					.all();
	return c.json({ rows, characters });
}
