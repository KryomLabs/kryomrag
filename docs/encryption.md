# Encryption at Rest

KryomMind encrypts provider API keys and PII-bearing database fields with a
Fernet key (AES-128-CBC + HMAC). Chunk text and original files are not
field-encrypted so retrieval stays fast; use full-disk or volume encryption for
the `data/` folder in regulated deployments.

## Generate a key

```powershell
python -c "from cryptography.fernet import Fernet; print(Fernet.generate_key().decode())"
```

Set it as `ENCRYPTION_KEY` in `.env`. Never commit it and never reuse
`JWT_SECRET` as `ENCRYPTION_KEY`.

## Where to store it

- Use a secrets manager or an encrypted local secret store.
- Inject it as an environment variable at runtime.
- Keep it separate from backups. A stolen backup plus its key defeats the
  encryption.
- Do not put it in Dockerfiles, source code, logs, screenshots, or chat.

## What is encrypted

- `models.json` provider keys (`api_key_encrypted`)
- `users.email`
- `invites.email`
- `audit_logs.email`
- Backup archives (`.zip.enc`)

Email lookup uses an HMAC blind index (`users.email_index`), so the database
does not need to decrypt every row to find a login.

## What is not field-encrypted

- Chroma chunk text and embeddings.
- SQLite metadata that is not PII.
- Original uploads, if a deployment retains them under `data/uploads`.

Use full-disk encryption (BitLocker, LUKS, or an encrypted cloud volume) for
those files. Chroma metadata stores redacted source names, not raw PII.

## Backup encryption

Backups are encrypted with `ENCRYPTION_KEY` and written as `.zip.enc`. The
temporary plaintext zip is deleted after encryption. Restore decrypts to a
temporary file and removes it afterwards.

## Rotating the key

1. Take and verify a backup.
2. Stop the API and web services.
3. Keep the old key available as `OLD_ENCRYPTION_KEY`.
4. Generate `NEW_ENCRYPTION_KEY`.
5. Re-encrypt every encrypted value: decrypt with the old key and encrypt with
   the new key:
   - `models.json` `api_key_encrypted`
   - `users.email` and rebuild `users.email_index`
   - `invites.email`
   - `audit_logs.email`
6. Replace `ENCRYPTION_KEY` in `.env` with the new key.
7. Start the services and verify login, provider calls, chat, and audit.
8. Re-encrypt retained backups with the new key, or keep the old key in a secure
   archive for old backups.

Do not run rotation against a live database without a tested restore path.

## If the key is lost

Encrypted values cannot be recovered:

- Provider API keys must be re-entered.
- Encrypted user emails cannot be read, so users cannot log in.
- Restore from a backup made with the known key, or recreate the affected
  accounts and re-invite users.

There is no backdoor or recovery key.
