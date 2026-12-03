"""Build the JSON files read by the React app (apps/banco-proyectos/public/data) from the project bundle, the DOAJ CSV
and the SCImago CSV.

publicar-data.json holds the journals suggested for the bank projects (the projects and their matches go to a private file, see --projects-out); publicar-catalog.json holds every
diamond open access journal with a SCImago quartile (fetched on demand by the catalog tab).

Usage (from the repository root):
    python3 -E -m pipeline.build
"""

import argparse
import datetime
import json
import pathlib
import re
import sys

from pipeline import donde_publicar as dp

ROOT = pathlib.Path(__file__).resolve().parent.parent
EDITION = re.compile(r"Total Docs\. \((\d{4})\)")
# Vite copies public/ to the site root, so the React app fetches these files at runtime from /data/. The generated data
# stays committed and deploy needs no Python.
DATA_DIR = ROOT.parents[1] / "apps" / "banco-proyectos" / "public" / "data"
DEFAULT_OUT = DATA_DIR / "publicar-data.json"
DEFAULT_CATALOG_OUT = DATA_DIR / "publicar-catalog.json"


def scimago_edition(path):
    """Year of the SCImago ranking, read from its "Total Docs. (YYYY)" column; None when the header has no year."""
    with path.open(encoding="utf-8-sig", newline="") as handle:
        match = EDITION.search(handle.readline())
    return int(match.group(1)) if match else None


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--projects", default=ROOT / "data/projects.json", type=pathlib.Path,
                        help="PRIVATE bank projects export (a local copy, not in the repository); without it no project matches are made")
    parser.add_argument("--projects-out", default=ROOT / "data/private/finder-revistas.json", type=pathlib.Path,
                        help="where the projects with their journal matches go: private, never part of the public JSON")
    parser.add_argument("--doaj", default=ROOT / "data/raw/doaj/journals.csv", type=pathlib.Path)
    parser.add_argument("--scimago", default=ROOT / "data/raw/scimago/scimagojr.csv", type=pathlib.Path)
    parser.add_argument("--templates", default=ROOT / "data/templates.json", type=pathlib.Path,
                        help="optional output of pipeline.templates; missing means no templates")
    parser.add_argument("--doaj-date", type=datetime.date.fromisoformat, default=None,
                        help="YYYY-MM-DD when the DOAJ CSV was downloaded (default: the file's modification day)")
    parser.add_argument("--out", default=DEFAULT_OUT, type=pathlib.Path)
    parser.add_argument("--catalog-out", default=DEFAULT_CATALOG_OUT, type=pathlib.Path)
    args = parser.parse_args(argv)

    for path in (args.doaj, args.scimago):
        if not path.is_file():
            print(f"error: missing input file {path}", file=sys.stderr)
            return 1

    if args.projects.is_file():
        raw_projects = json.loads(args.projects.read_text(encoding="utf-8"))
    else:
        print(f"warning: no projects file {args.projects}: the journals are refreshed without project matches", file=sys.stderr)
        raw_projects = []
    projects = [dp.normalize_project(p) for p in raw_projects]
    with args.doaj.open(encoding="utf-8", newline="") as handle:
        doaj = dp.load_doaj(handle)
    with args.scimago.open(encoding="utf-8-sig", newline="") as handle:
        scimago = dp.load_scimago(handle)
    journals = dp.build_journals(doaj, scimago)
    if not journals:
        print("error: no DOAJ journal without fees has a SCImago quartile; "
              f"{args.out.name} and {args.catalog_out.name} were not written", file=sys.stderr)
        return 1
    doaj_date = args.doaj_date or datetime.date.fromtimestamp(args.doaj.stat().st_mtime)
    templates = {}
    if args.templates.is_file():
        templates = json.loads(args.templates.read_text(encoding="utf-8")).get("journals", {})
    for journal in journals:
        journal["templates"] = templates.get(journal["id"], [])

    used = set()
    for project in projects:
        tech, domain = dp.project_themes(project)
        project["themes"] = {"tech": tech, "domain": domain}
        project["matches"] = dp.match_project(project, journals)
        used.update(m["journal_id"] for m in project["matches"])

    keep = ("id", "title", "issns", "url", "doaj_url", "author_instructions_url", "aims_scope_url", "templates", "scimago_url", "publisher",
            "country", "languages", "license", "review", "weeks_to_publication", "quartile", "sjr", "h_index",
            "categories", "publindex", "themes")
    def slim(journal):
        return {k: journal.get(k) for k in keep}

    payload = {
        "generated": datetime.date.today().isoformat(),
        "sources": {"doaj_free_journals": len(doaj), "scimago_ranked_issns": len(scimago),
                    "diamond_ranked_journals": len(journals), "doaj_downloaded": doaj_date.isoformat(),
                    "scimago_edition": scimago_edition(args.scimago)},
        "themes": {theme: spec["label"] for theme, spec in dp.THEMES.items()},
        # The projects are private (Firestore, after sign-in): the public file never carries them.
        "projects": [],
        "journals": [slim(j) for j in journals if j["id"] in used],
    }
    if projects:
        # publicar-data.json only keeps the journals that some project matches, so without the private projects it is left untouched
        # (an empty one would orphan the matches the signed-in finder reads from Firestore). Only the catalog is refreshed.
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(dp.render_json(payload), encoding="utf-8")
        args.projects_out.parent.mkdir(parents=True, exist_ok=True)
        args.projects_out.write_text(dp.render_json(projects), encoding="utf-8")
    else:
        print(f"note: {args.out.name} was not rewritten (it needs the private projects)", file=sys.stderr)
    catalog = [slim(j) for j in journals if not dp.is_humanities_led([c["name"] for c in j["categories"]])]
    args.catalog_out.parent.mkdir(parents=True, exist_ok=True)
    args.catalog_out.write_text(dp.render_json(catalog), encoding="utf-8")
    print(f"projects={len(projects)} doaj_free={len(doaj)} diamond_ranked={len(journals)} "
          f"journals_used={len(used)} catalog={len(catalog)} out={args.out}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
