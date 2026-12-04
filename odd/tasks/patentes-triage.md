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

## Log
- L1: «se va hacer lo siguiente: 1) vas a verificar todos los proyectos y cuales son patentables y cuales no. 2) vas a dejar las mas probables para patentes en la sesión de proyectos de patentes, verifica navegando en egolite la probabilidad de que estos proyectos sean patentables. 3) el resto de proyectos pasalos a proyectos de investigacion y quitale la categoria de proyectos de laboratorio, dejalos como proyectos de investigacion y proyectos de patente. 4) a los proyectos que quedan en proyectos de investigacion que queden con el mismo diseño y estilo de esa sesion al igual que los que se queden en la sesion de proyectos de patente con este diseño y estilo»
- L2: user answers: criterion «Puntaje + búsqueda de anterioridades»; amount «Los ~100 más probables»; ideas «Completarlas con hardware, software y pasos».
