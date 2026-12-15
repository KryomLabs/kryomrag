<p align="center">
  <img src="apps/web/public/logo.png" alt="KryomLabs logo" width="80" />
</p>

<h1 align="center">KryomMind</h1>

<p align="center">
  <strong>Your Knowledge. Connected. Understandable. Verifiable.</strong>
</p>

<p align="center">
  <a href=".github/workflows/ci.yml"><img src="https://img.shields.io/badge/CI-GitHub_Actions-2088FF?logo=githubactions&logoColor=white" alt="CI workflow" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-AGPL_v3-blue.svg" alt="License: AGPL v3" /></a>
  <a href="docker-compose.yml"><img src="https://img.shields.io/badge/Docker-ready-2496ED?logo=docker&logoColor=white" alt="Docker" /></a>
  <a href="apps/web"><img src="https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs" alt="Next.js 16" /></a>
  <a href="apps/api"><img src="https://img.shields.io/badge/FastAPI-Python-009688?logo=fastapi&logoColor=white" alt="FastAPI" /></a>
  <img src="https://img.shields.io/badge/Backend_coverage-63%25-green" alt="Backend coverage 63 percent" />
  <img src="https://img.shields.io/badge/Backend_tests-22_passed-brightgreen" alt="22 backend tests passed" />
</p>

<p align="center">
  Self-hosted, verifiable RAG workspace that shows its evidence, enforces
  permissions, and keeps regulated data inside your boundary.
</p>

---

## Demo

1. Start the stack:

   ```bash
   docker compose up -d --build
   ```

2. Open **<http://localhost:3000>**.
3. Sign up. The first account becomes the workspace Owner.
4. Upload a PDF from **My Knowledge**.
5. Ask a question and inspect the answer's page-level citations and source passages.

> Demo video coming soon.

## Why KryomMind

| Capability | KryomMind | Dify | AnythingLLM | NotebookLM |
| --- | --- | --- | --- | --- |
| Verifiable citations | Yes — page + passage verification | Partial — workflow-dependent | Partial — source references | Yes — grounded citations |
| Permission-aware retrieval | Yes — collection-level RBAC | Workspace/member controls | Multi-user roles | Google account sharing |
| Strict Local Mode | Yes — blocks external model calls | Self-hosted, model-dependent | Local-first, model-dependent | No — hosted service |
| Audit + Eval as first-class | Yes — audit log + eval endpoint | Logs and observability | Limited | No self-hosted audit |
| Self-hosted | Yes | Yes | Yes | No |

Comparisons describe the default product surfaces. Capabilities can change by
version and deployment.

## Features

- **Chat with real citations** — answers carry page numbers and retrieved passages.
- **Knowledge Vault** — PDFs, notes, and links in one profile surface; PDF ingestion is live today.
- **Model Gateway** — OpenAI, Anthropic, Gemini, DeepSeek, Groq, Mistral, and Ollama behind one interface.
- **Guard + Verify** — PII redaction, prompt-injection blocking, and citation verification.
- **Auth + Roles** — Owner, Admin, Member, and Viewer with private collections.
- **Developer API** — `/v1` chat, search, and ingest endpoints with hashed API keys.
- **Single URL** — the web app proxies `/api` and `/v1`; open only `http://localhost:3000`.
- **Encryption at rest** — provider keys and PII-bearing database fields are encrypted.

## Quick Start

### 1. Configure secrets

```bash
cp .env.example .env
```

Generate `JWT_SECRET`:

```bash
python -c "import secrets; print(secrets.token_urlsafe(32))"
```

Generate `ENCRYPTION_KEY`:

```bash
python -c "import secrets, base64; print(base64.urlsafe_b64encode(secrets.token_bytes(32)).decode())"
```

Paste both values into `.env`. Never commit that file.

On Windows PowerShell, use `Copy-Item .env.example .env` for the first step.

### 2. Start with Docker

```bash
docker compose up -d --build
```

Open **<http://localhost:3000>**. The API is proxied internally and is not
published on host port 8000.

### 3. Local development

Terminal 1:

```bash
npm install
npm run dev:web
```

Terminal 2:

```bash
cd apps/api
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Open only **<http://localhost:3000>**; `/api` and `/v1` are proxied to the API.

On Linux/macOS, activate the virtualenv with `source .venv/bin/activate`.

## Architecture

```text
Browser
  │  http://localhost:3000
  ▼
Next.js 16 (apps/web)
  │  /api/* and /v1/* proxy
  ▼
FastAPI (apps/api)
  ├── ChromaDB        vectors + chunk metadata
  ├── SQLite          users, roles, audit logs, API keys
  └── Model Gateway   OpenAI · Anthropic · Gemini · DeepSeek · Groq · Mistral · Ollama
```

## Security

- **JWT fail-closed** — the backend refuses to start without a configured `JWT_SECRET`.
- **Encryption at rest** — Fernet encryption for provider keys and PII-bearing fields; production refuses to start without `ENCRYPTION_KEY`.
- **PII redaction** — Aadhaar, Indian phone numbers, email, PAN, and card numbers are redacted before outbound model calls and before answers are shown.
- **Injection protection** — user prompts are checked, and retrieved chunks containing injection phrases are not used as evidence.
- **Audit logs** — login, upload, chat, sharing, invites, and model changes are recorded for Owner/Admin review.
- **Permission-aware retrieval** — collection access is checked before Chroma results are returned and re-checked on returned metadata.
- **API key protection** — developer keys are HMAC-hashed and displayed only by their last four characters.
- **Dependency audit** — `npm audit` reports 0 vulnerabilities at the current lockfile.

Current test status: 22 backend tests passed with 63% coverage of
`main.py` + `rag_service/`. The full repository suite reports 93 passed and
8 skipped PostgreSQL RLS tests when no test database is configured.

Evaluation depends on the documents you index. Run `/api/eval/run` as Owner to
get your own Recall@5, citation accuracy, hallucination rate, and PII leak count.

## Roadmap

| Version | Focus |
| --- | --- |
| **v1.0** | Local MVP complete — RAG, citations, model gateway, auth/RBAC, guard, verify, audit, eval, Docker, developer API |
| **v1.1** | Hybrid retrieval, GraphRAG, multimodal PDF tables/images, rerankers, stronger verification |
| **v2.0** | PostgreSQL + pgvector, SSO/MFA, Redis queues, Kubernetes, enterprise operations |

See [ROADMAP.md](ROADMAP.md) for more detail.

## Honest Note

> v1.0 is for local self-hosted MVP use. It is not yet certified for bank or
> healthcare production deployments.

Regulated deployments still need their own threat model, full-disk encryption,
backup testing, identity integration, and compliance review.

## Contributing

Focused issues and pull requests are welcome. Keep changes small, preserve the
security boundaries, and run the web typecheck/build plus backend tests before
opening a pull request. Never commit `.env`, `models.json`, `users.db`, Chroma
data, or API keys.

Read [SECURITY.md](SECURITY.md) before reporting a vulnerability.

## License

KryomMind is licensed under the **GNU Affero General Public License v3**.
See [LICENSE](LICENSE) and [NOTICE](NOTICE).

KryomMind is a trademark of KryomLabs. Enterprise features are private.
