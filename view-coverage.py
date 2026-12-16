#!/usr/bin/env python3
"""Cross-platform version of view-coverage.ps1.

Serves BOTH coverage HTML reports (backend + frontend) on ONE local server
and logs the URL. Open it in your browser manually.

Usage (from the repo root):
    python view-coverage.py            # default port 8080
    python view-coverage.py --port 9000

Prerequisites — the reports must already exist:
    cd backend  && npm run test:ci       # generates backend/coverage/
    cd frontend && npm run test:coverage # generates frontend/coverage/

Stop the server: Ctrl+C in the terminal window it runs in.
"""

import argparse
import http.server
import shutil
import socketserver
import sys
from pathlib import Path

LANDING = """<!doctype html>
<html lang="en">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>FairFare Coverage Dashboard</title>
    <style>
        :root {
            --bg: #f8fafc;
            --card: #ffffff;
            --primary: #2563eb;
            --text: #1e293b;
            --border: #e2e8f0;
        }
        body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
            background: var(--bg);
            color: var(--text);
            padding: 3rem 1rem;
            margin: 0;
            display: flex;
            justify-content: center;
        }
        .container { max-width: 600px; width: 100%; }
        h1 { margin-bottom: 0.5rem; font-size: 2rem; }
        .subtitle { color: #64748b; margin-bottom: 2.5rem; }
        .card {
            background: var(--card);
            border-radius: 1rem;
            padding: 1.5rem;
            margin-bottom: 1rem;
            box-shadow: 0 4px 6px -1px rgba(0,0,0,0.1);
            border: 1px solid var(--border);
            display: flex;
            align-items: center;
            justify-content: space-between;
            text-decoration: none;
            color: var(--text);
            transition: all 0.2s ease;
        }
        .card:hover {
            border-color: var(--primary);
            transform: translateY(-2px);
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
        }
        .icon {
            font-size: 1.5rem;
            background: #eff6ff;
            padding: 0.75rem;
            border-radius: 0.75rem;
            color: var(--primary);
        }
        code { background: #f1f5f9; padding: 0.2rem 0.4rem; border-radius: 0.25rem; font-size: 0.9rem; }
    </style>
</head>
<body>
    <div class="container">
        <h1>Coverage Dashboard</h1>
        <p class="subtitle">FairFare test execution results</p>
        <a class="card" href="backend/">
            <div><strong>Backend</strong><br><small style="color:#64748b">Jest / Istanbul coverage</small></div>
            <div class="icon">⚙️</div>
        </a>
        <a class="card" href="frontend/">
            <div><strong>Frontend</strong><br><small style="color:#64748b">Vitest / V8 coverage</small></div>
            <div class="icon">⚛️</div>
        </a>
        <p style="margin-top: 3rem; color: #94a3b8; font-size: 0.85rem; line-height: 1.6;">
            Reports source: <code>backend/coverage/</code> & <code>frontend/coverage/</code><br>
            To update, re-run <code>npm run test</code>.
        </p>
    </div>
</body>
</html>
"""


def main() -> None:
    parser = argparse.ArgumentParser(description="Serve both FairFare coverage reports on one local server.")
    parser.add_argument("--port", type=int, default=8080)
    args = parser.parse_args()

    root = Path(__file__).resolve().parent
    combined = root / "coverage-view"

    # 1. Verify the reports exist.
    for name in ("backend/coverage", "frontend/coverage"):
        src = root / name
        if not src.is_dir():
            sys.exit(
                f"Missing '{name}'. Generate reports first:\n"
                "  cd backend  && npm run test:ci\n"
                "  cd frontend && npm run test:coverage"
            )

    # 2. Copy both reports into one folder so a single server can host them.
    for name in ("backend", "frontend"):
        dest = combined / name
        dest.mkdir(parents=True, exist_ok=True)
        shutil.copytree(root / name / "coverage", dest, dirs_exist_ok=True)

    # 3. Landing page linking to both reports.
    (combined / "index.html").write_text(LANDING, encoding="utf-8")

    url = f"http://localhost:{args.port}"
    print(f"Server running at {url}  (Ctrl+C stops the server)")

    class Handler(http.server.SimpleHTTPRequestHandler):
        def __init__(self, *a, **kw):
            super().__init__(*a, directory=str(combined), **kw)

    with socketserver.TCPServer(("127.0.0.1", args.port), Handler) as httpd:
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\nStopped.")


if __name__ == "__main__":
    main()
