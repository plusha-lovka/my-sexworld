// Настройки расширения в extension_settings.

import { extension_settings, getContext, saveSettingsDebounced } from './st.js';

export const SETTINGS_KEY = 'sexworld_suite';

const DEFAULTS = Object.freeze({
    showLauncher: true,
    syncLanguage: true,
    autoApplyCharProfile: true,
    theme: 'ink', // 'paper' | 'ink'
    lastTab: 'home',
    launcherPos: null,
    customProfiles: [],
    charProfiles: {},
});

export function getSettings() {
    if (!extension_settings[SETTINGS_KEY] || typeof extension_settings[SETTINGS_KEY] !== 'object') {
        extension_settings[SETTINGS_KEY] = {};
    }
    const s = extension_settings[SETTINGS_KEY];
    for (const [key, value] of Object.entries(DEFAULTS)) {
        if (s[key] === undefined) s[key] = structuredClone(value);
    }
    if (s.theme !== 'paper' && s.theme !== 'ink') s.theme = 'ink'; // бывший режим «авто»
    if (!Array.isArray(s.customProfiles)) s.customProfiles = [];
    if (!s.charProfiles || typeof s.charProfiles !== 'object') s.charProfiles = {};
    return s;
}

export function saveSettings() {
    saveSettingsDebounced();
}

/** Текущий персонаж (не группа) или null. */
export function getCurrentCharacter() {
    try {
        const ctx = getContext();
        if (ctx.groupId) return null;
        const ch = ctx.characters?.[ctx.characterId];
        return ch?.avatar ? ch : null;
    } catch {
        return null;
    }
}
