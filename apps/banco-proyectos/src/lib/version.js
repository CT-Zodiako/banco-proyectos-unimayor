// The version of this build (odd/tasks/version-e-iconos.md, S3): deploy.yml computes it with scripts/next-version.mjs and passes it
// to the build as APP_VERSION (vite.config.js defines import.meta.env.APP_VERSION). A build without a release version (local, dev,
// tests) is «dev» and has no Release page.
const RELEASES = 'https://github.com/CT-Zodiako/banco-proyectos-unimayor/releases/tag/';
const raw = import.meta.env.APP_VERSION ?? '';

/** «v1.0.0» and the GitHub Release of that version, or «dev» with no url. */
export const APP_VERSION = /^\d+\.\d+\.\d+$/.test(raw) ? { label: `v${raw}`, url: `${RELEASES}v${raw}` } : { label: 'dev', url: null };
