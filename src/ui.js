// Панель SexWorld Suite: окно с вкладками поверх SillyTavern.

import { SECTIONS, ALL_GROUPS, MODULE_BY_ID, conflictsOf } from './catalog.js';
import { BUILTIN_PROFILES, ALCOVE_SETUPS } from './profiles.js';
import { PLAQUES, PACK_TITLES, getAlcoveScripts, renderMarkers, mountPreview } from './alcove.js';
import { runDiagnostics } from './diagnostics.js';
import { countTokens, cachedTokens } from './tokens.js';
import {
    exists, isEnabled, isDetached, setEnabled, activeConflicts, selectInGroup, groupSelection, applyState, snapshotState,
    matchesState, getPresetName, getOrderList, getPrompt, setContent, openNativeEditor, savePresetFile,
    canToggle, detectPreset, isReady, isChatCompletion,
} from './preset.js';
import { getSettings, saveSettings, getCurrentCharacter } from './settings.js';
import { getContext } from './st.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];

const TABS = [
    { id: 'home', title: 'Главная', icon: 'fa-house' },
    ...SECTIONS.map(s => ({ id: s.id, title: s.title, icon: s.icon })),
    { id: 'profiles', title: 'Профили', icon: 'fa-layer-group' },
    { id: 'all', title: 'Все промпты', icon: 'fa-list-ol' },
    { id: 'help', title: 'Справка', icon: 'fa-circle-question' },
].map((t, i) => ({ ...t, num: ROMAN[i] || String(i + 1) }));

const FONTS_URL = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500;1,600&family=Great+Vibes&family=IBM+Plex+Mono:wght@400;500&display=swap';

/** Шрифты оформления: антиква, каллиграфия для знака и моноширинный для меток. */
export function ensureFonts() {
    if (document.getElementById('sws-fonts')) return;
    const link = document.createElement('link');
    link.id = 'sws-fonts';
    link.rel = 'stylesheet';
    link.href = FONTS_URL;
    document.head.appendChild(link);
}

// Декор: росчерк в шапке, гребень над зеркалом, уголки рамки. Всё рисуется currentColor.
const FLOURISH_SVG = `<svg class="sws-flourish sws-flourish-top" aria-hidden="true" viewBox="0 0 700 120" preserveAspectRatio="none" fill="none" stroke="currentColor" stroke-linecap="round">
    <path d="M10 70 C 110 -10, 210 10, 250 60 C 280 100, 230 120, 210 95 C 190 70, 250 20, 350 40 C 450 60, 500 5, 580 25 C 640 40, 600 90, 570 75 C 545 62, 610 20, 710 30" stroke-width="1.2"/>
</svg>`;

const CREST_SVG = `<svg class="sws-crest" aria-hidden="true" viewBox="0 0 160 60" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round">
    <path d="M80 56 C70 40 56 38 48 44 C40 50 44 60 52 58 C58 56 56 48 50 50"/><path d="M80 56 C90 40 104 38 112 44 C120 50 116 60 108 58 C102 56 104 48 110 50"/>
    <path d="M80 54 C74 36 76 18 80 4 C84 18 86 36 80 54 Z" fill="var(--sws-bg)"/><path d="M64 32 C58 22 66 14 72 20"/><path d="M96 32 C102 22 94 14 88 20"/>
    <path d="M30 52 C20 46 14 52 18 58"/><path d="M130 52 C140 46 146 52 142 58"/>
</svg>`;

const CREST_LOW_SVG = `<svg class="sws-crest sws-crest-low" aria-hidden="true" viewBox="0 0 120 30" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round">
    <path d="M60 2 C50 14 30 18 14 10 C6 6 4 16 12 18"/><path d="M60 2 C70 14 90 18 106 10 C114 6 116 16 108 18"/><circle cx="60" cy="16" r="3" fill="currentColor"/>
</svg>`;

const CORNER_PATH = '<path d="M4 28 C4 14 14 4 28 4"/><path d="M9 23 C9 15 15 9 23 9"/><circle cx="16" cy="16" r="2.4" fill="currentColor"/>';
const corners = () => ['tl', 'tr', 'bl', 'br']
    .map(c => `<svg class="sws-corner ${c}" aria-hidden="true" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.2">${CORNER_PATH}</svg>`)
    .join('');

function plural(n, forms) {
    const a = Math.abs(n) % 100;
    const b = a % 10;
    if (a > 10 && a < 20) return forms[2];
    if (b > 1 && b < 5) return forms[1];
    if (b === 1) return forms[0];
    return forms[2];
}

let root = null;
let currentTab = 'home';
let undoSnapshot = null;
let alcoveInfo = null;
let allFilter = { query: '', mode: 'all', spacers: false };
let pendingRefresh = false;
let lastSignature = null;   // состояние пресета на момент последней отрисовки
let lastScrollAt = 0;       // когда пользователь последний раз листал что-то в панели
let deferTimer = null;
let centeredTab = null;     // для какой вкладки полоса вкладок уже прокручена к активной

// ───────────────────────── helpers ─────────────────────────

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function tagChips(tags = []) {
    const map = { '18+': ['sws-chip-adult', '18+'], core: ['sws-chip-core', 'ядро'] };
    return tags.map(t => map[t] ? `<span class="sws-chip ${map[t][0]}">${map[t][1]}</span>` : '').join('');
}

function tokenSlot(id) {
    const content = getPrompt(id)?.content || '';
    if (!content.trim()) return '';
    const cached = cachedTokens(content);
    return `<span class="sws-tokens" data-tok="${esc(id)}" title="Примерный размер промпта в токенах">${cached ?? '…'}</span>`;
}

function rememberUndo() {
    undoSnapshot = snapshotState();
}

function isOpen() {
    return !!root && root.isConnected;
}

// ───────────────────────── open / close ─────────────────────────

export function openPanel(tab) {
    if (tab) currentTab = tab;
    else currentTab = getSettings().lastTab || 'home';
    if (!TABS.some(t => t.id === currentTab)) currentTab = 'home';

    if (!isOpen()) {
        ensureFonts();
        root = document.createElement('div');
        root.id = 'sws-overlay';
        root.className = 'sws-overlay';
        root.innerHTML = `
            <div class="sws-window" role="dialog" aria-label="SexWorld Suite">
                ${FLOURISH_SVG}
                <header class="sws-header"></header>
                <div class="sws-body">
                    <nav class="sws-nav"></nav>
                    <main class="sws-content"></main>
                </div>
                <div class="sws-modal-host"></div>
            </div>`;
        document.body.appendChild(root);
        applyThemeBase(root);
        buildNav();
        centeredTab = null;
        lastSignature = null;
        // scroll не всплывает, ловим на погружении: так видно прокрутку и вкладок, и содержимого
        root.addEventListener('scroll', () => { lastScrollAt = Date.now(); }, { capture: true, passive: true });
        root.addEventListener('touchmove', () => { lastScrollAt = Date.now(); }, { capture: true, passive: true });
        root.addEventListener('click', onClick);
        root.addEventListener('change', onChange);
        root.addEventListener('input', onInput);
        root.addEventListener('focusout', () => { if (pendingRefresh) setTimeout(() => refresh(), 50); });
        root.addEventListener('mousedown', (e) => { if (e.target === root) root.dataset.downOnBackdrop = '1'; else delete root.dataset.downOnBackdrop; });
        document.addEventListener('keydown', onKeyDown);
    }
    refreshAlcoveInfo().then(() => isOpen() && render());
    render();
}

