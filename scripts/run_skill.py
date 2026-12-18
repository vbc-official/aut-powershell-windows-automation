#!/usr/bin/env python3
"""Python runner and input validator for aut-powershell-windows-automation."""

import argparse
import json
import sys
from pathlib import Path
from typing import Any, Dict, List

SKILL_SPEC: Dict[str, Any] = json.loads(r"""{
  "id": "227",
  "slug": "aut-powershell-windows-automation",
  "title": "Cross-Version Windows PowerShell Automation and Scheduled Tasks",
  "description": "Builds reliable Windows automation scripts compatible with both Windows PowerShell 5.1 and PowerShell 7+, featuring strict error handling, pipeline objects, and idempotent Task Scheduler registration.",
  "category": "Workflow Automation & Scripting",
  "language": "en",
  "nd30Compliant": false,
  "inputsRequired": [
    {
      "field": "Target PowerShell Runtime",
      "detail": "Whether the script must support Windows PowerShell 5.1 (`powershell.exe`), PowerShell 7+ (`pwsh.exe`), or both."
    },
    {
      "field": "Automation Scope & Privileges",
      "detail": "Target paths, services, or APIs, and whether elevated Administrator or gMSA credentials are required."
    },
    {
      "field": "Schedule & Trigger Rules",
      "detail": "Cron-like cadence, startup/logon triggers, retry counts, and maximum execution timeout for Task Scheduler."
    },
    {
      "field": "Logging & Output Destination",
      "detail": "Local transcript log directory, Windows Event Log source, or JSON/CSV report output path."
    }
  ],
  "workflowSteps": [
    {
      "stepTitle": "Define Parameterized Script Header",
      "actions": [
        "Add `[CmdletBinding(SupportsShouldProcess = $true)]` and strongly typed `param(...)` blocks with `[ValidateNotNullOrEmpty()]` or `[ValidateScript(...)]`.",
        "Set `Set-StrictMode -Version Latest` and `$ErrorActionPreference = 'Stop'` at the entry point."
      ]
    },
    {
      "stepTitle": "Enforce Cross-Version Compatibility",
      "actions": [
        "Replace `&&` and `||` with explicit `if ($LASTEXITCODE -ne 0)` checks after native `.exe` invocations.",
        "Specify explicit `-Encoding UTF8` or `[System.Text.UTF8Encoding]::new($false)` when writing files so 5.1 does not emit unexpected BOMs or UTF-16."
      ]
    },
    {
      "stepTitle": "Wrap State Mutations in Try-Catch-Finally",
      "actions": [
        "Gate destructive operations behind `if ($PSCmdlet.ShouldProcess($target, 'Action'))` to honor `-WhatIf` dry runs.",
        "Use `Start-Transcript` / `Stop-Transcript` inside `try ... finally` or write structured JSON lines to a rotating log file."
      ]
    },
    {
      "stepTitle": "Register Scheduled Tasks Idempotently",
      "actions": [
        "Use `New-ScheduledTaskAction`, `New-ScheduledTaskTrigger`, and `New-ScheduledTaskSettingsSet` with `-ExecutionTimeLimit` and `-MultipleInstances IgnoreNew`.",
        "Call `Register-ScheduledTask -Force` so re-running the setup script updates the existing task without duplicating entries."
      ]
    },
    {
      "stepTitle": "Validate with PSScriptAnalyzer and Dry Run",
      "actions": [
        "Run `Invoke-ScriptAnalyzer` to catch unapproved verbs, unused variables, and compatibility warnings.",
        "Execute the script with `-WhatIf` first, then run a full test in an isolated folder or non-production host."
      ]
    }
  ],
  "rules": [
    "Native command check: PowerShell does not throw on non-zero native `.exe` exit codes; always inspect `$LASTEXITCODE` immediately.",
    "Credential safety: never hardcode plaintext passwords; use `Get-Credential`, Windows Credential Manager, or `SecretManagement`.",
    "Path construction: always join paths with `Join-Path` instead of string concatenation to avoid missing or doubled backslashes.",
    "Scheduled Task overlap guard: set `-MultipleInstances IgnoreNew` in `New-ScheduledTaskSettingsSet` to prevent pileups."
  ],
  "pitfalls": [
    "Using `Invoke-RestMethod` in PowerShell 5.1 without `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`, causing TLS handshake failures.",
    "Forgetting that `Out-File` in Windows PowerShell 5.1 defaults to UTF-16LE, which breaks Linux tools and JSON parsers.",
    "Relying on `$?` after a `Write-Host` or assignment rather than capturing `$LASTEXITCODE` directly after the external binary."
  ],
  "checklist": [
    "Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled.",
    "Verified `-WhatIf` dry-run mode and structured log/transcript output.",
    "Idempotent `Register-ScheduledTask` deployment snippet with overlap prevention.",
    "Zero errors from `Invoke-ScriptAnalyzer` and verified execution on target PowerShell runtime."
  ]
}""")


