# Severity model artifacts

The loader currently expects `flood_severity_random_forest_28features.joblib` and a 28-field input schema. A second artifact is also present. Their provenance, training source, and evaluation have not been independently verified.

A local inference attempt reported that the artifact was saved with scikit-learn 1.6.1 while the active environment used 1.9.1, then failed during unpickling. Do not treat the model endpoint as working until the model owner confirms the artifact and compatible environment and inference is verified safely.

Joblib artifacts are pickle-based and may execute code when loaded. Load only trusted artifacts with verified provenance and checksum.