/** Тема панели: «бумага» (светлая) или «тушь» (тёмная, по умолчанию). */
function resolveTheme() {
    return getSettings().theme === 'paper' ? 'paper' : 'ink';
}

function applyThemeBase(el) {
    const theme = resolveTheme();
    el.classList.toggle('sws-theme-ink', theme === 'ink');
    el.classList.toggle('sws-theme-paper', theme === 'paper');
    el.dataset.theme = theme;
}

export function closePanel() {
    if (!isOpen()) return;
    clearTimeout(deferTimer);
    document.removeEventListener('keydown', onKeyDown);
    root.remove();
    root = null;
}

export function togglePanel() {
    isOpen() ? closePanel() : openPanel();
}

function onKeyDown(e) {
    if (e.key !== 'Escape' || !isOpen()) return;
    const modal = root.querySelector('.sws-modal');
    if (modal) modal.remove();
    else closePanel();
}

/**
 * Отпечаток состояния пресета: всё, от чего зависит содержимое панели.
 * SillyTavern шлёт SETTINGS_UPDATED после каждого сохранения настроек (в том числе наших),
 * и без этой проверки панель перерисовывалась бы на ровном месте — сбивая прокрутку.
 */
function stateSignature() {
    try {
        const ready = isReady();
        const order = ready ? getOrderList().map(i => `${i.id}:${i.enabled ? 1 : 0}:${i.content.length}`) : [];
        return JSON.stringify([getPresetName(), getCurrentCharacter()?.avatar || null, isChatCompletion(), ready, ready ? snapshotState() : null, order, alcoveInfo?.preset, alcoveInfo?.global, alcoveInfo?.presetAllowed]);
    } catch {
        return null;
    }
}

/** Перерисовка по внешним событиям (смена пресета, тумблер в Prompt Manager). */
export function refresh({ force = false } = {}) {
    if (!isOpen()) return;
    const active = document.activeElement;
    const typing = active && root.contains(active) && /^(INPUT|TEXTAREA|SELECT)$/.test(active.tagName) && active.type !== 'checkbox';
    if (!force && (typing || root.querySelector('.sws-modal'))) {
        pendingRefresh = true;
        return;
    }
    if (!force) {
        const sig = stateSignature();
        if (sig !== null && sig === lastSignature) { pendingRefresh = false; return; }
        // пользователь листает — не дёргаем содержимое под пальцем, дорисуем, когда прокрутка утихнет
        const idle = Date.now() - lastScrollAt;
        if (idle < 400) {
            clearTimeout(deferTimer);
            deferTimer = setTimeout(() => refresh(), 400 - idle + 50);
            return;
        }
    }
    pendingRefresh = false;
    render();
}

async function refreshAlcoveInfo() {
    try { alcoveInfo = await getAlcoveScripts(); } catch { alcoveInfo = null; }
}

// ───────────────────────── render ─────────────────────────

function render() {
    if (!isOpen()) return;
    const content = root.querySelector('.sws-content');
    const scroll = content.scrollTop;
    const sameTab = content.dataset.tab === currentTab;

    root.querySelector('.sws-header').innerHTML = renderHeader();
    updateNav();

    content.dataset.tab = currentTab;
    content.innerHTML = renderTab(currentTab);
    if (sameTab) content.scrollTop = scroll;
    lastSignature = stateSignature();
    fillTokens();
}

/** Список вкладок строится один раз: при перерисовке меняются только отметки, прокрутка списка не сбрасывается. */
function buildNav() {
    root.querySelector('.sws-nav').innerHTML = TABS.map(t => `
        <button class="sws-tab" data-action="tab" data-tab="${t.id}" title="${esc(t.title)}" aria-label="${esc(t.title)}">
            <span class="sws-tab-num">${t.num}</span><span class="sws-tab-title">${esc(t.title)}</span>
        </button>`).join('') + '<div class="sws-nav-note">Переключатели меняют настройки ST сразу. В файл пресета — после «Сохранить».</div>';
}

function updateNav() {
    const nav = root.querySelector('.sws-nav');
    let activeTab = null;
    for (const btn of nav.querySelectorAll('.sws-tab')) {
        const on = btn.dataset.tab === currentTab;
        btn.classList.toggle('is-active', on);
        if (on) { btn.setAttribute('aria-current', 'page'); activeTab = btn; }
        else btn.removeAttribute('aria-current');
    }
    // Полосу вкладок на телефоне подводим к активной только при смене вкладки, а не на каждой перерисовке.
    if (!activeTab || centeredTab === currentTab) return;
    const first = centeredTab === null;
    centeredTab = currentTab;
    if (nav.scrollWidth <= nav.clientWidth) return;
    const navBox = nav.getBoundingClientRect();
    const tabBox = activeTab.getBoundingClientRect();
    const target = nav.scrollLeft + (tabBox.left - navBox.left) - (navBox.width - tabBox.width) / 2;
    nav.scrollTo({ left: Math.max(0, target), behavior: first ? 'auto' : 'smooth' });
}

function renderHeader() {
    const name = getPresetName();
    const det = isReady() ? detectPreset() : { isSexWorld: false };
    return `
        <div class="sws-brand">
            <span class="sws-brand-script">SexWorld</span>
            <span class="sws-brand-sub"><b>SUITE</b><small>панель пресета · chat completion</small></span>
        </div>
        <div class="sws-header-info">
            <span class="sws-pill ${det.isSexWorld ? 'is-ok' : 'is-bad'}" title="Активный пресет Chat Completion">${esc(name || 'пресет не выбран')}</span>
            <span class="sws-pill sws-pill-dashed" title="Сумма токенов всех включённых промптов (без истории чата и карточки)"><span data-total-tokens>…</span></span>
        </div>
        <div class="sws-header-actions">
            <button class="sws-btn sws-btn-icon sws-btn-ghost" data-action="theme" title="Тема: ${root?.dataset.theme === 'ink' ? 'тушь → бумага' : 'бумага → тушь'}" aria-label="Сменить тему"><i class="fa-solid fa-circle-half-stroke"></i></button>
            ${undoSnapshot ? '<button class="sws-btn" data-action="undo" title="Вернуть состояние до последнего профиля"><i class="fa-solid fa-rotate-left"></i><span>Отменить</span></button>' : ''}
            <button class="sws-btn sws-btn-primary" data-action="save-preset" title="Записать текущие переключатели в файл пресета (как кнопка «Update current preset»)">
                <i class="fa-solid fa-floppy-disk"></i><span>Сохранить в пресет</span>
            </button>
            <button class="sws-btn sws-btn-icon sws-btn-ghost" data-action="close" title="Закрыть (Esc)" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
        </div>`;
}

