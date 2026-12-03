const SCRIPT_SRC = 'https://accounts.google.com/gsi/client';
let loading = null;

/** Loads Google Identity Services once and resolves with `google.accounts.id`. */
export function loadGoogleIdentity() {
    if (window.google?.accounts?.id) return Promise.resolve(window.google.accounts.id);
    if (!loading) {
        loading = new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = SCRIPT_SRC;
            script.async = true;
            script.onload = () => (window.google?.accounts?.id ? resolve(window.google.accounts.id) : reject(new Error('Google Identity unavailable')));
            script.onerror = () => { loading = null; reject(new Error('Google Identity could not be loaded')); };
            document.head.appendChild(script);
        });
    }
    return loading;
}
