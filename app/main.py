from __future__ import annotations

from io import BytesIO
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from fastapi.staticfiles import StaticFiles
from PIL import Image, UnidentifiedImageError
from rembg import remove


app = FastAPI(title="Background Remover")

ROOT_DIR = Path(__file__).resolve().parent
STATIC_DIR = ROOT_DIR / "static"
MAX_UPLOAD_BYTES = 10 * 1024 * 1024
ALLOWED_TYPES = {
    "image/jpeg",
    "image/png",
    "image/webp",
}

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def sanitize_output_name(filename: str | None) -> str:
    if not filename:
        return "cutout-transparent.png"

    stem = Path(filename).stem.strip() or "cutout"
    safe_stem = "".join(character for character in stem if character.isalnum() or character in {"-", "_"})
    return f"{safe_stem or 'cutout'}-transparent.png"


def ensure_supported_image(content_type: str | None, payload: bytes) -> None:
    if content_type not in ALLOWED_TYPES:
        raise HTTPException(status_code=415, detail="Upload a PNG, JPEG, or WEBP image.")

    try:
        with Image.open(BytesIO(payload)) as image:
            image.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise HTTPException(status_code=400, detail="The uploaded file is not a readable image.") from exc


@app.get("/healthz", response_class=JSONResponse)
async def healthz() -> JSONResponse:
    return JSONResponse({"status": "ok"})


@app.get("/", include_in_schema=False)
async def index() -> FileResponse:
    return FileResponse(STATIC_DIR / "index.html")


@app.post("/api/remove")
async def remove_background(image: UploadFile = File(...)) -> Response:
    payload = await image.read()

    if not payload:
        raise HTTPException(status_code=400, detail="Choose an image before submitting.")

    if len(payload) > MAX_UPLOAD_BYTES:
        raise HTTPException(status_code=413, detail="The image is larger than the 10 MB limit.")

    ensure_supported_image(image.content_type, payload)

    try:
        output = remove(payload)
    except Exception as exc:  # pragma: no cover - third-party inference errors are environment-specific.
        raise HTTPException(
            status_code=500,
            detail="Background removal failed. Try a clearer subject or another image.",
        ) from exc

    headers = {"Content-Disposition": f'attachment; filename="{sanitize_output_name(image.filename)}"'}
    return Response(content=output, media_type="image/png", headers=headers)
