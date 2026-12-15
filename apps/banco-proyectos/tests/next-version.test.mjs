// T1 of odd/tasks/version-e-iconos.md (S2, S7): the next version from the latest vX.Y.Z tag and the Conventional Commits
// since it. The rules are tested on the pure functions; the CLI (what deploy.yml runs) against a throwaway git repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, symlinkSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { bumpOf, latestVersionTag, nextVersion, releaseNotes } from '../scripts/next-version.mjs';

let n = 0;
const c = (subject, body = '') => ({ sha: `${String(++n).padStart(7, '0')}${'f'.repeat(33)}`, subject, body });

test('S2: the first release (no tag yet) is exactly 1.0.0, whatever the commits', () => {
    assert.deepEqual(nextVersion(null, [c('feat: a'), c('fix: b')]), { version: '1.0.0', release: true, current: null });
    assert.deepEqual(nextVersion(null, [c('chore(data): refresh journals and events 2026-12-14')]), { version: '1.0.0', release: true, current: null });
    assert.deepEqual(nextVersion(null, []), { version: '1.0.0', release: true, current: null });
});

test('S2: the preview the user chose, step by step', () => {
    // v1.0.0 → arranque / feat(ui): iconos oficiales → v1.1.0 / fix(auth): … → v1.1.1 / chore(data): refresh … → (sin cambio)
    assert.equal(nextVersion(null, [c('feat: version 1.0.0')]).version, '1.0.0');
    assert.deepEqual(nextVersion('v1.0.0', [c('feat(ui): iconos oficiales')]), { version: '1.1.0', release: true, current: '1.0.0' });
    assert.deepEqual(nextVersion('v1.1.0', [c('fix(auth): …')]), { version: '1.1.1', release: true, current: '1.1.0' });
    assert.deepEqual(nextVersion('v1.1.1', [c('chore(data): refresh journals and events 2026-12-14')]), { version: '1.1.1', release: false, current: '1.1.1' });
});

test('S2: feat → minor, fix and perf → patch, and the lower parts restart at 0', () => {
    assert.equal(nextVersion('v1.2.3', [c('feat: x')]).version, '1.3.0');
    assert.equal(nextVersion('v1.2.3', [c('fix: x')]).version, '1.2.4');
    assert.equal(nextVersion('v1.2.3', [c('perf(catalog): x')]).version, '1.2.4');
});

test('S2: a breaking change (type! or a BREAKING CHANGE footer) → major', () => {
    assert.deepEqual(nextVersion('v1.1.1', [c('feat!: drop the old URLs')]), { version: '2.0.0', release: true, current: '1.1.1' });
    assert.equal(nextVersion('v1.1.1', [c('refactor(api)!: rename')]).version, '2.0.0');
    assert.equal(nextVersion('v1.1.1', [c('fix: y', 'Details.\n\nBREAKING CHANGE: the old links stop working')]).version, '2.0.0');
    assert.equal(nextVersion('v1.1.1', [c('feat: y', 'BREAKING-CHANGE: z')]).version, '2.0.0');
});

test('S2: the bot data commits and every other type do not bump', () => {
    const none = ['chore(data): refresh journals and events 2026-12-14', 'docs: x', 'ci(firebase): x', 'test: x', 'chore: x', 'refactor: x',
        'build: x', 'style: x', 'Merge pull request #1: move to Firebase', "Merge remote-tracking branch 'origin/master' into ci/x",
        'featuring something', 'fix typo', 'Revert "feat: x"'];
    for (const subject of none) assert.equal(bumpOf(c(subject)), null, subject);
    assert.deepEqual(nextVersion('v1.1.1', none.map((subject) => c(subject))), { version: '1.1.1', release: false, current: '1.1.1' });
});

test('S2: mixed commits take the highest bump', () => {
    assert.equal(nextVersion('v1.1.1', [c('fix: a'), c('chore(data): b'), c('feat: c'), c('fix: d')]).version, '1.2.0');
    assert.equal(nextVersion('v1.1.1', [c('fix: a'), c('feat!: b'), c('feat: c')]).version, '2.0.0');
    assert.equal(nextVersion('v1.1.1', [c('docs: a'), c('perf: b')]).version, '1.1.2');
});

