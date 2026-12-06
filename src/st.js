// Единая точка доступа к API SillyTavern.
// Расширение лежит в public/scripts/extensions/third-party/<папка>/src/,
// поэтому до public/scripts/ — четыре уровня вверх.

import { extension_settings, getContext } from '../../../../extensions.js';
import { saveSettingsDebounced, eventSource, event_types } from '../../../../../script.js';
import { promptManager, oai_settings } from '../../../../openai.js';

export { extension_settings, getContext, saveSettingsDebounced, eventSource, event_types, oai_settings };

/** Prompt Manager создаётся лениво, поэтому всегда читаем живую привязку. */
export function getPromptManager() {
    return promptManager || null;
}

/** Модуль встроенного расширения Regex: грузим динамически, чтобы старые версии ST не ломали загрузку. */
let regexEnginePromise = null;
export function loadRegexEngine() {
    if (!regexEnginePromise) {
        regexEnginePromise = import('../../../regex/engine.js').catch((err) => {
            console.warn('[SexWorld Suite] Regex engine недоступен:', err);
            return null;
        });
    }
    return regexEnginePromise;
}
