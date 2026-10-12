# Severity model artifact

Copy the trained model file `flood_severity_random_forest.joblib` from the Jupyter
Notebook into this directory. Do not commit private or untrusted model files to
public repositories without reviewing them; `joblib`/pickle artifacts can execute
code when loaded and must come from a trusted source.

Expected path:

`backend/models/flood_severity_random_forest.joblib`

The artifact must be the full scikit-learn Pipeline saved with `joblib.dump(severity_model, ...)`,
not just the RandomForest estimator, because the pipeline contains preprocessing.
