# Patentes triage — which projects are patentable, and the two banks
Feature: classify the 401 items of the patent bank (115 laboratory ideas + 286 research lines), keep the most probable ~100 in «Proyectos de patentes», move the rest to «Proyectos de investigación».
Data is private (`~/banco-proyectos-privado`, Firestore); never commit it.

## Specs
- S1: «vas a verificar todos los proyectos y cuales son patentables y cuales no.»
- S2: «vas a dejar las mas probables para patentes en la sesión de proyectos de patentes, verifica navegando en egolite la probabilidad de que estos proyectos sean patentables.» Criterion chosen by the user: «Puntaje + búsqueda de anterioridades»; amount chosen: «Los ~100 más probables».
- S3: «el resto de proyectos pasalos a proyectos de investigacion y quitale la categoria de proyectos de laboratorio, dejalos como proyectos de investigacion y proyectos de patente.» The user chose for the ideas without hardware, software or steps: «Completarlas con hardware, software y pasos».
- S4: «a los proyectos que quedan en proyectos de investigacion que queden con el mismo diseño y estilo de esa sesion al igual que los que se queden en la sesion de proyectos de patente con este diseño y estilo»

## Tasks
- T1 (S1): triage score of the 401 items from the bank data → ranking and ~140 candidates. Route: inline.
- T2 (S2): prior-art check of the candidates in Google Patents, in ego-lite → probability Alta/Media/Baja per candidate; final ~100. Route: inline (browser).
- T3 (S3): convert the laboratory ideas that are not kept as patents into research projects (hardware, software, steps, objectives, applications, no «laboratorio» category). Route: inline or writers (disjoint batches).
- T4 (S3, S4): data model + UI: patent bank = selected items only; research bank = 286 + converted ideas, same design; finder data for the new projects; tests. Route: inline.
- T5: import to Firestore (new Firebase CLI login), deploy, verify in ego-lite.

## Conversion format (T3)
Input: `private-work/input_N.json` (git-excluded, private): laboratory ideas (spreadsheet columns under `data`). Output: `private-work/converted/batch_N.json`, a JSON array with one object per idea, in the same order, with exactly the fields of a research project of the project bank:
`source_id` (the idea id, e.g. "SBC-1"), `titulo` («<emoji> Proyecto <N>: <title>»; N starts at the number given in the task and goes up by 1; one fitting emoji), `descripcion` («Problema: …\n\nDescripción: …», 1–2 sentences each, plain language, from the idea's Problema and Tecnologías clave), `area` (copy the idea's «Área»), `sector` (application sector in Spanish, like «Salud médica y hospitalaria - Neurología»), `nivel` («Intermedio», «Intermedio-Avanzado» or «Avanzado», from the idea's TRL/Viabilidad), `duracion` «Un semestre», `presupuesto` «Bajo costo», `hardware` (array of «Componente (Categoría | Función (N unidad/es).)» strings, 4–8 items), `hardware_tabla` (array of {componente, categoria, funcion} equal to `hardware`), `software` (array of «Herramienta: Tipo - Uso» strings, 3–6 items), `software_tabla` (array of {herramienta, tipo, descripcion}), `habilidades` (4–6 short strings), `objetivos` (array: «🎯 Objetivo General: …», «📌 Objetivos Específicos:», then 3–4 strings «• …»), `pasos` (exactly: «Análisis de requisitos», «Diseño de la solución», «Implementación y pruebas», «Validación y sustentación»), `aplicaciones` (array with the sector), `referencias` [] .
Rules: write a research project that a student team can build in one semester with low-cost parts, from the idea's own technologies and resources; do not include the patent strategy (hypothesis of novelty, what could be protected, protection type, priority, search keywords, financing) and do not mention «patente» or «laboratorio»; Spanish; no invented citations. Mark nothing as copied: the text is new.

## Log
- L1: «se va hacer lo siguiente: 1) vas a verificar todos los proyectos y cuales son patentables y cuales no. 2) vas a dejar las mas probables para patentes en la sesión de proyectos de patentes, verifica navegando en egolite la probabilidad de que estos proyectos sean patentables. 3) el resto de proyectos pasalos a proyectos de investigacion y quitale la categoria de proyectos de laboratorio, dejalos como proyectos de investigacion y proyectos de patente. 4) a los proyectos que quedan en proyectos de investigacion que queden con el mismo diseño y estilo de esa sesion al igual que los que se queden en la sesion de proyectos de patente con este diseño y estilo»
- L2: user answers: criterion «Puntaje + búsqueda de anterioridades»; amount «Los ~100 más probables»; ideas «Completarlas con hardware, software y pasos».
