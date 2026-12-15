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
<html><head><meta charset="utf-8"><title>FairFare - Coverage Reports</title>
<style>
  body { font-family: system-ui, sans-serif; max-width: 40rem; margin: 3rem auto; padding: 0 1rem; }
  a.report { display: block; padding: .6rem 1rem; margin: .5rem 0; font-size: 1.25rem;
             text-decoration: none; border: 1px solid #ccc; border-radius: .5rem; }
  a.report:hover { background: #f0f0f0; }
</style></head><body>
  <h1>FairFare &mdash; Coverage Reports</h1>
  <a class="report" href="backend/">Backend (Jest / Istanbul)</a>
  <a class="report" href="frontend/">Frontend (Vitest / V8)</a>
  <p>Reports were copied from <code>backend/coverage</code> and <code>frontend/coverage</code>.
     Re-run the test scripts, then re-run this script to refresh.</p>
</body></html>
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
