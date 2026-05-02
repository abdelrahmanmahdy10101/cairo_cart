#!/usr/bin/env python3
"""Isolated SQL injection teaching lab backed by mock SQLite data only."""

from __future__ import annotations

import argparse
import json
import sqlite3
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlparse


DEFAULT_PORT = 8010
DB_URI = "file:demo_lab?mode=memory&cache=shared"
MASTER_CONNECTION: sqlite3.Connection | None = None

SEED_USERS = [
    ("69dd08e92727fe1d2a100001", "admin", "admin123", "Atlas User", "atlas1776093410534@mail.com"),
    ("69dd09272727fe1d2a100002", "abdelrahman", "mahdy123", "abdelrahman mahdy", "abdelrahmanmahdy75225@gmail.com"),
    ("69de3b841b3555f9c4b20003", "hiam", "hiam123", "hiam", "hiam123@gmail.com"),
    ("69de3c561b3555f9c4b20004", "kareem", "kareem123", "kareem", "kareem123@gmail.com"),
    ("69de3c9c1b3555f9c4b20005", "john", "john123", "john", "john123@gmail.com"),
    ("69de47cacf37e8bbfbd44c68", "abdelrahman2", "mahdy755", "abdelrahman mahdy", "abdelrahmanmahdy755@gmail.com"),
    ("69de4eb20b89c6f9c4b20007", "mahmod", "mohab123", "mahmod", "mohab181020@gmail.com"),
    ("69df81bb87ea0af9c4b20008", "ali", "ali755", "ali", "ali755@gmail.com"),
    ("69f21b547f5214f9c4b20009", "zaptest", "Test@1234", "ZAP Test User", "zap.test@example.com"),
]


