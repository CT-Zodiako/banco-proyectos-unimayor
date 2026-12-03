import { OAuth2Client } from 'google-auth-library';

/**
 * True only for a verified Google account of the institutional domain: the `hd` (hosted domain) claim AND the email
 * must both match exactly. `hd` alone is not enough and neither is the email suffix: both are required.
 */
export function isInstitutionalIdentity(claims, domain) {
    if (!claims || typeof claims !== 'object') return false;
    const { email, email_verified: verified, hd } = claims;
    if (verified !== true || typeof email !== 'string' || typeof hd !== 'string') return false;
    if (hd.toLowerCase() !== domain.toLowerCase()) return false;
    const parts = email.split('@');
    return parts.length === 2 && parts[0].length > 0 && parts[0] === parts[0].trim() && parts[1].toLowerCase() === domain.toLowerCase();
}

/** Verifies a Google ID token (signature, expiry, audience) and returns its claims; throws when invalid. */
export function createGoogleVerifier(clientId) {
    const client = new OAuth2Client(clientId);
    return async (idToken) => {
        const ticket = await client.verifyIdToken({ idToken, audience: clientId });
        return ticket.getPayload();
    };
}
