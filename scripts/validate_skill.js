#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");

const SKILL_SPEC = {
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
};

function buildTemplate() {
  const tpl = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    tpl[item.field] = "";
  }
  return tpl;
}

function validateInput(payload) {
  const present = [];
  const missing = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const val = payload[item.field];
    if (val === undefined || val === null || String(val).trim() === "") missing.push(item.field);
    else present.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const score = total > 0 ? Math.round((present.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missing.length === 0, readinessPercent: score, presentFields: present, missingFields: missing };
}

function main() {
  const args = process.argv.slice(2);
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const target = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(target, JSON.stringify(buildTemplate(), null, 2) + "\n", "utf8");
    console.log("Created template:", target);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const result = validateInput(JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")));
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  if (args.includes("--checklist")) {
    SKILL_SPEC.checklist.forEach((item, i) => console.log(`${i + 1}. [ ] ${item}`));
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    requiredFields: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (require.main === module) {
  main();
}

module.exports = { SKILL_SPEC, buildTemplate, validateInput };
