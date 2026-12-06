// Подсчёт токенов промптов с кэшем. Использует токенайзер текущей модели,
// а если он недоступен — грубую оценку по длине текста.

import { getContext } from './st.js';

const cache = new Map();

function hash(text) {
    let h = 0;
    for (let i = 0; i < text.length; i++) h = (h * 31 + text.charCodeAt(i)) | 0;
    return `${text.length}:${h}`;
}

export function estimate(text) {
    return Math.ceil(String(text || '').length / 3.6);
}

/** @returns {number|null} значение из кэша, если уже посчитано */
export function cachedTokens(text) {
    return cache.get(hash(String(text || ''))) ?? null;
}

/** @returns {Promise<number>} */
export async function countTokens(text) {
    text = String(text || '');
    if (!text.trim()) return 0;
    const key = hash(text);
    if (cache.has(key)) return cache.get(key);
    let value;
    try {
        const ctx = getContext();
        const fn = ctx.getTokenCountAsync;
        value = typeof fn === 'function' ? await fn(text) : estimate(text);
    } catch {
        value = estimate(text);
    }
    cache.set(key, value);
    return value;
}
