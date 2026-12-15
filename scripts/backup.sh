#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DATA_DIR="${ROOT_DIR}/data"
BACKUP_DIR="${ROOT_DIR}/backups"

if [[ -z "${ENCRYPTION_KEY:-}" ]]; then
  echo "ENCRYPTION_KEY is required to encrypt the backup." >&2
  exit 1
fi

if [[ ! -d "${DATA_DIR}" ]]; then
  echo "No data directory at ${DATA_DIR}" >&2
  exit 1
fi

mkdir -p "${BACKUP_DIR}"
STAMP="$(date +%Y-%m-%d-%H%M%S)"
OUTPUT="${BACKUP_DIR}/kryommind-backup-${STAMP}.zip"

cd "${ROOT_DIR}"
trap 'rm -f "${OUTPUT}"' EXIT

zip -r "${OUTPUT}" data \
  -x 'data/chroma/*.lock' \
     'data/chroma/*-lock*' \
     'data/chroma/*-wal' \
     'data/chroma/*-shm'

python - "${OUTPUT}" <<'PY'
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
PY
