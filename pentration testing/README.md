# Penetration Testing Pack

This folder contains a defensive security assessment pack for the current project.
It is intended for authorized testing of the local application only.

## Scope

- Frontend pages in the project root
- Django backend in `backend/`
- API base URL: `http://127.0.0.1:5001/`

## Project Notes

- The backend uses MongoDB, not SQL.
- Login validation checks email format server-side.
- Root `/` now serves a simple landing page that helps ZAP discover the API.

## Files

- `zap-workflow.md`: Safe workflow for ZAP against this project
- `test-cases.md`: Manual security test checklist with expected secure results
- `findings.md`: Preliminary code-review findings and likely risk areas
- `smoke-check.ps1`: Lightweight endpoint status check script
- `automated_checks.py`: Safe automated checks for the API and validation flows

## Recommended Order

1. Start the backend on port `5001`.
2. Open ZAP and browse `http://127.0.0.1:5001/`.
3. Run the checklist in `test-cases.md`.
4. Compare observed behavior with `findings.md`.
5. Run `automated_checks.py` for the scriptable subset of the checklist.
6. Use `smoke-check.ps1` for quick status verification before or after manual checks.

## Running Automated Checks

From the project root:

```powershell
python ".\pentration testing\automated_checks.py"
```

Optional custom base URL:

```powershell
python ".\pentration testing\automated_checks.py" --base-url http://127.0.0.1:5001
```

The script writes a Markdown report to:

- `pentration testing/automated-results.md`

## Constraints

- This pack does not include exploit payloads or data-exfiltration steps.
- Use only on systems you own or are explicitly authorized to test.
