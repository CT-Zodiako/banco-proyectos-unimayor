// Regression test for the production deploy wiring (.github/workflows/{ci,deploy,actualizar-datos}.yml) and for the
// Workload Identity provider condition documented in the README and in the owner runbook. Reads the files as text (no YAML
// dependency); the freshness check of deploy.yml is run for real with bash against a throwaway git repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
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
