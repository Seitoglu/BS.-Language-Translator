import { sourceLang, targetLang, languageFields } from "./dom.js";

import { languages } from "./config.js";

import { clearTranslation } from "./ui.js";

export function populateLanguageSelect(select) {
  const placeholder = select.options[0];

  placeholder.dataset.fullText = "Select Language";
  placeholder.dataset.shortText = "Language";

  languages.forEach((language) => {
    const option = document.createElement("option");

    option.value = language.code;
    option.textContent = language.name;

    select.appendChild(option);
  });
}

export function updateLanguagePlaceholder() {
  const isSmallScreen = window.matchMedia("(max-width: 806px)").matches;

  for (const field of languageFields) {
    const placeholder = field.select.options[0];

    if (!placeholder) continue;

    placeholder.textContent = isSmallScreen
      ? placeholder.dataset.shortText
      : placeholder.dataset.fullText;
  }
}

export function clearLanguageStyles() {
  for (const field of languageFields) {
    field.select.classList.remove("invalid-selection", "warning-selection");
    field.container.classList.remove("invalid", "warning");
  }
}

export function checkLanguages(changedLang) {
  for (const field of languageFields) {
    field.error.hidden = true;
    field.warning.hidden = true;
    field.select.setAttribute("aria-invalid", "false");
    field.select.removeAttribute("aria-describedby");
  }

  clearLanguageStyles();

  const languagesAreEqual =
    sourceLang.value !== "" && sourceLang.value === targetLang.value;

  if (languagesAreEqual) {
    const field = languageFields.find((field) => field.select === changedLang);

    field.error.hidden = false;
    field.select.classList.add("invalid-selection");
    field.container.classList.add("invalid");
    field.select.setAttribute("aria-invalid", "true");
    field.select.setAttribute("aria-describedby", field.error.id);
  }

  return languagesAreEqual;
}

export function updateLanguageFlag(select, flag) {
  flag.src = `./assets/flags/${select.value}.png`;
}

export function handleLanguageChange(select, flag) {
  updateLanguageFlag(select, flag);
  clearTranslation();
}
