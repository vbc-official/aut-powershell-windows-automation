#!/usr/bin/env bash
set -euo pipefail

SKILL_ID="227"
SKILL_SLUG="aut-powershell-windows-automation"
REPO_URL="https://github.com/vbc-official/aut-powershell-windows-automation.git"
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

show_help() {
  cat <<EOF
Usage: bash scripts/quickstart.sh [--info | --inputs | --checklist | --template FILE | --validate FILE | --install DIR]
Skill: [${SKILL_ID}] ${SKILL_SLUG}
EOF
}

show_info() {
  printf 'Skill ID: %s\n' "${SKILL_ID}"
  printf 'Slug:     %s\n' "${SKILL_SLUG}"
  printf 'Repo:     %s\n' "${REPO_URL}"
}

show_inputs() {
  printf 'Required inputs for %s:\n' "${SKILL_SLUG}"
  printf '  - %s: %s\n' "Target PowerShell Runtime" "Whether the script must support Windows PowerShell 5.1 (`powershell.exe`), PowerShell 7+ (`pwsh.exe`), or both."
  printf '  - %s: %s\n' "Automation Scope & Privileges" "Target paths, services, or APIs, and whether elevated Administrator or gMSA credentials are required."
  printf '  - %s: %s\n' "Schedule & Trigger Rules" "Cron-like cadence, startup/logon triggers, retry counts, and maximum execution timeout for Task Scheduler."
  printf '  - %s: %s\n' "Logging & Output Destination" "Local transcript log directory, Windows Event Log source, or JSON/CSV report output path."
}

show_checklist() {
  printf 'Verification checklist for %s:\n' "${SKILL_SLUG}"
  printf '%s\n' "1. [ ] Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled."
  printf '%s\n' "2. [ ] Verified `-WhatIf` dry-run mode and structured log/transcript output."
  printf '%s\n' "3. [ ] Idempotent `Register-ScheduledTask` deployment snippet with overlap prevention."
  printf '%s\n' "4. [ ] Zero errors from `Invoke-ScriptAnalyzer` and verified execution on target PowerShell runtime."
}

MODE="${1:---info}"
case "${MODE}" in
  --help|-h) show_help ;;
  --info) show_info ;;
  --inputs) show_inputs ;;
  --checklist) show_checklist ;;
  --template)
    OUT_FILE="${2:-input-template.json}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --template "${OUT_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --template "${OUT_FILE}"; fi
    ;;
  --validate)
    IN_FILE="${2:?Missing input JSON file path}"
    if command -v python >/dev/null 2>&1; then python "${SCRIPT_DIR}/run_skill.py" --validate "${IN_FILE}"; else node "${SCRIPT_DIR}/validate_skill.js" --validate "${IN_FILE}"; fi
    ;;
  --install)
    TARGET_DIR="${2:-.agents/skills/${SKILL_SLUG}}"
    git clone "${REPO_URL}" "${TARGET_DIR}"
    ;;
  *)
    show_help
    exit 1
    ;;
esac
