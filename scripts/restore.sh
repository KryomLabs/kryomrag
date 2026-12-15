#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: $0 backups/kryommind-backup-YYYY-MM-DD-HHMMSS.zip.enc" >&2
  exit 1
fi

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ARCHIVE="$1"

if [[ ! -f "${ARCHIVE}" ]]; then
  echo "Backup not found: ${ARCHIVE}" >&2
  exit 1
fi

if [[ -z "${ENCRYPTION_KEY:-}" ]]; then
  read -r -s -p "ENCRYPTION_KEY: " ENCRYPTION_KEY
  echo
  export ENCRYPTION_KEY
fi

TMP_ZIP="${TMPDIR:-/tmp}/kryommind-restore-$$.zip"
trap 'rm -f "${TMP_ZIP}"' EXIT

python - "${ARCHIVE}" "${TMP_ZIP}" <<'PY'
import os
import sys
from pathlib import Path

from cryptography.fernet import Fernet

source = Path(sys.argv[1])
destination = Path(sys.argv[2])
key = os.environ["ENCRYPTION_KEY"].encode()
destination.write_bytes(Fernet(key).decrypt(source.read_bytes()))
PY

cd "${ROOT_DIR}"
unzip -o "${TMP_ZIP}"

echo "Restore complete. Restart KryomMind containers."
