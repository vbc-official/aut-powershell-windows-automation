# Cross-Version Windows PowerShell Automation and Scheduled Tasks (Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler)

> **Category / Danh mục:** Workflow Automation & Scripting | **Repository:** `vbc-official/aut-powershell-windows-automation` | **License:** MIT

- **EN:** Builds reliable Windows automation scripts compatible with both Windows PowerShell 5.1 and PowerShell 7+, featuring strict error handling, pipeline objects, and idempotent Task Scheduler registration.
- **VI:** **Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler** - Xây dựng script tự động hóa Windows tương thích cả PowerShell 5.1 và 7+ với xử lý lỗi chặt chẽ, truyền đối tượng qua pipeline và đăng ký Task Scheduler bất biến.

---

## 1. Overview & Core Capabilities / Tổng quan & Chức năng

This bilingual SEO skill equips AI agents and practitioners with a complete, repeatable execution workflow for **Cross-Version Windows PowerShell Automation and Scheduled Tasks** (**Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler**):
1. **Input Schema Enforcement / Kiểm tra đầu vào:** Validates 4 required input fields before execution begins.
2. **Structured 5-Step Workflow / Quy trình 5 bước chuẩn:** Guides execution from discovery and standards checks through final deliverable generation.
3. **Guardrails & Quality Gate / Kiểm soát chất lượng:** Enforces domain rules, highlights common failure modes, and provides a 4-item verification checklist.

## 2. When to Use & Sample Prompts / Khi nào sử dụng & Câu lệnh mẫu

- Automating Windows administration, file system maintenance, service restarts, or registry/IIS checks across heterogeneous hosts.
- Migrating fragile `.bat` or `.cmd` scripts into structured, testable `.ps1` modules with `CmdletBinding`.
- Registering unattended Windows Scheduled Tasks that run under service accounts with structured transcript logging.
- Ensuring scripts execute cleanly on both legacy Windows PowerShell 5.1 and modern cross-platform PowerShell 7+.

**Sample Prompts (EN / VI):**
- *"Use `aut-powershell-windows-automation` to execute Cross-Version Windows PowerShell Automation and Scheduled Tasks for my current project."*
- *"Áp dụng skill `aut-powershell-windows-automation` (Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler) cho dự án hiện tại và xuất checklist nghiệm thu."*
- *"Generate the required input template and verification checklist for Cross-Version Windows PowerShell Automation and Scheduled Tasks."*

## 3. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn

- Set `$ErrorActionPreference = 'Stop'` and `Set-StrictMode -Version Latest` so terminating errors halt execution immediately.
- Return rich PowerShell objects (`[PSCustomObject]`) rather than formatted text strings so downstream cmdlets can filter and export cleanly.
- Support `-WhatIf` and `-Confirm` via `[CmdletBinding(SupportsShouldProcess)]` on any script that mutates system state.
- Avoid PowerShell 7-only syntax (ternary `?:`, `&&`/`||`, `ForEach-Object -Parallel`) when targeting Windows PowerShell 5.1.

## 4. Required Inputs / Dữ liệu đầu vào

| Input Field | Requirement & Format |
| :--- | :--- |
| **Target PowerShell Runtime** | Whether the script must support Windows PowerShell 5.1 (`powershell.exe`), PowerShell 7+ (`pwsh.exe`), or both. |
| **Automation Scope & Privileges** | Target paths, services, or APIs, and whether elevated Administrator or gMSA credentials are required. |
| **Schedule & Trigger Rules** | Cron-like cadence, startup/logon triggers, retry counts, and maximum execution timeout for Task Scheduler. |
| **Logging & Output Destination** | Local transcript log directory, Windows Event Log source, or JSON/CSV report output path. |

**Sample JSON Payload (`input.json`):**
```json
{
  "Target PowerShell Runtime": "<Whether the script must support Windows PowerShe>",
  "Automation Scope & Privileges": "<Target paths, services, or APIs, and whether ele>",
  "Schedule & Trigger Rules": "<Cron-like cadence, startup/logon triggers, retry>",
  "Logging & Output Destination": "<Local transcript log directory, Windows Event Lo>"
}
```

## 5. Step-by-Step Workflow / Quy trình thực hiện từng bước

