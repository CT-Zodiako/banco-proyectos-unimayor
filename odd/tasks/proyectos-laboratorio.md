# Proyectos del banco de ideas del laboratorio

Add the ideas of `ideas-investigacion-laboratorio.xlsx` (sheet `Ideas`, 115 rows) to the project catalog as full projects, without duplicates.
Branch: `feat/proyectos-laboratorio`. Source data extracted to JSON with a stdlib reader (no openpyxl).

## Specs

- S1. "agrega los proyectos del archivo /Users/stivensantoniodioniziosolarte/proyectos/banco-proyectos-unimayor/ideas-investigacion-laboratorio.xlsx" — every idea of sheet `Ideas` becomes a catalog project, filed under the existing area named in its `Área` column.
- S2. "verifica que no esten repetidos" — no new project repeats an existing project or another new project. Duplicate check done: no exact title match; highest similarity to an existing project 0.19 (token Jaccard, title + problem).
- S3. SBC-2, RED-2 and SCF-2 (the source flags them as the same idea) — user chose "Fusionarlas en un proyecto": one project combining node / network / cyber-physical angles. Result: 113 new projects.
- S4. Five ideas with a thematic neighbor in the catalog (DIS-3, VID-4, NEU-1, DIS-1, DIS-2) — user chose "Sí, agregarlas"; their text must state the technical angle that differs from the neighbor.
- S5. Content depth — user chose "Completos como los actuales": each project has every field existing projects have (hardware_tabla, software_tabla, objetivos, habilidades, pasos, etc.), authored from the idea's Problema, Hipótesis, Qué se podría proteger, Experimento y métrica, Tecnologías clave, Recursos necesarios, Riesgo principal, Financiación, Aliados.
- S6. Catalog bookkeeping stays consistent: ids, areas registry, generated projects index, counts in README/tests, lint and tests pass.

## Tasks

- T0. Tint hardware/software tables (prior request, same session) — done, commit 9ed501c.
- T1. Map conventions and checks (explore) — done.
- T2..Tn. Author projects per area family — BLOCKED: the source is a patent-sensitive idea bank and the repository and site are public; waiting for the user to consult intellectual property.

## Log

- L1. User: "agrega los proyectos del archivo /Users/stivensantoniodioniziosolarte/proyectos/banco-proyectos-unimayor/ideas-investigacion-laboratorio.xlsx y verifica que no esten repetidos"
- L2. User answers: repeated SBC-2/RED-2/SCF-2 → "Fusionarlas en un proyecto"; neighbors → "Sí, agregarlas"; detail → "Completos como los actuales".
- L3. Evidence: xlsx has 115 ideas, 23 areas × 5, 6 families; all `Estado` = "Idea". Existing catalog: 286 projects (proj_001–proj_286).
- L4. Blocker: the xlsx is the «Banco de ideas de investigación con potencial de patente»; its Léame says «Novedad absoluta: no publique, no presente en congresos ni divulgue la idea antes de presentar la solicitud». The repository is PUBLIC and .gitignore already marks the idea bank «never publish». Adding the ideas to the catalog would disclose them.
- L5. User decision: «Esperar a consultar» — everything paused until intellectual property is consulted. Do not commit this document with idea content; it holds only ids.
