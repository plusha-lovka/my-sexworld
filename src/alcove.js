// Справочник плашек ALCOVE и живой предпросмотр через regex-скрипты пресета.

import { ID } from './catalog.js';
import { loadRegexEngine } from './st.js';

/**
 * @typedef {object} Plaque
 * @property {string} name     имя маркера
 * @property {string} pack     id промпта-набора
 * @property {string} title
 * @property {string} when     когда модель её выводит
 * @property {string} syntax
 * @property {string} example
 */

/** @type {Plaque[]} */
export const PLAQUES = [
    // Универсальные
    {
        name: 'HEADER', pack: ID.alcoveUniversal, title: 'Шапка сцены',
        when: 'В начале каждого ответа: дата, часы со стрелками, место, анимированная погода, одежда и мысль.',
        syntax: '[[HEADER|дата|ЧЧ:ММ|место|погода|одежда|мысль]]',
        example: '[[HEADER|Пятница, 14 октября|21:47|Бар «Полночь», Старый город|rain, +9°|чёрная рубашка, ворот расстёгнут|Опять опаздывает. И опять я жду.]]',
    },
    {
        name: 'RELATIONSHIP', pack: ID.alcoveUniversal, title: 'Отношения',
        when: 'Когда отношение персонажа к вам заметно меняется, и не реже раза в 5 ответов. Привязанность, доверие, влечение 0–100.',
        syntax: '[[RELATIONSHIP|персонаж|к кому|статус|привязанность|доверие|влечение|мысль]]',
        example: '[[RELATIONSHIP|Кай|Ника|напряжённое перемирие|64|38|81|Она опять смотрит так, будто знает обо мне больше, чем я сам.]]',
    },
    {
        name: 'INVENTORY', pack: ID.alcoveUniversal, title: 'Инвентарь',
        when: 'Когда важно, что у персонажа с собой.',
        syntax: '[[INVENTORY|владелец|деньги]] [[item|предмет|деталь]] … [[/INVENTORY]]',
        example: '[[INVENTORY|Кай|2340 ₽ и мелочь]]\n[[item|Зажигалка Zippo|потёртая, чужие инициалы]]\n[[item|Телефон|17% заряда]]\n[[item|Ключи от мотоцикла|в кармане куртки]]\n[[/INVENTORY]]',
    },
    // Современность
    {
        name: 'LOCK_SCREEN', pack: ID.alcoveModern, title: 'Экран блокировки',
        when: 'Когда персонаж берёт телефон или смотрит время.',
        syntax: '[[LOCK_SCREEN|дата|ЧЧ:ММ|погода|температура|город]]',
        example: '[[LOCK_SCREEN|Пятница, 14 октября|07:12|cloudy, мелкий дождь|+9°|Санкт-Петербург]]',
    },
    {
        name: 'BANK', pack: ID.alcoveModern, title: 'Банковская операция',
        when: 'При любом переводе, оплате или поступлении денег. Знак суммы обязателен.',
        syntax: '[[BANK|банк|баланс|±сумма|получатель/отправитель|комментарий|время]]',
        example: '[[BANK|Северная Столица|48 210 ₽|-3 400 ₽|Цветочная лавка «Флёр»|пионы, 15 штук|21:52]]',
    },
    {
        name: 'CALL', pack: ID.alcoveModern, title: 'Звонок',
        when: 'Входящий, исходящий, пропущенный или видеозвонок.',
        syntax: '[[CALL|имя|номер|тип|длительность/статус]]',
        example: '[[CALL|Ника|+7 921 ••• 44 18|incoming|вызов…]]',
    },
    {
        name: 'NOTIFICATIONS', pack: ID.alcoveModern, title: 'Уведомления',
        when: 'Когда на телефон приходят важные для сцены сообщения (1–5 штук).',
        syntax: '[[NOTIFICATIONS|чей телефон|время]] [[notif|приложение|от кого|текст|время]] … [[/NOTIFICATIONS]]',
        example: '[[NOTIFICATIONS|Кай|23:04]]\n[[notif|Сообщения|Ника|Ты где? Я уже у входа.|23:02]]\n[[notif|Банк|Оплата|Такси: 640 ₽|22:58]]\n[[/NOTIFICATIONS]]',
    },
    {
        name: 'CHAT_CHAR', pack: ID.alcoveModern, title: 'Переписка персонажа',
        when: 'Персонаж переписывается в мессенджере. out — его сообщения, in — собеседника.',
        syntax: '[[CHAT_CHAR|контакт|статус]] [[out|текст|время]] [[in|текст|время]] [[typing]] … [[/CHAT_CHAR]]',
        example: '[[CHAT_CHAR|Ника|в сети]]\n[[in|Ты сегодня тихий.|22:40]]\n[[out|Устал. Длинная неделя.|22:41]]\n[[in|Тогда приезжай. Сварю кофе.|22:43]]\n[[typing]]\n[[/CHAT_CHAR]]',
    },
    {
        name: 'CHAT_USER', pack: ID.alcoveModern, title: 'Переписка с вашего телефона',
        when: 'Переписка показана с телефона {{user}}. Модель не выдумывает ваши сообщения.',
        syntax: '[[CHAT_USER|контакт|статус]] [[out|…]] [[in|…]] … [[/CHAT_USER]]',
        example: '[[CHAT_USER|Кай|был(а) 2 мин назад]]\n[[out|Ты дома?|23:10]]\n[[in|Почти. Что-то случилось?|23:12]]\n[[/CHAT_USER]]',
    },
    {
        name: 'PHONE_NOTES', pack: ID.alcoveModern, title: 'Заметки',
        when: 'Персонаж что-то записывает для себя.',
        syntax: '[[PHONE_NOTES|заголовок|дата|текст]]',
        example: '[[PHONE_NOTES|не забыть|вчера, 02:14|купить кофе (её любимый, с корицей). не отвечать Марку. перестать думать о том, как она смеётся.]]',
    },
    {
        name: 'DATING_APP', pack: ID.alcoveModern, title: 'Приложение знакомств',
        when: 'Свайпы или мэтч. Статус: MATCH, LIKE, PASS, WAIT.',
        syntax: '[[DATING_APP|имя|возраст|о себе|интересы|симпатия|статус|новые лайки]]',
        example: '[[DATING_APP|Вероника|27|Архитектор. Люблю дождь, винил и людей, которые умеют молчать.|джаз, плёнка, ночные прогулки, книги|86|MATCH|12]]',
    },
    // Королевский двор
    {
        name: 'ROYAL_CHRONICLE', pack: ID.alcoveRoyal, title: 'Хроника двора',
        when: 'В начале ответа в королевском сеттинге — вместо или вместе с HEADER.',
        syntax: '[[ROYAL_CHRONICLE|дата|эпоха|правящий монарх|место]]',
        example: '[[ROYAL_CHRONICLE|Третий день Жатвенной луны, лето 1487-го|Эпоха Пепельной Короны|Её Величество Изольда II Вальмон|Малый тронный зал, Аркенхольм]]',
    },
    {
        name: 'MONARCH_FAVOR', pack: ID.alcoveRoyal, title: 'Благосклонность монарха',
        when: 'Когда персонаж общается с монархом или его дела доходят до трона.',
        syntax: '[[MONARCH_FAVOR|монарх|симпатия|доверие|недовольство|вердикт]]',
        example: '[[MONARCH_FAVOR|Изольда II|58|31|47|Дерзок. Полезен. Жив — пока.]]',
    },
    {
        name: 'COURT_REPUTATION', pack: ID.alcoveRoyal, title: 'Репутация при дворе',
        when: 'Интриги, бал, суд, скандал — когда дела становятся известны при дворе.',
        syntax: '[[COURT_REPUTATION|имя|статус|влияние|мнение|слух]]',
        example: '[[COURT_REPUTATION|Лорд Кассиан Рейвен|младший советник казначейства|62|34|Говорят, чужие долги он считает быстрее, чем молитвы.]]',
    },
    {
        name: 'SECULAR_GOSSIP', pack: ID.alcoveRoyal, title: 'Светские сплетни',
        when: 'Когда по двору расходится слух. Достоверность 0–100.',
        syntax: '[[SECULAR_GOSSIP|слух|источник|достоверность]]',
        example: '[[SECULAR_GOSSIP|Говорят, леди Мирей вернулась с охоты без перчатки — и без жениха.|Горничная графини Ольден|58]]',
    },
    // Средневековье
    {
        name: 'TRAVEL_JOURNAL', pack: ID.alcoveMedieval, title: 'Дневник путешествия',
        when: 'В начале ответа, когда начинается новый день пути или меняется место.',
        syntax: '[[TRAVEL_JOURNAL|день|место|погода|события]]',
        example: '[[TRAVEL_JOURNAL|День 14|Перевал Серых Сосен|fog, холодно|Конь Элрика охромел на броде. Нашли следы костра — свежие, не наши. Ночуем без огня.]]',
    },
    {
        name: 'TRAVELER_STATE', pack: ID.alcoveMedieval, title: 'Состояние путника',
        when: 'После боя, марша, голода или ночлега. Здоровье, голод, усталость 0–100.',
        syntax: '[[TRAVELER_STATE|здоровье|голод|усталость|раны]]',
        example: '[[TRAVELER_STATE|72|55|81|глубокая царапина на предплечье, ушибленное плечо]]',
    },
    {
        name: 'BULLETIN_BOARD', pack: ID.alcoveMedieval, title: 'Доска объявлений',
        when: 'Когда герои подходят к доске или ищут работу. 2–4 объявления: QUEST, WANTED, NOTICE.',
        syntax: '[[BULLETIN_BOARD|место]] [[notice|тип|заголовок|описание|награда]] … [[/BULLETIN_BOARD]]',
        example: '[[BULLETIN_BOARD|Таверна «Хромой гусь», Нижний Брод]]\n[[notice|QUEST|Волки у мельницы|Мельник просит отогнать стаю. Спросить у стойки.|12 серебра]]\n[[notice|WANTED|Рыжий Тобб|Конокрад и лжец. Шрам через левую бровь. Живым.|50 золотых]]\n[[/BULLETIN_BOARD]]',
    },
    // 18+
    {
        name: 'TRACKER', pack: ID.alcoveAdult, title: 'Трекер желания',
        when: 'Только в сценах, ведущих к близости, или во время неё.',
        syntax: '[[TRACKER|имя|возбуждение|текущее желание|нравится|границы|реакция тела]]',
        example: '[[TRACKER|Кай|63|чтобы она перестала держать дистанцию|медленный темп, шёпот, контроль, поцелуи в шею|грубость без согласия, спешка, свидетели|сбитое дыхание, румянец на скулах]]',
    },
    {
        name: 'PH', pack: ID.alcoveAdult, title: 'Видео 18+',
        when: 'Только когда персонаж сам открывает сайт для взрослых. Не чаще раза за сцену.',
        syntax: '[[PH|название|канал|длительность|просмотры|рейтинг|теги|ник|комментарий]]',
        example: '[[PH|Шёлк и полночь: сцена в отеле|Velvet Room Studio|18:42|1.2M|94|отель, шёлк, романтика, slow burn|night_owl_88|Атмосфера на десять из десяти.]]',
    },
    // Судьба
    {
        name: 'BUTTERFLY_EFFECT', pack: ID.alcoveFate, title: 'Эффект бабочки',
        when: 'Сразу после решения с далеко идущими последствиями. Масштаб: minor, major, irreversible.',
        syntax: '[[BUTTERFLY_EFFECT|решение|последствие|масштаб]]',
        example: '[[BUTTERFLY_EFFECT|Кай промолчал о звонке из клиники.|Через неделю Ника узнает правду от чужого человека — и не простит именно молчания.|irreversible]]',
    },
    {
        name: 'RED_STRING', pack: ID.alcoveFate, title: 'Красная нить',
        when: 'Когда связь между двумя персонажами заметно крепнет или рвётся.',
        syntax: '[[RED_STRING|имя А|имя Б|сила связи|природа связи]]',
        example: '[[RED_STRING|Кай|Ника|78|невысказанная нежность, которую оба принимают за упрямство]]',
    },
    {
        name: 'BROKEN_PROMISE', pack: ID.alcoveFate, title: 'Нарушенное обещание',
        when: 'В момент, когда персонаж нарушает данное ранее обещание.',
        syntax: '[[BROKEN_PROMISE|обещание|кто нарушил|кому|последствие]]',
        example: '[[BROKEN_PROMISE|Я больше никогда не исчезну, не сказав тебе ни слова.|Кай|Ника|Она перестала спрашивать, куда он уходит. Это хуже любого упрёка.]]',
    },
    {
        name: 'SELF_CONTROL', pack: ID.alcoveFate, title: 'Самоконтроль',
        when: 'Ревность, злость, влечение, страх — когда выдержка на пределе. 0–100.',
        syntax: '[[SELF_CONTROL|имя|самоконтроль|давление|внешний признак]]',
        example: '[[SELF_CONTROL|Кай|38|она стоит слишком близко и делает вид, что не замечает|сжатая челюсть, слишком ровный голос]]',
    },
];

