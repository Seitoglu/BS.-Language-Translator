import { sourceLang, targetLang, historyList } from "./dom.js";

import { languages } from "./config.js";

let translationHistory = [];

try {
  translationHistory =
    JSON.parse(localStorage.getItem("translationHistory")) || [];
  if (!Array.isArray(translationHistory)) {
    translationHistory = [];
  }
} catch (error) {
  console.error("Failed to load translation history:", error);
}

export function saveTranslation(original, translation) {
  const sourceLanguage = languages.find(
    (language) => language.code === sourceLang.value,
  );

  const targetLanguage = languages.find(
    (language) => language.code === targetLang.value,
  );

  if (!sourceLanguage || !targetLanguage) {
    console.error("Cannot save translation: invalid language selection.");
    return;
  }

  const historyItem = {
    id: Date.now(),
    original: original,
    translation: translation,
    sourceLang: sourceLang.value,
    targetLang: targetLang.value,
    sourceLanguage: sourceLanguage.name,
    targetLanguage: targetLanguage.name,
    date: new Date().toLocaleString(),
  };

  translationHistory.unshift(historyItem);
  translationHistory = translationHistory.slice(0, 100);

  try {
    localStorage.setItem(
      "translationHistory",
      JSON.stringify(translationHistory),
    );
  } catch (error) {
    console.error("Failed to save translation history:", error);
  }

  renderTranslationHistory();
}

export function renderTranslationHistory() {
  historyList.innerHTML = "";

  if (translationHistory.length === 0) {
    const emptyMessage = document.createElement("li");
    emptyMessage.textContent = "No translation history yet.";
    emptyMessage.classList.add("history-empty");

    historyList.appendChild(emptyMessage);
    return;
  }

  translationHistory.forEach((item) => {
    const historyItem = document.createElement("li");
    historyItem.classList.add("history-item");
    historyItem.dataset.id = item.id;
    const languageHeader = document.createElement("h3");
    languageHeader.textContent = `${item.sourceLanguage} → ${item.targetLanguage}`;

    const originalText = document.createElement("p");
    originalText.textContent = item.original;
    originalText.classList.add("history-original");

    const translatedText = document.createElement("p");
    translatedText.textContent = item.translation;
    translatedText.classList.add("history-translation");

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute(
      "aria-label",
      `Delete ${item.sourceLanguage} to ${item.targetLanguage} translation`,
    );
    deleteButton.title = "Delete translation";
    deleteButton.classList.add("delete-history-item");

    deleteButton.addEventListener("click", () => {
      translationHistory = translationHistory.filter(
        (entry) => entry.id !== item.id,
      );

      try {
        localStorage.setItem(
          "translationHistory",
          JSON.stringify(translationHistory),
        );
      } catch (error) {
        console.error("Failed to update translation history:", error);
      }

      renderTranslationHistory();
    });

    historyItem.append(
      languageHeader,
      originalText,
      translatedText,
      deleteButton,
    );

    historyList.appendChild(historyItem);
  });
}

export function clearTranslationHistory() {
  translationHistory = [];

  try {
    localStorage.removeItem("translationHistory");
  } catch (error) {
    console.error("Failed to clear translation history:", error);
  }

  renderTranslationHistory();
}

export function getHistoryItemById(id) {
  return translationHistory.find((item) => item.id === Number(id));
}
