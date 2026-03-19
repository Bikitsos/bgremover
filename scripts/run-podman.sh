#!/usr/bin/env bash

set -euo pipefail

IMAGE_NAME=${IMAGE_NAME:-localhost/background-remover:latest}
CONTAINER_NAME=${CONTAINER_NAME:-background-remover}
PORT=${PORT:-8000}

podman build -t "${IMAGE_NAME}" -f Containerfile .
podman rm -f "${CONTAINER_NAME}" >/dev/null 2>&1 || true
podman run --name "${CONTAINER_NAME}" --rm -p "${PORT}:8000" "${IMAGE_NAME}"
