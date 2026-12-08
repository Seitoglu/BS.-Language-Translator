import {
  sourceText,
  sourceCounter,
  targetText,
  translationError,
  translationLoading,
  clearButton,
  historyPanel,
  copySourceStatus,
  copyTargetStatus,
} from "./dom.js";

const copyTimers = new WeakMap();
const originalIcons = new WeakMap();

export function updateCounter() {
  const characterCount = sourceText.value.length;

  sourceCounter.textContent = `${characterCount} / 5000 characters`;
  clearButton.hidden = characterCount === 0;
}

export function autoResize() {
  sourceText.style.height = "auto";
  targetText.style.height = "auto";

  sourceText.parentElement.style.height = "";
  targetText.parentElement.style.height = "";

  const isHistoryOpen = !historyPanel.hidden;
  const isMobile = window.matchMedia("(max-width: 768px)").matches;

  if (isHistoryOpen && isMobile && !sourceText.value && !targetText.value) {
    sourceText.parentElement.style.height = "";
    targetText.parentElement.style.height = "";
    return;
  }

  const sourceHeight = sourceText.scrollHeight;
  const targetHeight = targetText.scrollHeight;

  const maxHeight = Math.max(sourceHeight, targetHeight) + 16;

  sourceText.style.height = `${maxHeight}px`;
  targetText.style.height = `${maxHeight}px`;

  sourceText.parentElement.style.height = `${maxHeight}px`;
  targetText.parentElement.style.height = `${maxHeight}px`;
}

export function clearTranslation() {
  targetText.value = "";
  hideTranslationLoading();
  targetText.classList.remove("translation-error");
  hideTranslationError();
}

export async function copyText(textarea, button) {
  const text = textarea.value;

  if (!text.trim()) {
    return;
  }

  const status = textarea === sourceText ? copySourceStatus : copyTargetStatus;

  try {
    await navigator.clipboard.writeText(text);

    status.textContent = "";
    requestAnimationFrame(() => {
      status.textContent = "Text copied successfully";
    });

    const icon = button.querySelector(".copy-icon");

    if (!originalIcons.has(icon)) {
      originalIcons.set(icon, icon.innerHTML);
    }

    icon.innerHTML = `
      <path d="M5 12l4 4L19 6" />
    `;

    clearTimeout(copyTimers.get(button));

    const timer = setTimeout(() => {
      icon.innerHTML = originalIcons.get(icon);

      copyTimers.delete(button);
    }, 1500);

    copyTimers.set(button, timer);
  } catch (error) {
    status.textContent = "Copy failed. Please try again.";

    console.error("Copy error:", error);
  }
}

export function showTranslationError(message) {
  translationError.textContent = message;
  translationError.hidden = false;
}

export function hideTranslationError() {
  translationError.textContent = "";
  translationError.hidden = true;
}

export function showTranslationLoading() {
  translationLoading.hidden = false;
}

export function hideTranslationLoading() {
  translationLoading.hidden = true;
}