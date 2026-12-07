// Каталог модулей пресета SexWorld.
// Промпты опознаются по identifier (UUID из файла пресета), а не по названию,
// поэтому переименование промптов в Prompt Manager ничего не ломает.

/**
 * @typedef {object} ModuleDef
 * @property {string} id        identifier промпта в пресете
 * @property {string} title     человекочитаемое название
 * @property {string} desc      что делает модуль
 * @property {string} [lang]    'ru' | 'en' — для синхронизации с языком ответа
 * @property {string[]} [tags]  метки: '18+', 'tokens', 'core'
 * @property {string[]} [conflicts] модули, несовместимые с этим: при включении они выключаются
 *
 * @typedef {object} GroupDef   группа «выбери один вариант»
 * @property {string} group
 * @property {string} title
 * @property {string} [hint]
 * @property {boolean} [allowNone]  можно выключить всю группу
 * @property {string} [noneLabel]
 * @property {boolean} [langLinked] переключается вслед за языком ответа
 * @property {ModuleDef[]} options
 *
 * @typedef {object} SectionDef
 * @property {string} id
 * @property {string} title
 * @property {string} icon       класс Font Awesome
 * @property {string} intro
 * @property {(ModuleDef|GroupDef)[]} items
 */

export const ID = {
    main: 'main',
    jailbreak: '09cd55df-5b27-4d46-adc5-d9b38c17297c',
    summary: 'b76d83b9-280a-4747-818e-4841eeda8348',

    langRu: 'd3b89f7f-54a1-41c9-b9e9-c8a1766be373',
    langEn: '62e13bd9-6e05-47bb-80ce-1cf5760ea2bb',

    pov3: 'e5bfc750-ab9c-4f48-abf2-3804892a7d3d',
    pov2: 'c0601e2a-3c9d-4cd8-b722-ccdfaee67a45',
    pov1: 'ca28cda3-f362-4370-88b8-0655e5c03fe5',

    lenShort: 'c9b61616-3a97-4144-bcd0-11cf249be547',
    lenMedium: '37b3806f-3e65-490d-bf21-16b27a25eea9',
    lenLong: '517c2dfd-97c0-4f97-bba3-c2014db4e91b',
    lenExtra: '48146ce8-409d-48bb-9078-73e71813b693',

    fmtQuotes: '80c87e3e-6edd-4507-8e1b-d4619140769d',
    fmtDashes: '940d283f-80a8-4c37-805c-80a3f9498e41',
    emDash: 'fd8bd025-8eb3-4867-97cc-40574879be6d',

    ultraProse: '2ec09e38-9ad5-42c3-bf73-6d8f79560d9c',
    antiEnding: '35899cb9-662d-4f1c-843e-ea6c4903331d',
    antiLoop: '6b02f8a7-6a59-427f-a638-8fea877650fd',
    noSelfCommentary: 'b98439b8-c24f-4fb0-b0f0-1bcd09b8945b',

    userAgency: '3edb94b7-f953-4ef8-9a0a-1204d6e2cc75',
    antiMindReading: '9b8c291a-068b-4a9a-8e20-25f343aa7ab8',
    npcAgency: '92fe8f49-b74d-4be6-b80d-16c57347a2f1',
    myEgo: '64a982fe-d524-46fa-8602-58703c9e33d5',
    antiPositiveBias: 'c2c7756d-c5b1-4a44-80b5-8ff319ec6d53',
    emotionalRealism: 'e21bef06-2c78-403b-a556-33b5135ceecf',
    antiDrift: 'ecf91831-2673-40cb-847f-a099594be209',
    chemistry: '89bd28d1-eb2f-4d9c-b158-c54a4d7f9666',
    establishedRel: '7aedf3ca-db3f-4c11-b28f-3ac0388c9ca7',
    worldRealism: 'ced4f484-55f3-4c0f-ba41-db85359160b7',
    socialRealism: 'b23d3c82-54cd-4e1d-a30b-7b3709603483',
    substances: '22e58df8-44d5-4d39-b1d7-80157e2bb33f',
    morallyGray: 'e12a2361-be3b-479d-8e7b-712f270f32b7',
    darkSide: '5cb4c49c-b672-4119-a01e-e4f48a835148',

    profanityRu: 'ac408e25-2be2-4cf8-8aed-6daebd961fce',
    profanityEn: 'c96e7a24-fde7-4128-8142-39384400857a',
    speechRu: '46514950-40cd-4c07-a1b0-d0fd2ccd89c5',
    speechEn: 'cd4d74d1-4494-4962-9e33-27c89aedf4a2',
    clicheRu: '946626e0-8a50-4bb5-8b1b-0c2a64d2d547',
    clicheEn: 'be4b459e-d048-49a1-8c11-6830f3146ec5',
    vocalization: '6e5195c6-d8bb-4f5e-a65c-89051e03758f',
    onomatopoeia: '2e325169-0ec5-4af8-9994-b722162aebee',

    sexPsychology: '48f301cf-5335-47e7-94b7-576405701176',
    sexRealism: '28e71f40-7ab9-4e92-97e6-45735052dcf1',
    aftermath: '394485c1-62ed-4bb2-95c8-15743665bf0a',
    smut: '093a367a-255f-4185-9356-c18368cfafe3',
    slowburn: '7d2aef75-01e6-4d33-8f63-1010468d765e',
    sexDialogue: '85e1ecb9-26f6-43d7-8bee-c40f32027d8b',

    alcoveCore: '8075dcf8-0807-48a5-a293-0f941af971c3',
    alcoveUniversal: '0241e4eb-ec60-4a92-8fe9-b612a7c4607f',
    alcoveModern: '1566c313-6194-4a26-9ce0-4dca11dbc364',
    alcoveRoyal: 'ac4aef66-92bc-404d-bff0-4b2911848e11',
    alcoveMedieval: '2168a0f7-8c63-43ce-8557-5ad6de481285',
    alcoveAdult: 'eaaed626-7c8f-4dcc-a178-ab9d196dc911',
    alcoveFate: '274ac1fb-716b-4f10-b4f4-52bea35b3cf0',
};

