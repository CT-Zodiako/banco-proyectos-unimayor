// Reloading the page (F5, the browser's reload button) goes back to the home page instead of staying on the current
// route. Opening a link, typing an address or using back/forward keeps its route: only a navigation of type «reload»
// is redirected. Called once before the app renders, so the router starts on «/».
export function isReload(win = window) {
    const entry = win.performance?.getEntriesByType?.('navigation')?.[0];
    if (entry) return entry.type === 'reload';
    return win.performance?.navigation?.type === 1; // old browsers
}

export function goHomeOnReload(win = window) {
    const { pathname, search, hash } = win.location;
    if (!isReload(win) || (pathname === '/' && !search && !hash)) return false;
    win.history.replaceState(null, '', '/');
    return true;
}
