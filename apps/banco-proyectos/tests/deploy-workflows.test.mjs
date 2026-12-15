// Regression test for the production deploy wiring (.github/workflows/{ci,deploy,actualizar-datos}.yml) and for the
// Workload Identity provider condition documented in the README and in the owner runbook. Reads the files as text (no YAML
// dependency); the freshness check of deploy.yml is run for real with bash against a throwaway git repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const repo = new URL('../../../', import.meta.url);
const read = (path) => readFileSync(new URL(path, repo), 'utf8');

const ci = read('.github/workflows/ci.yml');
const deploy = read('.github/workflows/deploy.yml');
const actualizar = read('.github/workflows/actualizar-datos.yml');
const readme = read('README.md');
const runbook = read('docs/firebase-cd-setup-stivens.md');

// The text of a top-level key (`on:`, `permissions:`, `jobs:`) up to the next top-level key.
function topLevel(text, key) {
    const lines = text.split('\n');
    const start = lines.findIndex((line) => line === `${key}:` || line.startsWith(`${key}: `));
    assert.ok(start >= 0, `missing top-level ${key}`);
    const end = lines.findIndex((line, i) => i > start && /^[A-Za-z]/.test(line));
    return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

// The text of one job (two-space indented key under `jobs:`) up to the next job.
function job(text, name) {
    const lines = topLevel(text, 'jobs').split('\n');
    const start = lines.indexOf(`  ${name}:`);
    assert.ok(start >= 0, `missing job ${name}`);
    const end = lines.findIndex((line, i) => i > start && /^ {2}[A-Za-z_-]+:/.test(line));
    return lines.slice(start, end < 0 ? undefined : end).join('\n');
}

// The dedented `run: |` script of the step with the given id.
function stepScript(text, id) {
    const lines = text.split('\n');
    const idLine = lines.findIndex((line) => line.trim() === `id: ${id}`);
    assert.ok(idLine >= 0, `missing step id ${id}`);
    const runLine = lines.findIndex((line, i) => i > idLine && line.trim() === 'run: |');
    const indent = lines[runLine].indexOf('run:');
    const body = [];
    for (const line of lines.slice(runLine + 1)) {
        if (line.trim() !== '' && line.search(/\S/) <= indent) break;
        body.push(line);
    }
    const strip = Math.min(...body.filter((l) => l.trim()).map((l) => l.search(/\S/)));
    return body.map((l) => l.slice(strip)).join('\n');
}

test('CI deploys only on a push to master, after web, pipelines and firebase pass', () => {
    const d = job(ci, 'deploy');
    assert.match(d, /^ {4}needs: \[web, pipelines, firebase\]$/m);
    assert.match(d, /^ {4}if: github\.event_name == 'push' && github\.ref == 'refs\/heads\/master'$/m);
    assert.match(d, /^ {4}uses: \.\/\.github\/workflows\/deploy\.yml$/m);
    assert.match(d, /id-token: write/, 'the caller job must allow id-token for the called deploy job');
});

test('deploy.yml: master only, one deploy at a time, never cancelled, pinned CLI, no preview channels', () => {
    const on = topLevel(deploy, 'on');
    assert.doesNotMatch(on, /pull_request|push:/);
    const d = job(deploy, 'deploy');
    assert.match(d, /group: deploy-production/);
    assert.match(d, /cancel-in-progress: false/);
    assert.match(d, /^ {4}environment: production$/m);
    const guard = d.indexOf('"${GITHUB_REF}" != "refs/heads/master"');
    const auth = d.indexOf('google-github-actions/auth');
    assert.ok(guard >= 0 && auth > guard, 'the master guard runs before any authentication');
    assert.match(deploy, /\.\/firebase\/node_modules\/\.bin\/firebase deploy --only hosting,firestore:rules --project/);
    assert.doesNotMatch(deploy, /npx firebase-tools|hosting:channel|action-hosting-deploy|--only hosting(?!,firestore:rules)/);
});

test('deploy.yml: only the deploy job can mint an OIDC token; the build (third-party code) cannot', () => {
    assert.doesNotMatch(topLevel(deploy, 'permissions'), /id-token/);
    assert.doesNotMatch(job(deploy, 'build'), /id-token/);
    assert.match(job(deploy, 'build'), /actions\/upload-artifact@/);
    const d = job(deploy, 'deploy');
    assert.match(d, /^ {6}id-token: write( #.*)?$/m);
    assert.match(d, /actions\/download-artifact@/);
    assert.doesNotMatch(d, /npm run build/);
});

test('the weekly refresh deploys the commit it pushed, only when it pushed, on master, unless cancelled', () => {
    const a = job(actualizar, 'actualizar');
    assert.match(a, /^ {6}sha: \$\{\{ steps\.commit\.outputs\.sha \}\}$/m);
    assert.match(stepScript(actualizar, 'commit'), /echo "sha=\$\(git rev-parse HEAD\)" >> "\$GITHUB_OUTPUT"/);
    const d = job(actualizar, 'deploy');
    assert.match(d, /!cancelled\(\)/);
    assert.doesNotMatch(d, /always\(\)/);
    assert.match(d, /needs\.actualizar\.outputs\.pushed == 'true'/);
    assert.match(d, /github\.ref == 'refs\/heads\/master'/);
    assert.match(d, /^ {6}ref: \$\{\{ needs\.actualizar\.outputs\.sha \}\}/m);
    assert.match(d, /id-token: write/);
});

// T1 of odd/tasks/version-e-iconos.md (S2, S3, S7): the version is computed before the build and injected into it; the tag and the
// GitHub Release are created only after a real deploy, by the only job that may write to the repository.
const permissionsOf = (jobText) => {
    const lines = jobText.split('\n');
    const start = lines.indexOf('    permissions:');
    assert.ok(start >= 0, 'the job declares its permissions');
    const body = [];
    for (const line of lines.slice(start + 1)) {
        if (!/^ {6}\S/.test(line)) break;
        body.push(line.trim().replace(/\s+#.*$/, ''));
    }
    return body.sort();
};

test('deploy.yml build: full history and tags, the version computed before the build and passed to it, exposed as outputs', () => {
    const b = job(deploy, 'build');
    assert.match(b, /^ {10}fetch-depth: 0$/m);
    assert.match(b, /^ {10}fetch-tags: true$/m);
    assert.match(b, /^ {6}version: \$\{\{ steps\.version\.outputs\.version \}\}$/m);
    assert.match(b, /^ {6}release: \$\{\{ steps\.version\.outputs\.release \}\}$/m);
    const compute = b.indexOf('id: version');
    const build = b.indexOf('npm run build');
    assert.ok(compute >= 0 && build > compute, 'the version is computed before the build');
    assert.match(stepScript(deploy, 'version'), /node scripts\/next-version\.mjs --notes-file "\$\{RUNNER_TEMP\}\/release-notes\.md"/);
    assert.match(b.slice(compute, build + 20), /^ {10}APP_VERSION: \$\{\{ steps\.version\.outputs\.version \}\}( #.*)?$/m);
    assert.match(b, /^ {6}- if: steps\.version\.outputs\.release == 'true'\n {8}uses: actions\/upload-artifact@v4\n {8}with:\n {10}name: release-notes$/m);
    assert.deepEqual(permissionsOf(b), ['contents: read']);
});

test('deploy.yml: the release job runs only after a real deploy of a release, and only it can write to the repository', () => {
    assert.match(job(deploy, 'deploy'), /^ {6}deployed: \$\{\{ steps\.fresh\.outputs\.deploy \}\}( #.*)?$/m);
    assert.deepEqual(permissionsOf(job(deploy, 'deploy')), ['contents: read', 'id-token: write']);
    assert.doesNotMatch(topLevel(deploy, 'permissions'), /write/);
    const r = job(deploy, 'release');
    assert.match(r, /^ {4}needs: \[build, deploy\]$/m);
    assert.match(r, /^ {4}if: needs\.deploy\.outputs\.deployed == 'true' && needs\.build\.outputs\.release == 'true'$/m);
    assert.doesNotMatch(r, /always\(\)|!cancelled\(\)|failure\(\)/);
    assert.deepEqual(permissionsOf(r), ['contents: write']);
    assert.doesNotMatch(r, /environment:|id-token/);
    assert.match(r, /^ {10}VERSION: \$\{\{ needs\.build\.outputs\.version \}\}$/m);
    assert.match(r, /^ {10}SHA: \$\{\{ needs\.build\.outputs\.sha \}\}$/m);
    assert.match(r, /^ {10}GH_TOKEN: \$\{\{ github\.token \}\}$/m);
    assert.match(r, /gh release create "v\$\{VERSION\}" --repo "\$\{GITHUB_REPOSITORY\}" --target "\$\{SHA\}" --title "v\$\{VERSION\}" --notes-file release-notes\.md/);
    assert.match(r, /actions\/download-artifact@v4\n {8}with:\n {10}name: release-notes/);
    // Only the release job writes; no other job of deploy.yml asks for contents: write.
    assert.equal(deploy.match(/^ +contents: write\b/gm)?.length, 1);
});

// A `run: |` step of deploy.yml run for real with bash, with stub commands (shell scripts) first on the PATH. Each stub call is
// appended to $STUB_LOG as «name args…».
function runStep(id, stubs, env = {}) {
    const dir = mkdtempSync(join(tmpdir(), 'deploy-step-'));
    try {
        const bin = join(dir, 'bin');
        mkdirSync(bin);
        for (const [name, body] of Object.entries(stubs)) {
            writeFileSync(join(bin, name), `#!/bin/sh\necho "${name} $*" >> "$STUB_LOG"\n${body}\n`);
            chmodSync(join(bin, name), 0o755);
        }
        const output = join(dir, 'output');
        const log = join(dir, 'log');
        writeFileSync(output, '');
        writeFileSync(log, '');
        const run = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', stepScript(deploy, id)], {
            cwd: dir,
            encoding: 'utf8',
            env: { ...process.env, ...env, PATH: `${bin}:${process.env.PATH}`, GITHUB_OUTPUT: output, RUNNER_TEMP: dir, STUB_LOG: log },
        });
        return { status: run.status, stdout: run.stdout, outputs: readFileSync(output, 'utf8'), log: readFileSync(log, 'utf8') };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

test('deploy.yml «Compute the version»: passes a valid version on, fails with an error on anything else (never an empty version)', () => {
    const ok = runStep('version', { node: "printf 'version=1.2.3\\nrelease=true\\n'" });
    assert.equal(ok.status, 0, ok.stdout);
    assert.equal(ok.outputs, 'version=1.2.3\nrelease=true\n');
    for (const body of ['true', "printf 'version=dev\\nrelease=true\\n'", "printf 'version=1.2.3\\nrelease=maybe\\n'",
        "printf 'version=1.2.3\\n'", "printf 'version=1.2.3\\nrelease=true\\n'; exit 1"]) {
        const r = runStep('version', { node: body });
        assert.notEqual(r.status, 0, body);
        assert.equal(r.outputs, '', body);
        if (r.status === 1 && !body.includes('exit 1')) assert.match(r.stdout, /^::error::/m, body);
    }
});

test('deploy.yml release step: an existing Release is skipped with a notice; otherwise it is created on the deployed commit', () => {
    const env = { VERSION: '1.1.0', SHA: 'abc123', GITHUB_REPOSITORY: 'o/r' };
    const exists = runStep('publish', { gh: 'exit 0' }, env);
    assert.equal(exists.status, 0, exists.stdout);
    assert.match(exists.stdout, /^::notice::.*v1\.1\.0/m);
    assert.equal(exists.log, 'gh release view v1.1.0 --repo o/r\n');
    const created = runStep('publish', { gh: '[ "$2" = view ] && exit 1; exit 0' }, env);
    assert.equal(created.status, 0, created.stdout);
    assert.equal(created.log, 'gh release view v1.1.0 --repo o/r\ngh release create v1.1.0 --repo o/r --target abc123 --title v1.1.0 --notes-file release-notes.md\n');
    const failed = runStep('publish', { gh: '[ "$2" = view ] && exit 1; exit 1' }, env);
    assert.equal(failed.status, 1, 'a failed creation fails the job');
});

test('the callers of deploy.yml grant contents: write (for the release job) and id-token: write (for the deploy job) to that job only', () => {
    assert.deepEqual(permissionsOf(job(ci, 'deploy')), ['contents: write', 'id-token: write']);
    assert.doesNotMatch(topLevel(ci, 'permissions'), /write/);
    for (const name of ['web', 'pipelines', 'firebase']) assert.doesNotMatch(job(ci, name), /permissions:/);
    assert.deepEqual(permissionsOf(job(actualizar, 'deploy')), ['contents: write', 'id-token: write']);
});

test('README and the owner runbook create the provider with the identical attribute condition', () => {
    const condition = (text) => [...text.matchAll(/--attribute-condition "([^"]+)"/g)].map((m) => m[1]);
    const [fromReadme] = condition(readme);
    const [fromRunbook] = condition(runbook);
    assert.equal(fromReadme, fromRunbook);
    assert.equal(
        fromReadme,
        "assertion.repository_id == '1440599331' && assertion.repository_owner_id == '71444900' && assertion.ref == 'refs/heads/master'"
            + " && assertion.event_name in ['push', 'schedule', 'workflow_dispatch']",
    );
    // gcloud's YAML printer wraps a long attributeCondition over several lines, so the runbook checks it with the one-line
    // value() printer (steps 5 and 7) and expects exactly the condition string as a one-line text block.
    for (const text of [readme, runbook]) {
        assert.doesNotMatch(text, /--format='yaml\([^']*attributeCondition/);
        assert.doesNotMatch(text, /^attributeCondition: /m);
    }
    assert.equal(runbook.match(/--format='value\(attributeCondition\)'/g)?.length, 2, 'steps 5 and 7 check the condition with value()');
    assert.ok(runbook.includes('```text\n' + fromRunbook + '\n```'), 'the expected output is the condition on one line');
});

// The freshness check of deploy.yml, run against a throwaway repository: origin (bare) + a clone checked out at HEAD.
const BOT = ['-c', 'user.name=github-actions[bot]', '-c', 'user.email=41898282+github-actions[bot]@users.noreply.github.com'];
const HUMAN = ['-c', 'user.name=Dev', '-c', 'user.email=dev@example.com'];

function freshness(build) {
    const dir = mkdtempSync(join(tmpdir(), 'deploy-fresh-'));
    try {
        const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();
        const work = join(dir, 'work');
        git(dir, 'init', '-q', '--bare', '-b', 'master', 'origin.git');
        git(dir, 'clone', '-q', join(dir, 'origin.git'), 'work');
        const commit = (who, message) => git(work, ...who, 'commit', '-q', '--allow-empty', '-m', message);
        const head = build({ git: (...args) => git(work, ...args), commit, BOT, HUMAN });
        git(work, 'checkout', '-q', '--detach', head);
        const output = join(dir, 'output');
        writeFileSync(output, '');
        const run = spawnSync('bash', ['-e', '-o', 'pipefail', '-c', stepScript(deploy, 'fresh')], {
            cwd: work,
            encoding: 'utf8',
            env: { ...process.env, GITHUB_OUTPUT: output },
        });
        return { status: run.status, stdout: run.stdout, outputs: readFileSync(output, 'utf8') };
    } finally {
        rmSync(dir, { recursive: true, force: true });
    }
}

test('freshness: the tip of master deploys', () => {
    const r = freshness(({ git, commit, HUMAN }) => {
        commit(HUMAN, 'feat: x');
        git('push', '-q', 'origin', 'HEAD:master');
        return git('rev-parse', 'HEAD');
    });
    assert.equal(r.status, 0);
    assert.match(r.outputs, /^deploy=true$/m);
});

test('freshness: an older commit followed only by bot data commits is skipped with a notice (the bot run deploys the tip)', () => {
    const r = freshness(({ git, commit, BOT, HUMAN }) => {
        commit(HUMAN, 'feat: x');
        const x = git('rev-parse', 'HEAD');
        commit(BOT, 'chore(data): refresh journals and events 2026-12-14');
        git('push', '-q', 'origin', 'HEAD:master');
        return x;
    });
    assert.equal(r.status, 0);
    assert.match(r.outputs, /^deploy=false$/m);
    assert.match(r.stdout, /::notice::/);
});

test('freshness: an older commit followed by any other commit fails instead of rolling production back', () => {
    for (const later of [[HUMAN, 'feat: y'], [HUMAN, 'chore(data): typed by hand'], [BOT, 'ci: not a data commit']]) {
        const r = freshness(({ git, commit, HUMAN }) => {
            commit(HUMAN, 'feat: x');
            const x = git('rev-parse', 'HEAD');
            commit(...later);
            git('push', '-q', 'origin', 'HEAD:master');
            return x;
        });
        assert.equal(r.status, 1, `${later[1]}: ${r.stdout}`);
        assert.match(r.stdout, /::error::/);
        assert.doesNotMatch(r.outputs, /^deploy=true$/m);
    }
});

test('freshness: a commit that is not on master fails', () => {
    const r = freshness(({ git, commit, HUMAN }) => {
        commit(HUMAN, 'feat: base');
        git('push', '-q', 'origin', 'HEAD:master');
        commit(HUMAN, 'feat: elsewhere');
        return git('rev-parse', 'HEAD');
    });
    assert.equal(r.status, 1);
    assert.match(r.stdout, /::error::/);
    assert.doesNotMatch(r.outputs, /^deploy=true$/m);
});
