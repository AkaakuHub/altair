import { Hono, type MiddlewareHandler } from 'hono';
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';

export function controlAccess(
	env: NodeJS.ProcessEnv = process.env,
	resolveKey?: JWTVerifyGetKey,
) {
	const {
		CONTROL_TEAM: team,
		CONTROL_ORIGIN: origin,
		CONTROL_OWNER_AUD: owner,
	} = env;
	const issuer = `https://${team}.cloudflareaccess.com`;
	const host =
		origin && /^https:\/\/[a-z0-9.-]+$/.test(origin)
			? new URL(origin).host
			: null;
	const enabled = team && /^[a-z0-9-]+$/.test(team) && host && owner;
	const keys = enabled
		? (resolveKey ??
			createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer)))
		: null;
	const sameOrigin: MiddlewareHandler = async (c, next) => {
		c.header('Cache-Control', 'private, no-store');
		c.header('X-Frame-Options', 'SAMEORIGIN');
		if (!host) return c.body(null, 503);
		const requestOrigin = c.req.header('Origin');
		if (
			new URL(c.req.url).host !== host ||
			((requestOrigin ||
				!['GET', 'HEAD'].includes(c.req.method) ||
				c.req.header('Upgrade')) &&
				requestOrigin !== origin)
		)
			return c.body(null, 403);
		await next();
	};
	const admin: MiddlewareHandler = async (c, next) => {
		if (!keys || !owner) return c.body(null, 503);
		const token = c.req.header('Cf-Access-Jwt-Assertion');
		if (!token) return c.body(null, 401);

		try {
			const { payload } = await jwtVerify(token, keys, {
				issuer,
				audience: owner,
				algorithms: ['RS256'],
				requiredClaims: ['exp', 'iat', 'sub', 'email'],
			});
			if (
				payload.type !== 'app' ||
				!payload.sub ||
				typeof payload.email !== 'string' ||
				!payload.email ||
				typeof payload.iat !== 'number' ||
				payload.iat > Date.now() / 1000 + 30 ||
				(Array.isArray(payload.aud) && payload.aud.length !== 1)
			)
				return c.body(null, 403);
		} catch {
			return c.body(null, 403);
		}
		await next();
	};
	return { admin, sameOrigin };
}

export function protectAdmin(app: Hono, access = controlAccess()) {
	const secured = new Hono();
	secured.use('/control/api/*', access.sameOrigin);
	secured.use('/admin/*', access.sameOrigin, access.admin);
	secured.use('/control/server/*', access.sameOrigin, access.admin);
	return secured.route('/', app);
}