test('S2 probes: odd subjects and footers', () => {
    const cases = [['feat(x)!: a', 'major'], ['fix!: a', 'major'], ['Feat: a', 'minor'], ['FIX(auth): a', 'patch'],
        ['revert: feat: a', null], ['feat:no space', null], ['feat : a', null], ['feat(a)(b): x', null]];
    for (const [s, want] of cases) assert.equal(bumpOf({ subject: s }), want, s);
    assert.equal(bumpOf({ subject: 'docs: x', body: '  BREAKING CHANGE: y' }), null);
    assert.equal(bumpOf({ subject: 'Merge pull request #2 from o/t', body: 'x\n\nBREAKING CHANGE: y' }), 'major');
    assert.equal(latestVersionTag(['v1.9.0', 'v1.10.0', 'V3.0.0']), 'v1.10.0');
});

test('the latest tag is the highest vX.Y.Z; other tags are ignored', () => {
    assert.equal(latestVersionTag([]), null);
    assert.equal(latestVersionTag(['v1.9.0', 'v1.10.0', 'v1.2.3']), 'v1.10.0');
    assert.equal(latestVersionTag(['v2.0.0', 'v10.0.0', 'v9.9.9']), 'v10.0.0');
    assert.equal(latestVersionTag(['v1.0.0', 'v2.0.0-rc.1', 'release-3', 'v3', 'x1.0.0']), 'v1.0.0');
});

test('release notes: breaking changes, features and fixes with their short SHAs; nothing else', () => {
    const commits = [c('feat(ui): iconos oficiales'), c('chore(data): refresh'), c('fix(auth): sesión'), c('feat!: nuevo esquema'),
        c('perf: catálogo más rápido'), c('docs: readme'), c('Merge pull request #2: x')];
    const short = (i) => commits[i].sha.slice(0, 7);
    assert.equal(releaseNotes(commits), [
        '## Cambios incompatibles', '', `- feat!: nuevo esquema (${short(3)})`, '',
        '## Novedades', '', `- feat(ui): iconos oficiales (${short(0)})`, '',
        '## Correcciones', '', `- fix(auth): sesión (${short(2)})`, `- perf: catálogo más rápido (${short(4)})`, '',
    ].join('\n'));
    assert.equal(releaseNotes([c('chore(data): refresh')]), '');
});

// The CLI against a throwaway repository: tags, a PR merged with a merge commit (its commits are not on the first-parent
// line), and the outputs deploy.yml appends to $GITHUB_OUTPUT.
const CLI = fileURLToPath(new URL('../scripts/next-version.mjs', import.meta.url));
const ID = ['-c', 'user.name=Dev', '-c', 'user.email=dev@example.com'];