def init_db(reset: bool = False) -> None:
    global MASTER_CONNECTION

    if MASTER_CONNECTION is None:
        MASTER_CONNECTION = sqlite3.connect(DB_URI, uri=True, check_same_thread=False)

    connection = MASTER_CONNECTION
    try:
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS users (
                object_id TEXT PRIMARY KEY,
                username TEXT NOT NULL UNIQUE,
                password TEXT NOT NULL,
                full_name TEXT NOT NULL,
                email TEXT NOT NULL
            )
            """
        )
        if reset:
            connection.execute("DELETE FROM users")
        count = connection.execute("SELECT COUNT(*) FROM users").fetchone()[0]
        if count == 0:
            connection.executemany(
                "INSERT INTO users (object_id, username, password, full_name, email) VALUES (?, ?, ?, ?, ?)",
                SEED_USERS,
            )
            connection.commit()
    finally:
        connection.commit()


def query_vulnerable(username: str, password: str) -> dict:
    sql = (
        "SELECT object_id AS _id, full_name AS fullName, email FROM users "
        f"WHERE username = '{username}' AND password = '{password}'"
    )
    connection = sqlite3.connect(DB_URI, uri=True)
    connection.row_factory = sqlite3.Row
    try:
        rows = [dict(row) for row in connection.execute(sql).fetchall()]
        message = "Rows returned from the vulnerable query." if rows else "No rows matched the vulnerable query."
        error = None
    except sqlite3.Error as exc:
        rows = []
        message = "The vulnerable query raised a database error."
        error = str(exc)
    finally:
        connection.close()
    return {
        "mode": "vulnerable",
        "query": sql,
        "success": bool(rows),
        "rowCount": len(rows),
        "users": rows,
        "message": message,
        "error": error,
    }


def query_safe(username: str, password: str) -> dict:
    sql = "SELECT object_id AS _id, full_name AS fullName, email FROM users WHERE username = ? AND password = ?"
    connection = sqlite3.connect(DB_URI, uri=True)
    connection.row_factory = sqlite3.Row
    try:
        rows = [dict(row) for row in connection.execute(sql, (username, password)).fetchall()]
        message = "Rows returned from the parameterized query." if rows else "No rows matched the parameterized query."
        error = None
    except sqlite3.Error as exc:
        rows = []
        message = "The parameterized query raised a database error."
        error = str(exc)
    finally:
        connection.close()
    return {
        "mode": "safe",
        "query": sql,
        "parameters": [username, password],
        "success": bool(rows),
        "rowCount": len(rows),
        "users": rows,
        "message": message,
        "error": error,
    }


def reset_demo_data() -> dict:
    init_db(reset=True)
    return {
        "message": "Demo database reset successfully.",
        "users": [
            {"_id": object_id, "fullName": full_name, "email": email}
            for object_id, _username, _password, full_name, email in SEED_USERS
        ],
    }


def render_page(mode: str) -> str:
    if mode == "safe":
        title = "Safe Login Demo"
        description = (
            "This page uses a parameterized SQL statement. The entered values are treated as data, not executable query logic."
        )
        endpoint = "/api/safe-login"
        accent = "#14532d"
    else:
        title = "Vulnerable Login Demo"
        description = (
            "This page intentionally builds SQL by concatenating strings so you can demonstrate the difference from the safe version."
        )
        endpoint = "/api/vulnerable-login"
        accent = "#991b1b"

    seed_accounts = "".join(
        f"<li><code>{username}</code> / <code>{password}</code> - {full_name}</li>"
        for _object_id, username, password, full_name, _email in SEED_USERS
    )

    return f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>{title}</title>
  <style>
    :root {{
      --accent: {accent};
      --surface: #ffffff;
      --page: #f4f4f5;
      --border: #d4d4d8;
      --text: #18181b;
      --muted: #52525b;
    }}
    * {{
      box-sizing: border-box;
    }}
    body {{
      margin: 0;
      font-family: Segoe UI, Arial, sans-serif;
      background: linear-gradient(180deg, #fafafa 0%, var(--page) 100%);
      color: var(--text);
    }}
    .wrap {{
      max-width: 1120px;
      margin: 0 auto;
      padding: 32px 20px 56px;
    }}
    .topbar {{
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
    }}
    .nav {{
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }}
    .nav a {{
      text-decoration: none;
      color: var(--text);
      background: #fff;
      border: 1px solid var(--border);
      padding: 10px 14px;
      border-radius: 999px;
      font-weight: 600;
    }}
    .hero {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 24px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.05);
      margin-bottom: 20px;
    }}
    .badge {{
      display: inline-block;
      padding: 6px 10px;
      border-radius: 999px;
      background: color-mix(in srgb, var(--accent) 12%, white);
      color: var(--accent);
      font-weight: 700;
      font-size: 12px;
      letter-spacing: 0.03em;
      text-transform: uppercase;
    }}
    .grid {{
      display: grid;
      grid-template-columns: minmax(320px, 420px) 1fr;
      gap: 20px;
    }}
    .card {{
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 20px;
      padding: 20px;
      box-shadow: 0 20px 60px rgba(0, 0, 0, 0.05);
    }}
    label {{
      display: block;
      margin: 14px 0 6px;
      font-weight: 700;
    }}
    input {{
      width: 100%;
      padding: 12px 14px;
      border: 1px solid var(--border);
      border-radius: 12px;
      font-size: 15px;
    }}
    button {{
      border: 0;
      border-radius: 12px;
      padding: 12px 16px;
      cursor: pointer;
      font-weight: 700;
      font-size: 14px;
    }}
    .primary {{
      background: var(--accent);
      color: #fff;
      width: 100%;
      margin-top: 16px;
    }}
    .secondary {{
      background: #fff;
      color: var(--text);
      border: 1px solid var(--border);
      margin-top: 12px;
      width: 100%;
    }}
    .muted {{
      color: var(--muted);
    }}
    .split {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 14px;
    }}
    pre {{
      background: #0f172a;
      color: #e2e8f0;
      padding: 16px;
      border-radius: 16px;
      overflow: auto;
      min-height: 172px;
      white-space: pre-wrap;
      word-break: break-word;
    }}
    table {{
      width: 100%;
      border-collapse: collapse;
      margin-top: 12px;
    }}
    th, td {{
      border-bottom: 1px solid #e4e4e7;
      text-align: left;
      padding: 10px 8px;
    }}
    th {{
      font-size: 13px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: var(--muted);
    }}
    code {{
      background: #f4f4f5;
      padding: 2px 6px;
      border-radius: 8px;
    }}
    .notice {{
      margin-top: 14px;
      padding: 14px;
      border-radius: 14px;
      background: #fff7ed;
      border: 1px solid #fed7aa;
      color: #9a3412;
    }}
    @media (max-width: 860px) {{
      .grid {{
        grid-template-columns: 1fr;
      }}
      .split {{
        grid-template-columns: 1fr;
      }}
    }}
  </style>
</head>
<body>
  <div class="wrap">
    <div class="topbar">
      <div>
        <div class="badge">Training Only</div>
        <h1>{title}</h1>
        <p class="muted">{description}</p>
      </div>
      <nav class="nav">
        <a href="/">Home</a>
        <a href="/vulnerable">Vulnerable Demo</a>
        <a href="/safe">Safe Demo</a>
      </nav>
    </div>

    <section class="hero">
      <p>This lab uses only a shared in-memory SQLite database seeded with mock users. It does not touch the real project backend or data.</p>
      <div class="split">
        <div>
          <h3>Seed Accounts</h3>
          <ul>{seed_accounts}</ul>
        </div>
        <div>
          <h3>How To Present It</h3>
          <ol>
            <li>Show a normal login working with one seed account.</li>
            <li>Switch between the vulnerable and safe pages.</li>
            <li>Compare the generated SQL section in each page.</li>
            <li>Explain why parameterized queries keep user input as data.</li>
          </ol>
        </div>
      </div>
    </section>

    <div class="grid">
      <section class="card">
        <h2>Login Form</h2>
        <p class="muted">Use the same inputs on both versions and compare the output.</p>
        <form id="login-form">
          <label for="username">Username</label>
          <input id="username" name="username" placeholder="Enter username" type="text" value="admin">

          <label for="password">Password</label>
          <input id="password" name="password" placeholder="Enter password" type="text" value="admin123">

          <button class="primary" type="submit">Run Demo Query</button>
          <button class="secondary" id="reset-btn" type="button">Reset Mock Database</button>
        </form>

        <div class="notice">
          This demo intentionally displays the built query so you can explain the difference between unsafe concatenation and parameterization.
        </div>
      </section>

      <section class="card">
        <h2>Result</h2>
        <p class="muted">Endpoint: <code>{endpoint}</code></p>
        <pre id="result-box">Waiting for input...</pre>

        <h3>Returned Rows</h3>
        <table>
          <thead>
            <tr>
              <th>_id</th>
              <th>Full Name</th>
              <th>Email</th>
            </tr>
          </thead>
          <tbody id="rows-body">
            <tr><td colspan="3" class="muted">No rows yet.</td></tr>
          </tbody>
        </table>
      </section>
    </div>
  </div>

  <script>
    const submitEndpoint = {json.dumps(endpoint)};

    async function postJson(url, payload) {{
      const response = await fetch(url, {{
        method: "POST",
        headers: {{
          "Content-Type": "application/json"
        }},
        body: JSON.stringify(payload)
      }});
      return response.json();
    }}

    function renderRows(rows) {{
      const body = document.getElementById("rows-body");
      if (!rows || rows.length === 0) {{
        body.innerHTML = '<tr><td colspan="3" class="muted">No rows returned.</td></tr>';
        return;
      }}

      body.innerHTML = rows.map((row) => `
        <tr>
          <td>${{row._id}}</td>
          <td>${{row.fullName}}</td>
          <td>${{row.email}}</td>
        </tr>
      `).join("");
    }}

    document.getElementById("login-form").addEventListener("submit", async (event) => {{
      event.preventDefault();
      const payload = {{
        username: document.getElementById("username").value,
        password: document.getElementById("password").value
      }};

      const result = await postJson(submitEndpoint, payload);
      document.getElementById("result-box").textContent = JSON.stringify(result, null, 2);
      renderRows(result.users || []);
    }});

    document.getElementById("reset-btn").addEventListener("click", async () => {{
      const result = await postJson("/api/reset-demo", {{}});
      document.getElementById("result-box").textContent = JSON.stringify(result, null, 2);
      renderRows([]);
    }});
  </script>
</body>
</html>"""


