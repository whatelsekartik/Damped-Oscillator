import math
import unittest

from app import create_app
from oscillator.analysis import build_analysis


def payload(**overrides):
    base = {"m": 1, "c": 0.4, "k": 4, "y0": 1, "v0": 0,
            "start": 0, "end": 12, "samples": 121, "mode": "mechanical"}
    base.update(overrides)
    return base


class AnalysisTests(unittest.TestCase):
    def setUp(self):
        self.client = create_app().test_client()

    def test_plot_points_keep_original_fields_and_add_derivatives(self):
        data = self.client.post("/api/solve", json=payload()).json
        point = data["plot"]["points"][10]
        self.assertEqual(set(point), {"t", "y", "v", "a"})
        # v is the exact derivative: check against a central difference.
        pts = data["plot"]["points"]
        h = pts[11]["t"] - pts[9]["t"]
        numeric = (pts[11]["y"] - pts[9]["y"]) / h
        self.assertAlmostEqual(numeric, pts[10]["v"], delta=0.05)

    def test_analysis_underdamped_is_verified_with_rk4_trajectory(self):
        analysis = self.client.post("/api/solve", json=payload()).json["analysis"]
        self.assertEqual(analysis["status"], "verified")
        self.assertEqual(analysis["damping_case"], "underdamped")
        rk4 = analysis["verification"]["rk4"]
        self.assertTrue(rk4["performed"])
        self.assertEqual(len(rk4["trajectory"]), 121)
        self.assertLess(rk4["max_trajectory_difference"], 1e-6)
        self.assertTrue(analysis["eigenvalues_match_roots"])

    def test_analysis_rlc_mode_uses_same_mathematics(self):
        a = self.client.post("/api/solve", json=payload()).json["analysis"]
        b = self.client.post("/api/solve", json=payload(mode="rlc")).json["analysis"]
        self.assertEqual(a, b)

    def test_stiff_system_reports_skipped_rk4(self):
        analysis = build_analysis(1, 5e6, 1, 1, 0, 0, 10, 50)
        self.assertEqual(analysis["status"], "skipped")
        self.assertFalse(analysis["verification"]["rk4"]["performed"])
        self.assertIn("skipped", analysis["verification"]["rk4"]["reason"])

    def test_nonzero_start_skips_trajectory_but_keeps_checks(self):
        analysis = build_analysis(1, 0.4, 4, 1, 0, 1, 5, 41)
        rk4 = analysis["verification"]["rk4"]
        self.assertTrue(rk4["performed"])
        self.assertIsNone(rk4["trajectory"])

    def test_free_motion_has_no_damping_ratio(self):
        analysis = build_analysis(1, 0, 0, 1, 2, 0, 5, 21)
        self.assertIsNone(analysis["damping_ratio"])
        self.assertTrue(math.isclose(analysis["wronskian"]["at_zero"], 1.0))

    def test_special_cases_and_high_frequency_partial_rk4_check(self):
        cases = (
            ((1, 0, 4, 1, 0, 0, 12, 121), "undamped"),
            ((1, 2, 0, 1, 0, 0, 12, 121), "zero_stiffness"),
            ((1, 0, 0, 1, 2, 0, 12, 121), "free_motion"),
            ((1, 5, 4, 1, 0, 0, 8, 121), "overdamped"),
            ((1, 4, 4, 1, 0, 0, 8, 121), "critical"),
        )
        for parameters, expected_case in cases:
            with self.subTest(expected_case=expected_case):
                analysis = build_analysis(*parameters)
                self.assertEqual(analysis["damping_case"], expected_case)
                self.assertEqual(analysis["status"], "verified")
                self.assertTrue(analysis["verification"]["rk4"]["trajectory"])

        high_frequency = build_analysis(
            0.1, 0.4, 1_000_000, 1, 0, 0, 60, 601
        )
        rk4 = high_frequency["verification"]["rk4"]
        self.assertEqual(high_frequency["status"], "comparison")
        self.assertTrue(rk4["performed"])
        self.assertIsNone(rk4["trajectory"])
        self.assertIn("only the t = 1 and t = 2 checks were run", rk4["reason"])


if __name__ == "__main__":
    unittest.main()
