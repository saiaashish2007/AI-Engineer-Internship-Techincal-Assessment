from __future__ import annotations

from pathlib import Path

import pandas as pd

from .utils import ensure_dir, markdown_table


PM_ACCELERATOR_MISSION = (
    "PM Accelerator is a career accelerator helping aspiring and experienced professionals "
    "break into product and AI product roles through hands-on projects, mentorship, and community support."
)


def write_report(
    report_path: Path,
    schema_summary: dict[str, str],
    metrics_df: pd.DataFrame,
    advanced_outputs: dict[str, str],
    cleaned_shape: tuple[int, int],
    raw_shape: tuple[int, int],
) -> None:
    ensure_dir(report_path.parent)

    metrics_rows = metrics_df.to_dict(orient="records")
    metrics_table = markdown_table(
        [{k: round(v, 4) if isinstance(v, float) else v for k, v in row.items()} for row in metrics_rows],
        ["model", "mae", "rmse", "mape_pct"],
    )

    advanced_list = "\n".join([f"- `{k}`: `{v}`" for k, v in advanced_outputs.items()]) or "- No advanced artifacts generated."

    report = f"""# Weather Trend Forecasting Report

## PM Accelerator Mission
{PM_ACCELERATOR_MISSION}

## Project Objective
Forecast future weather trends using the Global Weather Repository dataset and demonstrate both basic and advanced data science workflows.

## Dataset Summary
- Source: Kaggle `nelgiriyewithana/global-weather-repository`
- Raw shape: **{raw_shape[0]} rows x {raw_shape[1]} columns**
- Cleaned shape: **{cleaned_shape[0]} rows x {cleaned_shape[1]} columns**

## Data Cleaning and Preprocessing
- Converted and standardized time field using `last_updated` logic.
- Handled missing values (median for numeric features, mode for categorical features).
- Applied IQR clipping for numeric outlier treatment.
- Built daily time-series aggregates using:
  - mean / min / max temperature
  - observation counts
  - mean precipitation (if available)

## EDA Highlights
- Generated temperature trend visualization.
- Generated precipitation trend visualization.
- Generated correlation heatmap for top numeric features.
- Generated temperature distribution chart.

## Forecasting Models and Evaluation
The following models were trained using lag-based time-series features from the `last_updated` chronology:
- Naive baseline
- Linear Regression
- Random Forest Regressor
- Ensemble (average of Linear Regression and Random Forest)

### Metrics
{metrics_table}

## Advanced Analyses
- **Anomaly Detection:** Isolation Forest used to flag outlier weather observations.
- **Climate Analysis:** Monthly temperature trends by geography.
- **Environmental Impact:** Correlation analysis between air quality-like features and temperature.
- **Feature Importance:** Random Forest feature importances for temperature prediction.
- **Spatial Analysis:** Latitude/longitude temperature pattern plot.

### Advanced Artifacts
{advanced_list}

## Schema Used (Detected Automatically)
- Time column: `{schema_summary.get("time_col", "N/A")}`
- Temperature column: `{schema_summary.get("temp_col", "N/A")}`
- Precipitation column: `{schema_summary.get("precip_col", "N/A")}`
- Latitude column: `{schema_summary.get("lat_col", "N/A")}`
- Longitude column: `{schema_summary.get("lon_col", "N/A")}`
- Country column: `{schema_summary.get("country_col", "N/A")}`
- Region column: `{schema_summary.get("region_col", "N/A")}`

## Conclusion
The project includes robust preprocessing, EDA, baseline and advanced forecasting, and value-added analyses. The ensemble model is included to improve stability and forecast quality versus single-model approaches.
"""

    report_path.write_text(report, encoding="utf-8")

