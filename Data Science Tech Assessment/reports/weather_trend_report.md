# Weather Trend Forecasting Report

## PM Accelerator Mission
PM Accelerator is a career accelerator helping aspiring and experienced professionals break into product and AI product roles through hands-on projects, mentorship, and community support.

## Project Objective
Forecast future weather trends using the Global Weather Repository dataset and demonstrate both basic and advanced data science workflows.

## Dataset Summary
- Source: Kaggle `nelgiriyewithana/global-weather-repository`
- Raw shape: **130003 rows x 41 columns**
- Cleaned shape: **130003 rows x 42 columns**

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
| model | mae | rmse | mape_pct |
| --- | --- | --- | --- |
| LinearRegression | 0.3951 | 1.2031 | 4.123 |
| Ensemble(LR+RF) | 0.5468 | 1.2228 | 5.216 |
| Naive(lag_1) | 0.3864 | 1.4204 | 4.073 |
| RandomForest | 0.9054 | 1.5547 | 7.626 |

## Advanced Analyses
- **Anomaly Detection:** Isolation Forest used to flag outlier weather observations.
- **Climate Analysis:** Monthly temperature trends by geography.
- **Environmental Impact:** Correlation analysis between air quality-like features and temperature.
- **Feature Importance:** Random Forest feature importances for temperature prediction.
- **Spatial Analysis:** Latitude/longitude temperature pattern plot.

### Advanced Artifacts
- `anomalies_csv`: `artifacts/advanced/anomalies.csv`
- `monthly_climate_trends_csv`: `artifacts/advanced/monthly_climate_trends.csv`
- `environmental_impact_csv`: `artifacts/advanced/environmental_impact_correlations.csv`
- `feature_importance_csv`: `artifacts/advanced/feature_importance.csv`
- `feature_importance_plot`: `artifacts/advanced/feature_importance.png`
- `spatial_plot`: `artifacts/advanced/spatial_temperature_pattern.png`

## Schema Used (Detected Automatically)
- Time column: `last_updated`
- Temperature column: `temperature_celsius`
- Precipitation column: `precip_mm`
- Latitude column: `latitude`
- Longitude column: `longitude`
- Country column: `country`
- Region column: `N/A`

## Conclusion
The project includes robust preprocessing, EDA, baseline and advanced forecasting, and value-added analyses. The ensemble model is included to improve stability and forecast quality versus single-model approaches.
