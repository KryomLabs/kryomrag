# KryomMind RAG API

Local-first retrieval-augmented backend for the KryomMind web workspace.

## Stack

- FastAPI + Uvicorn
- ChromaDB persistent local store
- sentence-transformers `all-MiniLM-L6-v2`
- PyMuPDF for PDF text extraction

No paid API key is required. The embedding model is downloaded once by
`sentence-transformers` on first use.

## Run

From `apps/api`:

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API listens on `http://localhost:8000`.

## Docker

From the repository root:

```powershell
Copy-Item .env.example .env
docker compose up -d
```

Open <http://localhost:3000>. The web server proxies `/api` and `/v1` to the API.

Update when published images are available:

```powershell
docker compose pull
docker compose up -d
```

Rebuild from source instead:

```powershell
docker compose build
docker compose up -d
```

Ollama runs on the host, not in Docker. Compose passes
`OLLAMA_HOST=http://host.docker.internal:11434`; on Linux the API service maps
`host.docker.internal` to the host gateway.

The API container runs as UID `10001`. On Linux, make sure the bind-mounted
`./data` folder is writable by that UID.

## Legacy package

`apps/api/kryomrag_api/` is the earlier FastAPI package and is **READONLY**.
It is kept for historical migrations and tests, but it is not used by Docker
Compose or the current `uvicorn main:app` entrypoint.

## Data

- Chroma data: `./data/chroma`
- Collections: `kryomrag_sources` and `kryomrag_chunks`

Override paths with:

```powershell
$env:KRYOMRAG_DATA_DIR = "C:\path\to\data"
```

## Endpoints

- `GET /health`
- `POST /api/sources/upload` — multipart field `file`; PDF, TXT, or MD
- `GET /api/sources`
- `DELETE /api/sources/{id}`
- `POST /api/chat` — `{ "question": "...", "source_ids": ["..."], "model_id": "optional" }`
- `GET /api/models`
- `POST /api/models/select` — `{ "model_id": "..." }`
- `POST /api/models/provider` — `{ "provider": "...", "api_key": "...", "base_url": "...", "model_name": "..." }`
- `POST /api/models/test` — test a provider configuration without saving it

## Authentication and roles

- Auth data is stored in `./data/users.db` using SQLite.
- Copy `.env.example` to `.env` and set `JWT_SECRET`.
- The first signup becomes the workspace **Owner**.
- Later accounts need an invite token.
- Roles: `owner`, `admin`, `member`, `viewer`.
- Access tokens expire after 7 days; invite tokens expire after 48 hours.

Auth endpoints:

- `POST /api/auth/signup`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `POST /api/auth/invite`
- `POST /api/auth/accept`
- `GET /api/members`
- `DELETE /api/members/{id}`
- `GET /api/collections`
- `POST /api/collections`
- `POST /api/collections/{id}/share`

The web app stores the JWT locally for this MVP and redirects to `/login` when it is missing or expired.

## Model gateway

The chat endpoint retrieves the top chunks first, then optionally asks the
active model to answer using only those chunks. If no model is configured, the
model is unreachable, or the provider fails, KryomMind falls back to the Phase 1
extractive answer. It never crashes because the LLM is off.

Supported provider adapters:

- OpenAI-compatible: `openai`, `deepseek`, `groq`, `mistral`
- `anthropic`
- `gemini`
- `ollama` (local, no API key)

### Environment keys

```powershell
$env:OPENAI_API_KEY = "..."
$env:OPENAI_MODEL = "gpt-4o-mini"

$env:ANTHROPIC_API_KEY = "..."
$env:ANTHROPIC_MODEL = "claude-3-5-sonnet-latest"

$env:GEMINI_API_KEY = "..."
$env:GEMINI_MODEL = "gemini-1.5-flash"

$env:DEEPSEEK_API_KEY = "..."
$env:DEEPSEEK_MODEL = "deepseek-chat"
```

Optional base URL overrides use `OPENAI_BASE_URL`, `ANTHROPIC_BASE_URL`,
`GEMINI_BASE_URL`, `DEEPSEEK_BASE_URL`, `GROQ_BASE_URL`, and
`MISTRAL_BASE_URL`.

### Ollama

```powershell
ollama serve
ollama pull llama3
$env:OLLAMA_MODEL = "llama3"
$env:OLLAMA_BASE_URL = "http://localhost:11434"
```

`GET /api/models` reports whether Ollama is reachable.

### models.json

`apps/api/models.json` is git-ignored. Environment-based models are merged
with entries from this file:

```json
[
  {
    "provider": "deepseek",
    "model_name": "deepseek-chat",
    "api_key_env": "DEEPSEEK_API_KEY",
    "base_url": "https://api.deepseek.com/v1",
    "is_local": false
  },
  {
    "provider": "ollama",
    "model_name": "llama3",
    "api_key_env": null,
    "base_url": "http://localhost:11434",
    "is_local": true
  }
]
```

`POST /api/models/provider` can add a provider from the web settings screen.
Locally added keys are written only to the git-ignored `models.json`; the API
returns only the masked last four characters.

## Notes

- Answers are extractive and grounded only in retrieved chunks.
- If no evidence is found, the response is:
  `Is document me ye nahi mila`
- CORS allows the local web app at `http://localhost:3000` and
  `http://127.0.0.1:3000`.
- This MVP uses ChromaDB. The `rag_service` modules are separated so the
  storage and embedding layers can later be swapped for PostgreSQL + pgvector.
