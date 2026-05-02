#!/usr/bin/env python3
"""Automated defensive checks for the local Cairo Cart project.

This script validates a safe subset of the penetration-testing checklist.
It focuses on HTTP behavior, validation, auth responses, and information
disclosure signals. DOM-heavy browser checks remain manual.
"""

from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, Iterable, List, Optional


GENERIC_RESET_MESSAGE = "If the email exists, password reset instructions were sent."


@dataclass
class CaseResult:
    area: str
    endpoint: str
    test_type: str
    expected: str
    actual: str
    status: str


def request(
    base_url: str,
    path: str,
    method: str = "GET",
    payload: Optional[Dict[str, Any]] = None,
    headers: Optional[Dict[str, str]] = None,
    timeout: int = 15,
) -> Dict[str, Any]:
    url = urllib.parse.urljoin(base_url.rstrip("/") + "/", path.lstrip("/"))
    data = None
    request_headers = dict(headers or {})

    if payload is not None:
        data = json.dumps(payload).encode("utf-8")
        request_headers.setdefault("Content-Type", "application/json")

    req = urllib.request.Request(url=url, data=data, method=method.upper())
    for key, value in request_headers.items():
        req.add_header(key, value)

    try:
        with urllib.request.urlopen(req, timeout=timeout) as response:
            body = response.read().decode("utf-8", errors="replace")
            return {
                "ok": True,
                "status": response.getcode(),
                "body": body,
                "headers": dict(response.headers.items()),
                "url": url,
            }
    except urllib.error.HTTPError as error:
        body = error.read().decode("utf-8", errors="replace")
        return {
            "ok": False,
            "status": error.code,
            "body": body,
            "headers": dict(error.headers.items()),
            "url": url,
        }
    except urllib.error.URLError as error:
        return {
            "ok": False,
            "status": None,
            "body": str(error),
            "headers": {},
            "url": url,
        }


def parse_json(body: str) -> Optional[Dict[str, Any]]:
    try:
        return json.loads(body)
    except json.JSONDecodeError:
        return None


def status_label(condition: bool) -> str:
    return "Pass" if condition else "Fail"


def make_result(
    area: str,
    endpoint: str,
    test_type: str,
    expected: str,
    actual: str,
    passed: bool,
) -> CaseResult:
    return CaseResult(
        area=area,
        endpoint=endpoint,
        test_type=test_type,
        expected=expected,
        actual=actual,
        status=status_label(passed),
    )


def manual_only_cases() -> Iterable[CaseResult]:
    note = "Manual/browser-based verification still required."
    yield CaseResult(
        area="Product details",
        endpoint="productdetails.html",
        test_type="DOM rendering",
        expected="URL/query-derived values are displayed safely as text where applicable",
        actual=note,
        status="Skip",
    )
    yield CaseResult(
        area="Cart",
        endpoint="cart.html",
        test_type="DOM XSS review",
        expected="Stored cart values do not break layout or execute as markup",
        actual=note,
        status="Skip",
    )
    yield CaseResult(
        area="Wishlist",
        endpoint="wishlist.html",
        test_type="DOM XSS review",
        expected="Stored wishlist values are rendered safely",
        actual=note,
        status="Skip",
    )
    yield CaseResult(
        area="Order confirmation",
        endpoint="checkout-success.html",
        test_type="Stored/DOM XSS review",
        expected="Order and address fields display as data, not executable markup",
        actual=note,
        status="Skip",
    )
    yield CaseResult(
        area="Track order",
        endpoint="track-order.html",
        test_type="Stored/DOM XSS review",
        expected="Order details render safely",
        actual=note,
        status="Skip",
    )


