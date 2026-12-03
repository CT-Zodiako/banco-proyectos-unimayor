// Loads the two private banks into Firestore. Run it from your own machine, never in CI:
//   node scripts/import-banks.mjs <patentes.json>                       dry run: builds everything, prints sizes, writes nothing
//   GOOGLE_APPLICATION_CREDENTIALS=<key.json> node scripts/import-banks.mjs <patentes.json> --write
// <patentes.json> is the export of apps/ideas-api/scripts/xlsx_to_json.py (it must live outside the repo).
// The project data is read from apps/banco-proyectos/src/data (until it is removed from the repo, see odd/tasks/firebase-total.md T6).
import { readFileSync } from 'node:fs';
import { Firestore } from '@google-cloud/firestore';
import { buildBankDocs, importBanks } from './importBanks.js';

const args = process.argv.slice(2);
const write = args.includes('--write');
const [patentesFile] = args.filter((a) => !a.startsWith('--'));
if (!patentesFile) {
    console.error('Usage: node scripts/import-banks.mjs <patentes.json> [--write]');
    process.exit(2);
}

const data = new URL('../../apps/banco-proyectos/src/data/', import.meta.url);
const { projects } = await import(new URL('projects/index.js', data));
const { projectsIndex } = await import(new URL('projects-index.js', data));
const patentes = JSON.parse(readFileSync(patentesFile, 'utf8'));
// What the finders need about the projects. Until the public JSON files stop carrying it (T6b) it is read from them.
const publicData = new URL('../../apps/banco-proyectos/public/data/', import.meta.url);
const finder = {
    revistas: JSON.parse(readFileSync(new URL('publicar-data.json', publicData), 'utf8')).projects,
    eventos: JSON.parse(readFileSync(new URL('eventos.json', publicData), 'utf8')).projects,
};
const input = { indice: projectsIndex, projects, patentes, finder };

const docs = buildBankDocs(input);
for (const d of docs) console.log(`${d.collection}/${d.id}: ${d.data.items?.length ?? "manifest"} items, ${(Buffer.byteLength(JSON.stringify(d.data)) / 1024).toFixed(0)} KiB`);
console.log(`${docs.length} documents; ${projects.length} projects, ${patentes.length} patent rows`);

if (!write) {
    console.log('Dry run: nothing was written. Add --write (and GOOGLE_APPLICATION_CREDENTIALS) to import.');
} else {
    if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) { console.error('GOOGLE_APPLICATION_CREDENTIALS is not set'); process.exit(2); }
    const db = new Firestore({ projectId: 'proyectos-sbc-iot' });
    const result = await importBanks(db, input);
    console.log(`Written ${result.written} documents, removed ${result.removed} stale ones`);
}