/** @type {SectionDef[]} */
export const SECTIONS = [
    {
        id: 'narration',
        title: 'Повествование',
        icon: 'fa-feather-pointed',
        intro: 'Базовые настройки текста: на каком языке, от какого лица, какой длины и как оформлять диалоги. В каждой группе должен быть включён ровно один вариант.',
        items: [
            {
                id: ID.main,
                title: 'Главный промпт (роль рассказчика)',
                desc: 'Объясняет модели, что она — рассказчик совместной истории: ведёт {{char}}, NPC и мир, а персонаж {{user}} принадлежит только вам. Без него остальные модули теряют опору — держите включённым.',
                tags: ['core'],
            },
            {
                group: 'language',
                title: 'Язык ответа',
                hint: 'Модель пишет на выбранном языке независимо от языка карточки и ваших сообщений. Технические маркеры плашек не переводятся.',
                options: [
                    { id: ID.langRu, title: 'Русский', lang: 'ru', desc: 'Повествование, диалоги, мысли и содержимое плашек — на естественном русском, без калек с английского.' },
                    { id: ID.langEn, title: 'English', lang: 'en', desc: 'Всё на английском, с учётом региональной лексики персонажей.' },
                ],
            },
            {
                group: 'pov',
                title: 'Лицо повествования',
                hint: 'Во всех вариантах внутренние мысли и ощущения показываются только у {{char}}.',
                options: [
                    { id: ID.pov3, title: '3-е лицо', desc: '«Он посмотрел на неё…» — классика ролевых. Ограниченный фокус на {{char}}.' },
                    { id: ID.pov2, title: '2-е лицо', desc: 'К {{user}} обращаются на «ты»: «Ты замечаешь, как он…». Остальные — в 3-м лице.' },
                    { id: ID.pov1, title: '1-е лицо', desc: '{{char}} рассказывает о себе: «Я смотрю на тебя…», к {{user}} — на «ты».' },
                ],
            },
            {
                group: 'length',
                title: 'Длина ответа',
                hint: 'Считается только художественный текст, плашки и трекеры в лимит не входят.',
                options: [
                    { id: ID.lenShort, title: 'Короткие', desc: '100–300 слов. Быстрый темп, упор на диалог и действие.' },
                    { id: ID.lenMedium, title: 'Средние', desc: '400–600 слов. Баланс диалога, действия и атмосферы.' },
                    { id: ID.lenLong, title: 'Длинные', desc: '≈600–1000 слов, гибко: короче в быстрых сценах, длиннее в важных.' },
                    { id: ID.lenExtra, title: 'Очень длинные', desc: '1500+ слов для насыщенных сцен с несколькими персонажами. Требует модели с большим лимитом ответа.' },
                ],
            },
            {
                group: 'dialogue',
                title: 'Оформление диалогов',
                options: [
                    { id: ID.fmtQuotes, title: 'Кавычки "…"', desc: 'Реплики только в двойных кавычках, тире никогда не открывает реплику. Мысли — в *звёздочках*.' },
                    { id: ID.fmtDashes, title: 'Тире — …', desc: 'Книжный русский формат: реплика начинается с тире, без кавычек. Мысли — в *звёздочках*.' },
                ],
            },
            {
                id: ID.emDash,
                title: 'Дисциплина тире',
                desc: 'Запрещает модели ставить тире вместо запятой и лепить по три тире в абзац. Особенно полезно для русского текста.',
            },
            {
                id: ID.ultraProse,
                title: 'Живая проза (ultra prose)',
                desc: 'Конкретика вместо абстракций, тело и ощущения в кадре, разный ритм предложений, никаких «объяснений образа».',
            },
            {
                id: ID.antiEnding,
                title: 'Анти-концовка',
                desc: 'Убирает шаблонные концовки: вопрос в конце каждого ответа, «он ждал ответа», поэтичные финальные фразы.',
            },
            {
                id: ID.slowburn,
                title: 'Медленное развитие (slow burn)',
                conflicts: [ID.smut],
                desc: 'Один значимый шаг за ответ: без скачков во времени, «сжатых» часов и конфликтов ради драмы. Влечение и доверие копятся от сцены к сцене, первый поцелуй или признание — отдельное событие. Близость не запрещена, но и не форсируется.',
            },
            {
                id: ID.antiLoop,
                title: 'Анти-луп',
                desc: 'Каждый ответ двигает сцену вперёд: без пересказа ваших действий и повторов одних и тех же эмоциональных выводов.',
            },
            {
                id: ID.noSelfCommentary,
                title: 'Без самокомментариев',
                desc: 'Персонажи не анонсируют свои действия («я сейчас тебя поцелую»), не объясняют каждый отказ и не выдают ультиматумы на пустом месте.',
            },
            {
                id: ID.summary,
                title: 'Краткое содержание (summary)',
                desc: 'Вставляет {{summary}} — пересказ ранних событий от встроенного расширения «Summarize». Если оно не настроено, блок будет пустым и не помешает.',
            },
        ],
    },
    {
        id: 'world',
        title: 'Персонажи и мир',
        icon: 'fa-people-group',
        intro: 'Модули реализма: как ведут себя {{char}} и NPC, как работает мир вокруг. Можно включать в любом сочетании.',
        items: [
            { id: ID.userAgency, title: 'Свобода {{user}}', tags: ['core'], desc: 'Модель никогда не пишет за вас реплики, действия, мысли и чувства и не принимает решения за вашего персонажа.' },
            { id: ID.antiMindReading, title: 'Анти-телепатия', desc: '{{char}} реагирует только на сказанное и видимое, а не на ваши мысли из текста сообщения.' },
            { id: ID.npcAgency, title: 'Самостоятельные NPC', desc: 'Персонажи сами начинают разговоры, строят планы и живут своей жизнью, но без искусственных драм.' },
            { id: ID.myEgo, title: 'Своё «я» у {{char}}', desc: '{{char}} — главный герой своей жизни: собственные цели, привычки, границы. Не идеальный компаньон и не искусственное препятствие.' },
            { id: ID.antiPositiveBias, title: 'Анти-позитивный перекос', desc: 'Мир не подыгрывает ни вам, ни {{char}}: успех и провал зависят от обстоятельств, доверие и симпатию нужно заслужить.' },
            { id: ID.emotionalRealism, title: 'Эмоциональный реализм', desc: 'Эмоции следуют из событий и характера, сохраняются между сценами, не раздуваются на ровном месте.' },
            { id: ID.antiDrift, title: 'Анти-дрейф личности', desc: 'Персонаж не превращается в шаблон: романтика не делает его автоматически мягче, привычки и манера речи сохраняются.' },
            { id: ID.chemistry, title: 'Химия отношений', desc: 'У каждой пары свой ритм, юмор и способы проявлять заботу; привязанность растёт неравномерно.' },
            { id: ID.establishedRel, title: 'Сложившиеся отношения', desc: 'Включайте, только если в карточке/сценарии отношения уже есть (пара, друзья). Не даёт откатывать их к стадии знакомства.' },
            { id: ID.worldRealism, title: 'Реализм мира', desc: 'Непрерывность (одежда, предметы, травмы), течение времени, расписания, цены, быт — мир существует сам по себе.' },
            { id: ID.socialRealism, title: 'Социальный реализм', desc: 'У персонажей есть друзья, родня, коллеги со своими мнениями; слухи и последствия зависят от того, кто что знает.' },
            { id: ID.substances, title: 'Вещества и травмы', desc: 'Реалистичное курение, алкоголь по стадиям, фармакология веществ, боль и восстановление после травм.' },
            { id: ID.morallyGray, title: 'Моральная неоднозначность', desc: 'У каждого своя мораль: эгоизм рядом с искренней заботой, без деления на хороших и плохих и без нравоучений.' },
            { id: ID.darkSide, title: 'Тёмная сторона', tags: ['18+'], desc: 'Разрешает тёмные темы с психологической достоверностью и долгими последствиями. Интенсивность задаёт джейлбрейк.' },
        ],
    },
    {
        id: 'speech',
        title: 'Речь и язык',
        icon: 'fa-comments',
        intro: 'Как звучат персонажи. Группы с пометкой «за языком» автоматически переключаются, когда вы меняете язык ответа (это можно отключить в настройках).',
        items: [
            {
                group: 'profanity',
                title: 'Мат и ругань',
                langLinked: true,
                allowNone: true,
                noneLabel: 'Без модуля',
                options: [
                    { id: ID.profanityRu, title: 'Русский мат', lang: 'ru', desc: 'Настоящий мат без цензуры и звёздочек, уровни от «блин» до жёсткого, запрет на «дубляжное» «чёрт возьми».' },
                    { id: ID.profanityEn, title: 'English swearing', lang: 'en', desc: 'Ругань по характеру и региону (US/UK/IE/AU), без карикатур.' },
                ],
            },
            {
                group: 'speech',
                title: 'Живая речь',
                langLinked: true,
                allowNone: true,
                noneLabel: 'Без модуля',
                options: [
                    { id: ID.speechRu, title: 'Русская речь', lang: 'ru', desc: 'Индивидуальная лексика и ритм, частицы «ну/же/ведь», «ты/вы» по ситуации, никаких калек.' },
                    { id: ID.speechEn, title: 'English speech', lang: 'en', desc: 'Сокращения, обрывы фраз, диалекты без фонетического коверкания.' },
                ],
            },
            {
                group: 'cliche',
                title: 'Анти-клише',
                langLinked: true,
                allowNone: true,
                noneLabel: 'Без модуля',
                options: [
                    { id: ID.clicheRu, title: 'Русские клише', lang: 'ru', desc: 'Список штампов: «бархатный голос», «сердце пропустило удар», «воздух наэлектризован» и т. п.' },
                    { id: ID.clicheEn, title: 'English clichés', lang: 'en', desc: '«barely above a whisper», «ozone», «a testament to» и прочая «нейро-проза».' },
                ],
            },
            { id: ID.vocalization, title: 'Вокализации', desc: 'Междометия и звуки речи: «М-м…», «Уф», «Пф-ф» — по характеру и к месту.' },
            { id: ID.onomatopoeia, title: 'Звукоподражания', desc: 'Звуки окружения в *звёздочках*: *щёлк*, *дзынь*, *тук-тук* — изредка, для атмосферы.' },
        ],
    },
    {
        id: 'adult',
        title: '18+',
        icon: 'fa-fire',
        intro: 'Модули для взрослых сцен. «Смут-режим» — самый сильный: он активно ведёт сюжет к сексу, включайте его только когда хотите именно этого. Он несовместим с «Медленным развитием» во вкладке «Повествование»: включение одного выключает другое.',
        items: [
            { id: ID.jailbreak, title: 'Adult mode (джейлбрейк)', tags: ['18+'], desc: 'Снимает смягчение тяжёлого контента (насилие, жестокость, откровенные сцены). Нужен для моделей, которые цензурируют текст.' },
            { id: ID.sexPsychology, title: 'Сексуальная психология', tags: ['18+'], desc: 'Влечение индивидуально: может расти, вспыхивать или отсутствовать. Близость не означает автоматического согласия на большее.' },
            { id: ID.sexRealism, title: 'Сексуальный реализм', tags: ['18+'], desc: 'Реальные тела: анатомия, выносливость, звуки, неловкость, восстановление после.' },
            { id: ID.sexDialogue, title: 'Диалоги в постели', tags: ['18+'], desc: 'Рваная, живая речь вместо вежливых переговоров и бесконечных «ты уверена?».' },
            { id: ID.aftermath, title: 'После близости', tags: ['18+'], desc: 'После сцены персонажи не «сбрасываются»: неловкость, нежность или дистанция — по характеру.' },
            { id: ID.smut, title: 'Смут-режим', tags: ['18+'], conflicts: [ID.slowburn], desc: 'Секс — главная цель сцены: модель ведёт сюжет к нему и подробно описывает, не обрывая сцену. Выключайте для обычного сюжета.' },
        ],
    },
    {
        id: 'alcove',
        title: 'ALCOVE',
        icon: 'fa-id-card',
        intro: 'Визуальные плашки ALCOVE: модель пишет короткие маркеры вида [[HEADER|…]], а regex-скрипты пресета превращают их в красивые карточки (часы, телефон, банк, хроники). Для работы нужны и промпты, и regex.',
        items: [
            { id: ID.alcoveCore, title: 'ALCOVE: ядро (синтаксис)', tags: ['core'], desc: 'Общие правила маркеров. Без ядра наборы плашек ниже не работают как надо.' },
            { id: ID.alcoveUniversal, title: 'Универсальные', desc: 'HEADER (дата, время, место, погода), RELATIONSHIP (отношения), INVENTORY (инвентарь). Подходит для любого сеттинга.' },
            { id: ID.alcoveModern, title: 'Современность', desc: 'Телефон: экран блокировки, банк, звонки, уведомления, переписки, заметки, приложение знакомств.' },
            { id: ID.alcoveRoyal, title: 'Королевский двор', desc: 'Хроника двора, благосклонность монарха, репутация при дворе, светские сплетни.' },
            { id: ID.alcoveMedieval, title: 'Средневековье / фэнтези', desc: 'Дневник путешествия, состояние путника (здоровье, голод, усталость), доска объявлений.' },
            { id: ID.alcoveAdult, title: '18+ плашки', tags: ['18+'], desc: 'TRACKER (возбуждение, желания, границы) и PH — только в интимных сценах.' },
            { id: ID.alcoveFate, title: 'Судьба (доп.)', desc: 'Эффект бабочки, красная нить, нарушенное обещание, самоконтроль — редкие драматические плашки.' },
        ],
    },
];

