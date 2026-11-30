from fractions import Fraction
import math

from .classification import classify
from .display import format_display_number
from .initial_conditions import build_initial_condition_system
from .linear_system import get_coefficient
from .wronskian import calculate_wronskian
from .eigenvalues import calculate_eigen_values, build_state_matrix
from .vocabulary import MECHANICAL_VOCABULARY, get_vocabulary
from .solution import evaluate_solution
from .verification import (
    MAX_RK4_STEPS,
    ode_residual,
    rk4_integrate,
    rk4_step_size,
)

DAMPING_CASE_DISPLAY_NAMES = MECHANICAL_VOCABULARY["damping_case_names"]

def format_decimal_number(value, significant_digits=4):
    """Compact decimal display for roots and the discriminant (no fractions)."""
    value = float(value)
    if not math.isfinite(value):
        return str(value)
    if value == 0:
        return "0"
    return format(value, f".{significant_digits}g")


def format_root_value(value):
    """Format a root with one consistent decimal style for real and imag parts."""
    if isinstance(value, complex):
        if abs(value.imag) < 1e-12:
            return format_decimal_number(value.real)
        sign = "+" if value.imag > 0 else "-"
        return (
            f"{format_decimal_number(value.real)} {sign} "
            f"{format_decimal_number(abs(value.imag))}i"
        )
    return format_decimal_number(value)


def format_coefficient(coefficient, variable, first=False):
    if coefficient == 0:
        return ("", first)

    formatted_magnitude = format_display_number(abs(coefficient))
    magnitude = "" if variable and formatted_magnitude == "1" else formatted_magnitude
    if "/" in magnitude and variable:
        magnitude = f"({magnitude})"
    term = f"{magnitude}{variable}"

    if first:
        sign = "-" if coefficient < 0 else ""
        return (f"{sign}{term}", False)

    sign = "-" if coefficient < 0 else "+"
    return (f" {sign} {term}", False)

def format_exponential(root):
    if root == 0:
        return ""

    formatted_root = format_display_number(root)
    if "/" not in formatted_root:
        if formatted_root == "1":
            return "e^(t)"
        if formatted_root == "-1":
            return "e^(-t)"
        return f"e^({formatted_root}t)"

    fraction = Fraction(formatted_root)
    sign = "-" if fraction < 0 else ""
    numerator = abs(fraction.numerator)
    if numerator == 1:
        exponent = f"{sign}t/{fraction.denominator}"
    else:
        exponent = f"{sign}{numerator}t/{fraction.denominator}"
    return f"e^({exponent})"

def format_frequency(frequency):
    formatted_frequency = format_display_number(frequency)
    if formatted_frequency == "1":
        return "t"
    if "/" in formatted_frequency:
        fraction = Fraction(formatted_frequency)
        numerator = abs(fraction.numerator)
        sign = "-" if fraction < 0 else ""
        time_term = "t" if numerator == 1 else f"{numerator}t"
        return f"{sign}{time_term}/{fraction.denominator}"
    return f"{formatted_frequency}t"

def format_scaled_term(coefficient, expression):
    if coefficient == 0:
        return ""

    formatted_magnitude = format_display_number(abs(coefficient))
    if not expression:
        return f"-{formatted_magnitude}" if coefficient < 0 else formatted_magnitude

    if formatted_magnitude == "1":
        return f"-{expression}" if coefficient < 0 else expression
    if "/" in formatted_magnitude:
        formatted_magnitude = f"({formatted_magnitude})"
    sign = "-" if coefficient < 0 else ""
    return f"{sign}{formatted_magnitude}{expression}"

def join_terms(*terms):
    terms = [term for term in terms if term]

    if not terms:
        return "0"

    result = terms[0]

    for term in terms[1:]:
        if term.startswith("-"):
            result += f" - {term[1:]}"
        else:
            result += f" + {term}"

    return result

def format_wronskian_value(value):
    if value != 0 and abs(value) < 1e-6:
        return f"{value:.6e}"

    return format_display_number(value)


