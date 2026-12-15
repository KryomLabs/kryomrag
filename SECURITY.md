# Security Policy

## Reporting a vulnerability

Please report security issues privately to the KryomLabs maintainers through
the security contact listed in the repository profile. Do not open a public
issue with exploit details, credentials, customer documents, or personal data.

Include:

- The affected version or commit.
- A short description and impact.
- Reproduction steps or a minimal proof of concept.
- Whether the issue affects self-hosted deployments, the developer API, or
  both.

We will acknowledge the report, investigate, and coordinate disclosure.

## Self-hosted data

KryomMind is designed for self-hosting. Documents, ChromaDB vectors, SQLite
auth data, API keys, and audit logs stay on the server you operate. KryomLabs
does not receive this data.

If you configure an external model provider, the retrieved context needed for
that request is sent to that provider. Strict Mode prevents external model
calls and restricts generation to local Ollama or extractive mode.

Never commit `.env`, `models.json`, `users.db`, Chroma data, or API keys.