function renderTab(tab) {
    if (!isChatCompletion() || !isReady()) {
        if (tab !== 'help') return renderNotReady();
    }
    switch (tab) {
        case 'home': return renderHome();
        case 'profiles': return renderProfiles();
        case 'all': return renderAll();
        case 'help': return renderHelp();
        case 'alcove': return renderSection(SECTIONS.find(s => s.id === 'alcove')) + renderAlcoveExtras();
        default: {
            const section = SECTIONS.find(s => s.id === tab);
            return section ? renderSection(section) : renderHome();
        }
    }
}

function renderNotReady() {
    const text = !isChatCompletion()
        ? 'Сейчас выбран не Chat Completion API. Пресет SexWorld рассчитан на Chat Completion: переключите тип API во вкладке «API Connections».'
        : 'Prompt Manager ещё не загрузился. Откройте «AI Response Configuration» (значок ползунков) и вернитесь сюда.';
    return `<div class="sws-empty"><i class="fa-solid fa-plug-circle-exclamation"></i><p>${esc(text)}</p>
        <button class="sws-btn" data-action="refresh"><i class="fa-solid fa-rotate"></i>Проверить снова</button></div>`;
}

// ── Главная ──

function renderHome() {
    // Индексы совпадают с runDiagnostics(): по ним работает кнопка «исправить».
    const issues = runDiagnostics({ alcove: alcoveInfo });
    const level = { error: 'is-error', warn: 'is-warn', info: 'is-info' };
    const problems = issues.filter(it => it.level !== 'info').length;
    const advice = issues.length - problems;

    const issuesHtml = issues.length
        ? issues.map((it, i) => `
            <div class="sws-issue ${level[it.level]}">
                <div class="sws-issue-text">${esc(it.text)}</div>
                ${it.fix ? `<button class="sws-btn sws-btn-small" data-action="fix" data-index="${i}">${esc(it.fix.label)}</button>` : ''}
            </div>`).join('')
        : '<div class="sws-issue is-ok"><div class="sws-issue-text">Конфликтов не найдено — пресет настроен корректно.</div></div>';

    const summaryRow = (groupId, tab) => {
        const g = ALL_GROUPS.find(x => x.group === groupId);
        if (!g) return '';
        const sel = groupSelection(g);
        const label = sel === null ? (g.allowNone ? g.noneLabel || 'выкл.' : 'не выбрано') : sel === 'multi' ? 'конфликт!' : MODULE_BY_ID[sel].title;
        return `<button class="sws-summary-item ${sel === 'multi' || (sel === null && !g.allowNone) ? 'is-bad' : ''}" data-action="tab" data-tab="${tab}">
            <span class="sws-summary-k">${esc(g.title)}</span><span class="sws-lead"></span><span class="sws-summary-v">${esc(label)}</span></button>`;
    };

    const count = (ids) => ids.filter(id => exists(id) && isEnabled(id)).length;
    const sectionStat = SECTIONS.map(s => {
        const ids = s.items.flatMap(it => ('group' in it ? it.options : [it])).map(m => m.id);
        return `<button class="sws-summary-item" data-action="tab" data-tab="${s.id}">
            <span class="sws-summary-k">${esc(s.title)}</span><span class="sws-lead"></span>
            <span class="sws-summary-v sws-summary-num">${count(ids)} / ${ids.filter(exists).length}</span></button>`;
    }).join('');

    const mirrorText = problems
        ? `${plural(problems, ['замечание', 'замечания', 'замечаний'])}`
        : 'всё чисто';
    const adviceText = advice ? `+ ${advice} ${plural(advice, ['совет', 'совета', 'советов'])}` : 'без советов';

    return `
        <div class="sws-hero">
            <div class="sws-mirror-wrap">
                ${CREST_SVG}
                <div class="sws-mirror" aria-hidden="true">
                    <span class="sws-mirror-label">ОТРАЖЕНИЕ</span>
                    <span class="sws-mirror-num">${problems}</span>
                    <span class="sws-mirror-text">${esc(mirrorText)}</span>
                    <span class="sws-mirror-label">${esc(adviceText.toUpperCase())}</span>
                </div>
                <span class="sws-mirror-caption">${problems ? `${problems} ${esc(mirrorText)}` : 'Всё чисто'}, ${esc(adviceText)}.</span>
                ${CREST_LOW_SVG}
            </div>
            <section class="sws-section sws-hero-main">
                <h2>Главная</h2>
                <p class="sws-intro">Проверка настройки, сводка и быстрые профили. Изменения применяются сразу; чтобы записать их в файл, нажмите «Сохранить в пресет».</p>
                <div class="sws-issues" role="list" aria-label="Проверка настройки: ${problems} ${esc(mirrorText)}">${issuesHtml}</div>
            </section>
        </div>
        <section class="sws-section">
            <h3>Сводка <span class="sws-label">нажмите строку, чтобы перейти</span></h3>
            <div class="sws-summary">
                ${summaryRow('language', 'narration')}${summaryRow('pov', 'narration')}${summaryRow('length', 'narration')}${summaryRow('dialogue', 'narration')}
                ${sectionStat}
            </div>
        </section>
        <section class="sws-section">
            <h3>Быстрые профили <span class="sws-label">после применения можно отменить</span></h3>
            <p class="sws-hint">«Как у автора» задаёт всё, остальные профили меняют только свои модули.</p>
            <div class="sws-profile-grid">${BUILTIN_PROFILES.map((p, i) => renderProfileCard(p, 'builtin', i)).join('')}</div>
        </section>`;
}

