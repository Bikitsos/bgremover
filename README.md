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
2. Recreates a Podman pod.
3. Optionally starts `cloudflared` in the same pod.
4. Generates systemd user units.
5. Enables the units so the containers return after reboot.

Run:

```bash
chmod +x scripts/install-fedora-podman.sh
./scripts/install-fedora-podman.sh
```

Default behavior publishes the app on the host:

```bash
./scripts/install-fedora-podman.sh
```

That exposes the app on `http://localhost:8000` by default.

To run the app behind Cloudflare Tunnel without exposing any host port, pass a tunnel token:

```bash
CF_TUNNEL_TOKEN=your-token ./scripts/install-fedora-podman.sh
```

In that mode, the script:

- starts the FastAPI app container
- starts a `cloudflared` container in the same Podman pod
- does not publish any server port on the Fedora host
- installs systemd user units so both containers autostart on boot

When using Cloudflare Tunnel, configure the tunnel public hostname service URL as `http://localhost:8000`.

## Notes

- Accepted uploads: PNG, JPEG, WEBP
- Maximum upload size: 10 MB
- Output format: PNG with transparency
