import { createHmac, timingSafeEqual } from 'node:crypto';

// A session is `base64url(payload).base64url(hmac)`; the payload carries its own expiry (`exp`, ms since epoch).
const mac = (body, secret) => createHmac('sha256', secret).update(body).digest();

export function signSession(payload, secret, { now = Date.now(), ttlSeconds }) {
    const body = Buffer.from(JSON.stringify({ ...payload, exp: now + ttlSeconds * 1000 })).toString('base64url');
    return `${body}.${mac(body, secret).toString('base64url')}`;
}

/** Returns the payload (without `exp`) of a valid, unexpired token, otherwise null. Never throws. */
export function verifySession(token, secret, { now = Date.now() } = {}) {
    if (typeof token !== 'string') return null;
    const parts = token.split('.');
    if (parts.length !== 2) return null;
    const [body, sig] = parts;
    const given = Buffer.from(sig, 'base64url');
    const expected = mac(body, secret);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
    try {
        const { exp, ...payload } = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
        return typeof exp === 'number' && exp > now ? payload : null;
    } catch {
        return null;
    }
}
