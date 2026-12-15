import { createHash } from 'node:crypto';
import { Hono, type MiddlewareHandler } from 'hono';
import { createRemoteJWKSet, type JWTVerifyGetKey, jwtVerify } from 'jose';

type Role = 'member' | 'owner';
type Identity = { Variables: { subject: string } };

export function controlAccess(
	env: NodeJS.ProcessEnv = process.env,
	resolveKey?: JWTVerifyGetKey,
) {
	const {
		CONTROL_TEAM: team,
		CONTROL_ORIGIN: origin,
		CONTROL_MEMBER_AUD: member,
		CONTROL_OWNER_AUD: owner,
	} = env;
	const issuer = `https://${team}.cloudflareaccess.com`;
	const enabled =
		team &&
		/^[a-z0-9-]+$/.test(team) &&
		origin &&
		/^https:\/\/[a-z0-9.-]+$/.test(origin) &&
		member &&
		owner &&
		member !== owner;
	const keys = enabled
		? (resolveKey ??
			createRemoteJWKSet(new URL('/cdn-cgi/access/certs', issuer)))
		: null;
	function guard(role: Role): MiddlewareHandler<Identity> {
		return async (c, next) => {
			c.header('Cache-Control', 'private, no-store');
			c.header('X-Frame-Options', 'SAMEORIGIN');
			if (!keys || !origin || !member || !owner) return c.body(null, 503);
			const requestOrigin = c.req.header('Origin');
			if (
				new URL(c.req.url).host !== new URL(origin).host ||
				((requestOrigin ||
					!['GET', 'HEAD'].includes(c.req.method) ||
					c.req.header('Upgrade')) &&
					requestOrigin !== origin)
			)
				return c.body(null, 403);
			const token = c.req.header('Cf-Access-Jwt-Assertion');
			if (!token) return c.body(null, 401);
			const audience = role === 'owner' ? owner : member;
			try {
				const { payload } = await jwtVerify(token, keys, {
					issuer,
					audience,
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
				c.set(
					'subject',
					createHash('sha256')
						.update(JSON.stringify([issuer, payload.sub]))
						.digest('hex'),
				);
			} catch {
				return c.body(null, 403);
			}
			await next();
		};
	}
	return guard;
}

export function protectAdmin(app: Hono, access = controlAccess()) {
	const guard = access('owner');
	const secured = new Hono<Identity>();
	secured.use('/control/api/*', access('member'));
	secured.use('/admin/*', guard);
	secured.use('/control/server/*', guard);
	return secured.route('/', app);
}