def _build_verification_step(m, c, k, y0, v0, damping_type, roots, constants,
                             eigenvalues, vocabulary):
    c1, c2 = constants
    initial_y, initial_y1, _ = evaluate_solution(
        damping_type, roots, c1, c2, 0
    )
    initial_y_matches = math.isclose(initial_y, y0, rel_tol=1e-9, abs_tol=1e-12)
    initial_y1_matches = math.isclose(initial_y1, v0, rel_tol=1e-9, abs_tol=1e-12)

    formatter = format_display_number
    result_lines = [
        vocabulary["initial_check_heading"],
        vocabulary["initial_quantity_check"].format(
            quantity_symbol=vocabulary["quantity_symbol"],
            initial_quantity_symbol=vocabulary["initial_quantity_symbol"],
            computed=formatter(initial_y),
            input=formatter(y0),
            match="Yes" if initial_y_matches else "No",
        ),
        vocabulary["initial_rate_check"].format(
            derivative_symbol=vocabulary["derivative_symbol"],
            initial_rate_symbol=vocabulary["initial_rate_symbol"],
            computed=formatter(initial_y1),
            input=formatter(v0),
            match="Yes" if initial_y1_matches else "No",
        ),
        "",
        vocabulary["substitution_heading"],
        vocabulary["substitution_table_header"].format(
            quantity_symbol=vocabulary["quantity_symbol"],
            derivative_symbol=vocabulary["derivative_symbol"],
            second_derivative_symbol=vocabulary["second_derivative_symbol"],
        ),
    ]

    residuals_pass = True
    for sample_time in (0, 1, 2):
        y, y1, y2 = evaluate_solution(
            damping_type, roots, c1, c2, sample_time
        )
        residual = ode_residual(m, c, k, y, y1, y2)
        residual_scale = abs(m * y2) + abs(c * y1) + abs(k * y)
        tolerance = 1e-9 * residual_scale + 1e-12
        residuals_pass = residuals_pass and abs(residual) <= tolerance
        result_lines.append(
            " | ".join(
                formatter(value)
                for value in (sample_time, y, y1, y2, residual)
            )
        )

    result_lines.extend([
        "",
        f"{vocabulary['residual_result_label']}: "
        f"{'Yes' if residuals_pass else 'No'}",
        "",
        vocabulary["numerical_check_heading"],
    ])

    step_size = rk4_step_size(eigenvalues)
    interval_steps = 1 / step_size if step_size > 0 else math.inf
    skip_numerical_check = not math.isfinite(interval_steps)
    if not skip_numerical_check:
        required_steps = 2 * math.ceil(interval_steps)
        skip_numerical_check = required_steps > MAX_RK4_STEPS

    if skip_numerical_check:
        result_lines.append(vocabulary["numerical_check_skipped"])
    else:
        result_lines.append(
            f"{vocabulary['rk4_step_size_label']}: {formatter(step_size)}"
        )
        differences = []
        numerical_y, numerical_y1 = y0, v0
        for target_time in (1, 2):
            numerical_y, numerical_y1 = rk4_integrate(
                m, c, k, numerical_y, numerical_y1, 1, step_size
            )
            closed_form_y, _, _ = evaluate_solution(
                damping_type, roots, c1, c2, target_time
            )
            differences.append(abs(numerical_y - closed_form_y))

        maximum_difference = max(differences)
        difference_label = vocabulary["rk4_difference_label"].format(
            quantity_symbol=vocabulary["quantity_symbol"],
            t1=formatter(1),
            t2=formatter(2),
        )
        result_lines.append(
            f"{difference_label}: "
            f"{formatter(maximum_difference)}"
        )

    return {
        "title": vocabulary["verification_title"],
        "explanation": vocabulary["verification_explanation"],
        "formula": (
            f"{vocabulary['verification_formula']}\n"
            f"|residual| ≤ 1e-9 "
            f"({vocabulary['residual_scale_formula']}) + 1e-12"
        ),
        "result": "\n".join(result_lines),
    }


def _build_physical_meaning_step(m, c, k, y0, v0, damping_type, roots,
                                 vocabulary):
    formatter = format_display_number
    natural_frequency = math.sqrt(k / m)
    result_lines = [
        f"{vocabulary['natural_frequency_formula']} = "
        f"{formatter(natural_frequency)}"
    ]

    if k == 0:
        result_lines.append(
            vocabulary["damping_ratio_not_defined"].format(zero=formatter(k))
        )
    else:
        damping_ratio = c / (2 * math.sqrt(m * k))
        result_lines.append(
            f"{vocabulary['damping_ratio_formula']} = {formatter(damping_ratio)}"
        )

    values = {}
    if damping_type == "underdamped":
        alpha = roots[0].real
        beta = abs(roots[0].imag)
        values.update(
            beta=formatter(beta),
            period=formatter(2 * math.pi / beta),
            alpha=formatter(alpha),
            time_constant=formatter(1 / abs(alpha)),
        )
    elif damping_type == "undamped":
        values["period"] = formatter(2 * math.pi / natural_frequency)
    elif damping_type == "critical":
        values["time_constant"] = formatter(1 / abs(roots[0].real))
    elif damping_type == "overdamped":
        slow_root = min(roots, key=abs)
        values.update(
            slow_root=formatter(slow_root),
            time_constant=formatter(1 / abs(slow_root)),
        )
    elif damping_type == "zero_stiffness":
        values["final_value"] = formatter(y0 + m * v0 / c)
    elif damping_type == "free_motion":
        values["initial_rate"] = formatter(v0)

    result_lines.extend(
        line.format(**values)
        for line in vocabulary["physical_case_lines"][damping_type]
    )

    return {
        "title": vocabulary["physical_meaning_title"],
        "explanation": vocabulary["physical_meaning_explanation"],
        "formula": (
            f"{vocabulary['natural_frequency_formula']}\n"
            f"{vocabulary['damping_ratio_formula']}"
        ),
        "result": "\n".join(result_lines),
    }


