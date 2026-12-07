// Проверка конфигурации: конфликты, пропуски и несостыковки между модулями.

import { ALL_GROUPS, ID, MODULE_BY_ID, CONFLICT_PAIRS } from './catalog.js';
import { exists, isEnabled, groupSelection, isChatCompletion, isReady, detectPreset } from './preset.js';

/**
 * @typedef {object} Issue
 * @property {'error'|'warn'|'info'} level
 * @property {string} text
 * @property {{label: string, state?: Record<string, boolean>, tab?: string}} [fix]
 */

const REQUIRED_GROUPS = ['language', 'pov', 'length', 'dialogue'];

/**
 * @param {{ alcove?: { preset: number, global: number, presetAllowed: boolean|null } }} [ctx]
 * @returns {Issue[]}
 */
export function runDiagnostics(ctx = {}) {
    /** @type {Issue[]} */
    const issues = [];

    if (!isChatCompletion()) {
        issues.push({ level: 'error', text: 'Пресет SexWorld работает только с Chat Completion API. Сейчас выбран другой тип API.' });
        return issues;
    }
    if (!isReady()) {
        issues.push({ level: 'error', text: 'Prompt Manager ещё не загружен. Откройте панель «AI Response Configuration» один раз или подождите загрузки.' });
        return issues;
    }
    const detected = detectPreset();
    if (!detected.isSexWorld) {
        issues.push({ level: 'error', text: 'Активный пресет не похож на SexWorld: не найдены его промпты. Выберите пресет SexWorld в «AI Response Configuration».' });
        return issues;
    }

    for (const group of ALL_GROUPS) {
        const sel = groupSelection(group);
        const present = group.options.filter(o => exists(o.id));
        if (!present.length) continue;
        if (sel === 'multi') {
            const first = present.find(o => isEnabled(o.id));
            issues.push({
                level: 'error',
                text: `«${group.title}»: включено несколько вариантов сразу — модель получит противоречивые инструкции.`,
                fix: { label: `Оставить «${first.title}»`, state: Object.fromEntries(group.options.map(o => [o.id, o.id === first.id])) },
            });
        } else if (sel === null && REQUIRED_GROUPS.includes(group.group)) {
            issues.push({
                level: 'warn',
                text: `«${group.title}»: не выбран ни один вариант.`,
                fix: { label: `Включить «${present[0].title}»`, state: { [present[0].id]: true } },
            });
        }
    }

    if (exists(ID.main) && !isEnabled(ID.main)) {
        issues.push({ level: 'warn', text: 'Главный промпт выключен: модель не знает своей роли рассказчика.', fix: { label: 'Включить', state: { [ID.main]: true } } });
    }
    if (exists(ID.userAgency) && !isEnabled(ID.userAgency)) {
        issues.push({ level: 'info', text: '«Свобода {{user}}» выключена — модель может начать писать за вашего персонажа.', fix: { label: 'Включить', state: { [ID.userAgency]: true } } });
    }

    // Язык и языковые модули
    const lang = isEnabled(ID.langRu) ? 'ru' : (isEnabled(ID.langEn) ? 'en' : null);
    if (lang) {
        for (const group of ALL_GROUPS.filter(g => g.langLinked)) {
            const active = group.options.find(o => isEnabled(o.id));
            if (active && active.lang !== lang) {
                const target = group.options.find(o => o.lang === lang);
                issues.push({
                    level: 'warn',
                    text: `«${group.title}»: включён модуль для другого языка (${active.title}), а ответы пишутся на ${lang === 'ru' ? 'русском' : 'английском'}.`,
                    fix: target ? { label: `Переключить на «${target.title}»`, state: Object.fromEntries(group.options.map(o => [o.id, o.id === target.id])) } : undefined,
                });
            }
        }
        if (lang === 'en' && isEnabled(ID.fmtDashes)) {
            issues.push({ level: 'info', text: 'Диалоги через тире — русская книжная традиция; для английского текста привычнее кавычки.', fix: { label: 'Кавычки', state: { [ID.fmtQuotes]: true, [ID.fmtDashes]: false } } });
        }
    }

    // ALCOVE
    const packs = [ID.alcoveUniversal, ID.alcoveModern, ID.alcoveRoyal, ID.alcoveMedieval, ID.alcoveAdult, ID.alcoveFate];
    const activePacks = packs.filter(isEnabled);
    if (activePacks.length && exists(ID.alcoveCore) && !isEnabled(ID.alcoveCore)) {
        issues.push({ level: 'warn', text: 'Включены наборы плашек ALCOVE, но выключено ядро с синтаксисом маркеров.', fix: { label: 'Включить ядро', state: { [ID.alcoveCore]: true } } });
    }
    if (isEnabled(ID.alcoveCore) && !activePacks.length) {
        issues.push({ level: 'info', text: 'Ядро ALCOVE включено, но ни один набор плашек не выбран — ядро зря тратит токены.', fix: { label: 'Открыть ALCOVE', tab: 'alcove' } });
    }
    const settings = [ID.alcoveModern, ID.alcoveRoyal, ID.alcoveMedieval].filter(isEnabled);
    if (settings.length > 1) {
        issues.push({ level: 'info', text: `Одновременно включены наборы для ${settings.length} разных сеттингов. Обычно нужен один — так меньше токенов и путаницы.`, fix: { label: 'Открыть ALCOVE', tab: 'alcove' } });
    }
    if (activePacks.length && ctx.alcove) {
        const { preset, global, presetAllowed } = ctx.alcove;
        if (!preset && !global) {
            issues.push({ level: 'warn', text: 'Не найдены regex-скрипты ALCOVE: вместо плашек в чате будут видны сырые маркеры [[…]]. Переимпортируйте пресет вместе с regex.' });
        } else if (!global && preset && presetAllowed === false) {
            issues.push({ level: 'warn', text: 'Regex-скрипты ALCOVE лежат в пресете, но не разрешены. Откройте Extensions → Regex и разрешите скрипты пресета.' });
        }
    }
    if (isEnabled(ID.alcoveAdult) && exists(ID.smut) && !isEnabled(ID.sexPsychology) && !isEnabled(ID.smut)) {
        issues.push({ level: 'info', text: '18+ плашки включены, но 18+ модули выключены — трекер будет появляться редко.' });
    }

    // Несовместимые модули включены одновременно (например, в самом файле пресета 1.0.21)
    for (const [a, b] of CONFLICT_PAIRS) {
        if (!exists(a) || !exists(b) || !isEnabled(a) || !isEnabled(b)) continue;
        // предпочитаем оставить более мягкий модуль: slow burn, а не смут-режим
        const [keep, drop] = b === ID.smut ? [a, b] : a === ID.smut ? [b, a] : [a, b];
        issues.push({
            level: 'warn',
            text: `«${MODULE_BY_ID[a].title}» и «${MODULE_BY_ID[b].title}» включены одновременно — они несовместимы, модель получит противоречивые инструкции.`,
            fix: { label: `Выключить «${MODULE_BY_ID[drop].title}»`, state: { [keep]: true, [drop]: false } },
        });
    }

    // 18+
    if (isEnabled(ID.smut) && exists(ID.jailbreak) && !isEnabled(ID.jailbreak)) {
        issues.push({ level: 'info', text: 'Смут-режим включён без джейлбрейка. Модели с цензурой (Gemini, Claude) могут смягчать или обрывать сцены.', fix: { label: 'Включить джейлбрейк', state: { [ID.jailbreak]: true } } });
    }

    // Отсутствующие модули (старая версия пресета)
    const missing = Object.keys(MODULE_BY_ID).filter(id => !exists(id));
    if (missing.length) {
        issues.push({ level: 'info', text: `В этом пресете нет ${missing.length} модул${missing.length === 1 ? 'я' : 'ей'} из каталога (возможно, это другая версия SexWorld). Они помечены как «нет в пресете».` });
    }

    return issues;
}
