import {
  sourceLang,
  sourceFlag,
  targetLang,
  targetFlag,
  swapButton,
  themeToggle,
  sourceText,
  targetText,
  clearButton,
  copySourceButton,
  copyTargetButton,
  historyToggle,
  historyPanel,
  historyClose,
  historyList,
  clearHistoryButton,
  languageFields,
  localTranslationButton,
} from "./dom.js";

import {
  updateCounter,
  autoResize,
  clearTranslation,
  copyText,
  hideTranslationError,
} from "./ui.js";

import {
  populateLanguageSelect,
  checkLanguages,
  updateLanguageFlag,
  handleLanguageChange,
  updateLanguagePlaceholder,
} from "./language.js";

import {
  renderTranslationHistory,
  clearTranslationHistory,
  getHistoryItemById,
} from "./history.js";

import {
  handleTranslation,
  cancelTranslation,
  hasTranslationFailed,
  activateLocalTranslation,
  resetTranslationFailure,
} from "./translator.js";

populateLanguageSelect(sourceLang);
populateLanguageSelect(targetLang);

const rtlLanguages = new Set(["ar", "he", "fa", "ur", "yi", "ug"]);

function updateTextLanguage() {
  sourceText.lang = sourceLang.value;
  targetText.lang = targetLang.value;

  sourceText.dir = rtlLanguages.has(sourceLang.value) ? "rtl" : "ltr";
  targetText.dir = rtlLanguages.has(targetLang.value) ? "rtl" : "ltr";
}

updateTextLanguage();

function setTheme(theme) {
  document.documentElement.dataset.theme = theme;

  const isDark = theme === "dark";

  themeToggle.textContent = isDark ? "☀" : "☾";

  const label = isDark ? "Switch to light mode" : "Switch to dark mode";

  themeToggle.setAttribute("aria-label", label);
  themeToggle.title = label;

  try {
    localStorage.setItem("theme", theme);
  } catch (error) {
    console.warn("Unable to save theme preference:", error);
  }
}

let savedTheme = "light";

try {
  const storedTheme = localStorage.getItem("theme");

  if (storedTheme === "light" || storedTheme === "dark") {
    savedTheme = storedTheme;
  }
} catch (error) {
  console.warn("Unable to load theme preference:", error);
}

setTheme(savedTheme);

themeToggle.addEventListener("click", () => {
  const currentTheme = document.documentElement.dataset.theme;
  const newTheme = currentTheme === "dark" ? "light" : "dark";

  setTheme(newTheme);
});

function restoreHistoryItem(item) {
  cancelTranslation();
  resetTranslationFailure();

  sourceLang.value = item.sourceLang;
  targetLang.value = item.targetLang;

  updateTextLanguage();

  updateLanguageFlag(sourceLang, sourceFlag);
  updateLanguageFlag(targetLang, targetFlag);

  sourceText.value = item.original;
  targetText.value = item.translation;

  targetText.classList.remove("translation-error");

  checkLanguages(targetLang);

  hideTranslationError();
  if (window.matchMedia("(max-width: 576px)").matches) {
    historyPanel.hidden = true;
    historyToggle.setAttribute("aria-expanded", "false");
  }
  updateCounter();
  autoResize();
}

updateLanguagePlaceholder();

window.addEventListener("resize", () => {
  updateLanguagePlaceholder();
  autoResize();
});

function swapLanguages() {
  cancelTranslation();

  if (!sourceLang.value || !targetLang.value) {
    for (const field of languageFields) {
      const isEmpty = !field.select.value;

      field.select.setAttribute("aria-invalid", "false");
      field.select.classList.toggle("warning-selection", isEmpty);
      field.warning.hidden = !isEmpty;
      field.container.classList.toggle("warning", isEmpty);

      if (isEmpty) {
        field.select.setAttribute("aria-describedby", field.warning.id);
      } else {
        field.select.removeAttribute("aria-describedby");
      }
    }
    return;
  }

  const languagesAreEqual = checkLanguages(targetLang);

  if (languagesAreEqual) {
    targetText.value = "Please select another language";
    targetText.classList.add("translation-error");
    return;
  }

  [sourceLang.value, targetLang.value] = [targetLang.value, sourceLang.value];
  updateTextLanguage();
  updateLanguageFlag(sourceLang, sourceFlag);
  updateLanguageFlag(targetLang, targetFlag);

  if (hasTranslationFailed()) {
    targetText.value = "";
  } else {
    [sourceText.value, targetText.value] = [targetText.value, sourceText.value];
  }

  updateCounter();

  checkLanguages(targetLang);
  handleTranslation(false);
}

sourceText.addEventListener("input", updateCounter);
sourceText.addEventListener("input", autoResize);
sourceText.addEventListener("input", handleTranslation);
targetText.addEventListener("input", autoResize);

sourceLang.addEventListener("change", () => {
  checkLanguages(sourceLang);
  handleLanguageChange(sourceLang, sourceFlag);
  updateTextLanguage();

  handleTranslation();
});

targetLang.addEventListener("change", () => {
  checkLanguages(targetLang);
  handleLanguageChange(targetLang, targetFlag);
  updateTextLanguage();
  handleTranslation();
});

swapButton.addEventListener("click", swapLanguages);

localTranslationButton.addEventListener("click", activateLocalTranslation);

clearButton.addEventListener("click", function () {
  cancelTranslation();
  sourceText.value = "";
  updateCounter();

  sourceText.style.height = "";
  targetText.style.height = "";

  sourceText.parentElement.style.height = "";
  targetText.parentElement.style.height = "";

  clearTranslation();
  sourceText.focus();
});

copySourceButton.addEventListener("click", () => {
  copyText(sourceText, copySourceButton);
});

copyTargetButton.addEventListener("click", () => {
  copyText(targetText, copyTargetButton);
});

historyToggle.addEventListener("click", () => {
  historyPanel.hidden = !historyPanel.hidden;

  historyToggle.setAttribute("aria-expanded", !historyPanel.hidden);

  autoResize();
});

historyClose.addEventListener("click", () => {
  historyPanel.hidden = true;
  historyToggle.setAttribute("aria-expanded", "false");
});

clearHistoryButton.addEventListener("click", clearTranslationHistory);

historyList.addEventListener("click", (event) => {
  const historyItem = event.target.closest(".history-item");

  if (!historyItem || event.target.closest(".delete-history-item")) {
    return;
  }

  const item = getHistoryItemById(historyItem.dataset.id);

  if (!item) {
    return;
  }

  restoreHistoryItem(item);
});

renderTranslationHistory();