def run_checks(base_url: str) -> List[CaseResult]:
    results: List[CaseResult] = []
    unique_email = f"auto.security.{int(time.time())}@example.com"
    valid_password = "Test@1234"

    root = request(base_url, "/")
    root_ok = root["status"] == 200 and "Cairo Cart API is running" in root["body"]
    results.append(
        make_result(
            "App entry",
            "/",
            "Discovery",
            "Root page loads with helpful links and test forms",
            f"status={root['status']}, landing_text_found={'yes' if 'Cairo Cart API is running' in root['body'] else 'no'}",
            root_ok,
        )
    )

    health = request(base_url, "/api/health")
    health_json = parse_json(health["body"]) or {}
    health_ok = health["status"] == 200 and health_json.get("status") == "ok"
    results.append(
        make_result(
            "Health",
            "/api/health",
            "Availability",
            "`200` with simple health JSON",
            f"status={health['status']}, body={health['body']}",
            health_ok,
        )
    )

    post_only = request(base_url, "/api/auth/signin")
    results.append(
        make_result(
            "Methods",
            "/api/auth/signin",
            "Method handling",
            "Direct `GET` on POST-only routes returns `405`",
            f"status={post_only['status']}, body={post_only['body']}",
            post_only["status"] == 405,
        )
    )

    malformed_signup = request(
        base_url,
        "/api/auth/signup",
        method="POST",
        payload={"fullName": "Auto Tester", "email": "bad-email", "password": valid_password},
    )
    malformed_signup_json = parse_json(malformed_signup["body"]) or {}
    results.append(
        make_result(
            "Signup",
            "/api/auth/signup",
            "Input validation",
            "Missing or malformed fields return `400`",
            f"status={malformed_signup['status']}, message={malformed_signup_json.get('message')}",
            malformed_signup["status"] == 400 and malformed_signup_json.get("message") == "Invalid email format.",
        )
    )

    valid_signup = request(
        base_url,
        "/api/auth/signup",
        method="POST",
        payload={"fullName": "Auto Tester", "email": unique_email, "password": valid_password},
    )
    valid_signup_json = parse_json(valid_signup["body"]) or {}
    results.append(
        make_result(
            "Signup",
            "/api/auth/signup",
            "Account creation",
            "New valid account returns `201`",
            f"status={valid_signup['status']}, message={valid_signup_json.get('message')}",
            valid_signup["status"] == 201,
        )
    )

    duplicate_signup = request(
        base_url,
        "/api/auth/signup",
        method="POST",
        payload={"fullName": "Auto Tester", "email": unique_email, "password": valid_password},
    )
    duplicate_signup_json = parse_json(duplicate_signup["body"]) or {}
    results.append(
        make_result(
            "Signup",
            "/api/auth/signup",
            "Duplicate account handling",
            "Existing email returns `409` without stack trace",
            f"status={duplicate_signup['status']}, message={duplicate_signup_json.get('message')}",
            duplicate_signup["status"] == 409 and "exists" in str(duplicate_signup_json.get("message", "")).lower(),
        )
    )

    invalid_signin = request(
        base_url,
        "/api/auth/signin",
        method="POST",
        payload={"email": "not-an-email", "password": valid_password},
    )
    invalid_signin_json = parse_json(invalid_signin["body"]) or {}
    results.append(
        make_result(
            "Signin",
            "/api/auth/signin",
            "Input validation",
            "Malformed email returns `400`",
            f"status={invalid_signin['status']}, message={invalid_signin_json.get('message')}",
            invalid_signin["status"] == 400 and invalid_signin_json.get("message") == "Invalid email format.",
        )
    )

    wrong_password = request(
        base_url,
        "/api/auth/signin",
        method="POST",
        payload={"email": unique_email, "password": "Wrong@1234"},
    )
    wrong_password_json = parse_json(wrong_password["body"]) or {}
    results.append(
        make_result(
            "Signin",
            "/api/auth/signin",
            "Auth failure path",
            "Wrong credentials return `401` without leaking whether the user exists",
            f"status={wrong_password['status']}, message={wrong_password_json.get('message')}",
            wrong_password["status"] == 401 and wrong_password_json.get("message") == "Invalid email or password.",
        )
    )

    valid_signin = request(
        base_url,
        "/api/auth/signin",
        method="POST",
        payload={"email": unique_email, "password": valid_password},
    )
    valid_signin_json = parse_json(valid_signin["body"]) or {}
    valid_signin_ok = (
        valid_signin["status"] == 200
        and isinstance(valid_signin_json.get("user"), dict)
        and valid_signin_json["user"].get("email") == unique_email
    )
    results.append(
        make_result(
            "Signin",
            "/api/auth/signin",
            "Valid credentials",
            "Known good credentials return `200`",
            f"status={valid_signin['status']}, user_email={(valid_signin_json.get('user') or {}).get('email')}",
            valid_signin_ok,
        )
    )

    existing_reset = request(
        base_url,
        "/api/auth/password-reset/request",
        method="POST",
        payload={"email": unique_email},
    )
    existing_reset_json = parse_json(existing_reset["body"]) or {}
    missing_reset = request(
        base_url,
        "/api/auth/password-reset/request",
        method="POST",
        payload={"email": "missing.user@example.com"},
    )
    missing_reset_json = parse_json(missing_reset["body"]) or {}
    reset_ok = (
        existing_reset["status"] == 200
        and missing_reset["status"] == 200
        and existing_reset_json.get("message") == GENERIC_RESET_MESSAGE
        and missing_reset_json.get("message") == GENERIC_RESET_MESSAGE
    )
    results.append(
        make_result(
            "Password reset",
            "/api/auth/password-reset/request",
            "Enumeration resistance",
            "Generic response does not reveal whether the email exists",
            (
                f"existing_status={existing_reset['status']}, missing_status={missing_reset['status']}, "
                f"existing_message={existing_reset_json.get('message')}, missing_message={missing_reset_json.get('message')}"
            ),
            reset_ok,
        )
    )

    profile_read = request(base_url, "/api/auth/profile?email=not-an-email")
    profile_read_json = parse_json(profile_read["body"]) or {}
    results.append(
        make_result(
            "Profile read",
            "/api/auth/profile",
            "Authorization",
            "Missing or invalid email returns `400`; unrelated user data should not be exposed",
            f"status={profile_read['status']}, message={profile_read_json.get('message')}",
            profile_read["status"] == 400 and "Valid email is required." in str(profile_read_json.get("message")),
        )
    )

    profile_update = request(
        base_url,
        "/api/auth/profile/update",
        method="POST",
        payload={
            "email": unique_email,
            "fullName": "Auto Tester",
            "phone": "abc123",
            "address": "",
        },
    )
    profile_update_json = parse_json(profile_update["body"]) or {}
    profile_update_ok = profile_update["status"] == 400 and (
        "Phone number" in str(profile_update_json.get("message"))
        or "Address is required." in str(profile_update_json.get("message"))
    )
    results.append(
        make_result(
            "Profile update",
            "/api/auth/profile/update",
            "Validation",
            "Invalid phone or blank address returns `400`",
            f"status={profile_update['status']}, message={profile_update_json.get('message')}",
            profile_update_ok,
        )
    )

    xss_probe = "<script>document.alert(\"XSS\")</script>"
    catalog_search = request(
        base_url,
        "/api/catalog/products?q=" + urllib.parse.quote(xss_probe, safe=""),
    )
    catalog_search_json = parse_json(catalog_search["body"]) or {}
    body_lower = catalog_search["body"].lower()
    reflected = "<script>" in body_lower or "document.alert" in body_lower
    results.append(
        make_result(
            "Catalog search",
            "/api/catalog/products?q=",
            "Reflected input",
            "Search terms are treated as plain text and not reflected unsafely",
            f"status={catalog_search['status']}, reflected_payload={'yes' if reflected else 'no'}, count={catalog_search_json.get('count')}",
            catalog_search["status"] == 200 and not reflected and isinstance(catalog_search_json.get("products"), list),
        )
    )

    checkout = request(
        base_url,
        "/api/checkout/place-order",
        method="POST",
        payload={},
    )
    checkout_json = parse_json(checkout["body"]) or {}
    field_errors = checkout_json.get("fieldErrors")
    results.append(
        make_result(
            "Checkout",
            "/api/checkout/place-order",
            "Validation",
            "Invalid checkout fields are rejected with field-level errors",
            f"status={checkout['status']}, field_error_keys={sorted((field_errors or {}).keys())}",
            checkout["status"] == 400 and isinstance(field_errors, dict) and bool(field_errors),
        )
    )

    error_paths = [result for result in results if result.status == "Fail" and "Traceback" in result.actual]
    error_handling_ok = not error_paths
    results.append(
        make_result(
            "Error handling",
            "All endpoints",
            "Information disclosure",
            "No stack traces, DB errors, or secret values shown to end users",
            "No traceback strings observed in automated responses" if error_handling_ok else "Potential traceback observed in failed case output",
            error_handling_ok,
        )
    )

    results.extend(manual_only_cases())
    return results


