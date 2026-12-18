import fs from "node:fs";
import path from "node:path";

export interface SkillInputSpec {
  field: string;
  detail: string;
}

export interface WorkflowStepSpec {
  stepTitle: string;
  actions: string[];
}

export interface SkillSpecification {
  id: string;
  slug: string;
  title: string;
  description: string;
  category: string;
  language: string;
  inputsRequired: SkillInputSpec[];
  workflowSteps: WorkflowStepSpec[];
  rules: string[];
  pitfalls: string[];
  checklist: string[];
}

export interface ValidationSummary {
  slug: string;
  ready: boolean;
  readinessPercent: number;
  presentFields: string[];
  missingFields: string[];
}

export const SKILL_SPEC: SkillSpecification = {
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

export function createInputTemplate(): Record<string, string> {
  const template: Record<string, string> = {};
  for (const item of SKILL_SPEC.inputsRequired) {
    template[item.field] = "";
  }
  return template;
}

export function validateSkillInput(payload: Record<string, unknown>): ValidationSummary {
  const presentFields: string[] = [];
  const missingFields: string[] = [];
  for (const item of SKILL_SPEC.inputsRequired) {
    const raw = payload[item.field];
    const hasValue = raw !== undefined && raw !== null && String(raw).trim().length > 0;
    if (hasValue) presentFields.push(item.field);
    else missingFields.push(item.field);
  }
  const total = SKILL_SPEC.inputsRequired.length;
  const readinessPercent = total > 0 ? Math.round((presentFields.length / total) * 1000) / 10 : 100;
  return { slug: SKILL_SPEC.slug, ready: missingFields.length === 0, readinessPercent, presentFields, missingFields };
}

export function buildDetailedAuditReport(payload: Record<string, unknown>): string {
  const summary = validateSkillInput(payload);
  const lines: string[] = [
    `# Audit Report: [${SKILL_SPEC.id}] ${SKILL_SPEC.title}`,
    `- Ready: ${summary.ready}`,
    `- Readiness: ${summary.readinessPercent}%`,
    `- Missing: ${summary.missingFields.join(", ") || "None"}`,
    "",
    "## Workflow Steps",
  ];
  SKILL_SPEC.workflowSteps.forEach((step, idx) => {
    lines.push(`${idx + 1}. **${step.stepTitle}**`);
    step.actions.forEach((a) => lines.push(`   - ${a}`));
  });
  lines.push("", "## Guardrails");
  SKILL_SPEC.rules.forEach((r) => lines.push(`- ${r}`));
  return lines.join("\n");
}

function runCli(): void {
  const args = process.argv.slice(2);
  if (args.includes("--checklist")) {
    console.log(SKILL_SPEC.checklist.map((item, idx) => `${idx + 1}. [ ] ${item}`).join("\n"));
    return;
  }
  const tplIdx = args.indexOf("--template");
  if (tplIdx !== -1 && args[tplIdx + 1]) {
    const outPath = path.resolve(args[tplIdx + 1]);
    fs.writeFileSync(outPath, JSON.stringify(createInputTemplate(), null, 2) + "\n", "utf8");
    console.log("Wrote template:", outPath);
    return;
  }
  const valIdx = args.indexOf("--validate");
  if (valIdx !== -1 && args[valIdx + 1]) {
    const parsed = JSON.parse(fs.readFileSync(path.resolve(args[valIdx + 1]), "utf8")) as Record<string, unknown>;
    const result = validateSkillInput(parsed);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ready) process.exitCode = 2;
    return;
  }
  console.log(JSON.stringify({
    id: SKILL_SPEC.id,
    slug: SKILL_SPEC.slug,
    title: SKILL_SPEC.title,
    category: SKILL_SPEC.category,
    inputs: SKILL_SPEC.inputsRequired.map((x) => x.field),
  }, null, 2));
}

if (process.argv[1] && process.argv[1].endsWith("skill_runner.ts")) {
  runCli();
}