function renderProfileCard(p, kind, index = 0) {
    const active = matchesState(p.state);
    const n = Object.keys(p.state).length;
    return `
        <div class="sws-profile ${active ? 'is-active' : ''}">
            <div class="sws-profile-head">№ ${index + 1}${kind === 'custom' ? ' · свой' : ''}${active ? ' · активен' : ''}</div>
            <b class="sws-profile-name">${esc(p.name)}</b>
            <div class="sws-profile-desc">${esc(p.desc || `Сохранённый профиль: ${n} модулей.`)}</div>
            <div class="sws-profile-actions">
                <button class="sws-btn sws-btn-small" data-action="apply-profile" data-kind="${kind}" data-profile="${esc(p.id)}">Применить</button>
                ${kind === 'custom' ? `
                    <button class="sws-btn sws-btn-small sws-btn-icon sws-btn-ghost" data-action="overwrite-profile" data-profile="${esc(p.id)}" title="Перезаписать текущей настройкой" aria-label="Перезаписать"><i class="fa-solid fa-arrows-rotate"></i></button>
                    <button class="sws-btn sws-btn-small sws-btn-icon sws-btn-ghost" data-action="export-profile" data-profile="${esc(p.id)}" title="Скопировать как JSON" aria-label="Экспорт"><i class="fa-solid fa-copy"></i></button>
                    <button class="sws-btn sws-btn-small sws-btn-icon sws-btn-danger" data-action="delete-profile" data-profile="${esc(p.id)}" title="Удалить" aria-label="Удалить"><i class="fa-solid fa-trash"></i></button>` : ''}
            </div>
        </div>`;
}

// ── Секции с модулями ──

function renderSection(section) {
    const groups = section.items.filter(it => 'group' in it);
    const modules = section.items.filter(it => !('group' in it));
    const ids = section.items.flatMap(it => ('group' in it ? it.options : [it])).map(m => m.id).filter(exists);
    const on = ids.filter(isEnabled).length;
    return `
        <section class="sws-section">
            <div class="sws-title-row">
                <h2>${esc(section.title)}</h2>
                <span class="sws-label">${on} / ${ids.length} вкл.</span>
            </div>
            <p class="sws-intro">${esc(section.intro)}</p>
            ${groups.length ? `<div class="sws-groups" role="group" aria-label="Группы «один из»">${corners()}${groups.map(renderGroup).join('')}</div>` : ''}
            ${modules.length ? `
                ${groups.length ? '<h3>Модули <span class="sws-label">тумблер · название · токены</span></h3>' : ''}
                <div class="sws-modules">${modules.map(renderModule).join('')}</div>` : ''}
        </section>`;
}

function renderModule(m) {
    const present = exists(m.id);
    const on = present && isEnabled(m.id);
    const detached = present && isDetached(m.id);
    return `
        <div class="sws-card sws-module ${on ? 'is-on' : ''} ${present ? '' : 'is-missing'}">
            <label class="sws-switch" title="${on ? 'Выключить' : 'Включить'}">
                <input type="checkbox" data-action="toggle" data-id="${esc(m.id)}" aria-label="${esc(m.title)}" ${on ? 'checked' : ''} ${present ? '' : 'disabled'}>
                <span class="sws-switch-track"></span>
            </label>
            <div class="sws-module-body">
                <div class="sws-module-head">
                    <div class="sws-module-title">${esc(m.title)} ${tagChips(m.tags)}
                        ${present ? '' : '<span class="sws-chip sws-chip-muted">нет в пресете</span>'}
                        ${detached ? '<span class="sws-chip sws-chip-muted" title="Промпт есть, но не стоит в порядке Prompt Manager; при включении будет добавлен после главного промпта">не в порядке</span>' : ''}
                    </div>
                    ${present ? tokenSlot(m.id) : ''}
                    ${present ? `<button class="sws-btn sws-btn-small sws-btn-icon sws-btn-ghost" data-action="view" data-id="${esc(m.id)}" title="Текст промпта" aria-label="Текст промпта"><i class="fa-solid fa-eye"></i></button>` : ''}
                </div>
                <div class="sws-module-desc">${esc(m.desc)}</div>
                ${conflictsOf(m.id).length ? `<div class="sws-module-conflict">Не сочетается с ${conflictsOf(m.id).length > 1 ? 'модулями' : 'модулем'} ${conflictsOf(m.id).map(x => `«${esc(MODULE_BY_ID[x]?.title || x)}»`).join(', ')}: включение выключит ${conflictsOf(m.id).length > 1 ? 'их' : 'его'}.</div>` : ''}
            </div>
        </div>`;
}

function renderGroup(g) {
    const sel = groupSelection(g);
    const options = g.options.map(o => {
        const present = exists(o.id);
        const active = present && isEnabled(o.id);
        return `<button class="sws-seg ${active ? 'is-active' : ''}" aria-pressed="${active}" data-action="select" data-group="${g.group}" data-id="${esc(o.id)}" ${present ? '' : 'disabled title="Нет в пресете"'}>${esc(o.title)}</button>`;
    }).join('');
    const none = g.allowNone
        ? `<button class="sws-seg sws-seg-none ${sel === null ? 'is-active' : ''}" aria-pressed="${sel === null}" data-action="select" data-group="${g.group}" data-id="">${esc(g.noneLabel || 'Выкл.')}</button>`
        : '';
    const selected = sel && sel !== 'multi' ? MODULE_BY_ID[sel] : null;
    let note = '';
    if (sel === 'multi') note = '<div class="sws-group-warn">Включено несколько вариантов одновременно — выберите один.</div>';
    else if (sel === null && !g.allowNone) note = '<div class="sws-group-warn">Ничего не выбрано.</div>';

    return `
        <div class="sws-card sws-group ${sel && sel !== 'multi' ? 'is-on' : ''}">
            <div class="sws-group-head">
                <b>${esc(g.title)}</b>
                ${g.langLinked ? '<span class="sws-chip sws-chip-muted" title="Переключается вслед за языком ответа">за языком</span>' : ''}
                ${selected ? tokenSlot(selected.id) : ''}
                ${selected ? `<button class="sws-btn sws-btn-small sws-btn-icon sws-btn-ghost" data-action="view" data-id="${esc(selected.id)}" title="Текст выбранного варианта" aria-label="Текст выбранного варианта"><i class="fa-solid fa-eye"></i></button>` : ''}
            </div>
            <div class="sws-segs" role="group" aria-label="${esc(g.title)}">${options}${none}</div>
            ${selected ? `<div class="sws-option-desc">${esc(selected.desc)}</div>` : ''}
            ${g.hint ? `<div class="sws-module-desc">${esc(g.hint)}</div>` : ''}
            ${note}
        </div>`;
}

// ── ALCOVE ──

