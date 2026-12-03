// Loads the idea bank into the database. Run it from your own machine, never in CI or the image:
//   DATABASE_URL=postgres://... node scripts/import-ideas.mjs /path/outside/the/repo/ideas.json
// The JSON comes from scripts/xlsx_to_json.py. Re-running it updates rows by id.
import { readFileSync } from 'node:fs';
import pg from 'pg';
import { createPgStore } from '../src/pgStore.js';
import { importIdeas, parseIdeasJson } from '../src/importIdeas.js';

const [file] = process.argv.slice(2);
if (!file || !process.env.DATABASE_URL) {
    console.error('Usage: DATABASE_URL=postgres://... node scripts/import-ideas.mjs <ideas.json>');
    process.exit(2);
}
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
try {
    const count = await importIdeas(createPgStore(pool), parseIdeasJson(readFileSync(file, 'utf8')));
    console.log(`Imported ${count} ideas`);
} finally {
    await pool.end();
}
