# Demo Lab

This folder contains a self-contained teaching lab for classroom demos.
It is isolated from the real project backend and uses only mock data.

## What It Shows

- A vulnerable login flow that builds SQL by string concatenation
- A safer login flow that uses parameterized queries
- The difference in returned results between the two approaches

## Important Notes

- This lab does not use the real project database
- It uses a shared in-memory SQLite database seeded with mock users
- It is meant for demonstration and defense education only

## Files

- `server.py`: local demo server

## Run

From the project root:

```powershell
python ".\pentration testing\demo-lab\server.py"
```

Then open:

```text
http://127.0.0.1:8010/
```

## Reset The Demo Data

```powershell
python ".\pentration testing\demo-lab\server.py" --reset-db --self-test
```

## Normal Demo Credentials

- `admin` / `admin123`
- `abdelrahman` / `mahdy123`
- `guest` / `guest`

## Presentation Flow

1. Open the vulnerable page and show the generated SQL string.
2. Log in with a normal demo account.
3. Compare the vulnerable and safe pages side by side.
4. Explain that the vulnerable page is isolated and backed by mock records only.
