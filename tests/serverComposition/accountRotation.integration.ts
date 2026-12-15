import { expect, test } from 'bun:test';
import { createApp } from '../../src/server.ts';
import { serverStateSchema } from '../../src/server-state-schema.ts';
import { createSqliteServerStateStore } from '../../src/sqlite-server-state-store.ts';
import { config, registerNewUser } from '../test-app.ts';

test('保存済みの連携情報を再読込すると各プレイヤーの最後のパスワードだけが残る', async () => {
	const stateStore = createSqliteServerStateStore(':memory:');
	try {
		const start = () =>
			createApp({ ...config, stateStore, requestLogEnabled: false });
		const app = start();
		const a = await registerNewUser(app);
		const b = await registerNewUser(app);
		const state = serverStateSchema.parse(stateStore.read());
		const entry = (playerId: string, idToken: string) => ({
			playerId,
			idToken,
			platformType: 1,
			provider: 1,
		});
		const current = [entry(a.player_id, 'latest'), entry(b.player_id, 'other')];
		state.accountLinks = [entry(a.player_id, 'old'), ...current.toReversed()];
		stateStore.write(state);
		start();
		expect(serverStateSchema.parse(stateStore.read()).accountLinks).toEqual(
			current,
		);
	} finally {
		stateStore.close();
	}
});