### Step 1: Define Parameterized Script Header
  - Add `[CmdletBinding(SupportsShouldProcess = $true)]` and strongly typed `param(...)` blocks with `[ValidateNotNullOrEmpty()]` or `[ValidateScript(...)]`.
  - Set `Set-StrictMode -Version Latest` and `$ErrorActionPreference = 'Stop'` at the entry point.

### Step 2: Enforce Cross-Version Compatibility
  - Replace `&&` and `||` with explicit `if ($LASTEXITCODE -ne 0)` checks after native `.exe` invocations.
  - Specify explicit `-Encoding UTF8` or `[System.Text.UTF8Encoding]::new($false)` when writing files so 5.1 does not emit unexpected BOMs or UTF-16.

### Step 3: Wrap State Mutations in Try-Catch-Finally
  - Gate destructive operations behind `if ($PSCmdlet.ShouldProcess($target, 'Action'))` to honor `-WhatIf` dry runs.
  - Use `Start-Transcript` / `Stop-Transcript` inside `try ... finally` or write structured JSON lines to a rotating log file.

### Step 4: Register Scheduled Tasks Idempotently
  - Use `New-ScheduledTaskAction`, `New-ScheduledTaskTrigger`, and `New-ScheduledTaskSettingsSet` with `-ExecutionTimeLimit` and `-MultipleInstances IgnoreNew`.
  - Call `Register-ScheduledTask -Force` so re-running the setup script updates the existing task without duplicating entries.

### Step 5: Validate with PSScriptAnalyzer and Dry Run
  - Run `Invoke-ScriptAnalyzer` to catch unapproved verbs, unused variables, and compatibility warnings.
  - Execute the script with `-WhatIf` first, then run a full test in an isolated folder or non-production host.

## 6. Rules, Formulas & Guardrails / Quy tắc & Định mức kiểm soát

- Native command check: PowerShell does not throw on non-zero native `.exe` exit codes; always inspect `$LASTEXITCODE` immediately.
- Credential safety: never hardcode plaintext passwords; use `Get-Credential`, Windows Credential Manager, or `SecretManagement`.
- Path construction: always join paths with `Join-Path` instead of string concatenation to avoid missing or doubled backslashes.
- Scheduled Task overlap guard: set `-MultipleInstances IgnoreNew` in `New-ScheduledTaskSettingsSet` to prevent pileups.

## 7. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu

### Common Pitfalls to Avoid
- [!] Using `Invoke-RestMethod` in PowerShell 5.1 without `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`, causing TLS handshake failures.
- [!] Forgetting that `Out-File` in Windows PowerShell 5.1 defaults to UTF-16LE, which breaks Linux tools and JSON parsers.
- [!] Relying on `$?` after a `Write-Host` or assignment rather than capturing `$LASTEXITCODE` directly after the external binary.

### Verification Checklist
- [ ] Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled.
- [ ] Verified `-WhatIf` dry-run mode and structured log/transcript output.
- [ ] Idempotent `Register-ScheduledTask` deployment snippet with overlap prevention.
- [ ] Zero errors from `Invoke-ScriptAnalyzer` and verified execution on target PowerShell runtime.

## 8. Installation & Repository Layout / Hướng dẫn Cài đặt & Cấu trúc Kho

### Quick Install / Cài đặt nhanh
```bash
git clone https://github.com/vbc-official/aut-powershell-windows-automation.git
```

- **Antigravity Plugin:** Copy this repository into `%USERPROFILE%\.gemini\config\plugins\aut-powershell-windows-automation` (Windows) or `~/.gemini/config/plugins/aut-powershell-windows-automation` (macOS/Linux).
- **Standalone Skill (Antigravity / Claude Code / Codex / Cursor / Gemini CLI):** Copy `skills/aut-powershell-windows-automation/` into `.agents/skills/aut-powershell-windows-automation` or `.claude/skills/aut-powershell-windows-automation`.

### Repository Layout / Cấu trúc tệp
```text
aut-powershell-windows-automation/
├── SKILL.md                              # Bilingual EN/VI agent instruction specification
├── skills/aut-powershell-windows-automation/SKILL.md         # Plugin-compatible skill path
├── plugin.json                           # Antigravity plugin manifest
├── README.md                             # Bilingual EN/VI user & SEO guide
└── assets/icon.svg
```

## License / Giấy phép

MIT License - Copyright (c) 2026 Vietnam Enterprise Community Development Co., Ltd. (VBC).
