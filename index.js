// SexWorld Suite — панель-навигатор для пресета SexWorld (SillyTavern, Chat Completion).

import { eventSource, event_types } from './src/st.js';
import { getSettings, saveSettings, getCurrentCharacter } from './src/settings.js';
import { openPanel, togglePanel, refresh, applyProfile, findProfile, ensureFonts } from './src/ui.js';
import { detectPreset, isReady } from './src/preset.js';

const LOG = '[SexWorld Suite]';

// ───────────────────────── плавающая кнопка ─────────────────────────

function setupLauncher() {
    let btn = document.getElementById('sws-launcher');
    const settings = getSettings();
    if (!settings.showLauncher) {
        btn?.remove();
        return;
    }
    if (!btn) {
        btn = document.createElement('div');
        btn.id = 'sws-launcher';
        btn.className = 'sws-launcher';
        btn.title = 'SexWorld Suite';
        btn.setAttribute('role', 'button');
        btn.setAttribute('aria-label', 'Открыть SexWorld Suite');
        btn.innerHTML = '<span>S</span>';
        ensureFonts();
        document.body.appendChild(btn);
        makeDraggable(btn);
    }
    placeLauncher(btn);
}

function placeLauncher(btn) {
    const pos = getSettings().launcherPos;
    if (pos && Number.isFinite(pos.x) && Number.isFinite(pos.y)) {
        const x = Math.min(Math.max(0, pos.x), window.innerWidth - (btn.offsetWidth || 48));
        const y = Math.min(Math.max(0, pos.y), window.innerHeight - (btn.offsetHeight || 62));
        Object.assign(btn.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
    } else {
        Object.assign(btn.style, { left: '', top: '', right: '', bottom: '' });
    }
}

function makeDraggable(btn) {
    let start = null;
    let moved = false;
    btn.addEventListener('pointerdown', (e) => {
        if (e.button !== 0) return;
        const rect = btn.getBoundingClientRect();
        start = { px: e.clientX, py: e.clientY, x: rect.left, y: rect.top };
        moved = false;
        btn.setPointerCapture(e.pointerId);
    });
    btn.addEventListener('pointermove', (e) => {
        if (!start) return;
        const dx = e.clientX - start.px;
        const dy = e.clientY - start.py;
        if (!moved && Math.hypot(dx, dy) < 6) return;
        moved = true;
        const x = Math.min(Math.max(0, start.x + dx), window.innerWidth - btn.offsetWidth);
        const y = Math.min(Math.max(0, start.y + dy), window.innerHeight - btn.offsetHeight);
        Object.assign(btn.style, { left: `${x}px`, top: `${y}px`, right: 'auto', bottom: 'auto' });
    });
    btn.addEventListener('pointerup', (e) => {
        if (!start) return;
        btn.releasePointerCapture(e.pointerId);
        if (moved) {
            const rect = btn.getBoundingClientRect();
            getSettings().launcherPos = { x: Math.round(rect.left), y: Math.round(rect.top) };
            saveSettings();
        } else {
            togglePanel();
        }
        start = null;
    });
    window.addEventListener('resize', () => placeLauncher(btn));
}

// ───────────────────────── меню и настройки ─────────────────────────

function addWandMenuItem() {
    const menu = document.getElementById('extensionsMenu');
    if (!menu || document.getElementById('sws-wand-item')) return;
    const item = document.createElement('div');
    item.id = 'sws-wand-item';
    item.className = 'list-group-item flex-container flexGap5 interactable';
    item.tabIndex = 0;
    item.innerHTML = '<div class="fa-solid fa-wand-magic-sparkles extensionsMenuExtensionButton"></div><span>SexWorld Suite</span>';
    item.addEventListener('click', () => openPanel());
    menu.appendChild(item);
}

function addSettingsDrawer() {
    const host = document.getElementById('extensions_settings2') || document.getElementById('extensions_settings');
    if (!host || document.getElementById('sws-settings')) return;
    const wrap = document.createElement('div');
    wrap.id = 'sws-settings';
    wrap.className = 'sws-settings';
    wrap.innerHTML = `
        <div class="inline-drawer">
            <div class="inline-drawer-toggle inline-drawer-header">
                <b><i class="fa-solid fa-wand-magic-sparkles"></i> SexWorld Suite</b>
                <div class="inline-drawer-icon fa-solid fa-circle-chevron-down down"></div>
            </div>
            <div class="inline-drawer-content">
                <p class="sws-settings-status" data-role="status"></p>
                <div class="flex-container">
                    <div class="menu_button menu_button_icon" data-open="home"><i class="fa-solid fa-wand-magic-sparkles"></i><span>Открыть панель</span></div>
                    <div class="menu_button menu_button_icon" data-open="profiles"><i class="fa-solid fa-layer-group"></i><span>Профили</span></div>
                    <div class="menu_button menu_button_icon" data-open="help"><i class="fa-solid fa-gear"></i><span>Настройки</span></div>
                </div>
            </div>
        </div>`;
    wrap.addEventListener('click', (e) => {
        const b = e.target.closest('[data-open]');
        if (b) openPanel(b.dataset.open);
    });
    host.appendChild(wrap);
    updateSettingsStatus();
}

function updateSettingsStatus() {
    const node = document.querySelector('#sws-settings [data-role="status"]');
    if (!node) return;
    if (!isReady()) { node.textContent = 'Ожидаю загрузку Prompt Manager…'; return; }
    node.textContent = detectPreset().isSexWorld
        ? 'Пресет SexWorld найден и активен.'
        : 'Активный пресет — не SexWorld. Выберите его в «AI Response Configuration».';
}

// ───────────────────────── профиль персонажа ─────────────────────────

let lastAppliedFor = null;

function onChatChanged() {
    const settings = getSettings();
    if (!settings.autoApplyCharProfile) return;
    const character = getCurrentCharacter();
    if (!character || character.avatar === lastAppliedFor) return;
    lastAppliedFor = character.avatar;
    const bound = settings.charProfiles[character.avatar];
    if (!bound || !isReady() || !detectPreset().isSexWorld) return;
    const [kind, ...rest] = bound.split(':');
    const profile = findProfile(kind, rest.join(':'));
    if (!profile) return;
    const n = applyProfile(profile, { silent: true });
    if (n) toastr.info(`Применён профиль «${profile.name}» для ${character.name}.`, 'SexWorld Suite', { timeOut: 3000 });
}

// ───────────────────────── init ─────────────────────────

let refreshTimer = null;
function scheduleRefresh() {
    clearTimeout(refreshTimer);
    refreshTimer = setTimeout(() => {
        refresh();
        updateSettingsStatus();
    }, 150);
}

jQuery(() => {
    try {
        getSettings();
        setupLauncher();
        addWandMenuItem();
        addSettingsDrawer();

        document.addEventListener('sws:launcher', setupLauncher);

        const on = (name, fn) => { if (name) eventSource.on(name, fn); };
        on(event_types.SETTINGS_UPDATED, scheduleRefresh);
        on(event_types.OAI_PRESET_CHANGED_AFTER, scheduleRefresh);
        on(event_types.PRESET_CHANGED, scheduleRefresh);
        on(event_types.MAIN_API_CHANGED, scheduleRefresh);
        on(event_types.SETTINGS_LOADED_AFTER, () => { scheduleRefresh(); addWandMenuItem(); });
        on(event_types.CHAT_CHANGED, () => { onChatChanged(); scheduleRefresh(); });

        console.log(`${LOG} загружен`);
    } catch (err) {
        console.error(`${LOG} ошибка инициализации`, err);
    }
});
