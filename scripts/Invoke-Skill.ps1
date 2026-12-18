<#
.SYNOPSIS
PowerShell runner for standalone skill repository aut-powershell-windows-automation.
#>
[CmdletBinding()]
param(
    [ValidateSet('Info', 'Checklist', 'Template', 'Validate', 'InstallLocal')]
    [string]$Mode = 'Info',
    [string]$Path = '',
    [string]$TargetDir = '.agents/skills/aut-powershell-windows-automation'
)

$ErrorActionPreference = 'Stop'
$SkillId = '227'
$SkillSlug = 'aut-powershell-windows-automation'
$RepoUrl = 'https://github.com/vbc-official/aut-powershell-windows-automation.git'

$RequiredInputs = @(
    @{ Field = 'Target PowerShell Runtime'; Detail = 'Whether the script must support Windows PowerShell 5.1 (`powershell.exe`), PowerShell 7+ (`pwsh.exe`), or both.' },
    @{ Field = 'Automation Scope & Privileges'; Detail = 'Target paths, services, or APIs, and whether elevated Administrator or gMSA credentials are required.' },
    @{ Field = 'Schedule & Trigger Rules'; Detail = 'Cron-like cadence, startup/logon triggers, retry counts, and maximum execution timeout for Task Scheduler.' },
    @{ Field = 'Logging & Output Destination'; Detail = 'Local transcript log directory, Windows Event Log source, or JSON/CSV report output path.' }
)
$Checklist = @(
    'Clean `.ps1` script with `[CmdletBinding(SupportsShouldProcess)]` and strict mode enabled.',
    'Verified `-WhatIf` dry-run mode and structured log/transcript output.',
    'Idempotent `Register-ScheduledTask` deployment snippet with overlap prevention.',
    'Zero errors from `Invoke-ScriptAnalyzer` and verified execution on target PowerShell runtime.'
)

switch ($Mode) {
    'Info' {
        [PSCustomObject]@{
            Id = $SkillId
            Slug = $SkillSlug
            Title = 'Cross-Version Windows PowerShell Automation and Scheduled Tasks'
            Category = 'Workflow Automation & Scripting'
            RequiredInputs = $RequiredInputs.Count
            ChecklistItems = $Checklist.Count
            CloneCommand = "git clone $RepoUrl $TargetDir"
        } | Format-List
    }
    'Checklist' {
        for ($i = 0; $i -lt $Checklist.Count; $i++) {
            Write-Output ("{0}. [ ] {1}" -f ($i + 1), $Checklist[$i])
        }
    }
    'Template' {
        $outPath = if ($Path) { $Path } else { "$SkillSlug-input.json" }
        $tpl = [ordered]@{}
        foreach ($item in $RequiredInputs) { $tpl[$item.Field] = '' }
        $tpl | ConvertTo-Json -Depth 4 | Set-Content -Path $outPath -Encoding UTF8
        Write-Output "Created template at $outPath"
    }
    'Validate' {
        if (-not $Path -or -not (Test-Path $Path)) { throw "Provide an existing JSON file via -Path." }
        $payload = Get-Content -Path $Path -Raw -Encoding UTF8 | ConvertFrom-Json
        $missing = @()
        $present = @()
        foreach ($item in $RequiredInputs) {
            $f = $item.Field
            $val = $payload.$f
            if ($null -eq $val -or [string]::IsNullOrWhiteSpace([string]$val)) { $missing += $f } else { $present += $f }
        }
        [PSCustomObject]@{ Skill = $SkillSlug; Ready = ($missing.Count -eq 0); Present = $present; Missing = $missing } | ConvertTo-Json -Depth 4
        if ($missing.Count -gt 0) { exit 2 }
    }
    'InstallLocal' {
        git clone $RepoUrl $TargetDir
    }
}