export const PACK_TITLES = {
    [ID.alcoveUniversal]: 'Универсальные',
    [ID.alcoveModern]: 'Современность',
    [ID.alcoveRoyal]: 'Королевский двор',
    [ID.alcoveMedieval]: 'Средневековье',
    [ID.alcoveAdult]: '18+',
    [ID.alcoveFate]: 'Судьба',
};

const isAlcoveScript = s => /^\s*ALCOVE\b/i.test(String(s?.scriptName || ''));

/**
 * Собирает regex-скрипты ALCOVE из всех источников.
 * @returns {Promise<{engine: any, scripts: any[], preset: number, global: number, presetAllowed: boolean|null}>}
 */
export async function getAlcoveScripts() {
    const engine = await loadRegexEngine();
    const result = { engine, scripts: [], preset: 0, global: 0, presetAllowed: null };
    if (!engine?.getScriptsByType || !engine?.SCRIPT_TYPES) return result;

    const T = engine.SCRIPT_TYPES;
    const read = (type) => {
        try { return (engine.getScriptsByType(type, { allowedOnly: false }) || []).filter(isAlcoveScript); } catch { return []; }
    };
    const global = read(T.GLOBAL);
    const preset = T.PRESET !== undefined ? read(T.PRESET) : [];
    result.global = global.filter(s => !s.disabled).length;
    result.preset = preset.filter(s => !s.disabled).length;
    try {
        if (engine.isPresetScriptsAllowed && engine.getCurrentPresetAPI && engine.getCurrentPresetName) {
            result.presetAllowed = !!engine.isPresetScriptsAllowed(engine.getCurrentPresetAPI(), engine.getCurrentPresetName());
        }
    } catch { /* старый ST */ }
    // Для предпросмотра берём глобальные, а если их нет — скрипты пресета.
    result.scripts = (global.length ? global : preset).filter(s => !s.disabled && !s.promptOnly);
    return result;
}

