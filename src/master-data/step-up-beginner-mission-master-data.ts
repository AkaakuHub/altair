import type { Database } from 'bun:sqlite';
import type { StepUpBeginnerMissionMaster } from '../state/step-up-beginner-mission-master.ts';

type StepUpBeginnerMissionRow = {
	id: number;
	sort_order: number;
};

export function getStepUpBeginnerMissionsFromDatabase(
	database: Database,
): StepUpBeginnerMissionMaster[] {
	return database
		.query<StepUpBeginnerMissionRow, []>(
			[
				'SELECT id, sort_order',
				'FROM master_missions',
				'WHERE mission_type = 94',
				'ORDER BY sort_order, id',
			].join(' '),
		)
		.all()
		.map((row) => ({
			missionId: row.id,
		}));
}

import type { MissionRewardRow } from './mission-group-master-query.ts';
import { createMissionReward } from './mission-master-row-mappers.ts';

export function stepUpRewards(
	database: Database,
	missionId: number,
	now: string,
) {
	return database
		.query<MissionRewardRow, [number, string, string]>(
			`SELECT r.missions_id,r.reward_category,r.reward_type,r.items_id,r.reward_num
 FROM master_mission_rewards r JOIN master_missions m ON m.id=r.missions_id
 WHERE m.mission_type=94 AND m.id=? AND datetime(m.start_time)<=datetime(?) AND datetime(m.end_time)>datetime(?)
 ORDER BY r.id`,
		)
		.all(missionId, now, now)
		.map(createMissionReward);
}
