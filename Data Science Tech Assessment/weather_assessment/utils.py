from __future__ import annotations

import re
from pathlib import Path
from typing import Iterable


def ensure_dir(path: Path) -> Path:
    path.mkdir(parents=True, exist_ok=True)
    return path


def canonicalize(name: str) -> str:
    return re.sub(r"[^a-z0-9]+", "", str(name).lower())


def find_column(columns: Iterable[str], candidates: list[str]) -> str | None:
    canonical_map = {canonicalize(c): c for c in columns}
    for candidate in candidates:
        key = canonicalize(candidate)
        if key in canonical_map:
            return canonical_map[key]
    return None


def markdown_table(rows: list[dict], columns: list[str]) -> str:
    header = "| " + " | ".join(columns) + " |"
    sep = "| " + " | ".join(["---"] * len(columns)) + " |"
    body = []
    for row in rows:
        body.append("| " + " | ".join(str(row.get(col, "")) for col in columns) + " |")
    return "\n".join([header, sep, *body]) if body else "\n".join([header, sep])

