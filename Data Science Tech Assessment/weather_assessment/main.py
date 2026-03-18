from __future__ import annotations

import argparse
from pathlib import Path

import pandas as pd

from .advanced_analysis import run_advanced_analysis
from .eda import run_basic_eda
from .forecasting import run_forecasting
from .preprocessing import clean_dataset, create_daily_timeseries, detect_schema, load_raw_dataset
from .reporting import write_report
from .utils import ensure_dir


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="Weather trend forecasting assessment pipeline")
    parser.add_argument(
        "--data-path",
        default="",
        help="Path to the Global Weather Repository CSV",
    )
    parser.add_argument(
        "--artifacts-dir",
        default="artifacts",
        help="Directory for generated plots and model outputs",
    )
    parser.add_argument(
        "--report-path",
        default="reports/weather_trend_report.md",
        help="Path to markdown report output",
    )
    return parser.parse_args()


def resolve_data_path(cli_value: str) -> Path:
    if cli_value:
        return Path(cli_value)

    candidates = [
        "data/raw/Global Weather Repository.csv",
        "GlobalWeatherRepository.csv",
        "GlobalWeatherREpository.csv",
    ]
    for item in candidates:
        path = Path(item)
        if path.exists():
            return path
    return Path(candidates[0])


def main() -> None:
    args = parse_args()
    data_path = resolve_data_path(args.data_path)
    artifacts_dir = ensure_dir(Path(args.artifacts_dir))
    report_path = Path(args.report_path)

    raw_df = load_raw_dataset(data_path)
    schema = detect_schema(raw_df)
    cleaned_df = clean_dataset(raw_df, schema)
    daily_df = create_daily_timeseries(cleaned_df, schema)

    # Persist preprocessed data for reproducibility.
    ensure_dir(artifacts_dir / "data")
    cleaned_df.to_csv(artifacts_dir / "data" / "cleaned_weather_data.csv", index=False)
    daily_df.to_csv(artifacts_dir / "data" / "daily_weather_aggregate.csv", index=False)

    run_basic_eda(cleaned_df, daily_df, schema, artifacts_dir / "eda")
    forecast_artifacts = run_forecasting(daily_df, artifacts_dir / "forecast")
    advanced_outputs = run_advanced_analysis(cleaned_df, schema, artifacts_dir / "advanced")

    schema_summary = {
        "time_col": schema.time_col,
        "temp_col": schema.temp_col,
        "precip_col": schema.precip_col or "N/A",
        "lat_col": schema.lat_col or "N/A",
        "lon_col": schema.lon_col or "N/A",
        "country_col": schema.country_col or "N/A",
        "region_col": schema.region_col or "N/A",
    }
    write_report(
        report_path=report_path,
        schema_summary=schema_summary,
        metrics_df=forecast_artifacts.metrics_df,
        advanced_outputs=advanced_outputs,
        cleaned_shape=cleaned_df.shape,
        raw_shape=raw_df.shape,
    )

    print("Pipeline completed successfully.")
    print(f"Report generated at: {report_path}")
    print(f"Artifacts generated under: {artifacts_dir}")


if __name__ == "__main__":
    main()

