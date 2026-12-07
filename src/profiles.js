// Готовые профили (аналог «loadouts» в Megumin Suite).
// Профиль «Как у автора» задаёт все модули сразу, остальные меняют только
// перечисленные модули и не трогают всё прочее.

import { ID } from './catalog.js';

const on = ids => Object.fromEntries(ids.map(id => [id, true]));
const off = ids => Object.fromEntries(ids.map(id => [id, false]));

const ADULT = [ID.sexPsychology, ID.sexRealism, ID.sexDialogue, ID.aftermath];

/**
 * @typedef {object} Profile
 * @property {string} id
 * @property {string} name
 * @property {string} icon
 * @property {string} desc
 * @property {boolean} [full]  задаёт все модули (иначе — только перечисленные)
 * @property {Record<string, boolean>} state
 */

/** @type {Profile[]} */
export const BUILTIN_PROFILES = [
    {
        id: 'author',
        name: 'Как у автора',
        icon: 'fa-star',
        full: true,
        desc: 'Настройка, с которой пресет поставляется: русский язык, 3-е лицо, длинные ответы, кавычки, весь реализм, 18+ модули и джейлбрейк, медленное развитие вместо смут-режима, ALCOVE выключен.',
        state: {
            [ID.main]: true,
            [ID.jailbreak]: true,
            [ID.summary]: true,
            [ID.langRu]: true, [ID.langEn]: false,
            [ID.pov3]: true, [ID.pov2]: false, [ID.pov1]: false,
            [ID.lenShort]: false, [ID.lenMedium]: false, [ID.lenLong]: true, [ID.lenExtra]: false,
            [ID.fmtQuotes]: true, [ID.fmtDashes]: false, [ID.emDash]: true,
            [ID.ultraProse]: true, [ID.antiEnding]: true, [ID.antiLoop]: true, [ID.noSelfCommentary]: true,
            // в файле 1.0.21 включены и slow burn, и смут-режим, но они несовместимы — оставляем slow burn
            [ID.slowburn]: true,
            [ID.userAgency]: true, [ID.antiMindReading]: true, [ID.npcAgency]: true, [ID.myEgo]: true,
            [ID.antiPositiveBias]: true, [ID.emotionalRealism]: true, [ID.antiDrift]: true, [ID.chemistry]: true,
            [ID.establishedRel]: false, [ID.worldRealism]: true, [ID.socialRealism]: true, [ID.substances]: true,
            [ID.morallyGray]: true, [ID.darkSide]: true,
            [ID.profanityRu]: true, [ID.profanityEn]: false,
            [ID.speechRu]: true, [ID.speechEn]: false,
            [ID.clicheRu]: true, [ID.clicheEn]: false,
            [ID.vocalization]: true, [ID.onomatopoeia]: true,
            [ID.sexPsychology]: true, [ID.sexRealism]: true, [ID.aftermath]: true, [ID.smut]: false, [ID.sexDialogue]: true,
            [ID.alcoveCore]: false, [ID.alcoveUniversal]: false, [ID.alcoveModern]: false, [ID.alcoveRoyal]: false,
            [ID.alcoveMedieval]: false, [ID.alcoveAdult]: false, [ID.alcoveFate]: false,
        },
    },
    {
        id: 'story',
        name: 'Сюжет без 18+',
        icon: 'fa-book-open',
        desc: 'Обычная ролевая: выключает смут-режим, 18+ модули, джейлбрейк и 18+ плашки. Реализм персонажей и мира остаётся.',
        state: { ...off([...ADULT, ID.smut, ID.jailbreak, ID.alcoveAdult]) },
    },
    {
        id: 'slowburn',
        name: 'Медленная романтика',
        icon: 'fa-heart',
        desc: 'Отношения развиваются постепенно: медленное развитие, химия и эмоции включены, смут-режим выключен (близость возможна, но сюжет к ней не тянет).',
        state: { ...on([ID.slowburn, ID.chemistry, ID.emotionalRealism, ID.antiPositiveBias, ID.myEgo, ...ADULT]), ...off([ID.smut]) },
    },
    {
        id: 'explicit',
        name: 'Откровенный 18+',
        icon: 'fa-fire',
        desc: 'Все 18+ модули, смут-режим и джейлбрейк; медленное развитие выключается. Для сцен, где близость — главное.',
        state: { ...on([...ADULT, ID.smut, ID.jailbreak]), ...off([ID.slowburn]) },
    },
    {
        id: 'dark',
        name: 'Тёмная история',
        icon: 'fa-skull',
        desc: 'Тёмная сторона, моральная неоднозначность, вещества и травмы, без позитивного перекоса. Джейлбрейк включён, смут-режим выключен.',
        state: { ...on([ID.darkSide, ID.morallyGray, ID.substances, ID.antiPositiveBias, ID.jailbreak, ID.worldRealism]), ...off([ID.smut]) },
    },
    {
        id: 'lite',
        name: 'Экономия токенов',
        icon: 'fa-feather',
        desc: 'Отключает самые «тяжёлые» и второстепенные модули и ставит средние ответы. Для слабых или дорогих моделей.',
        state: {
            ...off([ID.substances, ID.socialRealism, ID.noSelfCommentary, ID.emDash, ID.onomatopoeia, ID.vocalization, ID.morallyGray, ID.clicheRu, ID.clicheEn]),
            [ID.lenShort]: false, [ID.lenMedium]: true, [ID.lenLong]: false, [ID.lenExtra]: false,
        },
    },
    {
        id: 'english',
        name: 'English RP',
        icon: 'fa-language',
        desc: 'Ответы на английском, английские модули мата, речи и клише, диалоги в кавычках.',
        state: {
            [ID.langRu]: false, [ID.langEn]: true,
            [ID.profanityRu]: false, [ID.profanityEn]: true,
            [ID.speechRu]: false, [ID.speechEn]: true,
            [ID.clicheRu]: false, [ID.clicheEn]: true,
            [ID.fmtQuotes]: true, [ID.fmtDashes]: false,
        },
    },
];

/** Быстрые наборы ALCOVE. */
export const ALCOVE_SETUPS = [
    {
        id: 'off', name: 'Выключить', icon: 'fa-power-off',
        state: off([ID.alcoveCore, ID.alcoveUniversal, ID.alcoveModern, ID.alcoveRoyal, ID.alcoveMedieval, ID.alcoveAdult, ID.alcoveFate]),
    },
    {
        id: 'modern', name: 'Современность', icon: 'fa-mobile-screen',
        state: { ...on([ID.alcoveCore, ID.alcoveUniversal, ID.alcoveModern, ID.alcoveFate]), ...off([ID.alcoveRoyal, ID.alcoveMedieval]) },
    },
    {
        id: 'royal', name: 'Королевский двор', icon: 'fa-crown',
        state: { ...on([ID.alcoveCore, ID.alcoveUniversal, ID.alcoveRoyal, ID.alcoveFate]), ...off([ID.alcoveModern, ID.alcoveMedieval]) },
    },
    {
        id: 'medieval', name: 'Средневековье', icon: 'fa-chess-rook',
        state: { ...on([ID.alcoveCore, ID.alcoveUniversal, ID.alcoveMedieval, ID.alcoveFate]), ...off([ID.alcoveModern, ID.alcoveRoyal]) },
    },
];