function renderAlcoveExtras() {
    const setups = ALCOVE_SETUPS.map(s => `
        <button class="sws-btn ${matchesState(s.state) ? 'is-active' : ''}" aria-pressed="${matchesState(s.state)}" data-action="alcove-setup" data-setup="${s.id}">${esc(s.name)}</button>`).join('');

    let regex;
    if (!alcoveInfo) {
        regex = '<div class="sws-issue is-info"><i class="fa-solid fa-spinner fa-spin"></i><div class="sws-issue-text">Проверяю regex-скрипты…</div></div>';
    } else if (!alcoveInfo.engine) {
        regex = '<div class="sws-issue is-warn"><i class="fa-solid fa-triangle-exclamation"></i><div class="sws-issue-text">Встроенное расширение Regex недоступно — без него плашки не отрисуются.</div></div>';
    } else {
        const parts = [];
        parts.push(`<div class="sws-issue ${alcoveInfo.global ? 'is-ok' : 'is-info'}"><i class="fa-solid fa-globe"></i><div class="sws-issue-text">Глобальных скриптов ALCOVE: <b>${alcoveInfo.global}</b></div></div>`);
        const allowed = alcoveInfo.presetAllowed;
        parts.push(`<div class="sws-issue ${alcoveInfo.preset ? (allowed === false ? 'is-warn' : 'is-ok') : 'is-info'}"><i class="fa-solid fa-sliders"></i><div class="sws-issue-text">Скриптов ALCOVE в пресете: <b>${alcoveInfo.preset}</b>${alcoveInfo.preset && allowed === false ? ' — <b>не разрешены</b>. Откройте Extensions → Regex и разрешите скрипты пресета.' : ''}</div></div>`);
        if (!alcoveInfo.preset && !alcoveInfo.global) {
            parts.push('<div class="sws-issue is-warn"><i class="fa-solid fa-triangle-exclamation"></i><div class="sws-issue-text">Скрипты не найдены — вместо плашек в чате будут сырые маркеры. Импортируйте пресет из папки presets (regex встроены в него).</div></div>');
        }
        regex = parts.join('');
    }

    const canPreview = !!(alcoveInfo?.engine && alcoveInfo.scripts.length);
    const packs = Object.keys(PACK_TITLES).map(packId => {
        const items = PLAQUES.filter(p => p.pack === packId);
        const on = exists(packId) && isEnabled(packId);
        return `
            <div class="sws-plaque-pack">
                <h4>${esc(PACK_TITLES[packId])} ${on ? '<span class="sws-chip">включён</span>' : '<span class="sws-chip sws-chip-muted">выключен</span>'}</h4>
                <div class="sws-plaque-grid">
                ${items.map(p => `
                    <div class="sws-card sws-plaque" data-plaque="${p.name}">
                        <div class="sws-plaque-head"><code>${p.name}</code><b>${esc(p.title)}</b>
                            <button class="sws-btn sws-btn-small sws-btn-icon sws-btn-ghost" data-action="copy" data-text="${esc(p.syntax)}" title="Скопировать синтаксис" aria-label="Скопировать синтаксис"><i class="fa-solid fa-copy"></i></button>
                            ${canPreview ? `<button class="sws-btn sws-btn-small" data-action="preview" data-plaque="${p.name}">Пример</button>` : ''}
                        </div>
                        <div class="sws-module-desc">${esc(p.when)}</div>
                        <pre class="sws-code">${esc(p.syntax)}</pre>
                        <div class="sws-preview" data-preview="${p.name}"></div>
                    </div>`).join('')}
                </div>
            </div>`;
    }).join('');

    return `
        <section class="sws-section">
            <h3>Быстро под сеттинг</h3>
            <p class="sws-hint">Включает ядро, универсальные плашки, «Судьбу» и набор для выбранного сеттинга. 18+ плашки не трогаются.</p>
            <div class="sws-row-wrap">${setups}</div>
        </section>
        <section class="sws-section">
            <h3>Regex-скрипты</h3>
            <div class="sws-issues">${regex}</div>
        </section>
        <section class="sws-section sws-gallery">
            <h3>Галерея плашек</h3>
            <p class="sws-hint">${canPreview ? 'Нажмите «Пример», чтобы увидеть, как плашка выглядит в чате (рендерится теми же regex-скриптами).' : 'Предпросмотр появится, когда будут найдены regex-скрипты ALCOVE.'}</p>
            ${canPreview ? '<div class="sws-row-wrap"><button class="sws-btn" data-action="preview-all">Показать все примеры</button></div>' : ''}
            ${packs}
            <span class="sws-script-mark" aria-hidden="true">alcôve</span>
        </section>`;
}

function showPreview(name) {
    const plaque = PLAQUES.find(p => p.name === name);
    const host = root?.querySelector(`[data-preview="${name}"]`);
    if (!plaque || !host || !alcoveInfo?.scripts.length) return;
    if (host.firstChild) { host.replaceChildren(); return; }
    const html = renderMarkers(plaque.example, alcoveInfo);
    if (html === plaque.example) {
        host.innerHTML = '<div class="sws-hint">Скрипт для этой плашки не сработал — проверьте regex.</div>';
        return;
    }
    mountPreview(host, html);
}

// ── Профили ──

function renderProfiles() {
    const settings = getSettings();
    const custom = settings.customProfiles || [];
    const character = getCurrentCharacter();
    const bound = character ? settings.charProfiles[character.avatar] : null;
    const allProfiles = [...BUILTIN_PROFILES.map(p => ({ ...p, kind: 'builtin' })), ...custom.map(p => ({ ...p, kind: 'custom' }))];

    const bindOptions = ['<option value="">— не привязан —</option>',
        ...allProfiles.map(p => `<option value="${p.kind}:${esc(p.id)}" ${bound === `${p.kind}:${p.id}` ? 'selected' : ''}>${esc(p.name)}${p.kind === 'custom' ? ' (свой)' : ''}</option>`)].join('');

    return `
        <section class="sws-section">
            <h2><i class="fa-solid fa-layer-group"></i> Профили</h2>
            <p class="sws-intro">Профиль — сохранённый набор включённых модулей. Сохраните удачную настройку и переключайтесь между ними в один клик, или привяжите профиль к персонажу.</p>
        </section>
        <section class="sws-section">
            <h3><i class="fa-solid fa-floppy-disk"></i> Сохранить текущую настройку</h3>
            <div class="sws-row">
                <input class="sws-input text_pole" type="text" maxlength="60" placeholder="Название профиля, например «Детектив нуар»" data-role="profile-name">
                <button class="sws-btn sws-btn-primary" data-action="save-profile"><i class="fa-solid fa-plus"></i>Сохранить</button>
                <button class="sws-btn" data-action="import-profile" title="Вставить профиль из JSON"><i class="fa-solid fa-file-import"></i>Импорт</button>
            </div>
        </section>
        <section class="sws-section">
            <h3><i class="fa-solid fa-user"></i> Мои профили</h3>
            ${custom.length ? `<div class="sws-profile-grid">${custom.map((p, i) => renderProfileCard(p, 'custom', i)).join('')}</div>` : '<p class="sws-hint">Пока пусто. Настройте модули и сохраните профиль выше.</p>'}
        </section>
        <section class="sws-section">
            <h3><i class="fa-solid fa-link"></i> Профиль персонажа</h3>
            ${character ? `
                <p class="sws-hint">При открытии чата с <b>${esc(character.name)}</b> профиль будет применяться автоматически.</p>
                <div class="sws-row">
                    <select class="sws-input text_pole" data-role="bind-profile">${bindOptions}</select>
                </div>
                <label class="sws-check"><input type="checkbox" data-setting="autoApplyCharProfile" ${settings.autoApplyCharProfile ? 'checked' : ''}> Автоматически применять профили персонажей</label>`
        : '<p class="sws-hint">Откройте чат с персонажем, чтобы привязать к нему профиль.</p>'}
        </section>
        <section class="sws-section">
            <h3><i class="fa-solid fa-bolt"></i> Встроенные профили</h3>
            <div class="sws-profile-grid">${BUILTIN_PROFILES.map((p, i) => renderProfileCard(p, 'builtin', i)).join('')}</div>
        </section>`;
}

