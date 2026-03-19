const themeStorageKey = "bgremover-theme";
const rootElement = document.documentElement;
const form = document.getElementById("upload-form");
const imageInput = document.getElementById("image-input");
const chooseButton = document.getElementById("choose-button");
const submitButton = document.getElementById("submit-button");
const downloadButton = document.getElementById("download-button");
const themeToggleButton = document.getElementById("theme-toggle");
const dropzone = document.getElementById("dropzone");
const statusElement = document.getElementById("status");
const fileChip = document.getElementById("file-chip");
const fileNameElement = document.getElementById("file-name");
const fileSizeElement = document.getElementById("file-size");
const originalMetaElement = document.getElementById("original-meta");
const originalPreview = document.getElementById("original-preview");
const resultPreview = document.getElementById("result-preview");
const originalPlaceholder = document.getElementById("original-placeholder");
const resultPlaceholder = document.getElementById("result-placeholder");

let currentOriginalUrl = "";
let currentResultUrl = "";
let currentDownloadName = "cutout-transparent.png";

function getPreferredTheme() {
  const savedTheme = window.localStorage.getItem(themeStorageKey);
  if (savedTheme === "light" || savedTheme === "dark") {
    return savedTheme;
  }

  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function updateThemeLabel(theme) {
  themeToggleButton.textContent = theme === "dark" ? "Light mode" : "Dark mode";
}

function applyTheme(theme) {
  rootElement.dataset.theme = theme;
  window.localStorage.setItem(themeStorageKey, theme);
  updateThemeLabel(theme);
}

function revokeUrl(url) {
  if (url) {
    URL.revokeObjectURL(url);
  }
}

function formatBytes(bytes) {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function setStatus(message, isSuccess = false) {
  statusElement.textContent = message;
  statusElement.classList.toggle("is-success", isSuccess);
}

function resetResult() {
  revokeUrl(currentResultUrl);
  currentResultUrl = "";
  resultPreview.hidden = true;
  resultPreview.removeAttribute("src");
  resultPlaceholder.hidden = false;
  downloadButton.disabled = true;
}

function updateFileState(file) {
  if (!file) {
    fileChip.hidden = true;
    fileNameElement.textContent = "No file selected";
    fileSizeElement.textContent = "";
    originalMetaElement.textContent = "Waiting for upload";
    originalPreview.hidden = true;
    originalPreview.removeAttribute("src");
    originalPlaceholder.hidden = false;
    revokeUrl(currentOriginalUrl);
    currentOriginalUrl = "";
    resetResult();
    return;
  }

  fileChip.hidden = false;
  fileNameElement.textContent = file.name;
  fileSizeElement.textContent = formatBytes(file.size);
  originalMetaElement.textContent = `${file.type || "image"} · ${formatBytes(file.size)}`;

  revokeUrl(currentOriginalUrl);
  currentOriginalUrl = URL.createObjectURL(file);
  originalPreview.src = currentOriginalUrl;
  originalPreview.hidden = false;
  originalPlaceholder.hidden = true;
  resetResult();
}

function setFile(file) {
  const transfer = new DataTransfer();
  transfer.items.add(file);
  imageInput.files = transfer.files;
  updateFileState(file);
}

async function removeBackground(event) {
  event.preventDefault();

  const file = imageInput.files?.[0];
  if (!file) {
    setStatus("Choose an image first.");
    return;
  }

  const formData = new FormData();
  formData.append("image", file);

  submitButton.disabled = true;
  downloadButton.disabled = true;
  setStatus("Removing the background...");

  try {
    const response = await fetch("/api/remove", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      let message = "Background removal failed.";
      try {
        const payload = await response.json();
        if (payload?.detail) {
          message = payload.detail;
        }
      } catch {
        // Ignore parse errors and keep the generic message.
      }
      throw new Error(message);
    }

    const resultBlob = await response.blob();
    revokeUrl(currentResultUrl);
    currentResultUrl = URL.createObjectURL(resultBlob);
    resultPreview.src = currentResultUrl;
    resultPreview.hidden = false;
    resultPlaceholder.hidden = true;
    downloadButton.disabled = false;

    const header = response.headers.get("content-disposition") || "";
    const match = header.match(/filename="([^"]+)"/i);
    currentDownloadName = match?.[1] || "cutout-transparent.png";

    setStatus("Cutout ready. Download the PNG when you like.", true);
  } catch (error) {
    resetResult();
    setStatus(error instanceof Error ? error.message : "Background removal failed.");
  } finally {
    submitButton.disabled = false;
  }
}

chooseButton.addEventListener("click", () => {
  imageInput.click();
});

imageInput.addEventListener("change", () => {
  updateFileState(imageInput.files?.[0] || null);
  if (imageInput.files?.[0]) {
    setStatus("Image loaded. Ready to remove the background.");
  }
});

downloadButton.addEventListener("click", () => {
  if (!currentResultUrl) {
    return;
  }

  const anchor = document.createElement("a");
  anchor.href = currentResultUrl;
  anchor.download = currentDownloadName;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
});

themeToggleButton.addEventListener("click", () => {
  const nextTheme = rootElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme);
});

for (const eventName of ["dragenter", "dragover"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.add("is-active");
  });
}

for (const eventName of ["dragleave", "dragend", "drop"]) {
  dropzone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropzone.classList.remove("is-active");
  });
}

dropzone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    setFile(file);
    setStatus("Image loaded. Ready to remove the background.");
  }
});

form.addEventListener("submit", removeBackground);
applyTheme(getPreferredTheme());
updateFileState(null);
