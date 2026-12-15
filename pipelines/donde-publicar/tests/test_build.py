"""Tests for pipeline.build (stdlib unittest, no network): JSON outputs, per-source dates and the empty-catalog guard."""

import contextlib
import io
import json
import os
import pathlib
import shutil
import tempfile
import unittest

from pipeline import build
from tests.test_donde_publicar import SCIMAGO_HEADER, doaj_csv

PROJECT = {"id": "proj_001", "titulo": "🌾 Proyecto 1: Monitoreo agrícola IoT con MQTT", "area": "SBC-IoT",
           "sector": "Agricultura", "descripcion": "", "objetivos": []}
DIAMOND = {"Journal title": "Sensores Abiertos", "Journal EISSN (online version)": "1111-1111", "APC": "No",
           "Has other fees": "No", "Languages in which the journal accepts manuscripts": "Spanish, English"}
RANKED = ('1;9;"Sensores Abiertos";journal;"11111111";Pub;Yes;Yes;0,3;Q3;10;1;Colombia;Latin America;2020;'
          '"Computer Networks and Communications (Q3)";"Computer Science"')


class BuildTest(unittest.TestCase):
    def setUp(self):
        self.tmp = pathlib.Path(tempfile.mkdtemp())
        self.projects = self.tmp / "projects.json"
        self.projects.write_text(json.dumps([PROJECT]), encoding="utf-8")
        self.doaj = self.tmp / "journals.csv"
        self.doaj.write_text(doaj_csv([DIAMOND]).getvalue(), encoding="utf-8")
        self.scimago = self.tmp / "scimagojr.csv"
        self.write_scimago(SCIMAGO_HEADER, [RANKED])
        self.out = self.tmp / "data" / "publicar-data.json"
        self.catalog = self.tmp / "data" / "publicar-catalog.json"

    def tearDown(self):
        shutil.rmtree(self.tmp)

    def write_scimago(self, header, lines):
        self.scimago.write_text("\ufeff" + "\n".join([header] + lines) + "\n", encoding="utf-8")

    def run_build(self, *extra):
        stdout, stderr = io.StringIO(), io.StringIO()
        with contextlib.redirect_stdout(stdout), contextlib.redirect_stderr(stderr):
            code = build.main(["--projects", str(self.projects), "--doaj", str(self.doaj), "--scimago",
                               str(self.scimago), "--templates", str(self.tmp / "none.json"), "--out", str(self.out),
                               "--catalog-out", str(self.catalog), "--projects-out", str(self.tmp / "private" / "finder.json"), *extra])
        return code, stdout.getvalue(), stderr.getvalue()

    def payload(self):
        text = self.out.read_text(encoding="utf-8")
        self.assertNotIn("window.", text)
        return json.loads(text)

    def test_without_the_private_projects_only_the_catalog_is_refreshed(self):
        self.out.parent.mkdir(parents=True)
        self.out.write_text('{"kept": true}\n', encoding="utf-8")
        code, stdout, stderr = self.run_build("--projects", str(self.tmp / "missing-projects.json"))
        self.assertEqual(code, 0)
        self.assertEqual(self.out.read_text(encoding="utf-8"), '{"kept": true}\n')
        self.assertIn("warning: no projects file", stderr)
        self.assertTrue(self.catalog.is_file())
        self.assertFalse((self.tmp / "private" / "finder.json").exists())

    def test_records_doaj_date_option_and_scimago_edition_from_header(self):
        code, stdout, stderr = self.run_build("--doaj-date", "2026-11-09")
        self.assertEqual((code, stderr), (0, ""))
        self.assertTrue(stdout.startswith("projects=1 doaj_free=1 diamond_ranked=1 "))
        sources = self.payload()["sources"]
        self.assertEqual(sources["doaj_downloaded"], "2026-11-09")
        self.assertEqual(sources["scimago_edition"], 2025)
        self.assertEqual(sources["doaj_free_journals"], 1)
        self.assertEqual(sources["diamond_ranked_journals"], 1)

    def test_doaj_date_defaults_to_the_file_modification_day(self):
        stamp = 1793664000  # 2026-11-03 00:00 UTC; noon local time keeps the day in any time zone
        os.utime(self.doaj, (stamp + 12 * 3600, stamp + 12 * 3600))
        code, _, _ = self.run_build()
        self.assertEqual(code, 0)
        self.assertEqual(self.payload()["sources"]["doaj_downloaded"], "2026-11-03")

    def test_scimago_header_without_year_gives_no_edition(self):
        self.write_scimago(SCIMAGO_HEADER.replace("Total Docs. (2025)", "Total Docs."), [RANKED])
        code, _, _ = self.run_build("--doaj-date", "2026-11-09")
        self.assertEqual(code, 0)
        self.assertIsNone(self.payload()["sources"]["scimago_edition"])

    def test_invalid_doaj_date_exits_with_usage_error(self):
        with self.assertRaises(SystemExit) as raised, contextlib.redirect_stderr(io.StringIO()) as stderr:
            build.main(["--doaj-date", "09/11/2026"])
        self.assertEqual(raised.exception.code, 2)
        self.assertIn("--doaj-date", stderr.getvalue())

    def test_empty_join_exits_non_zero_without_writing(self):
        self.doaj.write_text(doaj_csv([]).getvalue(), encoding="utf-8")
        self.out.parent.mkdir()
        self.out.write_text("previous\n", encoding="utf-8")
        code, stdout, stderr = self.run_build("--doaj-date", "2026-11-09")
        self.assertEqual(code, 1)
        self.assertEqual(stdout, "")
        self.assertEqual(stderr, "error: no DOAJ journal without fees has a SCImago quartile; "
                                 "publicar-data.json and publicar-catalog.json were not written\n")
        self.assertEqual(self.out.read_text(encoding="utf-8"), "previous\n")
        self.assertFalse(self.catalog.exists())

    def test_missing_input_still_exits_with_its_error(self):
        self.scimago.unlink()
        code, stdout, stderr = self.run_build()
        self.assertEqual((code, stdout), (1, ""))
        self.assertEqual(stderr, f"error: missing input file {self.scimago}\n")
        self.assertFalse(self.out.exists())



class DefaultOutputTest(unittest.TestCase):
    def test_default_outputs_are_the_json_files_read_by_the_react_app(self):
        data_dir = pathlib.Path(__file__).resolve().parents[3] / "apps" / "banco-proyectos" / "public" / "data"
        self.assertEqual(build.DEFAULT_OUT, data_dir / "publicar-data.json")
        self.assertEqual(build.DEFAULT_CATALOG_OUT, data_dir / "publicar-catalog.json")

    def test_json_files_are_one_document_each_ending_with_a_newline(self):
        tmp = pathlib.Path(tempfile.mkdtemp())
        self.addCleanup(shutil.rmtree, tmp)
        case = BuildTest("test_records_doaj_date_option_and_scimago_edition_from_header")
        case.setUp()
        self.addCleanup(case.tearDown)
        code, _, stderr = case.run_build("--doaj-date", "2026-11-09")
        self.assertEqual((code, stderr), (0, ""))
        for path in (case.out, case.catalog):
            text = path.read_text(encoding="utf-8")
            self.assertTrue(text.endswith("}\n") or text.endswith("]\n"))
            self.assertNotIn("window.", text)
        self.assertEqual([j["title"] for j in json.loads(case.catalog.read_text(encoding="utf-8"))], ["Sensores Abiertos"])
