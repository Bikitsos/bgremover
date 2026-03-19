# Background Remover

Minimal FastAPI app for removing image backgrounds with a UI styled in the same warm, editorial design family as your SnapTrack and Public IP sites.

## Run locally with uv

```bash
uv sync
uv run uvicorn app.main:app --reload
```

Open `http://127.0.0.1:8000`.

The first background-removal request may take longer while the model cache is prepared.

## Build and run with Podman

```bash
podman build -t background-remover -f Containerfile .
podman run --rm -p 8000:8000 background-remover
```

Then open `http://127.0.0.1:8000`.

## Fedora deployment with Podman and systemd

This repository includes a helper script that:

1. Builds the local image.
2. Recreates a Podman pod exposing port `8000`.
3. Generates systemd user units.
4. Enables the units so the app returns after reboot.

Run:

```bash
chmod +x scripts/install-fedora-podman.sh
./scripts/install-fedora-podman.sh
```

The app will listen on `http://0.0.0.0:8000` inside the container and publish the same port on the host.

## Notes

- Accepted uploads: PNG, JPEG, WEBP
- Maximum upload size: 10 MB
- Output format: PNG with transparency
