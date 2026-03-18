from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path

import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error, mean_squared_error

from .utils import ensure_dir


@dataclass
class ForecastArtifacts:
    metrics_df: pd.DataFrame
    predictions_df: pd.DataFrame


def _mape(y_true: np.ndarray, y_pred: np.ndarray) -> float:
    denom = np.where(np.abs(y_true) < 1e-9, 1e-9, np.abs(y_true))
    return float(np.mean(np.abs((y_true - y_pred) / denom)) * 100.0)


def _metrics(model: str, y_true: np.ndarray, y_pred: np.ndarray) -> dict:
    return {
        "model": model,
        "mae": round(float(mean_absolute_error(y_true, y_pred)), 4),
        "rmse": round(float(np.sqrt(mean_squared_error(y_true, y_pred))), 4),
        "mape_pct": round(_mape(y_true, y_pred), 4),
    }


def _build_lagged_frame(daily_df: pd.DataFrame, lags: int = 7) -> pd.DataFrame:
    out = daily_df[["date", "temp_mean"]].copy()
    for lag in range(1, lags + 1):
        out[f"lag_{lag}"] = out["temp_mean"].shift(lag)
    return out.dropna().reset_index(drop=True)


def run_forecasting(daily_df: pd.DataFrame, out_dir: Path, lags: int = 7) -> ForecastArtifacts:
    ensure_dir(out_dir)

    lagged = _build_lagged_frame(daily_df, lags=lags)
    if len(lagged) < 50:
        raise ValueError("Not enough rows for forecasting. Need at least ~50 daily records.")

    feature_cols = [c for c in lagged.columns if c.startswith("lag_")]
    X = lagged[feature_cols].values
    y = lagged["temp_mean"].values

    split_idx = int(len(lagged) * 0.8)
    X_train, X_test = X[:split_idx], X[split_idx:]
    y_train, y_test = y[:split_idx], y[split_idx:]
    dates_test = lagged["date"].iloc[split_idx:].values

    # Baseline: naive forecast = previous day temp (lag_1)
    naive_pred = X_test[:, 0]

    lr = LinearRegression()
    lr.fit(X_train, y_train)
    lr_pred = lr.predict(X_test)

    rf = RandomForestRegressor(
        n_estimators=300,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
        n_jobs=-1,
    )
    rf.fit(X_train, y_train)
    rf_pred = rf.predict(X_test)

    ensemble_pred = (lr_pred + rf_pred) / 2.0

    metrics_rows = [
        _metrics("Naive(lag_1)", y_test, naive_pred),
        _metrics("LinearRegression", y_test, lr_pred),
        _metrics("RandomForest", y_test, rf_pred),
        _metrics("Ensemble(LR+RF)", y_test, ensemble_pred),
    ]
    metrics_df = pd.DataFrame(metrics_rows).sort_values("rmse").reset_index(drop=True)
    metrics_df.to_csv(out_dir / "forecast_metrics.csv", index=False)

    predictions_df = pd.DataFrame(
        {
            "date": dates_test,
            "actual_temp_mean": y_test,
            "naive_pred": naive_pred,
            "linear_regression_pred": lr_pred,
            "random_forest_pred": rf_pred,
            "ensemble_pred": ensemble_pred,
        }
    )
    predictions_df.to_csv(out_dir / "forecast_predictions.csv", index=False)

    return ForecastArtifacts(metrics_df=metrics_df, predictions_df=predictions_df)