// ── Все промпты ──

function prettyName(raw) {
    // Названия в пресете набраны декоративным Юникодом — приводим к обычным буквам.
    return String(raw || '').normalize('NFKC').replace(/[⠀═-╬]/g, '').replace(/\s+/g, ' ').trim();
}

function renderAll() {
    const list = getOrderList();
    const q = allFilter.query.trim().toLowerCase();
    const rows = list.filter(item => {
        const isSpacer = !item.marker && !item.content.trim();
        if (isSpacer && !allFilter.spacers) return false;
        if (allFilter.mode === 'on' && !item.enabled) return false;
        if (allFilter.mode === 'off' && item.enabled) return false;
        if (!q) return true;
        const known = MODULE_BY_ID[item.id];
        return [item.name, prettyName(item.name), known?.title, known?.desc, item.content].some(s => String(s || '').toLowerCase().includes(q));
    });

    const body = rows.map(item => {
        const known = MODULE_BY_ID[item.id];
        const isSpacer = !item.marker && !item.content.trim();
        const toggle = canToggle(item.id);
        return `
            <div class="sws-row-item ${item.enabled ? 'is-on' : ''} ${item.marker ? 'is-marker' : ''} ${isSpacer ? 'is-spacer' : ''}">
                <span class="sws-row-index">${item.index + 1}</span>
                <label class="sws-switch sws-switch-small">
                    <input type="checkbox" data-action="toggle" data-id="${esc(item.id)}" ${item.enabled ? 'checked' : ''} ${toggle ? '' : 'disabled'}>
                    <span class="sws-switch-track"></span>
                </label>
                <div class="sws-row-name">
                    <span class="sws-row-title">${esc(known?.title || prettyName(item.name) || item.id)}</span>
                    <span class="sws-row-sub">${esc(item.marker ? 'служебный маркер ST' : (known ? prettyName(item.name) : (isSpacer ? 'разделитель' : 'промпт вне каталога')))}</span>
                </div>
                ${item.content.trim() ? tokenSlot(item.id) : ''}
                ${item.content.trim() ? `<button class="sws-btn sws-btn-icon sws-btn-ghost" data-action="view" data-id="${esc(item.id)}" title="Текст"><i class="fa-solid fa-eye"></i></button>` : ''}
            </div>`;
    }).join('');

    return `
        <section class="sws-section">
            <h2><i class="fa-solid fa-list-ol"></i> Все промпты по порядку</h2>
            <p class="sws-intro">Полный список в том порядке, в каком промпты уходят модели. Удобно, чтобы найти модуль по слову из его текста.</p>
            <div class="sws-row">
                <input class="sws-input text_pole" type="search" placeholder="Поиск по названию или тексту…" value="${esc(allFilter.query)}" data-role="all-search">
                <select class="sws-input text_pole sws-input-narrow" data-role="all-mode">
                    <option value="all" ${allFilter.mode === 'all' ? 'selected' : ''}>Все</option>
                    <option value="on" ${allFilter.mode === 'on' ? 'selected' : ''}>Включённые</option>
                    <option value="off" ${allFilter.mode === 'off' ? 'selected' : ''}>Выключенные</option>
                </select>
            </div>
            <label class="sws-check"><input type="checkbox" data-role="all-spacers" ${allFilter.spacers ? 'checked' : ''}> Показывать пустые разделители</label>
            <div class="sws-rows">${body || '<p class="sws-hint">Ничего не найдено.</p>'}</div>
        </section>`;
}

// ── Справка ──

function renderHelp() {
    const s = getSettings();
    return `
        <section class="sws-section">
            <h2><i class="fa-solid fa-gear"></i> Настройки расширения</h2>
            <h4>Тема панели</h4>
            <div class="sws-segs sws-segs-inline" role="group" aria-label="Тема панели">
                ${[['paper', 'Бумага'], ['ink', 'Тушь']].map(([id, title]) => {
        const on = resolveTheme() === id;
        return `<button class="sws-seg ${on ? 'is-active' : ''}" aria-pressed="${on}" data-action="set-theme" data-theme="${id}">${title}</button>`;
    }).join('')}
            </div>
            <h4>Поведение</h4>
            <label class="sws-check"><input type="checkbox" data-setting="showLauncher" ${s.showLauncher ? 'checked' : ''}> Показывать плавающую кнопку-зеркальце</label>
            <label class="sws-check"><input type="checkbox" data-setting="syncLanguage" ${s.syncLanguage ? 'checked' : ''}> При смене языка ответа переключать мат, речь и клише на тот же язык</label>
            <label class="sws-check"><input type="checkbox" data-setting="autoApplyCharProfile" ${s.autoApplyCharProfile ? 'checked' : ''}> Применять профиль, привязанный к персонажу, при открытии чата</label>
            <div class="sws-row-wrap"><button class="sws-btn" data-action="reset-launcher"><i class="fa-solid fa-arrows-to-dot"></i>Вернуть кнопку на место</button></div>
        </section>
        <section class="sws-section sws-prose">
            <h2><i class="fa-solid fa-circle-question"></i> Как это работает</h2>
            <h4>Установка</h4>
            <ol>
                <li>Extensions → Install Extension → вставьте ссылку на этот репозиторий.</li>
                <li>Скачайте пресет из папки <code>presets</code> и импортируйте его в «AI Response Configuration» (значок ползунков → Import).</li>
                <li>Выберите пресет SexWorld в списке. Если SillyTavern спросит про regex-скрипты пресета — разрешите их, иначе плашки ALCOVE не отрисуются.</li>
                <li>Откройте панель через плавающее зеркальце с буквой S, меню расширений или кнопку в настройках расширения.</li>
            </ol>
            <h4>Устройство пресета</h4>
            <ul>
                <li><b>Повествование</b> — язык, лицо, длина и оформление диалогов. В каждой группе нужен ровно один вариант; панель следит за этим сама.</li>
                <li><b>Персонажи и мир</b> — модули реализма. Их можно комбинировать свободно; каждый добавляет токены.</li>
                <li><b>Речь и язык</b> — мат, живая речь и анти-клише в версиях для русского и английского.</li>
                <li><b>18+</b> — модули взрослых сцен. Смут-режим самый сильный: он ведёт сюжет к сексу.</li>
                <li><b>ALCOVE</b> — визуальные плашки. Модель пишет маркеры <code>[[HEADER|…]]</code>, regex превращает их в карточки.</li>
            </ul>
            <h4>Сохранение</h4>
            <p>Переключатели сразу меняют текущие настройки SillyTavern (как тумблеры в Prompt Manager). В файл пресета они попадут после «Сохранить в пресет». Если вы переключитесь на другой пресет, не сохранив, изменения пропадут.</p>
            <h4>Советы</h4>
            <ul>
                <li>Модули «Персонажи и мир» стоят дорого по токенам. Для слабых моделей используйте профиль «Экономия токенов».</li>
                <li>«Сложившиеся отношения» включайте, только если в карточке уже есть пара или дружба.</li>
                <li>Для моделей с цензурой включите джейлбрейк во вкладке 18+.</li>
                <li>Плашки ALCOVE для одного сеттинга экономнее, чем все сразу.</li>
            </ul>
        </section>`;
}

