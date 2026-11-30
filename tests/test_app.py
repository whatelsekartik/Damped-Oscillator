import unittest

from app import create_app


def valid_solve_payload():
    return {
        "m": 1,
        "c": 2,
        "k": 5,
        "y0": 3,
        "v0": 4,
        "start": 0,
        "end": 10,
        "samples": 101,
    }


class AppRouteTests(unittest.TestCase):
    def setUp(self):
        self.client = create_app().test_client()

    def test_homepage_serves_built_notebook_or_build_hint(self):
        response = self.client.get("/")

        self.assertEqual(response.status_code, 200)
        self.assertIn("text/html", response.content_type)
        self.assertTrue(
            b"The Damped Oscillator" in response.data
            or b"has not been built" in response.data
        )
        response.close()

    def test_health_endpoint_returns_success(self):
        response = self.client.get("/api/health")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json, {"status": "ok"})

    def test_solve_endpoint_returns_results(self):
        response = self.client.post(
            "/api/solve",
            json=valid_solve_payload()
        )

        self.assertEqual(response.status_code, 200)

        data = response.json

        self.assertIn("steps", data)
        self.assertIn("plot", data)

        self.assertEqual(len(data["steps"]), 10)
        self.assertEqual(len(data["plot"]["points"]), 101)

        points = data["plot"]["points"]

        self.assertEqual(points[0]["t"], 0)
        self.assertAlmostEqual(points[-1]["t"], 10)

    def test_solve_endpoint_passes_rlc_mode_without_changing_plot_values(self):
        payload = valid_solve_payload()
        mechanical_response = self.client.post("/api/solve", json=payload)
        payload["mode"] = "rlc"
        rlc_response = self.client.post("/api/solve", json=payload)

        self.assertEqual(rlc_response.status_code, 200)
        self.assertEqual(
            rlc_response.json["plot"],
            mechanical_response.json["plot"],
        )

        steps = {step["title"]: step for step in rlc_response.json["steps"]}
        self.assertEqual(
            steps["Characteristic Equation"]["formula"],
            "Lr² + Rr + 1/C = 0",
        )
        self.assertIn("charge", steps["General Solution"]["explanation"].casefold())

    def test_solve_endpoint_rejects_unknown_mode(self):
        response = self.client.post(
            "/api/solve",
            json={**valid_solve_payload(), "mode": "other"},
        )

        self.assertEqual(response.status_code, 422)
        self.assertEqual(
            response.json["error"],
            "mode must be 'mechanical' or 'rlc'.",
        )

    def test_solve_endpoint_rejects_nonpositive_rlc_reciprocal_capacitance(self):
        for reciprocal_capacitance in (0, -1):
            with self.subTest(reciprocal_capacitance=reciprocal_capacitance):
                response = self.client.post(
                    "/api/solve",
                    json={
                        **valid_solve_payload(),
                        "mode": "rlc",
                        "k": reciprocal_capacitance,
                    },
                )

                self.assertEqual(response.status_code, 422)
                self.assertEqual(
                    response.json["error"],
                    "1/C must be greater than zero.",
                )

    def test_initial_condition_step_has_structured_elimination_trace(self):
        response = self.client.post("/api/solve", json=valid_solve_payload())
        self.assertEqual(response.status_code, 200)

        initial_step = next(
            step for step in response.json["steps"]
            if step["title"] == "Initial Conditions"
        )
        result = initial_step["result"]

        self.assertEqual(
            len(result["initial_augmented_matrix"]),
            2,
        )
        self.assertGreaterEqual(len(result["row_operations"]), 1)
        self.assertIn("resulting_matrix", result["row_operations"][0])
        self.assertEqual(set(result["constants"]), {"C1", "C2"})

    def test_solve_endpoint_rejects_invalid_samples(self):
        payload = valid_solve_payload()
        payload["samples"] = 1
        response = self.client.post(
            "/api/solve",
            json=payload
        )

        self.assertEqual(response.status_code, 400)

    def test_solve_endpoint_rejects_missing_or_invalid_fields(self):
        missing_mass = valid_solve_payload()
        del missing_mass["m"]

        invalid_cases = [
            ({}, "m"),
            (missing_mass, "m"),
            ({**valid_solve_payload(), "m": "heavy"}, "'m' must be a number"),
            ({**valid_solve_payload(), "m": True}, "'m' must be a number"),
            ({**valid_solve_payload(), "c": float("nan")}, "'c' must be finite"),
            ({**valid_solve_payload(), "k": float("inf")}, "'k' must be finite"),
            ({**valid_solve_payload(), "m": 0}, "greater than zero"),
            ({**valid_solve_payload(), "c": -1}, "nonnegative"),
            ({**valid_solve_payload(), "k": -1}, "nonnegative"),
            ({**valid_solve_payload(), "end": 0}, "greater than 'start'"),
            ({**valid_solve_payload(), "samples": 2002}, "between 2 and 2001"),
            ({**valid_solve_payload(), "samples": 2.5}, "between 2 and 2001"),
            ({**valid_solve_payload(), "samples": True}, "between 2 and 2001"),
        ]

        for payload, expected_error in invalid_cases:
            with self.subTest(payload=payload):
                response = self.client.post("/api/solve", json=payload)
                self.assertEqual(response.status_code, 400)
                self.assertIn(expected_error, response.json["error"])

    def test_solve_endpoint_rejects_non_finite_derived_values(self):
        response = self.client.post(
            "/api/solve",
            json={**valid_solve_payload(), "m": 1e308, "c": 1e308},
        )

        self.assertEqual(response.status_code, 422)
        self.assertIn("finite", response.json["error"])

    def test_solve_endpoint_rejects_non_object_and_malformed_json(self):
        non_object = self.client.post("/api/solve", json=["not", "an", "object"])
        empty = self.client.post("/api/solve")
        malformed = self.client.post(
            "/api/solve",
            data="{invalid json",
            content_type="application/json",
        )

        for response in (non_object, empty, malformed):
            self.assertEqual(response.status_code, 400)
            self.assertIn("valid JSON object", response.json["error"])

if __name__ == "__main__":
    unittest.main()
