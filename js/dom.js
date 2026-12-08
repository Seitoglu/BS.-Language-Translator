export const sourceLang = document.getElementById("source-lang");
export const sourceFlag = document.getElementById("source-flag");

export const targetLang = document.getElementById("translation-lang");
export const targetFlag = document.getElementById("target-flag");

export const swapButton = document.getElementById("swap-lang");

export const themeToggle = document.getElementById("theme-toggle");

export const sourceText = document.getElementById("source-text");
export const sourceCounter = document.getElementById("source-counter");
export const targetText = document.getElementById("translation-text");

export const translationError = document.getElementById("translation-error");
export const translationLoading = document.getElementById("translation-loading");
export const localTranslationButton = document.getElementById(
  "local-translation-button",
);
export const clearButton = document.getElementById("clear-text");
export const copySourceButton = document.getElementById("copy-source");
export const copyTargetButton = document.getElementById("copy-target");

export const historyToggle = document.getElementById("toggle-history");
export const historyPanel = document.getElementById("history-panel");
export const historyClose = document.getElementById("close-history");
export const historyList = document.getElementById("history-list");
export const clearHistoryButton = document.getElementById("clear-history");

export const copySourceStatus = document.getElementById("copy-source-status");
export const copyTargetStatus = document.getElementById("copy-target-status");

export const sourceSelectContainer = sourceLang.parentElement;
export const targetSelectContainer = targetLang.parentElement;

export const languageFields = [
  {
    select: sourceLang,
    warning: document.getElementById("source-warning"),
    error: document.getElementById("source-error"),
    container: sourceSelectContainer,
  },
  {
    select: targetLang,
    warning: document.getElementById("target-warning"),
    error: document.getElementById("target-error"),
    container: targetSelectContainer,
  },
];
