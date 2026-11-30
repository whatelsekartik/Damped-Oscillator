import json
import unittest

from oscillator.steps import (
    format_display_number,
    format_exponential,
    format_frequency,
    generate_steps,
)


class TestDisplayFormatting(unittest.TestCase):
    def test_walkthrough_step_order_for_mechanical_and_rlc_modes(self):
        mechanical_titles = [
            "Characteristic Equation",
            "Damping Classification",
            "Characteristic Roots",
            "General Solution",
            "Wronskian – Linear Independence",
            "Initial Conditions",
            "Particular Solution",
            "Verification",
            "State Matrix and Eigenvalues",
            "Physical Meaning",
        ]
        rlc_titles = mechanical_titles.copy()
        rlc_titles[1] = "Response Classification"

        for mode, expected_titles in (
            ("mechanical", mechanical_titles),
            ("rlc", rlc_titles),
        ):
            with self.subTest(mode=mode):
                steps = generate_steps(1, 2, 5, 3, 4, mode=mode)
                self.assertEqual(
                    [step["title"] for step in steps],
                    expected_titles,
                )

    def test_formats_integer_without_decimal(self):
        self.assertEqual(format_display_number(5.0), "5")

    def test_normalizes_negative_zero(self):
        self.assertEqual(format_display_number(-0.0), "0")

    def test_formats_simple_fraction(self):
        self.assertEqual(format_display_number(7 / 3), "7/3")

    def test_rounds_long_float_to_four_significant_digits(self):
        self.assertEqual(format_display_number(1.23456789), "1.235")

    def test_formats_complex_root_without_python_notation(self):
        self.assertEqual(format_display_number(complex(-1, 2)), "-1 + 2i")
        self.assertEqual(format_display_number(complex(-0.0, 2)), "0 + 2i")
        self.assertEqual(format_display_number(complex(-0.5, 1.5)), "-1/2 + (3/2)i")
        self.assertEqual(format_display_number(complex(-0.25, 1)), "-1/4 + i")

    def test_formats_exponential_roots_consistently(self):
        self.assertEqual(format_exponential(-1), "e^(-t)")
        self.assertEqual(format_exponential(-4.0), "e^(-4t)")
        self.assertEqual(format_exponential(-0.5), "e^(-t/2)")
        self.assertEqual(format_exponential(-1.5), "e^(-3t/2)")

    def test_formats_fractional_and_integer_frequencies(self):
        self.assertEqual(format_frequency(1.5), "3t/2")
        self.assertEqual(format_frequency(1), "t")
        self.assertEqual(format_frequency(2), "2t")
        self.assertEqual(format_frequency(1.518), "1.518t")

    def test_walkthrough_formats_equation_roots_and_solution(self):
        steps = generate_steps(1, 5, 4, 3, 4)
        results = {step["title"]: step["result"] for step in steps}
        self.assertEqual(results["Characteristic Equation"], "r² + 5r + 4 = 0")
        self.assertEqual(results["Characteristic Roots"], "r1 = -1, r2 = -4")
        self.assertEqual(
            results["General Solution"],
            "y = C₁e^(-t) + C₂e^(-4t)",
        )
        self.assertEqual(
            results["Particular Solution"],
            "y = (16/3)e^(-t) - (7/3)e^(-4t)",
        )

    def test_state_matrix_result_formats_zero_and_integer_entries(self):
        cases = [
            ((1, 0, 0, 3, 4), "State Matrix: [[0, 1], [0, 0]]"),
            ((1, 2, 0, 3, 4), "State Matrix: [[0, 1], [0, -2]]"),
            ((1, 5, 4, 3, 4), "State Matrix: [[0, 1], [-4, -5]]"),
        ]

        for parameters, expected_matrix in cases:
            with self.subTest(parameters=parameters):
                state_matrix_step = next(
                    step
                    for step in generate_steps(*parameters)
                    if step["title"] == "State Matrix and Eigenvalues"
                )
                self.assertEqual(
                    state_matrix_step["result"].splitlines()[0],
                    expected_matrix,
                )

    def test_rlc_walkthrough_uses_circuit_terms_and_preserves_numeric_results(self):
        cases = [
            ("overdamped", (1, 5, 4, 3, 4)),
            ("critical", (1, 4, 4, 3, 4)),
            ("underdamped", (1, 2, 5, 3, 4)),
            ("undamped", (1, 0, 4, 3, 4)),
        ]
        mechanical_classification_title = "Damping Classification"
        rlc_classification_title = "Response Classification"
        shared_result_titles = (
            "Characteristic Equation",
            "Characteristic Roots",
            "Initial Conditions",
            "Wronskian – Linear Independence",
            "State Matrix and Eigenvalues",
        )

        for expected_case, parameters in cases:
            with self.subTest(damping_case=expected_case):
                mechanical_steps = {
                    step["title"]: step for step in generate_steps(*parameters)
                }
                rlc_steps = {
                    step["title"]: step
                    for step in generate_steps(*parameters, mode="rlc")
                }
                rlc_text = json.dumps(rlc_steps, ensure_ascii=False).casefold()

                self.assertIn("charge", rlc_text)
                self.assertIn("inductance", rlc_text)
                for forbidden_term in (
                    "spring",
                    "mass",
                    "stiffness",
                    "velocity",
                    "equilibrium",
                    "oscillator",
                ):
                    with self.subTest(forbidden_term=forbidden_term):
                        self.assertNotIn(forbidden_term, rlc_text)

                for title in shared_result_titles:
                    self.assertEqual(
                        rlc_steps[title]["result"],
                        mechanical_steps[title]["result"],
                    )

                self.assertEqual(
                    rlc_steps[rlc_classification_title]["result"],
                    mechanical_steps[mechanical_classification_title]["result"],
                )
                for title in ("General Solution", "Particular Solution"):
                    self.assertEqual(
                        rlc_steps[title]["result"].replace("q =", "y =", 1),
                        mechanical_steps[title]["result"],
                    )

    def test_generate_steps_rejects_unknown_or_mechanical_only_rlc_modes(self):
        with self.assertRaisesRegex(ValueError, "Unknown mode"):
            generate_steps(1, 2, 5, 3, 4, mode="other")

        for parameters in ((1, 2, 0, 3, 4), (1, 0, 0, 3, 4)):
            with self.subTest(parameters=parameters):
                with self.assertRaisesRegex(ValueError, "not supported in mode 'rlc'"):
                    generate_steps(*parameters, mode="rlc")

    def test_fractional_complex_roots_and_frequencies_agree_across_steps(self):
        steps = generate_steps(2, 2, 5, 2, 0)
        results = {step["title"]: step["result"] for step in steps}
        self.assertEqual(
            results["Characteristic Roots"],
            "r1 = -0.5 + 1.5i, r2 = -0.5 - 1.5i",
        )
        self.assertEqual(
            results["General Solution"],
            "y = e^(-t/2)(C₁ cos(3t/2) + C₂ sin(3t/2))",
        )
        self.assertEqual(
            results["Particular Solution"],
            "y = e^(-t/2)(2cos(3t/2) + (2/3)sin(3t/2))",
        )

    def test_roots_and_discriminant_use_consistent_decimal_display(self):
        steps = generate_steps(1, 0.4, 4, 1, 0)
        results = {step["title"]: step["result"] for step in steps}
        self.assertEqual(
            results["Characteristic Roots"],
            "r1 = -0.2 + 1.99i, r2 = -0.2 - 1.99i",
        )
        self.assertEqual(results["Damping Classification"], "D = -15.84, underdamped")
        self.assertIn("λ₁ = -0.2 + 1.99i", results["State Matrix and Eigenvalues"])
        self.assertIn("λ₂ = -0.2 - 1.99i", results["State Matrix and Eigenvalues"])

    def test_fractional_real_and_integer_imaginary_roots(self):
        steps = generate_steps(2, 1, 17 / 8, 1, 0)
        results = {step["title"]: step["result"] for step in steps}
        self.assertEqual(
            results["Characteristic Roots"],
            "r1 = -0.25 + 1i, r2 = -0.25 - 1i",
        )
        self.assertEqual(
            results["General Solution"],
            "y = e^(-t/4)(C₁ cos(t) + C₂ sin(t))",
        )
        self.assertEqual(
            results["Particular Solution"],
            "y = e^(-t/4)(cos(t) + (1/4)sin(t))",
        )

    def test_general_and_particular_solutions_across_all_damping_cases(self):
        cases = {
            "overdamped": (
                (1, 5, 4, 3, 4),
                "y = C₁e^(-t) + C₂e^(-4t)",
                "y = (16/3)e^(-t) - (7/3)e^(-4t)",
            ),
            "critical": (
                (1, 4, 4, 3, 4),
                "y = e^(-2t)(C₁ + C₂t)",
                "y = e^(-2t)(3 + 10t)",
            ),
            "underdamped": (
                (1, 2, 5, 3, 4),
                "y = e^(-t)(C₁ cos(2t) + C₂ sin(2t))",
                "y = e^(-t)(3cos(2t) + (7/2)sin(2t))",
            ),
            "undamped": (
                (1, 0, 4, 3, 4),
                "y = C₁ cos(2t) + C₂ sin(2t)",
                "y = 3cos(2t) + 2sin(2t)",
            ),
            "zero_stiffness": (
                (1, 2, 0, 3, 4),
                "y = C₁ + C₂e^(-2t)",
                "y = 5 - 2e^(-2t)",
            ),
            "free_motion": (
                (1, 0, 0, 3, 4),
                "y = C₁ + C₂t",
                "y = 3 + 4t",
            ),
        }

        for damping_case, (parameters, expected_general, expected_particular) in cases.items():
            with self.subTest(damping_case=damping_case):
                results = {
                    step["title"]: step["result"]
                    for step in generate_steps(*parameters)
                }
                self.assertEqual(results["General Solution"], expected_general)
                self.assertEqual(results["Particular Solution"], expected_particular)

    def test_row_operation_text_uses_display_formatting(self):
        cases = [
            (
                (1, 5, 4, 2, -1),
                [
                    "R2 <- R2 + R1",
                    "R2 <- R2 / -3",
                    "R1 <- R1 - R2",
                ],
            ),
            (
                (3, 1, 7, 1, 0),
                [
                    "R2 <- R2 + (1/6) R1",
                    "R2 <- R2 / 1.518",
                ],
            ),
        ]

        for parameters, expected_operations in cases:
            with self.subTest(parameters=parameters):
                initial_step = next(
                    step
                    for step in generate_steps(*parameters)
                    if step["title"] == "Initial Conditions"
                )
                result = initial_step["result"]
                operations = [
                    entry["operation"] for entry in result["row_operations"]
                ]
                self.assertEqual(operations, expected_operations)
                self.assertTrue(
                    isinstance(result["constants"]["C1"], (int, float))
                )
                self.assertTrue(
                    isinstance(
                        result["row_operations"][0]["resulting_matrix"][1][1],
                        (int, float),
                    )
                )

    def test_critical_case_does_not_swap_a_nonzero_first_pivot(self):
        steps = generate_steps(1, 6, 9, 3, 4)
        initial_step = next(
            step for step in steps if step["title"] == "Initial Conditions"
        )
        result = initial_step["result"]
        operations = [
            entry["operation"] for entry in result["row_operations"]
        ]

        self.assertFalse(any("<->" in operation for operation in operations))
        self.assertEqual(result["constants"]["C1"], 3)
        self.assertEqual(result["constants"]["C2"], 13)

    def test_rlc_row_operation_text_parenthesizes_fractional_divisor(self):
        steps = generate_steps(2, 2, 5, 3, 4, mode="rlc")
        initial_step = next(
            step for step in steps if step["title"] == "Initial Conditions"
        )
        operations = [
            entry["operation"]
            for entry in initial_step["result"]["row_operations"]
        ]

        self.assertEqual(
            operations,
            [
                "R2 <- R2 + (1/2) R1",
                "R2 <- R2 / (3/2)",
            ],
        )

    def test_small_nonzero_values_use_scientific_notation(self):
        self.assertEqual(
            format_display_number(1e-26),
            "1.000000e-26"
        )

        self.assertEqual(
            format_display_number(-1e-13),
            "-1.000000e-13"
        )

        self.assertEqual(format_display_number(0), "0")


if __name__ == "__main__":
    unittest.main()
