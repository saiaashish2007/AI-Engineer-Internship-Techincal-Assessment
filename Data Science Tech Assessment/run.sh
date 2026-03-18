#!/usr/bin/env bash
set -euo pipefail

python3 -m venv .venv
source .venv/bin/activate

pip install --upgrade pip
pip install -r requirements.txt

python scripts/download_dataset.py
python -m weather_assessment.main

echo "Done. Open reports/weather_trend_report.md"

