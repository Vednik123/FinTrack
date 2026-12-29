$ErrorActionPreference = "Stop"

$backendDir = $PSScriptRoot
$envFile = Join-Path $backendDir ".env"

if (!(Test-Path $envFile)) {
    throw "Backend .env file not found!"
}

Get-Content $envFile | ForEach-Object {
    $line = $_.Trim()

    if ($line -and !$line.StartsWith("#")) {
        $parts = $line -split "=", 2

        if ($parts.Count -eq 2) {
            [Environment]::SetEnvironmentVariable(
                $parts[0].Trim(),
                $parts[1].Trim(),
                "Process"
            )
        }
    }
}

Set-Location $backendDir

mvn quarkus:dev