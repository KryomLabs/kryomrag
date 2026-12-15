import os
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parents[1]
DATA_DIR = Path(os.getenv("KRYOMRAG_DATA_DIR", BASE_DIR / "data"))
CHROMA_DIR = Path(os.getenv("KRYOMRAG_CHROMA_DIR", DATA_DIR / "chroma"))

EMBEDDING_MODEL_NAME = os.getenv(
    "KRYOMRAG_EMBEDDING_MODEL",
    "all-MiniLM-L6-v2",
)

CHUNK_SIZE = int(os.getenv("KRYOMRAG_CHUNK_SIZE", "800"))
CHUNK_OVERLAP = int(os.getenv("KRYOMRAG_CHUNK_OVERLAP", "100"))
TOP_K = int(os.getenv("KRYOMRAG_TOP_K", "5"))
MAX_DISTANCE = float(os.getenv("KRYOMRAG_MAX_DISTANCE", "0.7"))
MAX_UPLOAD_BYTES = int(
    os.getenv("KRYOMRAG_MAX_UPLOAD_BYTES", str(20 * 1024 * 1024))
)
MAX_PDF_PAGES = int(os.getenv("KRYOMRAG_MAX_PDF_PAGES", "200"))
MAX_EXTRACTED_TEXT_BYTES = int(
    os.getenv("KRYOMRAG_MAX_EXTRACTED_TEXT_BYTES", str(5 * 1024 * 1024))
)

ALLOWED_EXTENSIONS = {".pdf", ".txt", ".md"}
NOT_FOUND_ANSWER = "Is document me ye nahi mila"
