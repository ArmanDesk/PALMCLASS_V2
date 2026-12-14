from io import BytesIO

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from PIL import Image, UnidentifiedImageError

from backend.model import predict_image

# START: APPLICATION
app = FastAPI(
    title="PALMCLASS API",
    description="Palm Classification using EfficientNetB0",
    version="1.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)
# STOP: APPLICATION


# START: ROOT ENDPOINT
@app.get("/")
def home():
    return {
        "status": "online",
        "application": "PALMCLASS API",
        "version": "1.0.0"
    }
# STOP: ROOT ENDPOINT


# START: HEALTH CHECK
@app.get("/health")
def health():
    return {
        "status": "healthy",
        "model": "EfficientNetB0"
    }
# STOP: HEALTH CHECK


# START: IMAGE CLASSIFICATION
@app.post("/predict")
async def classify_image(file: UploadFile = File(...)):
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(
            status_code=400,
            detail="Format gambar harus JPG, PNG, atau WEBP."
        )

    try:
        contents = await file.read()

        if len(contents) > 10 * 1024 * 1024:
            raise HTTPException(
                status_code=413,
                detail="Ukuran gambar maksimal 10 MB."
            )

        image = Image.open(BytesIO(contents))
        image.verify()

        image = Image.open(BytesIO(contents)).convert("RGB")
        result = predict_image(image)

        return {
            "success": True,
            "filename": file.filename,
            **result
        }

    except HTTPException:
        raise

    except (UnidentifiedImageError, OSError):
        raise HTTPException(
            status_code=400,
            detail="File gambar tidak valid."
        )

    except Exception as error:
        raise HTTPException(
            status_code=500,
            detail=f"Prediksi gagal: {str(error)}"
        )

    finally:
        await file.close()
# STOP: IMAGE CLASSIFICATION
