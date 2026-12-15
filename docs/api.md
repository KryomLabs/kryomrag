# KryomMind Developer API

Base URL: `http://localhost:3000`

Create a key in **Settings → API Keys**. The full key is shown once. Send it in
the `X-API-Key` header.

Keys are limited to **60 requests per minute**.

## 1. Chat completion

```bash
curl -X POST http://localhost:3000/v1/chat/completions \
  -H "X-API-Key: $KRYOM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      {"role": "user", "content": "What are the main findings?"}
    ],
    "model": "kryomind-extractive",
    "collection_ids": ["YOUR_COLLECTION_ID"]
  }'
```

Response shape:

```json
{
  "id": "chatcmpl-...",
  "object": "chat.completion",
  "created": 1760000000,
  "model": "kryomind-extractive",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "Grounded answer text [1].",
        "citations": [
          {
            "id": "chunk-id",
            "source_name": "paper.pdf",
            "page_no": 4,
            "passage": "Retrieved passage text."
          }
        ]
      },
      "finish_reason": "stop"
    }
  ]
}
```

## 2. Search

```bash
curl -X POST http://localhost:3000/v1/search \
  -H "X-API-Key: $KRYOM_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "query": "hybrid retrieval",
    "collection_ids": ["YOUR_COLLECTION_ID"]
  }'
```

The response contains `results` with `id`, `source_name`, `page_no`, `passage`,
and `distance`.

## 3. Ingest

```bash
curl -X POST http://localhost:3000/v1/ingest \
  -H "X-API-Key: $KRYOM_API_KEY" \
  -F "file=@paper.pdf" \
  -F "collection_id=YOUR_COLLECTION_ID"
```

Supported uploads: PDF, TXT, and Markdown. If `collection_id` is omitted, the
key owner's personal collection is used.

## Access rules

- The key belongs to one user.
- Requested `collection_ids` must be visible to that user.
- A collection the user cannot access returns `403` and no chunk text.
- Invalid or missing keys return `401`.
- Rate-limited keys return `429`.

On Windows PowerShell, use `curl.exe` and set the header with
`-H "X-API-Key: $env:KRYOM_API_KEY"`.
