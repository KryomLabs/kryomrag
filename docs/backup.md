# Backup and Restore

The `data/` folder contains local state:

- SQLite auth database (`users.db`)
- ChromaDB vectors and metadata (`chroma/`)
- workspace and model-selection files written at runtime

## Create a backup

For a consistent backup, stop the running containers first:

```bash
docker compose stop
```

Linux/macOS:

```bash
./scripts/backup.sh
```

Windows PowerShell:

```powershell
.\scripts\backup.ps1
```

Backups are encrypted with `ENCRYPTION_KEY` and written to:

```text
backups/kryommind-backup-YYYY-MM-DD-HHMMSS.zip.enc
```

Chroma lock, WAL, and SHM files are excluded. The temporary plaintext zip is
deleted after encryption.

## Restore a backup

Stop the containers, then restore:

Linux/macOS:

```bash
docker compose stop
./scripts/restore.sh backups/kryommind-backup-YYYY-MM-DD-HHMMSS.zip.enc
docker compose start
```

Windows PowerShell:

```powershell
docker compose stop
.\scripts\restore.ps1 -Zip .\backups\kryommind-backup-YYYY-MM-DD-HHMMSS.zip.enc
docker compose start
```

Restore prompts for `ENCRYPTION_KEY` when it is not already set. The decrypted
temporary zip is deleted after restore.

## What is not in the backup

- `.env` secrets
- `apps/api/models.json` provider keys
- TLS certificates or reverse-proxy configuration

Back those up separately in a secrets manager or encrypted vault.

## Recommended schedule

- Daily automated backup for active teams.
- Keep at least 7 daily and 4 weekly copies.
- Keep one encrypted off-site copy.
- Test a restore every month.
- Before upgrades, take an extra backup.
- Encrypt backups at rest and restrict access: they contain documents and user data.
- Backups are already encrypted with `ENCRYPTION_KEY`. Store that key separately.
- After rotating the encryption key, either re-encrypt retained backups or keep
  the old key in a secure archive. See [encryption.md](encryption.md).
