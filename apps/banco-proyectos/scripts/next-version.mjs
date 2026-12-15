// The next version of the app (odd/tasks/version-e-iconos.md, S2 and S7), from git alone: the latest vX.Y.Z tag and the Conventional
// Commits since it. No tag yet → exactly 1.0.0. Otherwise a breaking change (`type!:` or a `BREAKING CHANGE:` footer) → major,
// feat → minor, fix or perf → patch, anything else (the weekly bot's chore(data), docs, ci, test, merge commits…) → no release.
// Dependency-free: deploy.yml runs it before `npm ci`.
//
// CLI (from inside the repository, with full history and tags):
//   node scripts/next-version.mjs [--notes-file PATH]
// prints `version=X.Y.Z` and `release=true|false` (deploy.yml appends them to $GITHUB_OUTPUT); with nothing to release, `version`
// is the latest tag's. With a release and --notes-file, writes the release notes (Markdown) to PATH.
import { execFileSync } from 'node:child_process';
import { realpathSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

export const FIRST_VERSION = '1.0.0';

const TAG = /^v(\d+)\.(\d+)\.(\d+)$/;
const HEADER = /^([a-z]+)(\([^()\r\n]*\))?(!)?: \S/i;
const BREAKING_FOOTER = /^BREAKING[ -]CHANGE: /m;
const BUMPS = { feat: 'minor', fix: 'patch', perf: 'patch' };
const RANK = { patch: 1, minor: 2, major: 3 };

const parseTag = (tag) => {
    const match = TAG.exec(tag);
    return match ? match.slice(1, 4).map(Number) : null;
};

/** The highest vX.Y.Z of a list of tag names (other tags are ignored), or null. */
export function latestVersionTag(tags) {
    const descending = (a, b) => {
        const [x, y] = [parseTag(a), parseTag(b)];
        return y[0] - x[0] || y[1] - x[1] || y[2] - x[2];
    };
    return tags.filter((tag) => TAG.test(tag)).sort(descending)[0] ?? null;
}

/** 'major' | 'minor' | 'patch' | null for one commit ({ subject, body }). */
export function bumpOf({ subject, body = '' }) {
    const header = HEADER.exec(subject);
    if (header?.[3] || BREAKING_FOOTER.test(body)) return 'major';
    return (header && BUMPS[header[1].toLowerCase()]) || null;
}

/** { version, release, current } for the latest vX.Y.Z tag (or null) and the commits since it. */
export function nextVersion(latestTag, commits) {
    if (!latestTag) return { version: FIRST_VERSION, release: true, current: null };
    const [major, minor, patch] = parseTag(latestTag);
    const current = `${major}.${minor}.${patch}`;
    const bump = commits.map(bumpOf).reduce((top, b) => ((RANK[b] ?? 0) > (RANK[top] ?? 0) ? b : top), null);
    const version = {
        major: `${major + 1}.0.0`,
        minor: `${major}.${minor + 1}.0`,
        patch: `${major}.${minor}.${patch + 1}`,
    }[bump] ?? current;
    return { version, release: bump !== null, current };
}

/** Markdown notes: the breaking changes, features and fixes (with perf) of the commits, with their short SHAs; '' when none. */
export function releaseNotes(commits) {
    const groups = [['Cambios incompatibles', []], ['Novedades', []], ['Correcciones', []]];
    const index = { major: 0, minor: 1, patch: 2 };
    for (const commit of commits) {
        const bump = bumpOf(commit);
        if (bump) groups[index[bump]][1].push(`- ${commit.subject} (${commit.sha.slice(0, 7)})`);
    }
    return groups.filter(([, items]) => items.length > 0).map(([title, items]) => `## ${title}\n\n${items.join('\n')}\n`).join('\n');
}

function gitCommits(range) {
    const out = execFileSync('git', ['log', '--format=%H%x1f%s%x1f%b%x1e', range], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    return out.split('\x1e').map((record) => record.replace(/^\n/, '')).filter(Boolean).map((record) => {
        const [sha, subject, body] = record.split('\x1f');
        return { sha, subject, body };
    });
}

function main(args) {
    const notesAt = args.indexOf('--notes-file');
    if (notesAt >= 0 && !args[notesAt + 1]) {
        console.error('next-version: usage: node scripts/next-version.mjs [--notes-file PATH]');
        return 2;
    }
    const git = (...gitArgs) => execFileSync('git', gitArgs, { encoding: 'utf8' }).trim();
    if (git('rev-parse', '--is-shallow-repository') === 'true') {
        console.error('next-version: this is a shallow clone, so its tags and history are incomplete; check out with fetch-depth: 0.');
        return 1;
    }
    const latestTag = latestVersionTag(git('tag', '--merged', 'HEAD', '--list', 'v*').split('\n').filter(Boolean));
    // Every commit since the tag, merge commits' second parents included, so a PR merged with a merge commit counts its commits.
    const commits = gitCommits(latestTag ? `${latestTag}..HEAD` : 'HEAD');
    const { version, release, current } = nextVersion(latestTag, commits);
    process.stdout.write(`version=${version}\nrelease=${release}\n`);
    console.error(release
        ? `next-version: ${current ? `v${current}` : 'no tag yet'} → v${version} (${commits.length} commits since ${latestTag ?? 'the start'})`
        : `next-version: nothing to release since ${latestTag}; the version stays ${version}`);
    if (release && notesAt >= 0) writeFileSync(args[notesAt + 1], releaseNotes(commits));
    return 0;
}

// Node resolves symlinks in import.meta.url, so compare with the real path of the script it was started with.
if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) process.exitCode = main(process.argv.slice(2));
