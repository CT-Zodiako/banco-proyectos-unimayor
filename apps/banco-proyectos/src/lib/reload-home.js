// Reloading the page (F5, the browser's reload button) goes back to the home page instead of staying on the current
// route and at the top of the page. Opening a link, typing an address or using back/forward keeps its route: only a navigation of type «reload»
// is handled. Called once before the app renders, so the router starts on «/».
export function isReload(win = window) {
    const entry = win.performance?.getEntriesByType?.('navigation')?.[0];
    if (entry) return entry.type === 'reload';
    return win.performance?.navigation?.type === 1; // old browsers
}

export function goHomeOnReload(win = window) {
    if (!isReload(win)) return false;
    // The browser would restore the scroll position of the page before the reload: turn that off while the page loads
    // (and put it back afterwards, so back/forward keep their usual behavior), and start at the top.
    const history = win.history;
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
        win.addEventListener?.('load', () => { win.setTimeout?.(() => { history.scrollRestoration = 'auto'; }, 0); }, { once: true });
    }
    win.scrollTo?.(0, 0);
    const { pathname, search, hash } = win.location;
    if (pathname === '/' && !search && !hash) return true;
    history.replaceState(null, '', '/');
    return true;
}