// ───────────────────────── tokens ─────────────────────────

async function fillTokens() {
    if (!isOpen()) return;
    const nodes = [...root.querySelectorAll('[data-tok]')];
    for (const node of nodes) {
        const content = getPrompt(node.dataset.tok)?.content || '';
        countTokens(content).then(n => { if (node.isConnected) node.textContent = n; });
    }
    const list = getOrderList().filter(i => i.enabled && !i.marker && i.content.trim());
    const values = await Promise.all(list.map(i => countTokens(i.content)));
    const total = values.reduce((a, b) => a + b, 0);
    const slot = root?.querySelector('[data-total-tokens]');
    if (slot) slot.textContent = `≈ ${total} ток.`;
}

// ───────────────────────── modal ─────────────────────────

function openTextModal(id) {
    const prompt = getPrompt(id);
    if (!prompt) return;
    const known = MODULE_BY_ID[id];
    const host = root.querySelector('.sws-modal-host');
    host.innerHTML = `
        <div class="sws-modal">
            <div class="sws-modal-box">
                <div class="sws-modal-head">
                    <b>${esc(known?.title || prettyName(prompt.name))}</b>
                    <span class="sws-hint">${esc(prettyName(prompt.name))} · ${prompt.injection_position === 1 ? `в чате, глубина ${prompt.injection_depth}` : 'в начале промпта'}</span>
                    <button class="sws-btn sws-btn-icon sws-btn-ghost" data-action="modal-close" aria-label="Закрыть"><i class="fa-solid fa-xmark"></i></button>
                </div>
                <textarea class="sws-textarea text_pole" data-role="prompt-text" readonly spellcheck="false">${esc(prompt.content || '')}</textarea>
                <div class="sws-modal-actions">
                    <button class="sws-btn" data-action="modal-edit"><i class="fa-solid fa-pen"></i>Редактировать</button>
                    <button class="sws-btn sws-btn-primary" data-action="modal-save" data-id="${esc(id)}" hidden><i class="fa-solid fa-check"></i>Применить текст</button>
                    <button class="sws-btn" data-action="native-edit" data-id="${esc(id)}" title="Открыть штатный редактор Prompt Manager (роль, позиция, глубина)"><i class="fa-solid fa-up-right-from-square"></i>Редактор ST</button>
                    <button class="sws-btn sws-btn-ghost" data-action="copy" data-text="${esc(prompt.content || '')}"><i class="fa-solid fa-copy"></i>Копировать</button>
                </div>
            </div>
        </div>`;
}

async function promptText(title, placeholder = '') {
    const ctx = getContext();
    if (typeof ctx.callGenericPopup === 'function' && ctx.POPUP_TYPE) {
        const value = await ctx.callGenericPopup(title, ctx.POPUP_TYPE.INPUT, placeholder, { rows: 6 });
        return typeof value === 'string' ? value : null;
    }
    return window.prompt(title, placeholder);
}

async function confirmBox(text) {
    const ctx = getContext();
    if (typeof ctx.callGenericPopup === 'function' && ctx.POPUP_TYPE) {
        return !!(await ctx.callGenericPopup(text, ctx.POPUP_TYPE.CONFIRM));
    }
    return window.confirm(text);
}

// ───────────────────────── events ─────────────────────────

function findProfile(kind, id) {
    if (kind === 'builtin') return BUILTIN_PROFILES.find(p => p.id === id);
    return (getSettings().customProfiles || []).find(p => p.id === id);
}

export function applyProfile(profile, { silent = false } = {}) {
    if (!profile) return 0;
    rememberUndo();
    const n = applyState(profile.state);
    if (!silent) {
        n ? toastr.success(`Профиль «${profile.name}»: изменено модулей — ${n}.`, 'SexWorld Suite')
            : toastr.info(`Профиль «${profile.name}» уже применён.`, 'SexWorld Suite');
    }
    if (!n) undoSnapshot = null;
    render();
    return n;
}

