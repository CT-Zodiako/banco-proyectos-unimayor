# Banco de ideas privado (login @unimayor.edu.co)

Private «Banco de ideas» section: only people logged in with an @unimayor.edu.co Google account can read it; the idea data never enters the public repo or the static bundle.
Branch: `feat/banco-ideas-privado`. Supersedes the blocked `odd/tasks/proyectos-laboratorio.md` (T2..Tn): the ideas are served privately instead of added to the public catalog.

## Specs

- S1. "se busca en el aplicativo que separe los proyectos en dos secciones, la primera los proyectos no patentables y el la otra seccion los patentables" — the app has two sections. Decision (user, «Todo lo protegible (las 4 categorías)»): every idea/research line with any protection type is private; the public section keeps the bank projects as they are.
- S2. "para acceder a los patentables solo se puede con el correo institucional de unimayor (@unimayor.edu.co)" — the private section is reachable only with an @unimayor.edu.co account; the check is done by the server (Google `hd` claim AND verified email ending in `@unimayor.edu.co`), never only in the browser.
- S3. "se debe logiar y registrar si no lo esta" — first login with a valid account registers the user (email, name, first and last login); later logins reuse the record.
- S4. "asi se proteje el secreto institucional de las patentes" — the data is NOT in the repo, its history, `public/` or the JS bundle: it lives in a database loaded locally from the Excel files with an import script; the API returns it only with a valid session. No Excel/idea content is ever committed.
- S5. Tech decisions (agent-owned): new Node backend `apps/ideas-api` (express, google-auth-library, @google-cloud/firestore), signed HttpOnly SameSite=Lax session cookie, Firestore (free Spark plan; replaced Postgres after the user asked about Firebase, option A), same-origin `/api/*` proxied by Nginx, Google Identity Services button in the SPA.

## Tasks

- T1. S2,S3,S5 — API core: config, session cookie signing, Google token check (injectable), `/api/auth/google|me|logout`, guarded `/api/ideas`, in-memory store, node:test. HIGH RISK (item 2, security): independent verify + own commit. Route: inline. Commit: de44c53 (16 tests green; review + independent verify pending).
- T2. S4 — Firestore store, import script (xlsx→JSON locally→DB), data never committed. HIGH RISK (item 1/2). Commit: b53948a.
- T3. S1,S2 — SPA: auth context, Google login button, `/ideas` lazy route, navbar link, locked state, DOM tests. Commit: 6919352 (+ 4c36192 API config endpoint).
- T4. S5 — Dockerfile/Nginx proxy, CI job for the API, README + deployment guide (env vars, Google client id, Postgres). Commit: build(ideas-api) + docs(readme). Docker image NOT built locally (no docker available): CI `docker` job is the first real build.

## Log

- L1. User: "avanza con el plan" (plan: backend with Google login restricted to @unimayor.edu.co, data outside the repo, registration on first login, two sections).
- L2. User answer to the protection criterion: "Todo lo protegible (las 4 categorías)".
- L3. Evidence: no sensitive fragment (858 from the lab ideas, 460 from the 286 lines) in the working tree, any of the 114 commits or local files.
- L4. Subagent runtime unavailable (three failures: broken Node path, then model not found); exploration and work done inline.
- L5. Native review of T1/T2 (lineage review-c0b5685cf0892e6d) blocked: reviewer models (review-risk etc.) are not configured; independent verifier unavailable. Pending for the user.
- L6. User: "entiendo que firebase es gratuita, se podria montar ahi?" → chose option A (Firestore + current API) over B (client-only with rules). Postgres store replaced by Firestore (feat/ideas-firestore); the data is only reachable with the service account, rules deny all client access. Firestore store tested against a fake; real Firestore not exercised.
