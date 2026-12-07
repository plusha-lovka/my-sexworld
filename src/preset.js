// Слой работы с пресетом через Prompt Manager SillyTavern.
// Все переключения идут ровно так же, как при клике на тумблер в Prompt Manager:
// меняется enabled в prompt_order активного персонажа/глобального порядка.

import { getContext, getPromptManager, oai_settings } from './st.js';
import { ALL_GROUPS, MODULE_BY_ID, SIGNATURE_IDS, groupOf, conflictsOf } from './catalog.js';

const listeners = new Set();

/** Подписка на изменения пресета, сделанные расширением. */
export function onPresetChange(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
}

function emitChange() {
    for (const fn of listeners) {
        try { fn(); } catch (e) { console.error('[SexWorld Suite]', e); }
    }
}

export function pm() {
    return getPromptManager();
}

/** Prompt Manager готов и активен Chat Completion. */
export function isReady() {
    const manager = pm();
    return !!(manager && manager.serviceSettings && manager.activeCharacter);
}

export function isChatCompletion() {
    try { return getContext().mainApi === 'openai'; } catch { return true; }
}

export function getPresetName() {
    return oai_settings?.preset_settings_openai || '';
}

/** @returns {object|null} */
export function getPrompt(id) {
    const manager = pm();
    if (!manager) return null;
    try { return manager.getPromptById(id) || null; } catch { return null; }
}

export function exists(id) {
    return !!getPrompt(id);
}

function getOrder() {
    const manager = pm();
    if (!manager?.activeCharacter) return [];
    try { return manager.getPromptOrderForCharacter(manager.activeCharacter) || []; } catch { return []; }
}

function getOrderEntry(id) {
    return getOrder().find(e => e.identifier === id) || null;
}

export function isEnabled(id) {
    return !!getOrderEntry(id)?.enabled;
}

/** Промпт есть в пресете, но не добавлен в порядок (например, после ручного удаления). */
export function isDetached(id) {
    return exists(id) && !getOrderEntry(id);
}

/**
 * Включает или выключает промпт без сохранения. Если промпта нет в порядке,
 * добавляет его сразу после главного промпта.
 */
function setEnabledRaw(id, value) {
    if (!exists(id)) return false;
    let entry = getOrderEntry(id);
    if (!entry) {
        if (!value) return false;
        const order = getOrder();
        const mainIndex = order.findIndex(e => e.identifier === 'main');
        entry = { identifier: id, enabled: false };
        order.splice(mainIndex >= 0 ? mainIndex + 1 : 0, 0, entry);
    }
    if (entry.enabled === value) return false;
    entry.enabled = value;
    try {
        const counts = pm().tokenHandler?.getCounts?.();
        if (counts) counts[id] = null;
    } catch { /* счётчик токенов не критичен */ }
    return true;
}

/** Перерисовывает Prompt Manager и сохраняет настройки (как штатный тумблер). */
function commit() {
    const manager = pm();
    if (!manager) return;
    try { manager.render(false); } catch (e) { console.warn('[SexWorld Suite] render', e); }
    try { manager.saveServiceSettings(); } catch (e) { console.warn('[SexWorld Suite] save', e); }
    emitChange();
}

export function setEnabled(id, value) {
    let changed = setEnabledRaw(id, value);
    // включаем модуль — выключаем несовместимые с ним (например, slow burn и смут-режим)
    if (value) for (const other of conflictsOf(id)) changed = setEnabledRaw(other, false) || changed;
    if (changed) commit();
    return changed;
}

/** Какие из несовместимых с id модулей сейчас включены (их выключит setEnabled(id, true)). */
export function activeConflicts(id) {
    return conflictsOf(id).filter(other => exists(other) && isEnabled(other));
}

