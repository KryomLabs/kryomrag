$ErrorActionPreference = "Stop"

$rootDir = Split-Path -Parent $PSScriptRoot
$dataDir = Join-Path $rootDir "data"
$backupDir = Join-Path $rootDir "backups"

if (-not $env:ENCRYPTION_KEY) {
    throw "ENCRYPTION_KEY is required to encrypt the backup."
}

if (-not (Test-Path $dataDir)) {
    throw "No data directory at $dataDir"
}

New-Item -ItemType Directory -Force -Path $backupDir | Out-Null

$stamp = Get-Date -Format "yyyy-MM-dd-HHmmss"
$output = Join-Path $backupDir "kryommind-backup-$stamp.zip"
$rootPath = (Resolve-Path $dataDir).Path

Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem

$archive = [System.IO.Compression.ZipFile]::Open(
    $output,
    [System.IO.Compression.ZipArchiveMode]::Create
)

try {
    Get-ChildItem -Path $rootPath -Recurse -File |
        Where-Object {
            $_.FullName -notmatch '[\\/]chroma[\\/].*(\.lock|-lock|-wal|-shm)$'
        } |
        ForEach-Object {
            $relative = $_.FullName.Substring($rootPath.Length + 1)
            $entryName = "data/" + ($relative -replace '\\', '/')
            [System.IO.Compression.ZipFileExtensions]::CreateEntryFromFile(
                $archive,
                $_.FullName,
                $entryName
            ) | Out-Null
        }
}
finally {
    $archive.Dispose()
}

$encryptScript = @'
import os
import sys
from pathlib import Path

from cryptography.fernet import Fernet

zip_path = Path(sys.argv[1])
encrypted = zip_path.with_suffix(zip_path.suffix + ".enc")
key = os.environ["ENCRYPTION_KEY"].encode()
encrypted.write_bytes(Fernet(key).encrypt(zip_path.read_bytes()))
zip_path.unlink()
print(encrypted)
'@

try {
    $encryptScript | python - $output

    if ($LASTEXITCODE -ne 0) {
        throw "Backup encryption failed."
    }
}
finally {
    if (Test-Path $output) {
        Remove-Item $output -Force
    }
}
