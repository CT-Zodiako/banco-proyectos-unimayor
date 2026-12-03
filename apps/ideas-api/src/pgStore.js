// Postgres store. `pool` is any pg-compatible pool (the real `pg.Pool`, or pg-mem's in the tests).
const SCHEMA = [['users', `
CREATE TABLE IF NOT EXISTS users (
    email         text PRIMARY KEY,
    name          text,
    picture       text,
    created_at    bigint NOT NULL,
    last_login_at bigint NOT NULL
)`], ['ideas', `
CREATE TABLE IF NOT EXISTS ideas (
    id         text PRIMARY KEY,
    source     text NOT NULL,
    area       text,
    familia    text,
    titulo     text NOT NULL,
    proteccion text,
    data       jsonb NOT NULL
)`]];

const toUser = (r) => ({ email: r.email, name: r.name, picture: r.picture, createdAt: Number(r.created_at), lastLoginAt: Number(r.last_login_at) });
const UNIQUE_VIOLATION = '23505';

const validIdea = (i) => i && typeof i.id === 'string' && i.id.trim() && typeof i.titulo === 'string' && i.titulo.trim()
    && typeof i.source === 'string' && i.data && typeof i.data === 'object';

export function createPgStore(pool) {
    const touch = async (key, { name }, now) => (await pool.query(
        'UPDATE users SET last_login_at = $2, name = COALESCE($3, name) WHERE email = $1 RETURNING *', [key, now, name ?? null],
    )).rows[0];

    return {
        // Creates what is missing; the existence check keeps it idempotent on pg-mem too (it rejects a repeated IF NOT EXISTS).
        migrate: async () => {
            for (const [table, sql] of SCHEMA) {
                const found = await pool.query('SELECT 1 FROM information_schema.tables WHERE table_name = $1', [table]);
                if (!found.rows.length) await pool.query(sql);
            }
        },

        async upsertUser({ email, name, picture }, now) {
            const key = email.toLowerCase();
            const found = await pool.query('SELECT 1 FROM users WHERE email = $1', [key]);
            if (found.rows.length) return { user: toUser(await touch(key, { name }, now)), created: false };
            try {
                const { rows } = await pool.query(
                    'INSERT INTO users (email, name, picture, created_at, last_login_at) VALUES ($1, $2, $3, $4, $4) RETURNING *',
                    [key, name ?? null, picture ?? null, now],
                );
                return { user: toUser(rows[0]), created: true };
            } catch (err) {
                if (err.code !== UNIQUE_VIOLATION) throw err; // two first logins at once: the other one registered it
                return { user: toUser(await touch(key, { name }, now)), created: false };
            }
        },

        async findUser(email) {
            const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [String(email).toLowerCase()]);
            return rows[0] ? toUser(rows[0]) : null;
        },

        async listIdeas() {
            const { rows } = await pool.query('SELECT id, source, area, familia, titulo, proteccion, data FROM ideas ORDER BY source, id');
            return rows;
        },

        /** Inserts or updates ideas by id. All rows are validated first, so a bad row writes nothing. */
        async upsertIdeas(ideas) {
            const bad = ideas.find((i) => !validIdea(i));
            if (bad !== undefined) throw new Error(`invalid idea: ${JSON.stringify(bad?.id ?? bad)}`);
            for (const i of ideas) {
                await pool.query(
                    `INSERT INTO ideas (id, source, area, familia, titulo, proteccion, data) VALUES ($1, $2, $3, $4, $5, $6, $7)
                     ON CONFLICT (id) DO UPDATE SET source = $2, area = $3, familia = $4, titulo = $5, proteccion = $6, data = $7`,
                    [i.id, i.source, i.area ?? null, i.familia ?? null, i.titulo, i.proteccion ?? null, JSON.stringify(i.data)],
                );
            }
            return ideas.length;
        },
    };
}