def generate_steps(m, c, k, y0, v0, *, mode="mechanical"):
    vocabulary = get_vocabulary(mode)
    steps = list()
    char_eqn = {
        "title": "Characteristic Equation",
        "explanation": vocabulary["characteristic_equation_explanation"],
        "formula": vocabulary["characteristic_equation_formula"],
        "result": ""
    }

    result = ""
    first = True
    coef, first = format_coefficient(m, "r²", first)
    result += coef
    coef, first = format_coefficient(c, "r", first)
    result += coef
    coef, first = format_coefficient(k, "", first)
    result += coef
    result += " = 0" if result != "" else ""
    char_eqn["result"] = result
    steps.append(char_eqn)

    discriminant, damping_type, roots = classify(m, c, k)
    if damping_type not in vocabulary["case_explanations"]:
        raise ValueError(
            f"Damping case '{damping_type}' is not supported in mode '{mode}'."
        )
    state_matrix = build_state_matrix(m, c, k)
    eigenvalues = calculate_eigen_values(state_matrix)

    damping = {
        "title": vocabulary["classification_title"],
        "explanation": vocabulary["classification_explanation"],
        "formula": vocabulary["discriminant_formula"],
        "result": ""
    }

    damping_name = vocabulary["damping_case_names"][damping_type]
    damping["result"] = (
        f"D = {format_decimal_number(discriminant)}, {damping_name}"
    )
    steps.append(damping)

    roots_step = {
        "title": "Characteristic Roots",
        "explanation": "Solve the characteristic equation to determine its roots.",
        "formula": vocabulary["characteristic_roots_formula"],
        "result": ""
    }

    r1, r2 = roots
    if r1 == r2:
        root_text = format_root_value(r1)
        roots_step["result"] = f"r1 = r2 = {root_text}"
    else:
        roots_step["result"] = (
            f"r1 = {format_root_value(r1)}, "
            f"r2 = {format_root_value(r2)}"
        )
    steps.append(roots_step)

    general_solution = {
        "title": "General Solution",
        "explanation": "",
        "formula": "",
        "result": ""
    }

    result = ""

    if damping_type in ("underdamped", "undamped"):
        a = r1.real
        b = abs(r1.imag)

        front = format_exponential(a)
        frequency = format_frequency(b)

        oscillation = f"C₁ cos({frequency}) + C₂ sin({frequency})"
        result = (
            f"{vocabulary['quantity_symbol']} = {front}({oscillation})"
            if front
            else f"{vocabulary['quantity_symbol']} = {oscillation}"
        )

    elif damping_type in ("overdamped", "zero_stiffness"):
        a = format_exponential(r1)
        b = format_exponential(r2)

        result = f"{vocabulary['quantity_symbol']} = C₁{a} + C₂{b}"

    elif damping_type == "free_motion":
        result = f"{vocabulary['quantity_symbol']} = C₁ + C₂t"

    else:
        a = format_exponential(r1)

        result = f"{vocabulary['quantity_symbol']} = {a}(C₁ + C₂t)"

    general_solution["formula"] = vocabulary["solution_formulas"][damping_type]
    general_solution["explanation"] = vocabulary["case_explanations"][damping_type]
    general_solution["result"] = result

    steps.append(general_solution)

    initial_conditions = {
        "title": "Initial Conditions",
        "explanation": vocabulary["initial_conditions_explanation"].format(
            quantity_symbol=vocabulary["quantity_symbol"],
            derivative_symbol=vocabulary["derivative_symbol"],
            y0=format_display_number(y0),
            v0=format_display_number(v0),
        ),
        "formula": vocabulary["initial_conditions_formula"].format(
            quantity_symbol=vocabulary["quantity_symbol"],
            derivative_symbol=vocabulary["derivative_symbol"],
            initial_quantity_symbol=vocabulary["initial_quantity_symbol"],
            initial_rate_symbol=vocabulary["initial_rate_symbol"],
        ),
        "result": ""
    }

    matrix, rhs = build_initial_condition_system(damping_type, roots, y0, v0)
    initial_condition_determinant = (
        matrix[0][0] * matrix[1][1] - matrix[0][1] * matrix[1][0]
    )

    C, operations, history = get_coefficient(matrix, rhs)
    c1, c2 = C

    initial_conditions["result"] = {
        "initial_augmented_matrix": [
            [matrix[row][0], matrix[row][1], rhs[row]]
            for row in range(2)
        ],
        "row_operations": [
            {
                "operation": operation,
                "resulting_matrix": history[index]
            }
            for index, operation in enumerate(operations)
        ],
        "constants": {"C1": c1, "C2": c2}
    }
    particular_solution = {
        "title": "Particular Solution",
        "explanation": vocabulary["particular_solution_explanation"],
        "formula": general_solution["formula"],
        "result": ""
    }

    if damping_type in ("underdamped", "undamped"):
        b = abs(r1.imag)
        frequency = format_frequency(b)

        terms = join_terms(
            format_scaled_term(c1, f"cos({frequency})"),
            format_scaled_term(c2, f"sin({frequency})")
        )

        front = format_exponential(r1.real)

        if damping_type == "undamped":
            result = terms
        else:
            result = f"{front}({terms})" if front else terms

    elif damping_type in ("critical", "free_motion"):
        terms = join_terms(
            format_scaled_term(c1, ""),
            format_scaled_term(c2, "t")
        )

        front = format_exponential(r1)

        result = f"{front}({terms})" if front else terms

    else:
        result = join_terms(
            format_scaled_term(c1, format_exponential(r1)),
            format_scaled_term(c2, format_exponential(r2))
        )

    particular_solution["result"] = f"{vocabulary['quantity_symbol']} = {result}"

    verification_step = _build_verification_step(
        m,
        c,
        k,
        y0,
        v0,
        damping_type,
        roots,
        C,
        eigenvalues,
        vocabulary,
    )
    physical_meaning_step = _build_physical_meaning_step(
        m, c, k, y0, v0, damping_type, roots, vocabulary
    )

    # Wronskian – Linear Independence

    wronskian_expressions = {
        "underdamped": "βe^(2αt)",
        "undamped": "βe^(2αt)",
        "critical": "e^(2r₁t)",
        "free_motion": "1",
        "overdamped": "(r₂-r₁)e^((r₁+r₂)t)",
        "zero_stiffness": "(r₂-r₁)e^((r₁+r₂)t)"
    }

    # Calculate the actual Wronskian at t = 0
    wronskian_value = calculate_wronskian(damping_type, roots, 0)
    determinants_equal = (
        abs(initial_condition_determinant - wronskian_value) <= 1e-9
    )

    # A nonzero Wronskian means the solutions are linearly independent
    is_independent = wronskian_value != 0

    wronskian = {
        "title": "Wronskian – Linear Independence",

        "explanation": (
            "The Wronskian checks whether the two fundamental solutions "
            "are linearly independent. A nonzero Wronskian confirms "
            "that they form a fundamental set of solutions.\n\n"
            "The coefficient matrix of the initial-condition system in the "
            "next step is the Wronskian matrix evaluated at t = 0, so its "
            "determinant equals W(0). Because W(0) is nonzero, the system "
            "always has exactly one solution for C₁ and C₂."
        ),

        "formula": vocabulary["wronskian_formula"],

        "result": (
            f"W(t) = {wronskian_expressions[damping_type]}\n"
            f"W(0) = {format_wronskian_value(wronskian_value)}\n"
            "Determinant of the initial-condition matrix: "
            f"{format_wronskian_value(initial_condition_determinant)}\n"
            f"They are equal: {'Yes' if determinants_equal else 'No'}\n"
            f"Linearly independent: {'Yes' if is_independent else 'No'}"
        )
    }

    formatted_state_matrix = [
        "[" + ", ".join(format_display_number(value) for value in row) + "]"
        for row in state_matrix
    ]

    lambda1, lambda2 = eigenvalues

    # Compare eigenvalues with the characteristic roots
    def roots_match(values, roots):
        return (
            abs(values[0] - roots[0]) < 1e-9
            and abs(values[1] - roots[1]) < 1e-9
        ) or (
            abs(values[0] - roots[1]) < 1e-9
            and abs(values[1] - roots[0]) < 1e-9
        )

    matches = roots_match(eigenvalues, roots)

    eigenvalue_step = {
        "title": "State Matrix and Eigenvalues",

        "explanation": (
            "Convert the second-order differential equation into "
            "a first-order matrix system. The eigenvalues of the "
            "state matrix should match the characteristic roots."
        ),

        "formula": vocabulary["state_matrix_formula"],

        "result": (
            f"State Matrix: [{', '.join(formatted_state_matrix)}]\n"
            f"Eigenvalue form: {vocabulary['eigenvalue_expressions'][damping_type]}\n"
            f"λ₁ = {format_root_value(lambda1)}\n"
            f"λ₂ = {format_root_value(lambda2)}\n"
            f"Matches characteristic roots: {'Yes' if matches else 'No'}"
        )
    }

    steps.extend([
        wronskian,
        initial_conditions,
        particular_solution,
        verification_step,
        eigenvalue_step,
        physical_meaning_step,
    ])

    return steps
