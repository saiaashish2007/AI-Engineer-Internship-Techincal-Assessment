from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import seaborn as sns
import pandas as pd

from .preprocessing import DatasetSchema
from .utils import ensure_dir


def run_basic_eda(cleaned_df: pd.DataFrame, daily_df: pd.DataFrame, schema: DatasetSchema, out_dir: Path) -> None:
    ensure_dir(out_dir)
    sns.set_theme(style="whitegrid")

    plt.figure(figsize=(12, 5))
    plt.plot(daily_df["date"], daily_df["temp_mean"], color="#2a7fff", linewidth=1.8)
    plt.title("Global Daily Mean Temperature Trend")
    plt.xlabel("Date")
    plt.ylabel("Temperature (C)")
    plt.tight_layout()
    plt.savefig(out_dir / "temperature_trend.png", dpi=150)
    plt.close()

    if "precip_mean" in daily_df.columns:
        plt.figure(figsize=(12, 5))
        plt.plot(daily_df["date"], daily_df["precip_mean"], color="#14a085", linewidth=1.8)
        plt.title("Global Daily Mean Precipitation Trend")
        plt.xlabel("Date")
        plt.ylabel("Precipitation (mm)")
        plt.tight_layout()
        plt.savefig(out_dir / "precipitation_trend.png", dpi=150)
        plt.close()

    numeric = cleaned_df.select_dtypes(include=["number"])
    if not numeric.empty:
        corr = numeric.corr(numeric_only=True)
        if corr.shape[0] > 1:
            top_cols = corr.abs().sum().sort_values(ascending=False).head(15).index
            corr_small = corr.loc[top_cols, top_cols]
            plt.figure(figsize=(10, 8))
            sns.heatmap(corr_small, cmap="coolwarm", center=0)
            plt.title("Top Numeric Feature Correlations")
            plt.tight_layout()
            plt.savefig(out_dir / "correlation_heatmap.png", dpi=150)
            plt.close()

    # Temperature distribution.
    plt.figure(figsize=(8, 5))
    sns.histplot(cleaned_df[schema.temp_col], bins=40, kde=True, color="#3b82f6")
    plt.title("Temperature Distribution")
    plt.xlabel(schema.temp_col)
    plt.tight_layout()
    plt.savefig(out_dir / "temperature_distribution.png", dpi=150)
    plt.close()

