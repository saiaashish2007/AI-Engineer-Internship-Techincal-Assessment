from __future__ import annotations

import shutil
from pathlib import Path

import kagglehub
from dotenv import load_dotenv


def main() -> None:
    load_dotenv()
    output_dir = Path("data/raw")
    output_dir.mkdir(parents=True, exist_ok=True)

    print("Downloading dataset from Kaggle...")
    dataset_path = Path(kagglehub.dataset_download("nelgiriyewithana/global-weather-repository"))
    csv_files = sorted(dataset_path.glob("*.csv"))
    if not csv_files:
        raise FileNotFoundError(f"No CSV files found in downloaded dataset: {dataset_path}")

    source_csv = csv_files[0]
    target_csv = output_dir / "Global Weather Repository.csv"
    shutil.copy2(source_csv, target_csv)

    print(f"Dataset downloaded to: {source_csv}")
    print(f"Copied to: {target_csv}")


if __name__ == "__main__":
    main()

