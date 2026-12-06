// Reloading the page (F5, the browser's reload button) keeps the current route (and its query and hash) but starts at the top of
// the page. Opening a link, typing an address or using back/forward keeps its usual behavior: only a navigation of type «reload»
// is handled. Called once before the app renders.
export function isReload(win = window) {
    const entry = win.performance?.getEntriesByType?.('navigation')?.[0];
    if (entry) return entry.type === 'reload';
    return win.performance?.navigation?.type === 1; // old browsers
}

export function topOnReload(win = window) {
    if (!isReload(win)) return false;
    // The browser would restore the scroll position of the page before the reload: turn that off while the page loads
    // (and put it back afterwards, so back/forward keep their usual behavior), and start at the top. The route stays as it is.
    const history = win.history;
    if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual';
        win.addEventListener?.('load', () => { win.setTimeout?.(() => { history.scrollRestoration = 'auto'; }, 0); }, { once: true });
    }
    win.scrollTo?.(0, 0);
    return true;
}
