
from pathlib import Path
import joblib

models_dir = Path(__file__).resolve().parents[1] / "models"
for path in models_dir.glob("*.joblib"):
    print(f"\nModel: {path.name}")

    model = joblib.load(path)
    print("Model type:", type(model).__name__)

    if hasattr(model, "feature_names_in_"):
        features = list(model.feature_names_in_)
        print("Number of input features:", len(features))
        print("Features:", features)
        print("Has T1d-T10d:", all(
            f"T{i}d" in features for i in range(1, 11)
        ))
    elif hasattr(model, "named_steps"):
        print("Pipeline steps:", list(model.named_steps))
        for name, step in model.named_steps.items():
            if hasattr(step, "feature_names_in_"):
                features = list(step.feature_names_in_)
                print("Features in", name, ":", features)
    else:
        print("Feature names are not directly exposed.")
