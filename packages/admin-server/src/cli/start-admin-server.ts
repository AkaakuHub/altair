import { serve } from 'bun';
import { createStandaloneAdminApplication } from '../composition/create-standalone-admin-application.ts';
import {
	loadStandaloneAdminConfiguration,
	type StandaloneAdminConfiguration,
} from '../configuration/standalone-admin-config.ts';
import { controlAccess, protectAdmin } from '../control/access.ts';

export function startStandaloneAdminServer(
	configuration: StandaloneAdminConfiguration,
	access = controlAccess(),
) {
	const app = createStandaloneAdminApplication(configuration);
	return serve({
		hostname: configuration.server.host,
		port: configuration.server.port,
		idleTimeout: 255,
		fetch: protectAdmin(app, access).fetch,
	});
}

if (import.meta.main) {
	const server = startStandaloneAdminServer(loadStandaloneAdminConfiguration());
	console.log(`altair listening on ${server.url}`);
}
