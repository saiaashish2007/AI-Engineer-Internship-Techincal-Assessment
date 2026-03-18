from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd

from .utils import find_column


@dataclass
class DatasetSchema:
    time_col: str
    temp_col: str
    precip_col: str | None
    lat_col: str | None
    lon_col: str | None
    country_col: str | None
    region_col: str | None


def detect_schema(df: pd.DataFrame) -> DatasetSchema:
    columns = list(df.columns)

    time_col = find_column(
        columns,
        [
            "last_updated",
            "lastupdated",
            "last_updated_epoch",
            "date",
            "datetime",
            "time",
            "timestamp",
        ],
    )
    if not time_col:
        raise ValueError("Could not find a time column (expected e.g. last_updated).")

    temp_col = find_column(
        columns,
        [
            "temp_c",
            "temperature_c",
            "temperature_celsius",
            "temperature",
            "avg_temp_c",
            "mean_temp_c",
        ],
    )
    if not temp_col:
        raise ValueError("Could not find a temperature column (expected e.g. temp_c).")

    precip_col = find_column(columns, ["precip_mm", "precipitation_mm", "rain_mm", "precip"])
    lat_col = find_column(columns, ["latitude", "lat"])
    lon_col = find_column(columns, ["longitude", "lon", "lng"])
    country_col = find_column(columns, ["country", "country_name"])
    region_col = find_column(columns, ["region", "state", "sub_region", "continent"])

    return DatasetSchema(
        time_col=time_col,
        temp_col=temp_col,
        precip_col=precip_col,
        lat_col=lat_col,
        lon_col=lon_col,
        country_col=country_col,
        region_col=region_col,
    )


def load_raw_dataset(csv_path: Path) -> pd.DataFrame:
    if not csv_path.exists():
        raise FileNotFoundError(f"Dataset not found: {csv_path}")
    return pd.read_csv(csv_path, low_memory=False)


def clean_dataset(df: pd.DataFrame, schema: DatasetSchema) -> pd.DataFrame:
    cleaned = df.copy()

    if "epoch" in schema.time_col.lower():
        cleaned["last_updated"] = pd.to_datetime(cleaned[schema.time_col], unit="s", errors="coerce")
    else:
        cleaned["last_updated"] = pd.to_datetime(cleaned[schema.time_col], errors="coerce")
    cleaned = cleaned.dropna(subset=["last_updated"]).sort_values("last_updated")
    cleaned["date"] = cleaned["last_updated"].dt.date

    numeric_cols = cleaned.select_dtypes(include=[np.number]).columns.tolist()
    for col in numeric_cols:
        cleaned[col] = cleaned[col].fillna(cleaned[col].median())

    categorical_cols = cleaned.select_dtypes(exclude=[np.number]).columns.tolist()
    for col in categorical_cols:
        if cleaned[col].isna().any():
            mode = cleaned[col].mode(dropna=True)
            cleaned[col] = cleaned[col].fillna(mode.iloc[0] if not mode.empty else "Unknown")

    # Outlier clipping with IQR for numeric columns.
    for col in numeric_cols:
        q1 = cleaned[col].quantile(0.25)
        q3 = cleaned[col].quantile(0.75)
        iqr = q3 - q1
        if pd.isna(iqr) or iqr == 0:
            continue
        lower = q1 - 1.5 * iqr
        upper = q3 + 1.5 * iqr
        cleaned[col] = cleaned[col].clip(lower=lower, upper=upper)

    return cleaned


def create_daily_timeseries(cleaned: pd.DataFrame, schema: DatasetSchema) -> pd.DataFrame:
    agg = cleaned.groupby("date", as_index=False).agg(
        temp_mean=(schema.temp_col, "mean"),
        temp_min=(schema.temp_col, "min"),
        temp_max=(schema.temp_col, "max"),
        observations=(schema.temp_col, "count"),
    )
    if schema.precip_col:
        precip = cleaned.groupby("date", as_index=False)[schema.precip_col].mean()
        agg = agg.merge(precip, on="date", how="left").rename(
            columns={schema.precip_col: "precip_mean"}
        )

    agg["date"] = pd.to_datetime(agg["date"])
    return agg.sort_values("date").reset_index(drop=True)