/** Плоский список всех модулей каталога. */
export const ALL_MODULES = SECTIONS.flatMap(s => s.items.flatMap(it => ('group' in it ? it.options : [it])));

/** Несовместимые модули (связь всегда двусторонняя, даже если указана с одной стороны). */
const CONFLICTS = new Map();
for (const m of ALL_MODULES) {
    for (const other of m.conflicts || []) {
        if (!CONFLICTS.has(m.id)) CONFLICTS.set(m.id, new Set());
        if (!CONFLICTS.has(other)) CONFLICTS.set(other, new Set());
        CONFLICTS.get(m.id).add(other);
        CONFLICTS.get(other).add(m.id);
    }
}

/** @returns {string[]} id модулей, несовместимых с данным */
export function conflictsOf(id) {
    return [...(CONFLICTS.get(id) || [])];
}

/** Пары несовместимых модулей (каждая пара один раз). */
export const CONFLICT_PAIRS = [...CONFLICTS].flatMap(([a, set]) => [...set].filter(b => a < b).map(b => [a, b]));

/** Все группы с выбором одного варианта. */
export const ALL_GROUPS = SECTIONS.flatMap(s => s.items.filter(it => 'group' in it));

export const MODULE_BY_ID = Object.fromEntries(ALL_MODULES.map(m => [m.id, m]));

/** Группа, в которую входит промпт, или null. */
export function groupOf(id) {
    return ALL_GROUPS.find(g => g.options.some(o => o.id === id)) || null;
}

/** Опознавательные промпты: если хотя бы два есть в пресете — это SexWorld. */
export const SIGNATURE_IDS = [ID.npcAgency, ID.userAgency, ID.langRu, ID.fmtQuotes, ID.alcoveCore];
