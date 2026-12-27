$ErrorActionPreference = 'Stop'

$root = [System.IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
$node = 'C:\Program Files\nodejs\node.exe'
$envFile = Join-Path $root 'private\api.env'
$apiEntry = Join-Path $root 'backend\server.mjs'
$exitCode = 0

try {
    foreach ($file in @($node, $envFile, $apiEntry)) {
        if (!(Test-Path -LiteralPath $file -PathType Leaf)) {
            throw "Required file not found: $file"
        }
    }

    $port = 3000
    $match = Select-String -LiteralPath $envFile -Pattern '^\s*PORT\s*=\s*(\d+)\s*$' | Select-Object -First 1
    if ($null -ne $match) {
        $port = [int]$match.Matches[0].Groups[1].Value
    }
    $env:PORT = [string]$port

    $listeners = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
    if ($listeners.Count -gt 0) {
        foreach ($ownerId in @($listeners | Select-Object -ExpandProperty OwningProcess -Unique)) {
            $proc = Get-CimInstance Win32_Process -Filter ("ProcessId=" + [int]$ownerId) -ErrorAction SilentlyContinue
            $commandLine = if ($null -ne $proc) { [string]$proc.CommandLine } else { '' }
            if (($null -ne $proc) -and ($proc.Name -ieq 'node.exe') -and ($commandLine -match '(?i)backend[\\/]+server\.mjs')) {
                Write-Host ("BehMasir API is already running on port {0} (PID {1}). Restarting it with the current code..." -f $port, $ownerId)
                Stop-Process -Id ([int]$ownerId) -Force
            }
            else {
                throw ("Port {0} is already in use by another program (PID {1}). Close it or change PORT in private/api.env." -f $port, $ownerId)
            }
        }

        $deadline = [DateTime]::UtcNow.AddSeconds(10)
        while ([DateTime]::UtcNow -lt $deadline) {
            $stillListening = @(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue)
            if ($stillListening.Count -eq 0) { break }
            Start-Sleep -Milliseconds 250
        }
        if (@(Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue).Count -gt 0) {
            throw ("Port {0} is still busy; API was not started." -f $port)
        }
    }

    & $node "--env-file=$envFile" $apiEntry
    $exitCode = $LASTEXITCODE
}
catch {
    Write-Host ('Error: ' + $_.Exception.Message) -ForegroundColor Red
    $exitCode = 1
}

exit $exitCode
