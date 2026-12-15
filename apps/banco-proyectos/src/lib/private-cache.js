// Everything the app keeps in memory that came from the private banks registers a reset here; signing out clears all of it,
// so a shared computer never keeps projects after the session ends.
const resets = new Set();
export const registerPrivateCache = (reset) => { resets.add(reset); return () => resets.delete(reset); };
export const clearPrivateCaches = () => { resets.forEach((reset) => reset()); };
