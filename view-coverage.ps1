# =============================================================================
# view-coverage.ps1
# -----------------------------------------------------------------------------
# Serves BOTH coverage HTML reports (backend + frontend) on ONE local server
# and logs the URL. Open it in your browser manually (http://localhost:8080).
#
# Usage (from the repo root — anywhere, the script finds its own folder):
#   powershell .\view-coverage.ps1             # default port 8080
#   powershell .\view-coverage.ps1 -Port 9000
#
# Prerequisites — the reports must already exist:
#   cd backend ; npm run test:ci             # generates backend/coverage/
#   cd frontend ; npm run test:coverage      # generates frontend/coverage/
#
# Stop the server: press Ctrl+C in the terminal window it runs in.
# =============================================================================

param([int]$Port = 8080)

$root = $PSScriptRoot

# --- 1. Verify the reports exist, pointing at the exact commands to make them
foreach ($d in @("backend\coverage", "frontend\coverage")) {
    if (-not (Test-Path (Join-Path $root $d))) {
        Write-Error "Missing '$d'. Generate reports first: 'npm run test:ci' in backend/ and 'npm run test:coverage' in frontend/."
        exit 1
    }
}

# --- 2. Delegate to the cross-platform .py script. It copies reports, writes the
#     landing page, starts the server, and logs the URL.
python "$root\view-coverage.py" --port $Port
