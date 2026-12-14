from pathlib import Path

import numpy as np
import tensorflow as tf
from PIL import Image

# START: CONFIGURATION
BASE_DIR = Path(__file__).resolve().parent
MODEL_PATH = BASE_DIR / "models" / "PALMCLASS_EfficientNetB0_V1.keras"

CLASS_NAMES = [
    "BUAH_SAWIT",
    "DAUN_SAWIT",
    "BATANG_SAWIT",
]

IMAGE_SIZE = (224, 224)
_model = None
# STOP: CONFIGURATION


# START: LOAD MODEL
def load_model():
    global _model

    if _model is None:
        if not MODEL_PATH.exists():
            raise FileNotFoundError(f"Model tidak ditemukan: {MODEL_PATH}")

        _model = tf.keras.models.load_model(
            MODEL_PATH,
            compile=False
        )

    return _model
# STOP: LOAD MODEL


# START: PREDICTION
def predict_image(image: Image.Image):
    model = load_model()

    image = image.convert("RGB")
    image = image.resize(IMAGE_SIZE)

    image_array = np.asarray(image, dtype=np.float32)
    image_array = np.expand_dims(image_array, axis=0)

    predictions = model.predict(image_array, verbose=0)[0]

    predicted_index = int(np.argmax(predictions))

    return {
        "prediction": CLASS_NAMES[predicted_index],
        "confidence": round(float(predictions[predicted_index]) * 100, 2),
        "probabilities": {
            name: round(float(score) * 100, 2)
            for name, score in zip(CLASS_NAMES, predictions)
        }
    }
# STOP: PREDICTION
