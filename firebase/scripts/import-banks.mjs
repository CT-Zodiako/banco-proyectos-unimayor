// Loads the two private banks into Firestore. Run it from your own machine, never in CI:
//   node scripts/import-banks.mjs                dry run: builds everything, prints sizes, writes nothing
//   GOOGLE_APPLICATION_CREDENTIALS=<key.json> node scripts/import-banks.mjs --write
// The data is read from a PRIVATE folder outside the repository (default ~/banco-proyectos-privado, or --dir <path>) with:
//   projects.json, projects-index.json, finder-revistas.json, finder-eventos.json, patentes.json
// (patentes.json comes from firebase/scripts/xlsx_to_json.py and the patentability screening, see odd/tasks/patentes-triage.md). None of it is ever committed.
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { Firestore } from '@google-cloud/firestore';
import { buildBankDocs, importBanks } from './importBanks.js';

const args = process.argv.slice(2);
const write = args.includes('--write');
const dirIndex = args.indexOf('--dir');
const dir = resolve(dirIndex >= 0 ? args[dirIndex + 1] : join(homedir(), 'banco-proyectos-privado'));

const repoRoot = resolve(new URL('../..', import.meta.url).pathname);
if (dir === repoRoot || dir.startsWith(repoRoot + sep)) {
    console.error(`Refusing to read the private data from inside the repository (${repoRoot}). Use a folder outside it.`);
    process.exit(2);
}
const read = (name) => {
    const file = join(dir, name);
    if (!existsSync(file)) { console.error(`Missing ${file}`); process.exit(2); }
    return JSON.parse(readFileSync(file, 'utf8'));
};

const input = {
    indice: read('projects-index.json'),
    projects: read('projects.json'),
    patentes: read('patentes.json'),
    finder: { revistas: read('finder-revistas.json'), eventos: read('finder-eventos.json') },
};

const docs = buildBankDocs(input);
for (const d of docs) console.log(`${d.collection}/${d.id}: ${d.data.items?.length ?? 'manifest'} items, ${(Buffer.byteLength(JSON.stringify(d.data)) / 1024).toFixed(0)} KiB`);
console.log(`${docs.length} documents; ${input.projects.length} projects, ${input.patentes.length} patent rows`);

if (!write) {
    console.log('Dry run: nothing was written. Add --write (and GOOGLE_APPLICATION_CREDENTIALS) to import.');
} else {
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.error('GOOGLE_APPLICATION_CREDENTIALS is not set'); process.exit(2); }
    const db = new Firestore({ projectId: 'proyectos-sbc-iot' });
    const result = await importBanks(db, input);
    console.log(`Written ${result.written} documents, removed ${result.removed} stale ones`);
}
