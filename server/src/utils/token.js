import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export const signAccessToken = (payload) =>
  jwt.sign(payload, env.accessSecret, { expiresIn: env.accessExpires });

export const signRefreshToken = (payload) =>
  jwt.sign(payload, env.refreshSecret, { expiresIn: env.refreshExpires });

export const verifyAccessToken = (token) => jwt.verify(token, env.accessSecret);

export const verifyRefreshToken = (token) => jwt.verify(token, env.refreshSecret);

/*
 * The refresh cookie always crosses a site boundary.
 *
 * In production the admin is at admin.nickelbros.com and this API is at
 * nickel-bros-api.onrender.com — different registrable domains, so the
 * cookie has to be SameSite=None. In development it is the same story
 * for a different reason: the admin moved to admin.localhost:3000, and
 * a browser reads `admin.localhost` and `localhost` as two sites, so a
 * Lax cookie is simply never sent and every refresh fails.
 *
 * SameSite=None requires Secure, which normally rules out plain http —
 * but browsers treat localhost and anything under .localhost as a
 * trustworthy origin, so a Secure cookie is accepted there. That is why
 * development has to stay on localhost rather than a LAN address.
 */
export const refreshCookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'none',
  path: '/',
  maxAge: 30 * 24 * 60 * 60 * 1000,
};
