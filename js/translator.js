import {
  sourceLang,
  targetLang,
  sourceText,
  targetText,
  localTranslationButton,
} from "./dom.js";

import {
  autoResize,
  showTranslationError,
  hideTranslationError,
  showTranslationLoading,
  hideTranslationLoading,
  clearTranslation,
} from "./ui.js";

import { saveTranslation } from "./history.js";

let translationTimeout;
let translationRequestId = 0;
let translationController;
let translationFailed = false;

const localTranslators = new Map();
let pendingLocalTranslation = null;

const MYMEMORY_LIMIT_KEY = "myMemoryLimitDate";

function getCurrentDate() {
  const date = new Date();

  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function hasMyMemoryLimitReached() {
  try {
    const limitDate = localStorage.getItem(MYMEMORY_LIMIT_KEY);

    if (limitDate === getCurrentDate()) {
      return true;
    }

    if (limitDate) {
      localStorage.removeItem(MYMEMORY_LIMIT_KEY);
    }
  } catch (error) {
    console.warn("Could not access MyMemory limit storage:", error);
  }

  return false;
}

function saveMyMemoryLimit() {
  try {
    localStorage.setItem(MYMEMORY_LIMIT_KEY, getCurrentDate());
  } catch (error) {
    console.warn("Could not save MyMemory limit:", error);
  }
}

export function hasTranslationFailed() {
  return translationFailed;
}

export function resetTranslationFailure() {
  translationFailed = false;
}

async function getLocalTranslator(sourceLanguage, targetLanguage, requestId) {
  const languagePair = `${sourceLanguage}-${targetLanguage}`;

  let translator = localTranslators.get(languagePair);

  if (!translator) {
    translator = await Translator.create({
      sourceLanguage,
      targetLanguage,
    });

    if (requestId !== translationRequestId) {
      throw new DOMException("Translation cancelled", "AbortError");
    }

    localTranslators.set(languagePair, translator);
  }

  if (requestId !== translationRequestId) {
    throw new DOMException("Translation cancelled", "AbortError");
  }

  return translator;
}

async function translateWithChrome(
  text,
  sourceLanguage,
  targetLanguage,
  requestId,
) {
  if (!("Translator" in self)) {
    throw new Error("LOCAL_TRANSLATOR_UNAVAILABLE");
  }

  const options = {
    sourceLanguage,
    targetLanguage,
  };

  let availability;

  try {
    availability = await Translator.availability(options);
  } catch (error) {
    if (requestId !== translationRequestId) {
      throw new DOMException("Translation cancelled", "AbortError");
    }

    throw new Error("LOCAL_TRANSLATOR_UNAVAILABLE", { cause: error });
  }

  if (requestId !== translationRequestId) {
    throw new DOMException("Translation cancelled", "AbortError");
  }

  if (availability === "unavailable") {
    throw new Error("LOCAL_TRANSLATOR_UNAVAILABLE");
  }

  if (availability === "downloadable" || availability === "downloading") {
    pendingLocalTranslation = {
      text,
      sourceLanguage,
      targetLanguage,
      requestId,
    };

    localTranslationButton.hidden = false;

    throw new Error("LOCAL_TRANSLATOR_NOT_READY");
  }

  if (availability !== "available") {
    throw new Error("LOCAL_TRANSLATOR_UNAVAILABLE");
  }

  const translator = await getLocalTranslator(
    sourceLanguage,
    targetLanguage,
    requestId,
  );

  return translateInChunks(translator, text, requestId);
}

export async function activateLocalTranslation() {
  if (!pendingLocalTranslation) {
    return;
  }

  if (!("Translator" in self)) {
    pendingLocalTranslation = null;
    localTranslationButton.hidden = true;
    translationFailed = true;

    showTranslationError(
      "Online translation is unavailable, and local translation is not supported in this browser or for this language pair.",
    );

    return;
  }

  const pending = pendingLocalTranslation;

  if (pending.requestId !== translationRequestId) {
    pendingLocalTranslation = null;
    localTranslationButton.hidden = true;
    return;
  }

  pendingLocalTranslation = null;
  localTranslationButton.hidden = true;
  translationFailed = false;
  showTranslationLoading();

  try {
    const translator = await getLocalTranslator(
      pending.sourceLanguage,
      pending.targetLanguage,
      pending.requestId,
    );

    const translation = await translateInChunks(
      translator,
      pending.text,
      pending.requestId,
    );

    if (pending.requestId !== translationRequestId) {
      return;
    }

    targetText.classList.remove("translation-error");
    targetText.value = translation;

    autoResize();
    hideTranslationLoading();
    hideTranslationError();

    saveTranslation(pending.text, translation);
  } catch (error) {
    if (pending.requestId !== translationRequestId) {
      return;
    }

    hideTranslationLoading();
    console.error("Local translation error:", error);

    translationFailed = true;

    showTranslationError(
      error.message === "LOCAL_TRANSLATOR_UNAVAILABLE"
        ? "Local translation is unavailable. Your browser may not support it, or the selected language pair may be unsupported."
        : "Local translation failed. Please try again.",
    );
  }
}

export function cancelTranslation() {
  clearTimeout(translationTimeout);
  pendingLocalTranslation = null;
  localTranslationButton.hidden = true;

  if (translationController) {
    translationController.abort();
  }

  translationRequestId++;
  hideTranslationLoading();
}

export function handleTranslation(shouldResize = true) {
  clearTimeout(translationTimeout);
  pendingLocalTranslation = null;
  localTranslationButton.hidden = true;

  if (translationController) {
    translationController.abort();
  }

  const controller = new AbortController();
  translationController = controller;

  const currentRequestId = ++translationRequestId;
  translationFailed = false;

  hideTranslationError();
  hideTranslationLoading();

  translationTimeout = setTimeout(() => {
    const text = sourceText.value.trim();

    if (!text || !sourceLang.value || !targetLang.value) {
      translationRequestId++;
      clearTranslation();
      return;
    }

    if (sourceLang.value === targetLang.value) {
      translationRequestId++;
      clearTranslation();
      return;
    }

    showTranslationLoading();

    translateText(
      text,
      sourceLang.value,
      targetLang.value,
      controller.signal,
      currentRequestId,
    )
      .then((translation) => {
        if (currentRequestId !== translationRequestId) {
          return;
        }

        targetText.classList.remove("translation-error");
        targetText.value = translation;

        if (shouldResize) {
          autoResize();
        }

        hideTranslationLoading();

        saveTranslation(text, translation);
      })
      .catch((error) => {
        if (currentRequestId !== translationRequestId) {
          return;
        }

        if (error.name === "AbortError") {
          return;
        }

        if (error.message === "LOCAL_TRANSLATOR_NOT_READY") {
          hideTranslationLoading();
          return;
        }

        hideTranslationLoading();
        console.error("Translation error:", error);
        translationFailed = true;
        showTranslationError(
          error.message === "API_LIMIT"
            ? "Translation limit reached. Please try again later."
            : error.message === "LOCAL_TRANSLATOR_UNAVAILABLE"
              ? "Online translation is unavailable, and local translation is not supported in this browser or for this language pair."
              : "Translation failed. Please try again.",
        );
      });
  }, 700);
}

function splitTextIntoChunks(text, maxLength = 450) {
  const chunks = [];
  const lines = text.split(/(\r\n|\r|\n)/);

  for (const line of lines) {
    if (/^(\r\n|\r|\n)$/.test(line)) {
      chunks.push(line);
      continue;
    }

    let remainingText = line;

    while (remainingText.length > maxLength) {
      let splitPosition = remainingText.lastIndexOf(" ", maxLength);

      if (splitPosition === -1) {
        splitPosition = maxLength;
      }

      chunks.push(remainingText.slice(0, splitPosition).trim());
      remainingText = remainingText.slice(splitPosition).trim();
    }

    if (remainingText) {
      chunks.push(remainingText);
    }
  }

  return chunks;
}

function joinTranslatedChunks(chunks) {
  let result = "";

  for (const chunk of chunks) {
    if (/^(\r\n|\r|\n)$/.test(chunk)) {
      result += chunk;
    } else {
      if (result && !result.endsWith("\n") && !result.endsWith("\r")) {
        result += " ";
      }

      result += chunk;
    }
  }

  return result;
}

async function translateInChunks(translator, text, requestId) {
  const chunks = splitTextIntoChunks(text);
  const translations = [];

  for (const chunk of chunks) {
    if (requestId !== translationRequestId) {
      throw new DOMException("Translation cancelled", "AbortError");
    }

    if (/^(\r\n|\r|\n)$/.test(chunk)) {
      translations.push(chunk);
      continue;
    }

    const translation = await translator.translate(chunk);

    if (requestId !== translationRequestId) {
      throw new DOMException("Translation cancelled", "AbortError");
    }

    translations.push(translation);
  }

  return joinTranslatedChunks(translations);
}

async function translateText(text, sourceLang, targetLang, signal, requestId) {
  try {
    if (hasMyMemoryLimitReached()) {
      return translateWithChrome(text, sourceLang, targetLang, requestId);
    }

    const chunks = splitTextIntoChunks(text);
    const translations = [];

    for (const chunk of chunks) {
      if (/^(\r\n|\r|\n)$/.test(chunk)) {
        translations.push(chunk);
        continue;
      }
      
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sourceLang}|${targetLang}`;
      
    /*  const email = "your_main@gmail.com";
      const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(chunk)}&langpair=${sourceLang}|${targetLang}&de=${encodeURIComponent(email)}`; */
      
      const response = await fetch(url, {
        signal: signal,
      });

      if (!response.ok) {
        if (response.status === 429) {
          saveMyMemoryLimit();
          throw new Error("API_LIMIT");
        }

        throw new Error(`HTTP_${response.status}`);
      }

      const data = await response.json();

      const translatedText = data.responseData?.translatedText || "";

      if (
        Number(data.responseStatus) === 429 ||
        /(?:all available free translations.*today|MYMEMORY WARNING)/i.test(
          translatedText,
        )
      ) {
        saveMyMemoryLimit();
        throw new Error("API_LIMIT");
      }

      if (data.responseStatus !== 200) {
        throw new Error(data.responseDetails || "Translation failed");
      }

      if (!data.responseData || !data.responseData.translatedText) {
        throw new Error("No translation received");
      }

      translations.push(
        data.responseData.translatedText.replace(/<\/?g(?:\s+[^>]*)?>/g, ""),
      );
    }

    return joinTranslatedChunks(translations);
  } catch (error) {
    if (
      error.name === "AbortError" ||
      (error.message !== "API_LIMIT" &&
        !(error.name === "TypeError" && error.message === "Failed to fetch"))
    ) {
      throw error;
    }

    return translateWithChrome(text, sourceLang, targetLang, requestId);
  }
}
