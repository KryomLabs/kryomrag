param(
    [Parameter(Mandatory = $true)]
    [string]$Zip
)

$ErrorActionPreference = "Stop"
$rootDir = Split-Path -Parent $PSScriptRoot

if (-not (Test-Path $Zip)) {
    throw "Backup not found: $Zip"
}

if (-not $env:ENCRYPTION_KEY) {
    $secure = Read-Host -AsSecureString "ENCRYPTION_KEY"
    $pointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure)

    try {
        $env:ENCRYPTION_KEY = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($pointer)
    }
    finally {
        [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($pointer)
    }
}

$tempZip = Join-Path $env:TEMP ("kryommind-restore-" + [guid]::NewGuid().ToString("N") + ".zip")
$decryptScript = @'
import os
import sys
from pathlib import Path

from cryptography.fernet import Fernet

source = Path(sys.argv[1])
destination = Path(sys.argv[2])
key = os.environ["ENCRYPTION_KEY"].encode()
destination.write_bytes(Fernet(key).decrypt(source.read_bytes()))
'@

try {
    $decryptScript | python - $Zip $tempZip

    if ($LASTEXITCODE -ne 0) {
        throw "Backup decryption failed."
    }

    Expand-Archive -Path $tempZip -DestinationPath $rootDir -Force
}
finally {
    if (Test-Path $tempZip) {
        Remove-Item $tempZip -Force
    }
}

Write-Output "Restore complete. Restart KryomMind containers."