/** Прогоняет текст через скрипты ALCOVE так же, как это делает ST при показе сообщения. */
export function renderMarkers(text, { engine, scripts }) {
    let out = text;
    for (const script of scripts) {
        try {
            out = engine?.runRegexScript ? engine.runRegexScript(script, out) : out;
        } catch (e) {
            console.warn('[SexWorld Suite] regex', script.scriptName, e);
        }
    }
    return out;
}

/**
 * Показывает HTML плашки в изолированном iframe: скрипты в нём не выполняются,
 * а стили плашки не влияют на интерфейс SillyTavern.
 */
export function mountPreview(container, html) {
    const frame = document.createElement('iframe');
    frame.className = 'sws-preview-frame';
    frame.setAttribute('sandbox', 'allow-same-origin');
    frame.setAttribute('loading', 'lazy');
    frame.srcdoc = `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
        html,body{margin:0;padding:6px;background:transparent;color:#ddd;font-family:system-ui,sans-serif;overflow:hidden}
    </style></head><body>${html}</body></html>`;
    const fit = () => {
        try {
            const doc = frame.contentDocument;
            if (doc?.body) frame.style.height = `${Math.min(900, doc.documentElement.scrollHeight + 4)}px`;
        } catch { /* ignore */ }
    };
    frame.addEventListener('load', () => {
        fit();
        setTimeout(fit, 300);
        setTimeout(fit, 1200);
    });
    container.replaceChildren(frame);
}
