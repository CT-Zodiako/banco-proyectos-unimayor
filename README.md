# UNIMAYOR research search tools

[![CI](https://github.com/CT-Zodiako/banco-proyectos-unimayor/actions/workflows/ci.yml/badge.svg)](https://github.com/CT-Zodiako/banco-proyectos-unimayor/actions/workflows/ci.yml)

Search tools of the Laboratorio de Física y Sistemas Embebidos, Institución Universitaria Colegio Mayor del Cauca:
a catalog of 286 student projects (23 areas) that also tells each project **which journals to publish in** and
**which events to attend**. One React app, two Python data pipelines and Firebase (Hosting, Authentication, Firestore):
https://proyectos-sbc-iot.web.app. **The projects and the patent bank are private**: they need a registered `@unimayor.edu.co` account (see «Private banks and sign-in»).

| Piece | Path | What it does | Stack |
|---|---|---|---|
| Web app (project bank) | [`apps/banco-proyectos`](apps/banco-proyectos) | Catalog, project pages, comparison, journal finder, event finder, saved opportunities, global search | React 18, Vite 5, Tailwind 3, React Router 6 |
| Journal data | [`pipelines/donde-publicar`](pipelines/donde-publicar) | Indexed (SCImago Q1–Q4), no-APC, free-to-read (DOAJ) journals matched to each project | Python 3 (generates `publicar-data.json` and `publicar-catalog.json`) |
| Firebase | [`firebase`](firebase) and `firebase.json` | Firestore rules (registration and the two banks), their emulator tests, and the local import scripts that load the private data | Firebase emulators (Java 11+), `@google-cloud/firestore` |
| Event data | [`pipelines/eventos`](pipelines/eventos) | Calls for papers and events to attend (WikiCFP, ccf-deadlines, Devpost and a manual file of local events) | Python 3 (generates `eventos.json`) |

The pipelines only generate JSON into `apps/banco-proyectos/public/data`; that JSON is committed, so deploying needs no Python.

```text
apps/banco-proyectos/   the web app: src/ (pages, components, lib), tests/ (with synthetic fixtures), public/data/
firebase/               firestore.rules + tests (emulator), scripts/ (import into Firestore, xlsx converter)
firebase.json           Firebase Hosting + rules + emulators config (project in .firebaserc)
pipelines/              donde-publicar/ and eventos/: pipeline/ code, tests/, data/ inputs, README.md each
.github/workflows/      ci.yml (checks + deploy from master), actualizar-datos.yml (weekly data refresh), deploy.yml (production deploy)
design/                 design system (system.md) and the design artboards
odd/                    feature specifications and decision logs
```

## What the app does

| Route | What you get |
|---|---|
| `/` | Home: intro, links to the tools; the bank in figures only for a signed-in user |
| `/proyectos` | **«Proyectos de investigación»** (needs sign-in). Catalog: text search, filters (area, level, sector), sort, pages of 12, active-filter chips each with a remove button, «Compartir esta búsqueda», and a **Comparar** toggle on each card that fills a tray (max 3) |
| `/proyectos/comparar` | (needs sign-in) Side-by-side comparison of 2–3 projects, with toggles «Resaltar diferencias» and «Ocultar filas iguales» and «Compartir comparación» |
| `/proyecto/:id` | (needs sign-in) Full project; «¿Dónde publicar?» and «¿A qué eventos ir?» open a slide-over (`?panel=revistas\|eventos`) with the project preselected |
| `/eventos` | Event finder: type selector (all / convocatorias / para asistir), topic, modality, Colombia, text, city, date range (dd/mm/aaaa), sort, «show more», comparison of up to 3 events; with a project selected (signed-in users only), ranked by affinity |
| `/donde-publicar` | Journal finder: tabs «Revistas del proyecto» / «Catálogo completo» / «Cómo leer esta página», list and table views, filters (quartile, fit, affinity, weeks, language, region, SJR, h-index, review type, CC BY), journal comparison tray in table view |
| `/oportunidades` | «Mis oportunidades»: events and journals saved from cards, summary by status (toggle filters), toolbar (type, search, sort, list or board), calendar files, JSON backup |
| `/patentes` | **«Proyectos de patentes»** (needs sign-in): the ideas and research lines with patent potential, with search, filter and detail |
| `/acerca`, `/contacto` | Static pages; any other address shows «Página no encontrada» |

Only Home, «Acerca» and «Contacto» are public. The project bank, the patent bank, the event finder, the journal finder, «Mis oportunidades» and the global search ask for an `@unimayor.edu.co` account (the interface check; the private banks are also protected by the Firestore rules, the public journal and event JSON files are not secret).

The old `/donde-publicar/index.html?p=<id>` and `/eventos/index.html?p=<id>` still work: the router redirects them to the new routes.

**Global search.** The navbar «Buscar» button (or **Ctrl/⌘ K** anywhere, or **/** outside a text field) opens a dialog that searches
projects, open events and journals at once (`src/components/GlobalSearch*.jsx`, `src/lib/globalSearch.js`).

**Accessibility.** First tab stop is the skip link «Saltar al contenido»; one `header > nav`, `main` and `footer` per page; one `h1` per page;
each page sets its own `document.title`; legends are native `<details>`; every control has an accessible name.
Rules in force: [`design/system.md`](design/system.md) («Accessibility rules in force») (checked by `tests/dom/a11y-*.test.jsx`).

**Saved opportunities** live only in the browser's local storage: not synchronized between devices, lost if browser data is cleared.
Saved events can download calendar files (start and submission deadline, when known). Preparation checklists are guidance only and not
persisted. The JSON backup holds personal notes, so store it securely; importing keeps existing records (same type and ID) unchanged,
and malformed files are rejected. Official sources remain authoritative.

### URLs are shareable

Filters live in the URL, so a copied address reproduces the view (same address in a fresh tab gives the same results). Unknown or invalid values are ignored.

| Route | Params | Defined in |
|---|---|---|
| `/proyectos` | `q`, `area` and `nivel` (repeatable), `sector`, `orden` (`numero`\|`recientes`), `pagina`, `cmp` (selected ids, max 3) | `src/pages/ProjectsCatalog.jsx`, `src/lib/compare-projects.js` |
| `/proyectos/comparar` | `ids` (2–3 comma-separated project ids) | `src/pages/CompareProjects.jsx` |
| `/proyecto/:id` | `panel` (`revistas`\|`eventos`) | `src/lib/project-panel.js` |
| `/eventos` | `p`, `kind` (`cfp`\|`attend`), `tema`, `modalidad`, `co=1`, `q`, `orden`, `desde`, `hasta` (`YYYY-MM-DD`), `lugar` | `src/lib/eventos/filters.js` |
| `/donde-publicar` | `p`, `seccion` (`proyecto`\|`catalogo`\|`ayuda`), `vista=tabla`, `q`, `orden`, `dir`, `cuartil`, `ajuste`, `afinidad`, `semanas`, `idioma`, `region`, `sjr`, `h`, `revision`, `ccby` | `src/lib/publicar/finderUrl.js` |
| `/oportunidades` | `tipo` (`eventos`\|`revistas`), `estado`, `q`, `orden` (`nombre`\|`estado`\|`fecha`), `vista=tablero` (the saved items stay local) | `src/lib/opportunitiesView.js` |

Adding a filter means adding its param in the file above and keeping the existing params working (published links must not break).

## Architecture notes

**Lazy routes and chunks.** Only Home and the shell of `/proyectos` are in the entry chunk; every other page is a lazy chunk declared in
[`src/lib/routeChunks.js`](apps/banco-proyectos/src/lib/routeChunks.js) (`lazyRoute`: «Reintentar» re-downloads a failed chunk; hovering or focusing a link prefetches it).
[`vite.config.js`](apps/banco-proyectos/vite.config.js) does two more things: `manualChunks` gives `react`, `router`, `motion` and `icons` their own
long-lived vendor chunks; a `route-preload` plugin writes a small script into `index.html` that adds
`<link rel="modulepreload">` for the chunks of `ROUTE_PRELOADS` according to `location.pathname`, so a shared link does not wait for the entry to find its chunks.
A new page goes in `routeChunks.js`, `App.jsx` and `ROUTE_PRELOADS` (exported by `vite.config.js`).

**Private projects.** The 286 projects are not in the repository nor in the bundle: they are in Firestore and the app reads them after sign-in
through [`src/lib/projects-loader.js`](apps/banco-proyectos/src/lib/projects-loader.js) (two loads: the light index for the catalog, the search and the Home
figures; the full projects for the project page and the comparison). The loaders forget everything when the session ends
([`src/lib/private-cache.js`](apps/banco-proyectos/src/lib/private-cache.js)). `src/data/projects/areas.js` only keeps the area names. Tests and scripts run on
**synthetic fixtures** ([`tests/fixtures`](apps/banco-proyectos/tests/fixtures)): same ids, areas, levels and list sizes, invented texts.

**Finder data.** `public/data/{publicar-data,publicar-catalog,eventos}.json` are not bundled in the JS: the app fetches `/data/<file>` at runtime through
`src/lib/data-loader.js` (one shared download per file; `DATA_FILES` lists them). Firebase Hosting compresses them and the browser revalidates them (`firebase.json`), because the weekly refresh replaces them. The public JSON carries **no project data** (`projects` is empty): signed-in users get the per-project part of the finders from Firestore (`src/lib/finder-projects.js`), everyone else sees the finders without the project selector.

**Design tokens.** [`src/lib/palette.js`](apps/banco-proyectos/src/lib/palette.js) is the single source of the hex values of the «meaning» hues (journals teal,
events purple, quartiles Q1–Q4, good/fair/low, …) and of the contrast pairs that must reach AA. `src/index.css` holds a generated copy between
`/* palette:begin` and `/* palette:end */`; `tests/palette.test.mjs` fails when it is out of date. To regenerate, from `apps/banco-proyectos`, print the block and
paste it over the one in `src/index.css` (the command does not write the file):

```bash
node -e "import('./src/lib/palette.js').then((m) => console.log(m.paletteCss()))"
```

Brand blue `#00428A`, yellow `#FFC107` and the rest of the tokens, components and rules are in [`design/system.md`](design/system.md); one color means one thing.

**Shared components** (`apps/banco-proyectos/src/components/`):

| Component | Use it for |
|---|---|
| `PageHeader` | The header card (hue, icon, eyebrow, the page's only `h1`) of `/eventos`, `/donde-publicar`, `/proyectos/comparar`, `/oportunidades` |
| `ShareSearchButton` | «Compartir esta búsqueda»: copies the current address and announces it in a live region |
| `CollapsibleLegend` | «Cómo leer…» legends: native `<details>`, open from 700 px, folded below |
| `DataGate` | Waits for a `public/data` file: skeleton while loading, error with retry, then renders `children(data)` |
| `RouteLoader` | Wraps a lazy page: skeleton while its chunk downloads, «Reintentar» when it fails |
| `TechIcon` | Icon before a hardware or software item: official [Simple Icons](https://simpleicons.org) logo (CC0) or generic lucide icon, from the keyword map of `src/lib/tech-icons.js`. To add a brand, add `brand('siName', 'keywords')` there and run `npm run build:tech-icons`: it writes `src/lib/tech-icons-data.js` (only title, hex and path, from the `simple-icons` dev dependency); commit it, CI fails when it is stale |

## Development

Node 22 (CI uses it) for the app; Python 3 (CI uses 3.12) for the pipelines. Run app commands from `apps/banco-proyectos`:

```bash
npm install
npm run dev               # local development
npm run build             # production build (dist/)
npm run lint              # ESLint, code and tests, zero warnings allowed
npm test                  # test:unit + test:dom
npm run test:unit         # node --test "tests/*.test.mjs": pure logic and committed data
npm run test:dom          # Vitest + jsdom + Testing Library: tests/dom/*.test.jsx
```

- **Unit** (`tests/*.test.mjs`): modules of `src/lib`, the synthetic fixtures, the palette, the finder data files and `vite.config.js`.
- **DOM** (`tests/dom/*.test.jsx`): the real `<App/>` driven through the UI with `fetch` mocked to serve small fixtures instead of `public/data/*.json`
  (routes, filters, URLs, legacy redirects, accessibility, lazy loading).
- **Performance budget**: after the build, the entry chunk `dist/assets/index-*.js` must stay under **120 kB** raw (about 66 kB today); CI fails above it.
  Check with `ls -l dist/assets/index-*.js`. Lazy-load new code instead of raising the budget (it is `BUDGET_BYTES` in `.github/workflows/ci.yml`).
- **Firebase** (needs Java 11+ for the emulators), from `firebase/`: `npm run test:unit` (importer), `npm test` (Firestore rules) and `npm run test:integration` (the real adapter, session and rules on the Auth + Firestore emulators).
- **Pipelines**: run each from its own folder (details in their READMEs).

```bash
cd pipelines/donde-publicar    # or pipelines/eventos
python3 -I -m unittest discover -s tests -t .
node --test "../../apps/banco-proyectos/tests/publicar-*.test.mjs"    # eventos-*.test.mjs for the event finder
python3 -E -m pipeline.build   # donde-publicar: needs data/raw/doaj and data/raw/scimago; eventos: downloads sources, 4-5 minutes
```

Guides: [`pipelines/donde-publicar/README.md`](pipelines/donde-publicar/README.md) (inputs, matching rules, downloadable templates) and
[`pipelines/eventos/README.md`](pipelines/eventos/README.md) (sources, parsing, manual events file `data/manual-events.json`, affinity, `--offline`, `--require-all-sources`).
Local Colombian events go in `pipelines/eventos/data/manual-events.json`; downloads are cached in `pipelines/eventos/data/raw/` (not versioned).
The DOAJ download in `pipelines/donde-publicar/data/raw/doaj/` is not versioned; the SCImago CSV next to it is, so the weekly workflow can use it.

## CI and delivery

The [`CI`](.github/workflows/ci.yml) workflow runs on every push (any branch), every pull request and on demand; three check jobs run in parallel, and a new push cancels the
previous run of the same ref, except on `master`, where a run that may be deploying finishes first and the newer one waits.

| Job | Checks |
|---|---|
| `web` | `npm ci`, lint, unit tests, DOM tests, build, **entry chunk ≤ 120 kB** |
| `pipelines` | For each pipeline: its Python tests and the JS data tests (`publicar-*` / `eventos-*`), which only import pure modules and read committed JSON (no `npm install`) |
| `firebase` | Importer unit tests, the Firestore rules and the adapter + session + rules integration test, on the local emulators |
| `deploy` | Only on a push to `master`, after the three jobs above pass: production deploy (see «CI/CD») |

The [`Actualizar revistas y eventos`](.github/workflows/actualizar-datos.yml) workflow refreshes the **public** data every Monday at 09:00 UTC (04:00 in Colombia) and commits
it to `master` as `chore(data): …`. **To run it by hand:** GitHub → *Actions* → *Actualizar revistas y eventos* → *Run workflow* (`workflow_dispatch`),
and pick `master`: the run checks out and pushes to the branch you pick.

## Private banks and sign-in

The 286 projects, the 115 laboratory ideas and the 286 research lines (hypotheses of novelty, what could be protected, experiments) are patent-sensitive and this
repository is public, so **none of that content lives here**: not in the code, not in `public/`, not in the bundle, not in the pipelines' committed files. It
is in Firestore, behind a sign-in. Git history from before this change still contains the original projects.

**Who can read it.** A Google account whose verified email is `name@unimayor.edu.co`. The first sign-in registers the user (`users/{uid}`); only registered users read the two
banks. This is enforced by the Firestore rules ([`firebase/firestore.rules`](firebase/firestore.rules), tested on the emulator), not only by the interface: the rules check the
sign-in provider, `email_verified` and the exact domain (no subdomains, no lookalikes), and nobody writes the banks from a client.

| Firestore | What |
|---|---|
| `users/{uid}` | Registration (email, name, created and last login). A user reads only its own |
| `proyectos/indice`, `proyectos/detalle_NN` | «Proyectos de investigación»: the light index and the full projects, in chunks |
| `proyectos/finder_manifest`, `finder_revistas_NN`, `finder_eventos_NN` | What the journal and event finders need about each project |
| `patentes/lote_NN` | «Proyectos de patentes»: ideas and research lines |

Documents are chunks because the free plan allows 50k reads a day and a document holds up to 1 MiB; a full session costs about ten reads.

**The private data stays outside the repository**, in `~/banco-proyectos-privado` (or any folder outside it): `projects.json`, `projects-index.json`, `finder-revistas.json`,
`finder-eventos.json`, `patentes.json`. To load it (from your own machine, never CI):

```bash
cd firebase && npm install
node scripts/import-banks.mjs                                              # dry run: builds the 12 documents, prints their sizes, writes nothing
# with an admin key of the project downloaded to a path outside the repo (delete the key afterwards):
GOOGLE_APPLICATION_CREDENTIALS=/path/outside/the/repo/key.json node scripts/import-banks.mjs --write
python3 scripts/xlsx_to_json.py ideas-laboratorio.xlsx lineas-286.xlsx ~/banco-proyectos-privado/patentes.json   # the Excel files → patentes.json (refuses to write inside the repo)
```

The importer refuses a data folder inside the repository, refuses empty banks and removes chunks left over from a previous run. **Never commit the Excel files, the JSON
copies or an admin key.** The per-project journal matches and event profiles are regenerated locally with the private projects (`pipelines/*/README.md`): the pipelines write
them to `data/private/` (not versioned) and the public JSON keeps `projects: []`.

**Local development** needs no setup for the public pages. To test the sign-in locally, run `npm run dev` in `apps/banco-proyectos` and open `http://localhost:5173`
(`localhost` is an authorized domain of the project; `127.0.0.1` is not). The web config of the project is in `src/lib/firebase/config.js` (public identifiers) and can be
overridden with `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID` and `VITE_FIREBASE_APP_ID`.

**Rules to keep**: never loosen the domain check in `firebase/firestore.rules` and `src/lib/auth/institutional.js`; a check in the browser alone protects nothing, the data must stay
behind the rules.

## Firebase Hosting and CI/CD

The app is served by Firebase Hosting from `apps/banco-proyectos/dist` (`firebase.json`): every path that is not a file, including `/donde-publicar`, `/eventos` and their old
`/index.html` URLs, falls back to `index.html` and the React router handles it; the hashed `/assets/` are cached for a year (`immutable`) and `/data/*` and `index.html`
are revalidated. Firebase Authentication runs on `proyectos-sbc-iot.firebaseapp.com` and Firestore holds the data (plan Spark, no cost).

No Python pipeline runs at deploy time: the public journal and event data are generated beforehand and committed.

### CI/CD

GitHub Actions deploys production; there is no other deploy target. The reusable workflow [`deploy.yml`](.github/workflows/deploy.yml) has three jobs: `build` computes
the version («Versions»), runs `npm ci` and the Vite build with it without any Google credential and hands `apps/banco-proyectos/dist` over as an artifact; `deploy`
(GitHub Environment `production`) installs the Firebase CLI pinned in `firebase/package-lock.json` and runs
`firebase deploy --only hosting,firestore:rules --project proyectos-sbc-iot`; `release` tags a new version once it is live. Only `deploy` may request the OIDC token
and only `release` may write to the repository. The run summary links the live site, https://proyectos-sbc-iot.web.app.

| What deploys | When |
|---|---|
| A push to `master` | Job `deploy` of `CI`, only after `web`, `pipelines` and `firebase` pass. A red CI never deploys. No manual approval |
| The weekly data refresh | Job `deploy` of `Actualizar revistas y eventos`, whenever it pushed refreshed data to `master` (also when the run ends red because only one of the two apps refreshed; not when the run is cancelled). It deploys exactly the bot commit it pushed. That commit uses `GITHUB_TOKEN`, which starts no `CI` run, so the refresh deploys itself |
| By hand | *Actions* → *Deploy* → *Run workflow* on `master` |

**What never deploys:** pull requests, any branch other than `master` (no preview channels), and the private bank data: CI publishes only the app and the public
`public/data` JSON; the private banks are loaded into Firestore by hand with the local importer («Private banks and sign-in»).
Only one production deploy runs at a time (concurrency group `deploy-production`) and a running deploy is never cancelled. When the deploy configuration is missing, the
`deploy` job fails with an error that says what to set; it never skips silently.

**An older commit never replaces a newer one.** Right before deploying, inside that concurrency group, `deploy` fetches `master` and compares it with the commit it
is about to ship. If that commit is the tip of `master`, it deploys. If `master` moved on only with the weekly bot's `chore(data): …` commits, it skips with a notice
(the bot's own run deploys the newer tip, which contains this commit). Anything else fails with an error and deploys nothing: a newer commit by someone else (its own
`CI` run deploys it), or a commit that is not on `master`, for example a re-run of an old `CI` run.

**Recovery: redeploy the current `master` with *Actions* → *Deploy* → *Run workflow* on `master`.** Use it when the bot run whose deploy a skipped run
relied on failed, and when a queued deploy never ran: the concurrency group keeps only the newest waiting deploy, so a waiting bot deploy can be dropped when
another deploy queues behind the running one. To re-run a failed deploy run instead, use *Re-run all jobs*, not *Re-run failed jobs*: the built app (artifact
`hosting-dist`) is kept for 1 day only, so after that *Re-run failed jobs* reruns only `deploy`, which no longer finds the build.

**Authentication.** GitHub signs in to Google Cloud with Workload Identity Federation: no long-lived key, and Google accepts only tokens from the repository
`CT-Zodiako/banco-proyectos-unimayor` running on `master` for a push, the weekly schedule or a manual run. The workflow reads two non-secret repository variables,
`GCP_WORKLOAD_IDENTITY_PROVIDER` and `GCP_DEPLOY_SERVICE_ACCOUNT`. Only if an organization policy blocks federation, a service-account key in the secret
`FIREBASE_SERVICE_ACCOUNT` of the GitHub Environment `production` is used instead (when both variables are empty).

#### One-time setup (Firebase owner)

The same steps, with a check after each one, for the owner's coding agent (in Spanish): [`docs/firebase-cd-setup-stivens.md`](docs/firebase-cd-setup-stivens.md).

Run once, with `gcloud` signed in as an owner of `proyectos-sbc-iot` (the Cloud Shell of the Google Cloud console works):

```bash
PROJECT_ID=proyectos-sbc-iot
PROJECT_NUMBER=$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')
SA=github-deploy@${PROJECT_ID}.iam.gserviceaccount.com

# 1. APIs used by federation and by the Firebase CLI's permission check
gcloud services enable iam.googleapis.com cloudresourcemanager.googleapis.com iamcredentials.googleapis.com sts.googleapis.com \
  --project "$PROJECT_ID"

# 2. The deploy service account and the only roles it needs for `firebase deploy --only hosting,firestore:rules`
gcloud iam service-accounts create github-deploy --project "$PROJECT_ID" \
  --display-name "GitHub Actions deploy (banco-proyectos-unimayor)"
for ROLE in roles/firebasehosting.admin roles/firebaserules.admin roles/datastore.indexAdmin roles/serviceusage.apiKeysViewer; do
  gcloud projects add-iam-policy-binding "$PROJECT_ID" --member "serviceAccount:$SA" --role "$ROLE" --condition=None
done

# 3. A Workload Identity pool and a GitHub provider that admits only this repository on master, for a push, the schedule or a manual run.
#    The condition reads the ref, ids and event claims, not `sub`, so it also matches the deploy job's environment (`sub` ends in
#    `:environment:production`; `ref` stays `refs/heads/master`).
#    The repository CT-Zodiako/banco-proyectos-unimayor is pinned by GitHub's numeric ids (repository 1440599331, owner
#    CT-Zodiako 71444900), which are never reused, so a repository re-created under the same name later is not admitted.
gcloud iam workload-identity-pools create github --project "$PROJECT_ID" --location global \
  --display-name "GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc banco-proyectos --project "$PROJECT_ID" --location global \
  --workload-identity-pool github --display-name "banco-proyectos-unimayor" \
  --issuer-uri "https://token.actions.githubusercontent.com" \
  --attribute-mapping "google.subject=assertion.sub,attribute.repository=assertion.repository,attribute.repository_id=assertion.repository_id,attribute.repository_owner_id=assertion.repository_owner_id,attribute.ref=assertion.ref" \
  --attribute-condition "assertion.repository_id == '1440599331' && assertion.repository_owner_id == '71444900' && assertion.ref == 'refs/heads/master' && assertion.event_name in ['push', 'schedule', 'workflow_dispatch']"

# 4. Let that repository (numeric id 1440599331 = CT-Zodiako/banco-proyectos-unimayor), and nothing else, act as the deploy service account
gcloud iam service-accounts add-iam-policy-binding "$SA" --project "$PROJECT_ID" \
  --role roles/iam.workloadIdentityUser \
  --member "principalSet://iam.googleapis.com/projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github/attribute.repository_id/1440599331"

# 5. The two values to send to the repository admin
gcloud iam workload-identity-pools providers describe banco-proyectos --project "$PROJECT_ID" --location global \
  --workload-identity-pool github --format 'value(name)'   # GCP_WORKLOAD_IDENTITY_PROVIDER
echo "$SA"                                                  # GCP_DEPLOY_SERVICE_ACCOUNT
```

Why those roles: Firebase Hosting Admin uploads and releases Hosting; Firebase Rules Admin publishes `firestore.rules`; Cloud Datastore Index Admin because the CLI checks
the `datastore.indexes.*` permissions before any `firestore` deploy, rules included; API Keys Viewer because Firebase requires it to deploy with the CLI. The two values
are identifiers, not secrets: send them to the repository admin by any channel. The first looks like
`projects/<number>/locations/global/workloadIdentityPools/github/providers/banco-proyectos`.

**Fallback, only if an organization policy blocks Workload Identity Federation.** Create a key for the same service account (step 2) and store it as the secret
`FIREBASE_SERVICE_ACCOUNT` of the GitHub Environment `production` (not a repository secret, which a workflow on any branch could read), leaving both variables empty:

```bash
gcloud iam service-accounts keys create /path/outside/the/repo/github-deploy.json --iam-account "$SA"
```

Paste the whole file into the secret (*Settings* → *Environments* → `production` → *Environment secrets* → *Add environment secret*), ideally entered by the owner directly, with temporary access to the
repository settings; then delete the local file. A key is a password: **never commit it and never send it over chat or e-mail in plain text**. Delete the key
(`gcloud iam service-accounts keys delete`) as soon as federation works or the key leaks. An organization policy may also block key creation; then federation is the only way.

#### Repository settings (repo admin)

1. **The environment `production`, before the merge.** GitHub → *Settings* → *Environments* → *New environment* → `production`. Under *Deployment branches and tags*
   choose *Selected branches and tags* and add the branch rule `master`, so no other branch can run the `deploy` job or read its secrets. No required reviewers (the
   deploy is automatic) and no wait timer. Create it before the first deploy: a job that names a missing environment creates it without that branch rule.
2. **The two repository variables.** GitHub → *Settings* → *Secrets and variables* → *Actions* → *Variables* → *New repository variable*: `GCP_WORKLOAD_IDENTITY_PROVIDER`
   and `GCP_DEPLOY_SERVICE_ACCOUNT` with the two values from the owner (or `gh variable set <NAME> --repo CT-Zodiako/banco-proyectos-unimayor`). They are repository
   variables, not environment variables.
3. Only for the fallback above: the environment secret `FIREBASE_SERVICE_ACCOUNT` in `production` (never a repository secret).
4. **Recommended: protect `master`.** A branch protection rule or ruleset on `master` (GitHub → *Settings* → *Rules* → *Rulesets*, or *Branches*) that requires
   a pull request and the status checks `web`, `pipelines` and `firebase` before merging. Without it, a commit can reach `master` before its `CI` passes, and the
   weekly bot commit, which deploys itself on top of whatever `master` holds, can then publish that untested commit.

No permission settings are needed: the jobs request their own `id-token: write` (deploy) and `contents: write` (release) permissions.

#### Cutover from Railway

Railway deployed the old `master` from its Dockerfile; this branch removes the Dockerfile and deploys to Firebase instead. In this order:

1. The Firebase owner runs the one-time setup and sends the two values.
2. The repo admin creates the environment `production` (branch rule `master`) and the two repository variables («Repository settings»).
3. **Turn off Railway's auto-deploy of `master` before the merge** (the Railway service → *Settings* → disconnect the repository or disable automatic deploys): `master` loses
   the Dockerfile, so a Railway build would fail.
4. Merge into `master` through a pull request with green CI.
5. Check the first deploy: *Actions* → *CI* → the push to `master` → job `deploy` green, then the live site https://proyectos-sbc-iot.web.app (Home, sign-in with an
   `@unimayor.edu.co` account, `/proyectos`, `/eventos`, `/donde-publicar`).
6. Only then delete the Railway service.

#### Deploy by hand (emergency only)

If Actions is down or the deploy configuration is broken, an owner of the Firebase project can deploy the current `master` from a clean checkout:

```bash
cd apps/banco-proyectos && npm ci && npm run build
cd ../.. && npx firebase-tools login
npx firebase-tools deploy --only hosting,firestore:rules --project proyectos-sbc-iot
```

### Versions

The app follows semantic versioning, computed by the `build` job of `deploy.yml` from git alone
([`scripts/next-version.mjs`](apps/banco-proyectos/scripts/next-version.mjs)): the latest `vX.Y.Z` tag and the
[Conventional Commits](https://www.conventionalcommits.org/) since it, including the commits a merge commit brought in. Nothing is committed back to `master`: the git tags are the source of truth, and the
`version` in `apps/banco-proyectos/package.json` (`1.0.0`) is only the starting point and is not updated.

| Commits deployed since the latest tag | Next version |
|---|---|
| No tag yet | exactly `1.0.0` |
| A breaking change (`feat!: …`, any `type!:`, or a `BREAKING CHANGE:` footer) | major: `1.1.1` → `2.0.0` |
| A `feat` | minor: `1.0.0` → `1.1.0` |
| A `fix` or `perf` | patch: `1.1.0` → `1.1.1` |
| Only other types (`chore(data): …` of the weekly bot, `docs`, `ci`, `test`, `chore`, `refactor`, merge commits) | no change, no release |

Mixed commits take the highest bump. The version is passed to the build (`APP_VERSION`) and shown discreetly in the footer of every page, «v1.1.0», linking to
its GitHub Release. A local build without `APP_VERSION` shows «dev». Only after the deploy really went live (not when the freshness check skipped it), the job
`release` creates the tag `vX.Y.Z` on the deployed commit and its GitHub Release, listing the breaking changes, features and fixes with their short SHAs. A deploy
with nothing to bump (for example the weekly data refresh) keeps the current version and creates no tag. A version whose deploy failed or was skipped is not lost:
the next deploy counts those commits again from the same tag. If the `release` job fails after a deploy went live, the footer link of that version leads to a missing
Release (404) until it is published: re-run the `release` job (within a day, while the notes artifact lasts) or start *Actions* → *Deploy* → *Run workflow* on `master`.
Two deploys that went live with the same version publish its Release once; the second one stops with a notice.

See every version and its changes in *Releases* on the repository page (https://github.com/CT-Zodiako/banco-proyectos-unimayor/releases), or with
`gh release list --repo CT-Zodiako/banco-proyectos-unimayor`. To preview the next version locally: `cd apps/banco-proyectos && node scripts/next-version.mjs`.

## Automatic data refresh

Every run of the weekly workflow refreshes only the **public** data:

1. Journals: runs the Python tests and the page-logic tests (`publicar-*.test.mjs`), downloads DOAJ, rebuilds `publicar-catalog.json` with the SCImago CSV stored in the
   repository. `publicar-data.json` is left untouched: it only keeps the journals matched by some project, which needs the private projects.
2. Events: runs the Python tests and the page-logic tests (`eventos-*.test.mjs`), rebuilds `eventos.json` with `--require-all-sources` (WikiCFP, ccf-deadlines, Devpost and
   the manual file), and checks it with `eventos-data.test.mjs`.
3. Commits whatever was refreshed (`publicar-catalog.json` and `eventos.json` in `apps/banco-proyectos/public/data`) to the branch it ran on (`master` for the schedule) as
   `chore(data): refresh journals and events <date>`.
4. Deploys what it pushed to Firebase (job `deploy`, see «CI/CD»): only on `master`, only when it pushed data, even if the run ends red because one app failed.

The per-project data (journal matches, event profiles) is refreshed by hand with the private projects, then loaded with the importer.

An app whose tests, download or build fails keeps its previous data, and the run ends as failed, so GitHub e-mails
the owner. A source outage never publishes an emptier catalog: the journal build refuses an empty DOAJ/SCImago join,
and the event build refuses to write when any public source fails.

- **Events cleaning.** After de-duplicating and dropping expired events, the pipeline's `clean_events` step strips source markers from titles (`AAIE--EI 2027` → `AAIE 2027`)
  and merges duplicate conferences; the build prints `deduplicated N events, cleaned M titles`. Rules and examples:
  [`pipelines/eventos/README.md`](pipelines/eventos/README.md#duplicates-and-expiry).
- **Journals** combine two sources: DOAJ (open access, no fees; downloaded every run) and the SCImago ranking (quartiles; versioned CSV).
  Matching to projects: [`pipelines/donde-publicar/README.md`](pipelines/donde-publicar/README.md#how-journals-are-matched).

**Once a year, update SCImago by hand.** SCImago blocks scripted downloads and publishes a new ranking yearly.
Download it as described in [`pipelines/donde-publicar/README.md`](pipelines/donde-publicar/README.md#regenerate-the-data),
replace `pipelines/donde-publicar/data/raw/scimago/scimagojr.csv`, commit it, and run the workflow. The journal page shows
the dates in use ("DOAJ: 2026-11-09 · SCImago: edición 2025").

## Contributing

1. Branch from `master` (for example `feat/…`, `fix/…`, `docs/…`).
2. Commit with [Conventional Commits](https://www.conventionalcommits.org/), as the history does: `feat(proyectos): …`, `fix(eventos): …`, `perf: …`, `docs: …`, `ci: …`, `chore(data): …` (the data bot).
3. Run `npm run lint` and `npm test` (and the pipeline tests if you touched `pipelines/`) before pushing.
4. Open a pull request and wait for **CI green**; then merge to `master`. Never merge red. The merge deploys to production when its CI passes.

## Repository notes

- `odd/` holds feature specifications and decision logs.
- The original documents of the project bank are private (`~/banco-proyectos-privado/sources-banco-proyectos`), not in the repository.
- `.backup/` (ignored) keeps the empty Git repository the project bank came with (no commits, no remote).
