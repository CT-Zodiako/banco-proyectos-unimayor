#!/usr/bin/env python3
"""Converts the two idea-bank workbooks into the JSON that firebase/scripts/import-banks.mjs loads.

    python3 firebase/scripts/xlsx_to_json.py ideas-investigacion-laboratorio.xlsx ideas-investigacion-286-proyectos.xlsx ~/ideas-export.json

The output holds patent-sensitive text: it must live OUTSIDE this repository (the script refuses otherwise).
Needs openpyxl (pip3 install openpyxl). Excel formulas (Puntaje, Prioridad, Presupuesto) are evaluated here.
"""
import json, subprocess, sys, warnings
from pathlib import Path

import openpyxl

warnings.simplefilter("ignore")


def named_values(wb):
    out = {}
    for name, d in wb.defined_names.items():
        sheet, ref = d.attr_text.split("!")
        out[name] = wb[sheet.strip("'")][ref.replace("$", "")].value
    return out


def derive(row, names):
    """Fills the formula columns of one row (dict header -> raw value)."""
    pot = next((row[k] for k in row if k.startswith("Potencial")), None)
    af = next((row[k] for k in row if k.startswith("Afinidad")), None)
    via = next((row[k] for k in row if k.startswith("Viabilidad")), None)
    if all(isinstance(v, (int, float)) for v in (pot, af, via)):
        score = round((pot * names["peso_potencial"] + af * names["peso_afinidad"] + via * names["peso_viabilidad"]) / 5 * 100)
        row["Puntaje"] = score
        label = "Alta" if score >= names["umbral_alta"] else "Media" if score >= names["umbral_media"] else "Baja"
        row["Prioridad"] = label
    if "Presupuesto" in row and "Recursos necesarios" in row:
        text = str(row["Recursos necesarios"] or "")
        row["Presupuesto"] = next((w for w in ("Bajo", "Medio", "Alto") if text.startswith(w)), "?")
    return row


def read(path, sheet, source, id_h, title_h, prot_h):
    wb = openpyxl.load_workbook(path)
    names = named_values(wb)
    ws = wb[sheet]
    headers = [c.value for c in ws[1]]
    ideas = []
    for values in ws.iter_rows(min_row=2, values_only=True):
        if not values[0]:
            continue
        row = {h: v for h, v in zip(headers, values) if h}
        row = derive(row, names)
        data = {h: v for h, v in row.items() if v not in (None, "") and not (isinstance(v, str) and v.startswith("="))}
        ideas.append({
            "id": str(row[id_h]), "source": source, "area": row.get("Área"), "familia": row.get("Familia"),
            "titulo": str(row[title_h]), "proteccion": row.get(prot_h), "data": data,
        })
    return ideas


def main(argv):
    if len(argv) != 4:
        sys.exit(__doc__)
    lab, lines, out = argv[1], argv[2], Path(argv[3]).expanduser().resolve()
    root = Path(subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, cwd=Path(__file__).parent).stdout.strip()).resolve()
    if root in out.parents:
        sys.exit(f"Refusing to write patent-sensitive data inside the repository ({root}). Choose a path outside it.")
    ideas = read(lab, "Ideas", "idea", "ID", "Título", "Protección sugerida")
    ideas += read(lines, "Proyectos", "linea", "ID", "Título del proyecto", "Protección")
    out.write_text(json.dumps(ideas, ensure_ascii=False), encoding="utf-8")
    out.chmod(0o600)
    print(f"{len(ideas)} rows written to {out}")


if __name__ == "__main__":
    main(sys.argv)