def render_markdown(results: List[CaseResult], base_url: str) -> str:
    lines = [
        "# Automated Security Check Results",
        "",
        f"Base URL: `{base_url}`",
        "",
        "| Area | Endpoint | Test Type | Expected | Actual | Status |",
        "|---|---|---|---|---|---|",
    ]
    for result in results:
        lines.append(
            "| {area} | {endpoint} | {test_type} | {expected} | {actual} | {status} |".format(
                area=result.area.replace("|", "\\|"),
                endpoint=result.endpoint.replace("|", "\\|"),
                test_type=result.test_type.replace("|", "\\|"),
                expected=result.expected.replace("|", "\\|"),
                actual=result.actual.replace("|", "\\|"),
                status=result.status,
            )
        )

    passed = sum(1 for result in results if result.status == "Pass")
    failed = sum(1 for result in results if result.status == "Fail")
    skipped = sum(1 for result in results if result.status == "Skip")
    lines.extend(
        [
            "",
            "## Summary",
            "",
            f"- Passed: `{passed}`",
            f"- Failed: `{failed}`",
            f"- Skipped: `{skipped}`",
        ]
    )
    return "\n".join(lines) + "\n"


def print_summary(results: List[CaseResult]) -> None:
    for result in results:
        print(f"[{result.status}] {result.area} - {result.endpoint} :: {result.actual}")

    passed = sum(1 for result in results if result.status == "Pass")
    failed = sum(1 for result in results if result.status == "Fail")
    skipped = sum(1 for result in results if result.status == "Skip")
    print()
    print(f"Passed: {passed}")
    print(f"Failed: {failed}")
    print(f"Skipped: {skipped}")


def main() -> int:
    parser = argparse.ArgumentParser(description="Run automated defensive checks against the local project.")
    parser.add_argument("--base-url", default="http://127.0.0.1:5001", help="Base URL of the running backend")
    parser.add_argument(
        "--report",
        default=str(Path(__file__).with_name("automated-results.md")),
        help="Where to write the Markdown report",
    )
    args = parser.parse_args()

    results = run_checks(args.base_url)
    report = render_markdown(results, args.base_url)
    report_path = Path(args.report)
    report_path.write_text(report, encoding="utf-8")

    print_summary(results)
    print()
    print(f"Markdown report written to: {report_path}")
    return 1 if any(result.status == "Fail" for result in results) else 0


if __name__ == "__main__":
    sys.exit(main())
