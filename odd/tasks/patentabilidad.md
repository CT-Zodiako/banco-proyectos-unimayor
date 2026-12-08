# Metodología de patentabilidad y estudio de los 100 proyectos
Objective: recalcular la probabilidad, documentar una metodología original de búsqueda de patentabilidad (Word), convertirla en una skill y aplicarla al banco de patentes; branch: feat/firebase-total.
Delivery: work-unit commits on the feature branch; push/PR/merge are the user's call. Private data stays in ~/banco-proyectos-privado.

## Specs
- S1: «recalcula la probabilidad»
- S2: «redacta una metodologia de patentabilidad original en un documento en word con diagramas esquemas graficas entre otros para que sea un documento entendible y didactico, que sea una metodologia de buenas practicas de busqueda de patentabilidad e incluso con citaciones de esas busquedas metodologicas»
- S3: «luego de armar el documento desarrolla una skills para la busqueda profecional de patentabilidad»
- S4: «para terminar aplica esta skills para la paguina de banco de proyectos y cumplan con el estudio de patentabilidad profesional»

- S5: «vamos a subir la busqueda de patetes al nivel "Alta" segun la metodologia MEPAT-U, haz la busqueda en egolite para que la revicion sea rapida, al igaual que varios agentes para que sea una buena busqueda sistematica, vamos a trabajar en local y luego hacemos el despliegue cuando se haya revisado»

## Tasks
- T1 (S1, S2): investigar fuentes y definir la metodología y su rúbrica de puntaje (inline + web). Commit: —
- T2 (S2): documento Word con diagramas, esquemas y gráficas, con citas verificadas (inline, python-docx). Commit: —
- T3 (S3): skill `busqueda-patentabilidad` (SKILL.md y referencias). Commit: —
- T4 (S4, S1): T4a fichas, conceptos y escalera de 3 consultas en inglés por proyecto (4 redactores, private-work/patent-study/q-N.json); T4b recolección en ego-lite (top 10 por consulta con resumen); T4c análisis X/Y/A, comparación, nivel inventivo y puntajes por proyecto (4 redactores, study-N.json); T4d puntaje y probabilidad con score.py. Commit: —
- T5 (S4): estudio de patentabilidad en la página (UI + pruebas), carga a Firestore, verificación en ego-lite. Commit: —
- T6 (S5): prueba de factibilidad en ego-lite de fuentes adicionales (Espacenet u otra base de patentes, literatura no patente) y de extracción de reivindicaciones, CPC y resumen completo de Google Patents. Commit: —
- T7 (S5): recolección sistemática en ego-lite por proyecto: reivindicaciones completas de los documentos más cercanos, CPC reales, segunda base de patentes y literatura no patente (Crossref/otra). Commit: —
- T8 (S5): reanálisis por varios redactores con reivindicaciones y todas las fuentes (códigos X/Y/A, comparación, nivel inventivo, puntajes). Commit: —
- T9 (S5): fusión, puntaje, confianza «Alta» solo si se cumple la definición de MEPAT-U (3 niveles con resultados, más de dos fuentes, análisis de reivindicaciones); UI de fuentes y reivindicaciones; pruebas; carga a Firestore para ver en local; auditoría en ego-lite. Commit: —

## Log
- L1: «recalcula la probabilidad, redacta una metodologia de patentabilidad original en un documento en word con diagramas esquemas graficas entre otros para que sea un documento entendible y didactico, que sea una metodologia de buenas practicas de busqueda de patentabilidad e incluso con citaciones de esas busquedas metodologicas, luego de armar el documento desarrolla una skills para la busqueda profecional de patentabilidad y para terminar aplica esta skills para la paguina de banco de proyectos y cumplan con el estudio de patentabilidad profesional»
- L2: «vamos a subir la busqueda de patetes al nivel "Alta" segun la metodologia MEPAT-U, haz la busqueda en egolite para que la revicion sea rapida, al igaual que varios agentes para que sea una buena busqueda sistematica, vamos a trabajar en local y luego hacemos el despliegue cuando se haya revisado»
