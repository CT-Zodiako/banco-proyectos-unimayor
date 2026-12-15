# Todo en Firebase: registro institucional y dos bancos

Move the whole product to Firebase (Hosting + Auth + Firestore, Spark plan, no server). Entering the project bank requires registering with an @unimayor.edu.co Google account; after that there are two banks, «Proyectos de investigación» and «Proyectos de patentes». Keep the current design and styles. Supersedes the Express/Railway API of `odd/tasks/banco-ideas-privado.md` (apps/ideas-api is removed in the last phase).
Branch: `feat/firebase-total`.

## Specs

- S1. "vamos a montar todo el firebase, toda la infraestructura tanto los proyectos patentables como los no patentables" — Firebase Hosting serves the app; Firebase Auth (Google) and Firestore hold both kinds of projects. No server code (user chose «Hosting + Auth + Firestore, sin servidor», Spark plan).
- S2. "para entrar al banco de proyectos debe hacer el registro con el correo intitucional" — the project bank requires sign-in AND registration with an @unimayor.edu.co account (verified email). User chose scope «Solo el banco de proyectos»: Home, Eventos académicos, Dónde publicar, Mis oportunidades, Acerca and Contacto stay public. Enforcement is in Firestore rules (server side), not only in the UI.
- S3. "despues del registro debe contar con dos bancos, el primero que diga proyectos de investigacion y la otra diga proyectos de patentes" — two banks with exactly these names. User chose: «Proyectos de investigación» = the 286 bank projects; «Proyectos de patentes» = the lab ideas and research lines with patent potential.
- S4. "deja todo el diseño y estilo que ya tiene el aplicativo" — same components, tokens and layout (design/system.md); no restyle.
- S5. User chose «Moverlos a Firestore (privados desde ahora)» for the 286 projects: they leave the public site and the new versions of the code; what is already in the git history stays public (to be handled with intellectual property).
- S6. Agent-owned decisions: registration = a `users/{uid}` document created at first sign-in (rules allow it only for the signed-in institutional user); reads of both banks require that document; clients never write the banks. Data lives in few chunked documents (Spark allows 50k reads/day; one document per project would burn it). Finders (Eventos, Dónde publicar) stay public: their project-specific features (project selector, affinity ranking) need the private projects, so they are available only after sign-in and the public JSON loses its `projects` list.

## Tasks

- T1. S2,S6 — Firestore rules + tests against the Firebase emulator (needs Java). HIGH RISK (item 2). Commit: —
- T2. S1,S2,S6 — Firebase client: config from env, Google sign-in (`hd` hint), registration, auth state, access layer for the banks (Firestore reads, chunked docs). Commit: —
- T3. S2,S3,S4 — UI: auth gate for the bank routes, navbar/home entries «Proyectos de investigación» and «Proyectos de patentes», `/patentes` bank (reuse the ideas page), tests. Commit: —
- T4. S5,S6 — Import scripts (local, Admin SDK): 286 projects and the patent bank to Firestore chunked docs. Never committed data. HIGH RISK (item 1). Commit: —
- T5. S1 — `firebase.json` (Hosting, SPA rewrite, headers), `.firebaserc`, GitHub deploy workflow, remove Railway/Nginx/Docker and apps/ideas-api, README. HIGH RISK (item 5). Commit: —
- T6. S5,S6 — Remove the public copies: `src/data` projects, `publicar-data.json` `projects`, `pipelines/donde-publicar/data/projects.json`; adapt finders, Home, global search, pipelines (weekly workflow) and tests to fixtures. HIGH RISK (items 1,3). Needs the user's go-ahead after T4 is verified against the real Firebase project. Commit: —

## Log

- L1. User: "vamos a montar todo el firebase, toda la infraestructura tanto los proyectos patentables como los no patentables y vamos hacer que para entrar al banco de proyectos debe hacer el registro con el correo intitucional al acceder despues del registro debe contar con dos bancos, el primero que diga proyectos de investigacion y la otra diga proyectos de patentes, deja todo el diseño y estilo que ya tiene el aplicativo"
- L2. User answers: infrastructure «Hosting + Auth + Firestore, sin servidor»; banks «Investigación = 286 proyectos; Patentes = ideas y líneas»; scope «Solo el banco de proyectos»; 286 projects «Moverlos a Firestore (privados desde ahora)».
- L3. Evidence: the 286 projects are in `src/data/projects`, in `public/data/publicar-data.json` (`projects`, 286) and in `pipelines/donde-publicar/data/projects.json` (1.5 MB), all committed. Consumers: Home, ProjectsPage, ProjectDetail, CompareProjects, GlobalSearchDialog, useProjects. No Java in the machine (rules tests need the emulator).
