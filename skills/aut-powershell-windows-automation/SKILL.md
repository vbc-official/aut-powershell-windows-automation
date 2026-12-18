---
name: aut-powershell-windows-automation
description: >-
  Use when: Automating Windows administration, file system maintenance, service restarts, or registry/IIS checks across heterogeneous hosts. Builds reliable Windows automation scripts compatible with both Windows PowerShell 5.1 and PowerShell 7+, featuring strict error handling, pipeline objects, and idempotent Task Scheduler registration. Produces: Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled. | Kích hoạt khi cần: Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler - Xây dựng script tự động hóa Windows tương thích cả PowerShell 5.1 và 7+ với xử lý lỗi chặt chẽ, truyền đối tượng qua pipeline và đăng ký Task Scheduler bất biến..
---

# Cross-Version Windows PowerShell Automation and Scheduled Tasks (Tự động hóa Windows PowerShell đa phiên bản và Task Scheduler)

> **Language Rule / Quy tắc ngôn ngữ:** Respond in the user's language (English or Vietnamese) or bilingually when requested.
> **Category / Danh mục:** Workflow Automation & Scripting | **Repository:** `vbc-official/aut-powershell-windows-automation`
> **VI Summary:** Xây dựng script tự động hóa Windows tương thích cả PowerShell 5.1 và 7+ với xử lý lỗi chặt chẽ, truyền đối tượng qua pipeline và đăng ký Task Scheduler bất biến.

## 1. When to Use / Khi nào kích hoạt
- Automating Windows administration, file system maintenance, service restarts, or registry/IIS checks across heterogeneous hosts.
- Migrating fragile `.bat` or `.cmd` scripts into structured, testable `.ps1` modules with `CmdletBinding`.
- Registering unattended Windows Scheduled Tasks that run under service accounts with structured transcript logging.
- Ensuring scripts execute cleanly on both legacy Windows PowerShell 5.1 and modern cross-platform PowerShell 7+.

## 2. Core Principles & Standards / Nguyên tắc & Tiêu chuẩn
- Set `$ErrorActionPreference = 'Stop'` and `Set-StrictMode -Version Latest` so terminating errors halt execution immediately.
- Return rich PowerShell objects (`[PSCustomObject]`) rather than formatted text strings so downstream cmdlets can filter and export cleanly.
- Support `-WhatIf` and `-Confirm` via `[CmdletBinding(SupportsShouldProcess)]` on any script that mutates system state.
- Avoid PowerShell 7-only syntax (ternary `?:`, `&&`/`||`, `ForEach-Object -Parallel`) when targeting Windows PowerShell 5.1.

## 3. Required Inputs / Dữ liệu đầu vào
| Input Field | Requirement & Format |
| :--- | :--- |
| **Target PowerShell Runtime** | Whether the script must support Windows PowerShell 5.1 (`powershell.exe`), PowerShell 7+ (`pwsh.exe`), or both. |
| **Automation Scope & Privileges** | Target paths, services, or APIs, and whether elevated Administrator or gMSA credentials are required. |
| **Schedule & Trigger Rules** | Cron-like cadence, startup/logon triggers, retry counts, and maximum execution timeout for Task Scheduler. |
| **Logging & Output Destination** | Local transcript log directory, Windows Event Log source, or JSON/CSV report output path. |

## 4. Step-by-Step Workflow / Quy trình thực hiện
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

## 5. Rules, Formulas & Guardrails / Quy tắc kiểm soát
- Native command check: PowerShell does not throw on non-zero native `.exe` exit codes; always inspect `$LASTEXITCODE` immediately.
- Credential safety: never hardcode plaintext passwords; use `Get-Credential`, Windows Credential Manager, or `SecretManagement`.
- Path construction: always join paths with `Join-Path` instead of string concatenation to avoid missing or doubled backslashes.
- Scheduled Task overlap guard: set `-MultipleInstances IgnoreNew` in `New-ScheduledTaskSettingsSet` to prevent pileups.

## 6. Common Pitfalls & Verification Checklist / Lỗi thường gặp & Checklist nghiệm thu
### Common Pitfalls to Avoid
- [!] Using `Invoke-RestMethod` in PowerShell 5.1 without `[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12`, causing TLS handshake failures.
- [!] Forgetting that `Out-File` in Windows PowerShell 5.1 defaults to UTF-16LE, which breaks Linux tools and JSON parsers.
- [!] Relying on `$?` after a `Write-Host` or assignment rather than capturing `$LASTEXITCODE` directly after the external binary.

### Verification Checklist
- [ ] Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled.
- [ ] Verified `-WhatIf` dry-run mode and structured log/transcript output.
- [ ] Idempotent `Register-ScheduledTask` deployment snippet with overlap prevention.
- [ ] Zero errors from `Invoke-ScriptAnalyzer` and verified execution on target PowerShell runtime.
