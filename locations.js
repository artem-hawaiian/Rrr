(function () {
    'use strict';

    const LOCATIONS = [
        { id: 'loc1', name: 'Фортпорт', icon: 'tutorial.gif', levels: 3, zombies: ['normal', 'cone'] },
        { id: 'loc2', name: 'Гавайи', icon: 'hawaii.gif', levels: 5, zombies: ['normal', 'cone', 'micro', 'kamikaze'], overlay: 'hawaii' },
        { id: 'loc3', name: 'Локация 3', icon: 'Lolk.gif', levels: 5, zombies: ['normal', 'cone', 'micro', 'kamikaze'] },
        { id: 'loc4', name: 'Локация 4', icon: 'Lolk.gif', levels: 5, zombies: ['normal', 'cone', 'micro', 'kamikaze', 'giga'] },
        { id: 'loc5', name: 'Локация 5', icon: 'Lolk.gif', levels: 5, zombies: ['normal', 'cone', 'micro', 'kamikaze', 'giga'] }
    ];

    function getProgress() {
        if (!window.Account || !window.Account.data) return {};
        if (!window.Account.data.locations) window.Account.data.locations = {};
        return window.Account.data.locations;
    }

    function isLocationUnlocked(locId) {
        if (locId === 'loc1') return true;
        const idx = LOCATIONS.findIndex(l => l.id === locId);
        if (idx <= 0) return false;
        const prev = LOCATIONS[idx - 1];
        const prog = getProgress()[prev.id] || { levelsDone: 0 };
        return prog.levelsDone >= prev.levels;
    }

    function markLevelDone(locId, levelNum) {
        const prog = getProgress();
        if (!prog[locId]) prog[locId] = { levelsDone: 0 };
        if (levelNum > prog[locId].levelsDone) prog[locId].levelsDone = levelNum;
        if (window.Account) window.Account.emit();
    }

    function getLocation(id) { return LOCATIONS.find(l => l.id === id) || LOCATIONS[0]; }

    function getLevelConfig(locId, levelNum) {
        const loc = getLocation(locId);
        return { location: loc, level: levelNum, zombies: loc.zombies, totalZombies: 8 + (levelNum - 1) * 4 };
    }

    let currentLocation = null;
    let currentLevel = 1;

    function playPauseSound() {
        if (window.__game && window.__game.audioManager) {
            window.__game.audioManager.playSound('pause');
        }
    }

    function openLocationMenu() {
        const menu = document.getElementById('menuOverlay');
        if (menu) { menu.classList.add('hidden'); menu.style.display = 'none'; }
        let locMenu = document.getElementById('locationMenu');
        if (!locMenu) {
            locMenu = document.createElement('div');
            locMenu.id = 'locationMenu';
            document.getElementById('gameContainer').appendChild(locMenu);
        }
        locMenu.style.display = 'flex';
        renderLocationMenu(locMenu);
    }

    function renderLocationMenu(container) {
        container.innerHTML = '';
        const title = document.createElement('h2');
        title.textContent = 'ВЫБЕРИ ЛОКАЦИЮ';
        title.style.cssText = 'color:#fff;font-size:32px;font-weight:900;margin-bottom:20px;text-shadow:2px 2px 4px #000;';
        container.appendChild(title);
        const grid = document.createElement('div');
        grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:20px;max-width:900px;width:100%;';
        LOCATIONS.forEach(loc => {
            const unlocked = isLocationUnlocked(loc.id);
            const prog = getProgress()[loc.id] || { levelsDone: 0 };
            const card = document.createElement('div');
            card.style.cssText = `position:relative;background:#1a1a1a;border:3px solid ${unlocked ? '#8cd44a' : '#444'};border-radius:12px;padding:16px;display:flex;flex-direction:column;align-items:center;cursor:${unlocked ? 'pointer' : 'not-allowed'};opacity:${unlocked ? '1' : '0.6'};transition:transform .15s;`;
            card.innerHTML = `
                <img src="${loc.icon}" style="width:120px;height:120px;object-fit:contain;margin-bottom:10px;${unlocked ? '' : 'filter:grayscale(1);'}">
                <div style="color:#fff;font-weight:900;font-size:16px;text-align:center;">${loc.name}</div>
                <div style="color:#8cd44a;font-weight:700;font-size:13px;margin-top:4px;">${prog.levelsDone}/${loc.levels} ур.</div>
                ${unlocked ? '' : '<div style="color:#d40000;font-weight:900;font-size:12px;margin-top:6px;">НЕДОСТУПНО</div>'}
            `;
            card.addEventListener('click', () => {
                if (unlocked) openLevelMenu(loc.id);
                else playPauseSound();
            });
            if (unlocked) {
                card.addEventListener('mouseenter', () => card.style.transform = 'scale(1.05)');
                card.addEventListener('mouseleave', () => card.style.transform = 'scale(1)');
            }
            grid.appendChild(card);
        });
        container.appendChild(grid);
        const backBtn = document.createElement('button');
        backBtn.textContent = 'НАЗАД';
        backBtn.style.cssText = 'margin-top:24px;background:#d40000;color:#fff;border:2px solid #000;border-radius:6px;padding:10px 30px;font-weight:900;cursor:pointer;font-size:16px;';
        backBtn.addEventListener('click', () => {
            container.style.display = 'none';
            const menu = document.getElementById('menuOverlay');
            if (menu) { menu.classList.remove('hidden'); menu.style.display = ''; }
        });
        container.appendChild(backBtn);
    }

    function openLevelMenu(locId) {
        const container = document.getElementById('locationMenu');
        if (!container) return;
        container.innerHTML = '';
        const loc = getLocation(locId);
        const prog = getProgress()[locId] || { levelsDone: 0 };
        const title = document.createElement('h2');
        title.textContent = loc.name.toUpperCase();
        title.style.cssText = 'color:#fff;font-size:28px;font-weight:900;margin-bottom:20px;text-shadow:2px 2px 4px #000;';
        container.appendChild(title);
        const levelsRow = document.createElement('div');
        levelsRow.style.cssText = 'display:flex;flex-wrap:wrap;gap:16px;justify-content:center;max-width:800px;';
        for (let i = 1; i <= loc.levels; i++) {
            const unlocked = i <= prog.levelsDone + 1;
            const done = i <= prog.levelsDone;
            const btn = document.createElement('button');
            btn.textContent = i;
            btn.style.cssText = `width:80px;height:80px;border-radius:12px;font-size:28px;font-weight:900;cursor:${unlocked ? 'pointer' : 'not-allowed'};background:${done ? '#4c9a1c' : unlocked ? '#8cd44a' : '#444'};color:${unlocked ? '#fff' : '#888'};border:3px solid ${done ? '#fff200' : '#000'};transition:transform .15s;`;
            btn.addEventListener('click', () => {
                if (unlocked) startLevel(locId, i);
                else playPauseSound();
            });
            if (unlocked) {
                btn.addEventListener('mouseenter', () => btn.style.transform = 'scale(1.1)');
                btn.addEventListener('mouseleave', () => btn.style.transform = 'scale(1)');
            }
            levelsRow.appendChild(btn);
        }
        container.appendChild(levelsRow);
        const backBtn = document.createElement('button');
        backBtn.textContent = 'НАЗАД';
        backBtn.style.cssText = 'margin-top:24px;background:#d40000;color:#fff;border:2px solid #000;border-radius:6px;padding:10px 30px;font-weight:900;cursor:pointer;font-size:16px;';
        backBtn.addEventListener('click', () => openLocationMenu());
        container.appendChild(backBtn);
    }

    function startLevel(locId, levelNum) {
        currentLocation = locId;
        currentLevel = levelNum;
        const container = document.getElementById('locationMenu');
        if (container) container.style.display = 'none';
        window.__currentLocation = locId;
        window.__currentLevel = levelNum;
        if (window.__game) window.__game.startGameWithConfig(getLevelConfig(locId, levelNum));
    }

    function onLevelComplete() {
        if (currentLocation && currentLevel) markLevelDone(currentLocation, currentLevel);
        const container = document.getElementById('locationMenu');
        if (container) container.style.display = 'none';
        openLocationMenu();
    }

    window.Locations = {
        LOCATIONS, openMenu: openLocationMenu, openLevelMenu, startLevel, onLevelComplete,
        isLocationUnlocked, markLevelDone, getLocation, getLevelConfig,
        get currentLocation() { return currentLocation; },
        get currentLevel() { return currentLevel; }
    };
})();