function withRepo(build) {
    const dir = mkdtempSync(join(tmpdir(), 'next-version-'));
    try {
        const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
        git('init', '-q', '-b', 'master');
        const commit = (message) => { git(...ID, 'commit', '-q', '--allow-empty', '-m', message); return git('rev-parse', 'HEAD'); };
        build({ git, commit });
        const notes = join(dir, 'notes.md');
        const run = spawnSync(process.execPath, [CLI, '--notes-file', notes], { cwd: dir, encoding: 'utf8' });
        let text = null;
        try { text = readFileSync(notes, 'utf8'); } catch { /* not written */ }
        return { status: run.status, stdout: run.stdout, stderr: run.stderr, notes: text };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

test('CLI: no tag → version=1.0.0 release=true, with the notes of the whole history', () => {
    const r = withRepo(({ commit }) => { commit('feat: first'); commit('docs: readme'); commit('fix: bug'); });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'version=1.0.0\nrelease=true\n');
    assert.match(r.notes, /^## Novedades\n\n- feat: first \([0-9a-f]{7}\)\n/m);
    assert.match(r.notes, /- fix: bug \([0-9a-f]{7}\)/);
});

test('CLI: counts the commits a merge commit brought in, not only the first-parent line', () => {
    const r = withRepo(({ git, commit }) => {
        commit('feat: base');
        git('tag', 'v1.0.0');
        git('checkout', '-q', '-b', 'topic');
        commit('feat(ui): iconos oficiales');
        git('checkout', '-q', 'master');
        commit('chore(data): refresh journals and events 2026-12-14');
        git(...ID, 'merge', '-q', '--no-ff', '-m', 'Merge pull request #2: iconos', 'topic');
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'version=1.1.0\nrelease=true\n');
    assert.match(r.notes, /- feat\(ui\): iconos oficiales/);
    assert.doesNotMatch(r.notes, /feat: base|Merge pull request|chore\(data\)/);
});

test('CLI: nothing to release keeps the latest tag version and writes no notes', () => {
    const r = withRepo(({ git, commit }) => {
        commit('feat: base');
        git('tag', 'v1.0.0');
        commit('fix: later');
        git('tag', 'v1.0.1');
        git('tag', 'not-a-version');
        commit('chore(data): refresh journals and events 2026-12-14');
    });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, 'version=1.0.1\nrelease=false\n');
    assert.equal(r.notes, null);
});

test('CLI: refuses a shallow clone (its tags and history are incomplete)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'next-version-shallow-'));
    try {
        const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
        git(dir, 'init', '-q', '-b', 'master', 'full');
        const full = join(dir, 'full');
        git(full, ...ID, 'commit', '-q', '--allow-empty', '-m', 'feat: a');
        git(full, 'tag', 'v1.0.0');
        git(full, ...ID, 'commit', '-q', '--allow-empty', '-m', 'fix: b');
        git(dir, 'clone', '-q', '--depth', '1', '--no-tags', `file://${full}`, 'shallow');
        const run = spawnSync(process.execPath, [CLI], { cwd: join(dir, 'shallow'), encoding: 'utf8' });
        assert.equal(run.status, 1);
        assert.equal(run.stdout, '');
        assert.match(run.stderr, /shallow/);
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('S7 CLI: a redeploy at the tag keeps the version; a higher unreachable tag is ignored', () => {
    assert.equal(withRepo(({ git, commit }) => { commit('feat: a'); git('tag', 'v1.0.0'); }).stdout, 'version=1.0.0\nrelease=false\n');
    const r = withRepo(({ git, commit }) => { commit('feat: a'); git('tag', 'v1.0.0'); git('checkout', '-q', '-b', 's'); commit('feat: s');
        git('tag', 'v5.0.0'); git('checkout', '-q', 'master'); commit('fix: m'); });
    assert.equal(r.stdout, 'version=1.0.1\nrelease=true\n');
});

test('CLI: also runs when started through a symlink (never a silent no-op)', () => {
    const dir = mkdtempSync(join(tmpdir(), 'next-version-link-'));
    try {
        // A throwaway repository (CI checks out shallow, which the CLI refuses) and the CLI reached through a symlink.
        execFileSync('git', ['init', '-q', '-b', 'master', 'repo'], { cwd: dir });
        execFileSync('git', [...ID, 'commit', '-q', '--allow-empty', '-m', 'feat: a'], { cwd: join(dir, 'repo') });
        const link = join(dir, 'next-version.mjs');
        symlinkSync(CLI, link);
        const run = spawnSync(process.execPath, [link], { cwd: join(dir, 'repo'), encoding: 'utf8' });
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout, 'version=1.0.0\nrelease=true\n');
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
});

test('CLI: --notes-file without a path is a usage error, before any output', () => {
    const run = spawnSync(process.execPath, [CLI, '--notes-file'], { encoding: 'utf8' });
    assert.equal(run.status, 2);
    assert.equal(run.stdout, '');
    assert.equal(run.stderr, 'next-version: usage: node scripts/next-version.mjs [--notes-file PATH]\n');
});