/** Включает в группе ровно один вариант (или ни одного, если id = null). */
export function selectInGroup(groupId, id, { syncLanguage = false } = {}) {
    const group = ALL_GROUPS.find(g => g.group === groupId);
    if (!group) return;
    let changed = false;
    for (const opt of group.options) {
        changed = setEnabledRaw(opt.id, opt.id === id) || changed;
    }
    if (groupId === 'language' && syncLanguage && id) {
        changed = syncLinkedGroups(MODULE_BY_ID[id]?.lang) || changed;
    }
    if (changed) commit();
}

/** Переключает языковые модули (мат, речь, клише) на язык ответа. */
function syncLinkedGroups(lang) {
    if (!lang) return false;
    let changed = false;
    for (const group of ALL_GROUPS.filter(g => g.langLinked)) {
        const active = group.options.find(o => isEnabled(o.id));
        if (!active || active.lang === lang) continue; // группа выключена — не трогаем
        const target = group.options.find(o => o.lang === lang);
        if (!target || !exists(target.id)) continue;
        for (const opt of group.options) changed = setEnabledRaw(opt.id, opt.id === target.id) || changed;
    }
    return changed;
}

/** Текущий выбор в группе: id включённого варианта, null или 'multi'. */
export function groupSelection(group) {
    const active = group.options.filter(o => isEnabled(o.id));
    if (active.length === 0) return null;
    if (active.length > 1) return 'multi';
    return active[0].id;
}

/** Применяет набор {id: bool}. Возвращает число изменённых промптов. */
export function applyState(state) {
    let count = 0;
    for (const [id, value] of Object.entries(state || {})) {
        if (setEnabledRaw(id, !!value)) count++;
    }
    if (count) commit();
    return count;
}

/** Снимок состояния всех модулей каталога. */
export function snapshotState() {
    const state = {};
    for (const id of Object.keys(MODULE_BY_ID)) {
        if (exists(id)) state[id] = isEnabled(id);
    }
    return state;
}

/** Совпадает ли текущее состояние с профилем. */
export function matchesState(state) {
    return Object.entries(state || {}).every(([id, value]) => !exists(id) || isEnabled(id) === !!value);
}

/** Опознаёт пресет SexWorld по характерным промптам. */
export function detectPreset() {
    const found = SIGNATURE_IDS.filter(exists).length;
    return { isSexWorld: found >= 2, found, total: SIGNATURE_IDS.length };
}

/** Порядок промптов для вкладки «Все промпты». */
export function getOrderList() {
    return getOrder().map((entry, index) => {
        const prompt = getPrompt(entry.identifier);
        return {
            index,
            id: entry.identifier,
            enabled: !!entry.enabled,
            prompt,
            name: prompt?.name || entry.identifier,
            marker: !!prompt?.marker,
            content: prompt?.content || '',
            known: !!MODULE_BY_ID[entry.identifier],
            group: groupOf(entry.identifier),
        };
    });
}

export function canToggle(id) {
    const prompt = getPrompt(id);
    if (!prompt) return false;
    try { return pm().isPromptToggleAllowed(prompt); } catch { return true; }
}

/** Меняет текст промпта. */
export function setContent(id, content) {
    const prompt = getPrompt(id);
    if (!prompt) return false;
    prompt.content = content;
    try {
        const counts = pm().tokenHandler?.getCounts?.();
        if (counts) counts[id] = null;
    } catch { /* ignore */ }
    commit();
    return true;
}

/** Открывает штатный редактор промпта Prompt Manager. */
export function openNativeEditor(id) {
    const manager = pm();
    const prompt = getPrompt(id);
    if (!manager || !prompt) return false;
    try {
        manager.clearEditForm?.();
        manager.loadPromptIntoEditForm(prompt);
        manager.showPopup();
        return true;
    } catch (e) {
        console.warn('[SexWorld Suite] editor', e);
        return false;
    }
}

/** Сохраняет изменения в файл пресета (кнопка «Обновить пресет»). */
export function savePresetFile() {
    const button = document.getElementById('update_oai_preset');
    if (!button) {
        toastr.warning('Не нашёл кнопку обновления пресета. Сохраните пресет вручную.');
        return;
    }
    button.click();
}
