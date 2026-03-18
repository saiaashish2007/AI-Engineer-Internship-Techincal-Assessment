from __future__ import annotations

from pathlib import Path

import matplotlib.pyplot as plt
import pandas as pd
import seaborn as sns
from sklearn.ensemble import IsolationForest, RandomForestRegressor

from .preprocessing import DatasetSchema
from .utils import ensure_dir


def run_advanced_analysis(cleaned_df: pd.DataFrame, schema: DatasetSchema, out_dir: Path) -> dict:
    ensure_dir(out_dir)
    sns.set_theme(style="whitegrid")
    outputs: dict[str, str] = {}

    numeric_cols = cleaned_df.select_dtypes(include=["number"]).columns.tolist()
    usable_numeric = [c for c in numeric_cols if c not in {"last_updated_epoch"}]

    # 1) Anomaly detection
    if len(usable_numeric) >= 3:
        sample_cols = usable_numeric[: min(10, len(usable_numeric))]
        sample = cleaned_df[sample_cols].copy()
        model = IsolationForest(contamination=0.02, random_state=42)
        labels = model.fit_predict(sample)
        anomalies = cleaned_df.loc[labels == -1].copy()
        anomalies.to_csv(out_dir / "anomalies.csv", index=False)
        outputs["anomalies_csv"] = str(out_dir / "anomalies.csv")

    # 2) Climate analysis (monthly trends)
    monthly = cleaned_df.copy()
    monthly["month"] = monthly["last_updated"].dt.to_period("M").dt.to_timestamp()
    group_cols = ["month"]
    if schema.country_col:
        group_cols.append(schema.country_col)
    monthly_avg = (
        monthly.groupby(group_cols, as_index=False)[schema.temp_col]
        .mean()
        .rename(columns={schema.temp_col: "mean_temp"})
    )
    monthly_avg.to_csv(out_dir / "monthly_climate_trends.csv", index=False)
    outputs["monthly_climate_trends_csv"] = str(out_dir / "monthly_climate_trends.csv")

    # 3) Environmental impact correlations
    air_cols = [
        c
        for c in cleaned_df.columns
        if any(k in c.lower() for k in ["air_quality", "pm", "co", "no2", "so2", "o3"])
        and pd.api.types.is_numeric_dtype(cleaned_df[c])
    ]
    if air_cols:
        corr_rows = []
        for col in air_cols:
            corr_rows.append(
                {
                    "feature": col,
                    "corr_with_temp": cleaned_df[col].corr(cleaned_df[schema.temp_col]),
                }
            )
        corr_df = pd.DataFrame(corr_rows).sort_values("corr_with_temp", key=lambda s: s.abs(), ascending=False)
        corr_df.to_csv(out_dir / "environmental_impact_correlations.csv", index=False)
        outputs["environmental_impact_csv"] = str(out_dir / "environmental_impact_correlations.csv")

    # 4) Feature importance
    candidate_features = [
        c
        for c in usable_numeric
        if c != schema.temp_col and c != "date" and c != "last_updated_epoch"
    ]
    if len(candidate_features) >= 3:
        X = cleaned_df[candidate_features]
        y = cleaned_df[schema.temp_col]
        rf = RandomForestRegressor(n_estimators=300, random_state=42, n_jobs=-1)
        rf.fit(X, y)
        fi = (
            pd.DataFrame({"feature": candidate_features, "importance": rf.feature_importances_})
            .sort_values("importance", ascending=False)
            .reset_index(drop=True)
        )
        fi.to_csv(out_dir / "feature_importance.csv", index=False)
        outputs["feature_importance_csv"] = str(out_dir / "feature_importance.csv")

        top = fi.head(12)
        plt.figure(figsize=(9, 6))
        sns.barplot(data=top, x="importance", y="feature", color="#2a7fff")
        plt.title("Top Feature Importances for Temperature Prediction")
        plt.tight_layout()
        plt.savefig(out_dir / "feature_importance.png", dpi=150)
        plt.close()
        outputs["feature_importance_plot"] = str(out_dir / "feature_importance.png")

    # 5) Spatial analysis
    if schema.lat_col and schema.lon_col:
        plt.figure(figsize=(9, 5))
        sample = cleaned_df.sample(min(8000, len(cleaned_df)), random_state=42)
        sc = plt.scatter(
            sample[schema.lon_col],
            sample[schema.lat_col],
            c=sample[schema.temp_col],
            s=8,
            cmap="coolwarm",
            alpha=0.6,
        )
        plt.colorbar(sc, label="Temperature (C)")
        plt.title("Spatial Weather Pattern (Temperature)")
        plt.xlabel("Longitude")
        plt.ylabel("Latitude")
        plt.tight_layout()
        plt.savefig(out_dir / "spatial_temperature_pattern.png", dpi=150)
        plt.close()
        outputs["spatial_plot"] = str(out_dir / "spatial_temperature_pattern.png")

    return outputs