def build_template() -> Dict[str, str]:
    """Create starter JSON keyed by every required field."""
    return {item["field"]: "" for item in SKILL_SPEC["inputsRequired"]}


def validate_payload(payload: Dict[str, Any]) -> Dict[str, Any]:
    """Validate input JSON against required fields."""
    missing: List[str] = []
    present: List[str] = []
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        val = payload.get(field)
        if val is None or (isinstance(val, str) and not val.strip()):
            missing.append(field)
        else:
            present.append(field)
    total = len(SKILL_SPEC["inputsRequired"])
    score = round((len(present) / total) * 100, 1) if total else 100.0
    return {
        "skill": SKILL_SPEC["slug"],
        "ready": len(missing) == 0,
        "readinessPercent": score,
        "presentFields": present,
        "missingFields": missing,
    }


def render_runbook(payload: Dict[str, Any]) -> str:
    """Render structured Markdown runbook from supplied inputs."""
    lines = [
        f"# Runbook: [{SKILL_SPEC['id']}] {SKILL_SPEC['title']}",
        f"- Category: {SKILL_SPEC['category']}",
        "",
        "## Provided Inputs",
    ]
    for item in SKILL_SPEC["inputsRequired"]:
        field = item["field"]
        lines.append(f"- **{field}**: {payload.get(field, '<missing>')}")
    lines.append("")
    lines.append("## Workflow Steps")
    for idx, step in enumerate(SKILL_SPEC["workflowSteps"], start=1):
        lines.append(f"{idx}. **{step['stepTitle']}**")
        for act in step["actions"]:
            lines.append(f"   - {act}")
    lines.append("")
    lines.append("## Checklist")
    for chk in SKILL_SPEC["checklist"]:
        lines.append(f"- [ ] {chk}")
    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description=f"Runner for {SKILL_SPEC['slug']}")
    parser.add_argument("--info", action="store_true")
    parser.add_argument("--checklist", action="store_true")
    parser.add_argument("--template", metavar="FILE")
    parser.add_argument("--validate", metavar="FILE")
    parser.add_argument("--runbook", metavar="FILE")
    args = parser.parse_args()

    if args.template:
        out_path = Path(args.template)
        out_path.write_text(json.dumps(build_template(), indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"Wrote starter input template to {out_path}")
        return 0
    if args.validate:
        data = json.loads(Path(args.validate).read_text(encoding="utf-8"))
        report = validate_payload(data)
        print(json.dumps(report, indent=2, ensure_ascii=False))
        return 0 if report["ready"] else 2
    if args.runbook:
        data = json.loads(Path(args.runbook).read_text(encoding="utf-8"))
        print(render_runbook(data))
        return 0
    if args.checklist:
        for idx, chk in enumerate(SKILL_SPEC["checklist"], start=1):
            print(f"{idx}. [ ] {chk}")
        return 0

    print(json.dumps({
        "id": SKILL_SPEC["id"],
        "slug": SKILL_SPEC["slug"],
        "title": SKILL_SPEC["title"],
        "category": SKILL_SPEC["category"],
        "requiredInputCount": len(SKILL_SPEC["inputsRequired"]),
        "workflowStepCount": len(SKILL_SPEC["workflowSteps"]),
    }, indent=2, ensure_ascii=False))
    return 0


if __name__ == "__main__":
    sys.exit(main())
