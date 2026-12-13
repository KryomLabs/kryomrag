.PHONY: install dev test lint format typecheck db-up db-down clean

install:
	python -m pip install -e ".[api,database,dev]"

dev:
	python -m uvicorn apps.api.main:app --reload

test:
	python -m pytest

lint:
	python -m ruff check .

format:
	python -m ruff format .

typecheck:
	python -m mypy packages/

db-up:
	docker compose up -d postgres

db-down:
	docker compose stop postgres

clean:
	python -c "import shutil; from pathlib import Path; [shutil.rmtree(p, ignore_errors=True) for p in [Path('.pytest_cache'), Path('.ruff_cache'), Path('.mypy_cache')]]"