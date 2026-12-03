export const INSTITUTIONAL_DOMAIN = 'unimayor.edu.co';

/** True only for name@unimayor.edu.co (any case): no subdomains, no lookalikes, exactly one «@». The Firestore rules repeat this check. */
export function isInstitutionalEmail(email) {
    if (typeof email !== 'string') return false;
    const parts = email.split('@');
    return parts.length === 2 && parts[0].length > 0 && parts[0] === parts[0].trim() && parts[1].toLowerCase() === INSTITUTIONAL_DOMAIN;
}
