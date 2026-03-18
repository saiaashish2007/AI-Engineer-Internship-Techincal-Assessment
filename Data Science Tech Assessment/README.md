# Data Science Tech Assessment: Weather Trend Forecasting

This folder contains a complete implementation of the **Weather Trend Forecasting** assessment using:
- Data cleaning and preprocessing
- EDA and visualization
- Forecasting with multiple models + ensemble
- Advanced analyses (anomaly detection, climate patterns, environmental impact, feature importance, spatial patterns)
- A generated markdown report

## PM Accelerator Mission
PM Accelerator is a career accelerator helping aspiring and experienced professionals break into product and AI product roles through hands-on projects, mentorship, and community support.

## Dataset
- Kaggle: [World Weather Repository](https://www.kaggle.com/datasets/nelgiriyewithana/global-weather-repository/code)
- Kaggle slug used by the scripts: `nelgiriyewithana/global-weather-repository`

## Project Structure
```text
Data Science Tech Assessment/
  weather_assessment/
    preprocessing.py
    eda.py
    forecasting.py
    advanced_analysis.py
    reporting.py
    main.py
  scripts/
    download_dataset.py
  data/raw/
  artifacts/
  reports/
  requirements.txt
  .env.example
  run.sh
```

## Setup
From this folder:

```bash
cd "/Users/saibharadwaj/Desktop/AI Engineering Tech Assessment/AI Engineering Internship Techincal Assessment/Data Science Tech Assessment"
python3 -m venv .venv
source .venv/bin/activate
pip install --upgrade pip
pip install -r requirements.txt
```

## Kaggle Credentials
You can provide Kaggle credentials using either:
1. Environment variables
2. `.env` file

Example:
```bash
cp .env.example .env
# then edit .env and set:
# KAGGLE_USERNAME=...
# KAGGLE_KEY=...
```

## Run Commands
### Option 1: Single command
```bash
bash run.sh
```

### Option 2: Step-by-step
```bash
python scripts/download_dataset.py
python -m weather_assessment.main
```

### Option 3: Use your manually downloaded CSV
If you already placed the dataset in this folder (for example `GlobalWeatherRepository.csv`), run:
```bash
python -m weather_assessment.main --data-path "GlobalWeatherRepository.csv"
```

## Outputs
After running, you will get:
- `artifacts/data/cleaned_weather_data.csv`
- `artifacts/data/daily_weather_aggregate.csv`
- `artifacts/eda/*.png`
- `artifacts/forecast/forecast_metrics.csv`
- `artifacts/forecast/forecast_predictions.csv`
- `artifacts/advanced/*` (anomalies, climate trends, feature importance, spatial analysis)
- `reports/weather_trend_report.md`

## Assessment Coverage

### Basic Assessment
- Data cleaning and preprocessing:
  - Missing values handled
  - Outlier treatment via IQR clipping
  - Time handling with `last_updated`
- EDA:
  - Trend and distribution plots
  - Correlation heatmap
- Forecasting:
  - Baseline + ML models with evaluation metrics (MAE, RMSE, MAPE)

### Advanced Assessment
- Anomaly detection with Isolation Forest
- Multiple forecasting models + ensemble
- Climate analysis with monthly trends
- Environmental impact correlation analysis for air-quality-like features
- Feature importance via Random Forest
- Spatial analysis using lat/lon

## Notes
- Column names are auto-detected using robust matching.
- If some optional columns do not exist (for example, precipitation or air quality fields), the pipeline still runs and skips only those dependent analyses.