async function onClick(e) {
    if (e.target === root) {
        if (root.dataset.downOnBackdrop) closePanel();
        return;
    }
    const el = e.target.closest('[data-action]');
    if (!el || !root.contains(el) || el.tagName === 'INPUT') return;
    const action = el.dataset.action;
    const settings = getSettings();

    switch (action) {
        case 'close': closePanel(); break;
        case 'theme':
            settings.theme = root.dataset.theme === 'ink' ? 'paper' : 'ink';
            saveSettings();
            applyThemeBase(root);
            render();
            break;
        case 'set-theme':
            settings.theme = el.dataset.theme === 'paper' ? 'paper' : 'ink';
            saveSettings();
            applyThemeBase(root);
            render();
            break;
        case 'refresh': await refreshAlcoveInfo(); render(); break;
        case 'tab':
            currentTab = el.dataset.tab;
            settings.lastTab = currentTab;
            saveSettings();
            root.querySelector('.sws-content').scrollTop = 0;
            render();
            break;
        case 'save-preset': savePresetFile(); break;
        case 'undo':
            if (undoSnapshot) { applyState(undoSnapshot); undoSnapshot = null; toastr.info('Изменения отменены.', 'SexWorld Suite'); render(); }
            break;
        case 'select': {
            const id = el.dataset.id || null;
            selectInGroup(el.dataset.group, id, { syncLanguage: settings.syncLanguage });
            render();
            break;
        }
        case 'fix': {
            const issue = runDiagnostics({ alcove: alcoveInfo })[Number(el.dataset.index)];
            if (issue?.fix?.state) { applyState(issue.fix.state); render(); }
            else if (issue?.fix?.tab) { currentTab = issue.fix.tab; render(); }
            break;
        }
        case 'apply-profile': applyProfile(findProfile(el.dataset.kind, el.dataset.profile)); break;
        case 'alcove-setup': {
            const setup = ALCOVE_SETUPS.find(s => s.id === el.dataset.setup);
            if (setup) { rememberUndo(); applyState(setup.state); render(); }
            break;
        }
        case 'save-profile': {
            const input = root.querySelector('[data-role="profile-name"]');
            const name = input?.value.trim();
            if (!name) { toastr.warning('Введите название профиля.'); input?.focus(); return; }
            settings.customProfiles.push({ id: `p${Date.now().toString(36)}`, name, icon: 'fa-user-gear', desc: '', state: snapshotState() });
            saveSettings();
            toastr.success(`Профиль «${name}» сохранён.`, 'SexWorld Suite');
            render();
            break;
        }
        case 'overwrite-profile': {
            const p = findProfile('custom', el.dataset.profile);
            if (p && await confirmBox(`Перезаписать профиль «${p.name}» текущей настройкой?`)) {
                p.state = snapshotState(); saveSettings(); render();
            }
            break;
        }
        case 'delete-profile': {
            const p = findProfile('custom', el.dataset.profile);
            if (p && await confirmBox(`Удалить профиль «${p.name}»?`)) {
                settings.customProfiles = settings.customProfiles.filter(x => x.id !== p.id);
                for (const [k, v] of Object.entries(settings.charProfiles)) if (v === `custom:${p.id}`) delete settings.charProfiles[k];
                saveSettings(); render();
            }
            break;
        }
        case 'export-profile': {
            const p = findProfile('custom', el.dataset.profile);
            if (p) copyText(JSON.stringify({ sexworld_profile: 1, name: p.name, state: p.state }));
            break;
        }
        case 'import-profile': {
            const raw = await promptText('Вставьте JSON профиля:');
            if (!raw) return;
            try {
                const data = JSON.parse(raw);
                if (!data || typeof data.state !== 'object') throw new Error('нет поля state');
                const state = Object.fromEntries(Object.entries(data.state).filter(([k]) => typeof k === 'string').map(([k, v]) => [k, !!v]));
                settings.customProfiles.push({ id: `p${Date.now().toString(36)}`, name: String(data.name || 'Импортированный').slice(0, 60), icon: 'fa-file-import', desc: '', state });
                saveSettings(); render();
                toastr.success('Профиль импортирован.', 'SexWorld Suite');
            } catch (err) {
                toastr.error(`Не удалось прочитать JSON: ${err.message}`);
            }
            break;
        }
        case 'view': openTextModal(el.dataset.id); break;
        case 'modal-close': root.querySelector('.sws-modal')?.remove(); if (pendingRefresh) refresh(); break;
        case 'modal-edit': {
            const ta = root.querySelector('[data-role="prompt-text"]');
            ta.readOnly = false; ta.focus();
            el.hidden = true;
            root.querySelector('[data-action="modal-save"]').hidden = false;
            break;
        }
        case 'modal-save': {
            const ta = root.querySelector('[data-role="prompt-text"]');
            setContent(el.dataset.id, ta.value);
            root.querySelector('.sws-modal')?.remove();
            toastr.success('Текст промпта обновлён. Не забудьте «Сохранить в пресет».', 'SexWorld Suite');
            render();
            break;
        }
        case 'native-edit': {
            const id = el.dataset.id;
            closePanel();
            if (!openNativeEditor(id)) toastr.warning('Не удалось открыть редактор Prompt Manager.');
            break;
        }
        case 'copy': copyText(el.dataset.text || ''); break;
        case 'preview': showPreview(el.dataset.plaque); break;
        case 'preview-all': PLAQUES.forEach(p => { const h = root.querySelector(`[data-preview="${p.name}"]`); if (h && !h.firstChild) showPreview(p.name); }); break;
        case 'reset-launcher': settings.launcherPos = null; saveSettings(); document.dispatchEvent(new CustomEvent('sws:launcher')); break;
    }
}

function onChange(e) {
    const el = e.target;
    const settings = getSettings();
    if (el.dataset.action === 'toggle') {
        const id = el.dataset.id;
        if (MODULE_BY_ID[id]) {
            const group = ALL_GROUPS.find(g => g.options.some(o => o.id === id));
            if (group && el.checked) { selectInGroup(group.group, id, { syncLanguage: settings.syncLanguage }); render(); return; }
        }
        const switchedOff = el.checked ? activeConflicts(id) : [];
        setEnabled(id, el.checked);
        if (switchedOff.length) {
            const names = switchedOff.map(x => `«${MODULE_BY_ID[x]?.title || x}»`).join(', ');
            toastr.info(`${names} ${switchedOff.length > 1 ? 'выключены' : 'выключен'}: не сочетается с модулем «${MODULE_BY_ID[id]?.title || id}».`, 'SexWorld Suite', { timeOut: 4000 });
        }
        render();
        return;
    }
    if (el.dataset.setting) {
        settings[el.dataset.setting] = el.checked;
        saveSettings();
        if (el.dataset.setting === 'showLauncher') document.dispatchEvent(new CustomEvent('sws:launcher'));
        return;
    }
    switch (el.dataset.role) {
        case 'all-mode': allFilter.mode = el.value; render(); break;
        case 'all-spacers': allFilter.spacers = el.checked; render(); break;
        case 'bind-profile': {
            const character = getCurrentCharacter();
            if (!character) return;
            if (el.value) settings.charProfiles[character.avatar] = el.value;
            else delete settings.charProfiles[character.avatar];
            saveSettings();
            toastr.info(el.value ? 'Профиль привязан к персонажу.' : 'Привязка снята.', 'SexWorld Suite');
            break;
        }
    }
}

let searchTimer = null;
function onInput(e) {
    if (e.target.dataset.role !== 'all-search') return;
    allFilter.query = e.target.value;
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
        const input = root?.querySelector('[data-role="all-search"]');
        const pos = input?.selectionStart;
        render();
        const again = root?.querySelector('[data-role="all-search"]');
        if (again) { again.focus(); try { again.setSelectionRange(pos, pos); } catch { /* ignore */ } }
    }, 200);
}

function copyText(text) {
    const done = () => toastr.success('Скопировано.', '', { timeOut: 1500 });
    if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(done, () => fallbackCopy(text, done));
    else fallbackCopy(text, done);
}

function fallbackCopy(text, done) {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); done(); } catch { toastr.error('Не удалось скопировать.'); }
    ta.remove();
}

export { findProfile };
