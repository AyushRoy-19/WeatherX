"""Unit tests for DeepMind WeatherNext model registry, grid validation, and dry rollout."""

from __future__ import annotations

import json
from pathlib import Path
import tempfile
import unittest

from ml.config import MODEL_REGISTRY, get_model_spec
from ml.data_loader import build_equirectangular_grid, create_synthetic_initial_state
from ml.inference import export_result_json, run_dry_rollout


class TestWeatherNextMLPipeline(unittest.TestCase):
    def test_model_registry_contains_core_models(self) -> None:
        self.assertIn("weathernext_2", MODEL_REGISTRY)
        self.assertIn("weathernext_2_mini", MODEL_REGISTRY)
        self.assertIn("gencast_025", MODEL_REGISTRY)
        self.assertIn("graphcast_025", MODEL_REGISTRY)

    def test_grid_shape_025_degree(self) -> None:
        spec = get_model_spec("weathernext_2")
        self.assertEqual(spec.grid_shape, (721, 1440))

    def test_equirectangular_grid_bounds(self) -> None:
        lats, lons = build_equirectangular_grid(1.0)
        self.assertEqual(len(lats), 181)
        self.assertEqual(len(lons), 360)
        self.assertEqual(lats[0], -90.0)
        self.assertEqual(lats[-1], 90.0)
        self.assertEqual(lons[0], 0.0)
        self.assertEqual(lons[-1], 359.0)

    def test_synthetic_state_validates_cleanly(self) -> None:
        spec = get_model_spec("weathernext_2_mini")
        state = create_synthetic_initial_state(spec)
        report = state.validate(spec)
        self.assertTrue(report.valid)
        self.assertEqual(report.missing_variables, ())
        self.assertEqual(report.level_count, 13)

    def test_dry_rollout_and_json_export(self) -> None:
        spec = get_model_spec("weathernext_2_mini")
        state = create_synthetic_initial_state(spec)
        result = run_dry_rollout(spec, state, lead_days=3, lat=35.6762, lon=139.6503)

        self.assertEqual(result.step_count, 12)  # 3 days * 4 steps/day (6-hourly)
        self.assertEqual(result.ensemble_members, 16)
        self.assertGreater(result.steps[-1]["temperature_2m_p90_c"], result.steps[-1]["temperature_2m_p10_c"])

        with tempfile.TemporaryDirectory() as tmpdir:
            out_path = export_result_json(result, Path(tmpdir) / "rollout.json")
            loaded = json.loads(out_path.read_text(encoding="utf-8"))
            self.assertEqual(loaded["model_id"], "weathernext_2_mini")
            self.assertEqual(len(loaded["steps"]), 12)


if __name__ == "__main__":
    unittest.main()