class DemoHandler(BaseHTTPRequestHandler):
    server_version = "DemoLabHTTP/1.0"

    def _send_json(self, payload: dict, status: int = 200) -> None:
        body = json.dumps(payload, indent=2).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _send_html(self, html: str, status: int = 200) -> None:
        body = html.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json(self) -> dict:
        length = int(self.headers.get("Content-Length", "0") or "0")
        raw = self.rfile.read(length).decode("utf-8", errors="replace")
        if not raw:
            return {}

        content_type = self.headers.get("Content-Type", "")
        if "application/json" in content_type:
            return json.loads(raw)

        form = parse_qs(raw, keep_blank_values=True)
        return {key: values[-1] if values else "" for key, values in form.items()}

    def log_message(self, format: str, *args) -> None:  # noqa: A003
        return super().log_message(format, *args)

    def do_GET(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        if path == "/":
            landing = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SQL Injection Demo Lab</title>
  <style>
    body { font-family: Segoe UI, Arial, sans-serif; margin: 0; background: #f4f4f5; color: #18181b; }
    .wrap { max-width: 960px; margin: 0 auto; padding: 40px 20px; }
    .hero, .card { background: #fff; border: 1px solid #d4d4d8; border-radius: 20px; padding: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.05); }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-top: 20px; }
    a { display: inline-block; margin-top: 12px; text-decoration: none; font-weight: 700; }
    @media (max-width: 760px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <section class="hero">
      <h1>SQL Injection Demo Lab</h1>
      <p>This isolated lab compares a vulnerable login flow with a parameterized login flow using mock data only.</p>
      <p>Use it for presentation and explanation without touching the real project backend.</p>
    </section>
    <div class="grid">
      <section class="card">
        <h2>Vulnerable Demo</h2>
        <p>Shows an intentionally unsafe SQL string built by concatenation.</p>
        <a href="/vulnerable">Open Vulnerable Demo</a>
      </section>
      <section class="card">
        <h2>Safe Demo</h2>
        <p>Shows the same login concept implemented with parameterized queries.</p>
        <a href="/safe">Open Safe Demo</a>
      </section>
    </div>
  </div>
</body>
</html>"""
            return self._send_html(landing)
        if path == "/vulnerable":
            return self._send_html(render_page("vulnerable"))
        if path == "/safe":
            return self._send_html(render_page("safe"))
        if path == "/health":
            return self._send_json({"status": "ok", "storage": "shared in-memory SQLite"})
        self._send_json({"message": "Not found"}, status=404)

    def do_POST(self) -> None:  # noqa: N802
        path = urlparse(self.path).path
        try:
            payload = self._read_json()
        except json.JSONDecodeError:
            return self._send_json({"message": "Invalid JSON body."}, status=400)

        username = str(payload.get("username", ""))
        password = str(payload.get("password", ""))

        if path == "/api/vulnerable-login":
            return self._send_json(query_vulnerable(username, password))
        if path == "/api/safe-login":
            return self._send_json(query_safe(username, password))
        if path == "/api/reset-demo":
            return self._send_json(reset_demo_data())
        self._send_json({"message": "Not found"}, status=404)


def self_test() -> None:
    init_db(reset=False)
    vulnerable = query_vulnerable("admin", "admin123")
    safe = query_safe("admin", "admin123")
    assert vulnerable["success"], "Expected vulnerable normal login to return a row."
    assert safe["success"], "Expected safe normal login to return a row."
    print("Self-test passed.")
    print("Database: shared in-memory SQLite")
    print(f"Vulnerable rows: {vulnerable['rowCount']}")
    print(f"Safe rows: {safe['rowCount']}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the isolated SQL injection teaching lab.")
    parser.add_argument("--host", default="127.0.0.1", help="Host to bind")
    parser.add_argument("--port", default=DEFAULT_PORT, type=int, help="Port to listen on")
    parser.add_argument("--reset-db", action="store_true", help="Reset the seeded SQLite database before starting")
    parser.add_argument("--self-test", action="store_true", help="Run a local smoke test and exit")
    args = parser.parse_args()

    init_db(reset=args.reset_db)

    if args.self_test:
        self_test()
        return

    server = ThreadingHTTPServer((args.host, args.port), DemoHandler)
    print(f"Demo lab running on http://{args.host}:{args.port}/")
    print("Database: shared in-memory SQLite")
    server.serve_forever()


if __name__ == "__main__":
    main()
