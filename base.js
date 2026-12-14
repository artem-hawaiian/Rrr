(function () {
    'use strict';

    const ZOMBIE_WALK_URL = 'kvasake walk.gif';
    const ZOMBIE_EAT_URL = 'kvasake 67.gif';
    const CONE_ZOMBIE_WALK_URL = 'konys idet.gif';
    const CONE_ZOMBIE_EAT_URL = 'kvasake konys eat.gif';

    const IMAGES = {
        sunflower: '9870.gif',
        peashooter: 'goroxidle.gif',
        peashooter_fallback: 'https://fortport.ru',
        peashooter_shoot: 'gorox boom.gif',
        zombie: ZOMBIE_WALK_URL,
        zombie_eat: ZOMBIE_EAT_URL,
        cone_zombie: CONE_ZOMBIE_WALK_URL,
        cone_zombie_eat: CONE_ZOMBIE_EAT_URL,
        projectile: 'yshlepak gun.webp',
        mower: 'frisk.webp',
        sun: 'https://cdn-icons-png.flaticon.com/512/2720/2720081.png',
        grass1: 'trava.webp',
        grass2: 'trava2.webp',
        egg: 'egg.webp',
        egg_cracked: 'egg2.webp',
        egg_broken: 'egg3.webp',
        egg_dead: 'egg4.webp',
        particle: 'egg damage.webp',
        ushlepok_idle: 'amamam.gif',
        ushlepok_bite: 'улепок кусает.gif',
        ushlepok_chew: 'ушлепок ест.gif',
        ushlepok_shoot: 'vis.gif',
        krumi1: 'круми1.png',
        krumi2: 'круми2.png',
        krumi3: 'круми3.png',
        krumi4: 'круми4.png',
        mina_sleep: 'mina sleep.webp',
        mina_armed: 'mina.webp',
        explosion: 'boom123.gif',
        loil: 'loil.png',
        zondre_head: 'loil.png',
        shovel: 'лопата.png',
        brick: 'кирпич.png',
        echpochmak: 'эчпочмак.gif',
        echpochmak_slot: 'э.png'
    };

    const AUDIO_FILES = {
        background: 'plants_vs_zombies_04 - Grasswalk.mp3',
        sunPickup: 'plants-vs-zombies-sun-pickup.mp3',
        seedPacket: 'plants-vs-zombies-seed-packet-sound.mp3',
        planting: 'plants-vs-zombies-planting-sound.mp3',
        hit: 'plants-vs-zombies-hit.mp3',
        chomp: 'chomp.mp3',
        chomp2: 'chomp2.mp3',
        boom: 'boom.mp3',
        gameover: 'gameover.mp3',
        win: 'win.mp3',
        pause: 'pause.mp3',
        buy: 'buy.mp3',
        zombie: 'zombie.mp3',
        money: 'money.mp3',
        coin: 'coin.mp3',
        click: 'click.mp3'
    };

    const PLANT_COOLDOWNS = {
        sunflower: 7500,
        peashooter: 7500,
        egg: 30000,
        ushlepok: 7500,
        mina: 30000
    };
    const CONE_HP = 380;
    const ZOMBIE_HP = 200;
    const USHLEPOK_CHEW_TIME = 40000;
    const USHLEPOK_BITE_TIME = 1000;
    const USHLEPOK_SHOOT_DELAY = 1250;
    const USHLEPOK_SHOOT_DAMAGE = 45;
    const USHLEPOK_RANGE_CELLS = 2;
    const EGG_KRUMI_CHANCE = 0.03;
    const MINA_ARM_TIME = 15000;
    const MINA_DAMAGE = 600;
    const MINA_DAMAGE_SECOND = 600;
    const MINA_SECOND_HIT_DELAY = 500;
    const MINA_HP = 300;
    const ALL_PLANT_TYPES = ['sunflower', 'peashooter', 'egg', 'ushlepok', 'mina'];
    const TOTAL_ZOMBIES = 10;

    class AudioManager {
        constructor() {
            this.sounds = {};
            this.backgroundMusic = null;
            this.menuMusic = null;
            this.musicEnabled = true;
            this.soundsEnabled = true;
            this.initAudio();
        }
        initAudio() {
            for (const [key, file] of Object.entries(AUDIO_FILES)) {
                const audio = new Audio(file);
                audio.preload = 'auto';
                this.sounds[key] = audio;
            }
            this.backgroundMusic = this.sounds.background;
            this.backgroundMusic.loop = true;
            this.backgroundMusic.volume = 0.3;
            this.menuMusic = new Audio('menu.mp3');
            this.menuMusic.loop = true;
            this.menuMusic.volume = 0.3;
        }
        toggleMusic() {
            this.musicEnabled = !this.musicEnabled;
            if (!this.musicEnabled) {
                this.menuMusic.pause();
                this.backgroundMusic.pause();
            } else {
                const menuOverlay = document.getElementById('menuOverlay');
                const inMenu = menuOverlay && !menuOverlay.classList.contains('hidden');
                const shopOpen = document.getElementById('shopPage') && document.getElementById('shopPage').classList.contains('open');
                const shop2Open = document.getElementById('shop2Page') && document.getElementById('shop2Page').classList.contains('open');
                const pauseMenu = document.getElementById('pauseMenu');
                const isPaused = pauseMenu && pauseMenu.classList.contains('open');
                if (shopOpen || shop2Open || isPaused) return this.musicEnabled;
                if (inMenu) this.playMenuMusic();
                else this.playBackground();
            }
            return this.musicEnabled;
        }
        toggleSound() {
            this.soundsEnabled = !this.soundsEnabled;
            return this.soundsEnabled;
        }
        playMenuMusic() {
            if (!this.musicEnabled) return;
            this.backgroundMusic.pause();
            if (this.menuMusic.paused) {
                this.menuMusic.currentTime = 0;
                this.menuMusic.play().catch(() => {});
            }
        }
        stopMenuMusic() {
            this.menuMusic.pause();
            this.menuMusic.currentTime = 0;
        }
        playBackground() {
            if (!this.musicEnabled) return;
            this.menuMusic.pause();
            if (this.backgroundMusic.paused) {
                this.backgroundMusic.currentTime = 0;
                this.backgroundMusic.play().catch(() => {});
            }
        }
        stopBackground() {
            this.backgroundMusic.pause();
            this.backgroundMusic.currentTime = 0;
        }
        playSound(soundKey) {
            if (!this.soundsEnabled) return;
            const sound = this.sounds[soundKey];
            if (sound) {
                sound.currentTime = 0;
                if (soundKey === 'zombie') sound.volume = 1.0;
                sound.play().catch(() => {});
            }
        }
        playChomp() {
            if (!this.soundsEnabled) return;
            const sounds = [this.sounds.chomp, this.sounds.chomp2];
            const randomSound = sounds[Math.floor(Math.random() * sounds.length)];
            if (randomSound) {
                randomSound.currentTime = 0;
                randomSound.play().catch(() => {});
            }
        }
    }

    class Game {
        constructor() {
            this.sunCount = 150;
            this.selectedPlant = null;
            this.selectedTool = null;
            this.gameRunning = false;
            this.isPaused = false;
            this.rows = 5;
            this.cols = 9;
            this.plants = [];
            this.zombies = [];
            this.projectiles = [];
            this.mowers = [];
            this.suns = [];
            this.intervals = [];
            this.timeouts = [];
            this.audioManager = new AudioManager();
            this.cellWidth = 0;
            this.cellHeight = 0;
            this.gameContainer = document.getElementById('gameContainer');
            this.plantCooldowns = { sunflower: 0, peashooter: 0, egg: 0, ushlepok: 0, mina: 0 };
            this._scale = 1;
            this._zoom = 1;
            this.totalZombies = TOTAL_ZOMBIES;
            this.spawnedZombies = 0;
            this.killedZombies = 0;
            this.firstZombieEntered = false;
            this.roundWon = false;
            this.spawnTimeout = null;
            this._gameOverTimeout = null;
            this.toolCooldowns = { shovel: 0, brick: 0 };
            this.currentRound = 1;
            this.mainWaveZombies = TOTAL_ZOMBIES;
            this.bonusWaveZombies = 0;
            this.bonusWaveSpawned = false;
            this.zoneZombies = ['normal', 'cone'];
            this.currentLocationConfig = null;
            this.coins = 0;
            this.isNight = false;
            this.nightOverlay = document.getElementById('nightOverlay');
            this.hawaiiOverlay = document.getElementById('hawaiiOverlay');

            this.dom = {
                ghostPlant: document.getElementById('ghostPlant'),
                lawn: document.getElementById('lawn'),
                sunCount: document.getElementById('sunCount'),
                loadingScreen: document.getElementById('loadingScreen'),
                loadingProgress: document.getElementById('loadingProgress'),
                loadingBarFill: document.getElementById('loadingBarFill'),
                loadingZombie: document.getElementById('loadingZombie'),
                loadingFile: document.getElementById('loadingFile'),
                splashScreen: document.getElementById('splashScreen'),
                menuOverlay: document.getElementById('menuOverlay'),
                startBtn: document.getElementById('startBtn'),
                pauseBtn: document.getElementById('pauseBtn'),
                pauseMenu: document.getElementById('pauseMenu'),
                resumeBtn: document.getElementById('resumeBtn'),
                musicToggleBtn: document.getElementById('musicToggleBtn'),
                musicToggleImg: document.getElementById('musicToggleImg'),
                soundToggleBtn: document.getElementById('soundToggleBtn'),
                soundToggleImg: document.getElementById('soundToggleImg'),
                resetProgressBtnPause: document.getElementById('resetProgressBtnPause'),
                progressContainer: document.getElementById('progressContainer'),
                progressBar: document.getElementById('progressBar'),
                progressHead: document.getElementById('progressHead'),
                seedBank: document.getElementById('seedBank'),
                zoomIn: document.getElementById('zoomIn'),
                zoomOut: document.getElementById('zoomOut'),
                gameOverScreen: document.getElementById('gameOverScreen'),
                lawnContainer: document.querySelector('.lawn-container'),
                topBar: document.querySelector('.top-bar'),
                toolsPanel: document.getElementById('toolsPanel')
            };

            this.adjustScale();
            window.addEventListener('resize', () => this.adjustScale(), { passive: true });
            this.init();
            this.preloadAssets();
        }

        adjustScale() {
            const visualW = (window.visualViewport && window.visualViewport.width) || document.documentElement.clientWidth || window.innerWidth;
            const visualH = (window.visualViewport && window.visualViewport.height) || document.documentElement.clientHeight || window.innerHeight;
            const scale = Math.min(visualW / 1280, visualH / 800) * this._zoom;
            this.gameContainer.style.setProperty('--game-scale', scale);
            this._scale = scale;
            this.recalcCellSize();
        }

        recalcCellSize() {
            const firstCell = this.dom.lawn.querySelector('.cell');
            if (firstCell) {
                const rect = firstCell.getBoundingClientRect();
                this.cellWidth = rect.width / (this._scale || 1);
                this.cellHeight = rect.height / (this._scale || 1);
            }
        }

        preloadAssets() {
            const loadingEl = document.getElementById('loadingScreen');
            const splashEl = document.getElementById('splashScreen');
            const menuEl = document.getElementById('menuOverlay');
            const hideLoadingAndShowMenu = () => {
                try { if (loadingEl) loadingEl.classList.add('hidden'); } catch (e) {}
                try { if (splashEl) splashEl.classList.remove('hidden'); } catch (e) {}
                setTimeout(() => {
                    try { if (splashEl) splashEl.classList.add('hidden'); } catch (e) {}
                    try {
                        if (menuEl) { menuEl.classList.remove('hidden'); menuEl.style.display = ''; }
                    } catch (e) {}
                    try { if (this.audioManager) this.audioManager.playMenuMusic(); } catch (e) {}
                }, 1200);
            };
            try {
                const progressEl = this.dom && this.dom.loadingProgress;
                const barFill = this.dom && this.dom.loadingBarFill;
                const barZombie = this.dom && this.dom.loadingZombie;
                const fileEl = this.dom && this.dom.loadingFile;
                if (progressEl) progressEl.textContent = 'Загрузка…';
                if (barFill) barFill.style.width = '100%';
                if (barZombie) barZombie.style.left = '100%';
                if (fileEl) fileEl.textContent = 'Готово';
            } catch (e) {}
            setTimeout(hideLoadingAndShowMenu, 1500);
        }

        setupSplashAndMenu() {
            const splash = document.getElementById('splashScreen');
            const menu = document.getElementById('menuOverlay');
            if (splash) splash.classList.remove('hidden');
            setTimeout(() => {
                if (splash) splash.classList.add('hidden');
                if (menu) { menu.classList.remove('hidden'); menu.style.display = ''; }
                try { if (this.audioManager) this.audioManager.playMenuMusic(); } catch (e) {}
            }, 1200);
        }

        init() {
            if (this.dom.lawn) {
                this.dom.lawn.innerHTML = '';
                this.plants = [];
                for (let r = 0; r < this.rows; r++) {
                    const rowEl = document.createElement('div');
                    rowEl.className = 'row';
                    rowEl.dataset.row = r;
                    const rowArr = [];
                    for (let c = 0; c < this.cols; c++) {
                        const cell = document.createElement('div');
                        cell.className = 'cell';
                        cell.dataset.row = r;
                        cell.dataset.col = c;
                        cell.style.backgroundImage = `url(${(r + c) % 2 === 0 ? IMAGES.grass1 : IMAGES.grass2})`;
                        cell.addEventListener('click', () => this.onCellClick(r, c));
                        rowEl.appendChild(cell);
                        rowArr.push(null);
                    }
                    this.plants.push(rowArr);
                    this.dom.lawn.appendChild(rowEl);
                }
                this.mowers = [];
                for (let r = 0; r < this.rows; r++) {
                    const rowEl = document.querySelector(`.row[data-row="${r}"]`);
                    if (!rowEl) continue;
                    const mower = document.createElement('img');
                    mower.src = IMAGES.mower;
                    mower.className = 'mower';
                    mower.style.left = '-15px';
                    mower.style.bottom = '5px';
                    rowEl.appendChild(mower);
                    this.mowers.push({ row: r, element: mower, active: false, used: false });
                }
            }
            this.renderSeedBank();
            if (this.dom.sunCount) this.dom.sunCount.textContent = this.sunCount;
            this.createBottomBar();

            const startBtn = document.getElementById('startBtn');
            if (startBtn) startBtn.addEventListener('click', () => {
                if (window.Locations) window.Locations.openMenu();
            });
            const shopBtn = document.getElementById('shopBtn');
            if (shopBtn) shopBtn.addEventListener('click', () => {
                if (window.Shop) window.Shop.open();
            });
            const shop2Btn = document.getElementById('shop2Btn');
            if (shop2Btn) shop2Btn.addEventListener('click', () => {
                if (window.Shop2) window.Shop2.open();
            });

            if (this.dom.pauseBtn) this.dom.pauseBtn.addEventListener('click', () => this.togglePause());
            if (this.dom.resumeBtn) this.dom.resumeBtn.addEventListener('click', () => this.togglePause());
            if (this.dom.musicToggleBtn) this.dom.musicToggleBtn.addEventListener('click', () => {
                const enabled = this.audioManager.toggleMusic();
                this.dom.musicToggleImg.src = enabled ? 'дада.png' : 'нетнет.png';
            });
            if (this.dom.soundToggleBtn) this.dom.soundToggleBtn.addEventListener('click', () => {
                const enabled = this.audioManager.toggleSound();
                this.dom.soundToggleImg.src = enabled ? 'дада.png' : 'нетнет.png';
            });
            if (this.dom.resetProgressBtnPause) this.dom.resetProgressBtnPause.addEventListener('click', () => {
                if (confirm('Сбросить весь прогресс?')) { localStorage.removeItem('pvm_account_v1'); location.reload(); }
            });
            if (this.dom.zoomIn) this.dom.zoomIn.addEventListener('click', () => { this._zoom = Math.min(2, this._zoom + 0.1); this.adjustScale(); });
            if (this.dom.zoomOut) this.dom.zoomOut.addEventListener('click', () => { this._zoom = Math.max(0.5, this._zoom - 0.1); this.adjustScale(); });
        }

        createBottomBar() {
            const bar = document.createElement('div');
            bar.id = 'bottomBar';
            bar.style.cssText = 'position:absolute;left:0;right:0;bottom:0;height:44px;display:flex;align-items:center;justify-content:flex-start;padding:0 12px;background:rgba(0,0,0,0.55);color:#fff;font-weight:900;font-size:16px;z-index:400;pointer-events:auto;';
            bar.innerHTML = `
                <div style="display:flex;align-items:center;gap:8px;">
                    <img src="${IMAGES.coin}" style="width:22px;height:22px;object-fit:contain;">
                    <span id="bottomCoins">0</span>
                </div>
            `;
            if (this.gameContainer) this.gameContainer.appendChild(bar);
            this.dom.bottomCoins = document.getElementById('bottomCoins');
        }

        updateBottomCoins() {
            if (this.dom.bottomCoins) this.dom.bottomCoins.textContent = this.coins;
        }

        renderSeedBank() {
            const bank = this.dom.seedBank;
            if (!bank) return;
            bank.innerHTML = '';
            const order = ['sunflower', 'peashooter', 'egg', 'ushlepok', 'mina'];
            order.forEach(type => {
                const seed = document.createElement('div');
                seed.className = 'seed';
                seed.dataset.type = type;
                const img = document.createElement('img');
                img.src = this.getPlantImage(type);
                const cost = document.createElement('div');
                cost.className = 'cost';
                cost.textContent = PLANT_COSTS[type];
                const cd = document.createElement('div');
                cd.className = 'seed-cooldown';
                cd.dataset.type = type;
                seed.appendChild(img);
                seed.appendChild(cd);
                seed.appendChild(cost);
                seed.addEventListener('click', () => {
                    if (this.sunCount < PLANT_COSTS[type]) return;
                    if (Date.now() < this.plantCooldowns[type]) return;
                    this.selectedPlant = type;
                    this.updateSeedSelection();
                });
                bank.appendChild(seed);
            });
        }

        getPlantImage(type) {
            return {
                sunflower: IMAGES.sunflower,
                peashooter: IMAGES.peashooter,
                egg: IMAGES.egg,
                ushlepok: IMAGES.ushlepok_idle,
                mina: IMAGES.mina_sleep
            }[type];
        }

        updateSeedSelection() {
            document.querySelectorAll('.seed').forEach(el => {
                el.classList.toggle('selected', el.dataset.type === this.selectedPlant);
            });
        }

        getCooldownMultiplier() { return this.isNight ? 1.05 : 1; }

        updateCooldowns() {
            const now = Date.now();
            const mult = this.getCooldownMultiplier();
            document.querySelectorAll('.seed').forEach(seed => {
                const type = seed.dataset.type;
                const cdEl = seed.querySelector('.seed-cooldown');
                const readyAt = this.plantCooldowns[type] || 0;
                const total = (PLANT_COOLDOWNS[type] || 1) * mult;
                const left = Math.max(0, readyAt - now);
                const pct = Math.min(100, (left / total) * 100);
                if (cdEl) cdEl.style.height = pct + '%';
                seed.classList.toggle('disabled', left > 0 || this.sunCount < PLANT_COSTS[type]);
            });
        }

        toggleDayNight() {
            this.isNight = !this.isNight;
            if (this.nightOverlay) this.nightOverlay.classList.toggle('active', this.isNight);
            this.updateCooldowns();
        }

        onCellClick(row, col) {
            if (!this.gameRunning || this.isPaused) return;
            if (!this.selectedPlant) return;
            if (this.plants[row][col]) return;
            const type = this.selectedPlant;
            const cost = PLANT_COSTS[type];
            if (this.sunCount < cost) return;
            if (Date.now() < this.plantCooldowns[type]) return;
            this.sunCount -= cost;
            this.dom.sunCount.textContent = this.sunCount;
            this.plantCooldowns[type] = Date.now() + PLANT_COOLDOWNS[type] * this.getCooldownMultiplier();
            this.plantOnCell(row, col, type);
            this.audioManager.playSound('planting');
            this.selectedPlant = null;
            this.updateSeedSelection();
            this.updateCooldowns();
        }

        startGameWithConfig(config) {
            this.currentLocationConfig = config;
            this.totalZombies = config.totalZombies || 8;
            this.zoneZombies = config.zombies || ['normal', 'cone'];
            this.spawnedZombies = 0;
            this.killedZombies = 0;
            this.currentRound = 1;
            if (config.location && config.location.overlay === 'hawaii' && this.hawaiiOverlay) {
                this.hawaiiOverlay.classList.add('active');
            } else if (this.hawaiiOverlay) {
                this.hawaiiOverlay.classList.remove('active');
            }
            this.startGame();
        }

        setZoneZombies(list) {
            this.zoneZombies = list || ['normal', 'cone'];
        }

        startGame() {
            this.gameRunning = true;
            this.isPaused = false;
            this.audioManager.playBackground();
            this.firstSpawnDelay = 8000;
            this.spawnTimeout = setTimeout(() => this.spawnLoop(), this.firstSpawnDelay);
            this.waveTimer = setInterval(() => {
                this.currentWave++;
                this.totalZombies += 4;
            }, 45000);
            this.skySunTimer = setInterval(() => {
                if (!this.gameRunning || this.isNight) return;
                if (this.spawnSkySun) this.spawnSkySun();
            }, 8000 + Math.random() * 4000);
            this.dayNightTimer = setInterval(() => {
                if (!this.gameRunning) return;
                if (Math.random() < 0.4) this.toggleDayNight();
            }, 30000);
            this.gameLoop = setInterval(() => {
                if (!this.gameRunning) return;
                this.checkPeashooters();
                this.checkSunflowers();
                this.checkUshlepoks();
                this.checkMinas();
                this.updateCooldowns();
            }, 100);
            this.intervals.push(this.gameLoop);
            this.intervals.push(this.waveTimer);
            this.intervals.push(this.skySunTimer);
            this.intervals.push(this.dayNightTimer);
        }

        spawnLoop() {
            if (!this.gameRunning) return;
            if (this.spawnedZombies < this.totalZombies) {
                this.spawnZombie();
                this.spawnedZombies++;
            }
            const base = Math.max(4000, 7000 - this.currentWave * 200);
            const delay = this.isNight ? Math.max(2500, base * 0.65) : base;
            this.spawnTimeout = setTimeout(() => this.spawnLoop(), delay);
        }

        togglePause() {
            if (!this.gameRunning) return;
            this.isPaused = !this.isPaused;
            if (this.dom.pauseMenu) this.dom.pauseMenu.classList.toggle('open', this.isPaused);
            if (this.isPaused) this.audioManager.stopBackground();
            else this.audioManager.playBackground();
        }

        cleanup() {
            this.gameRunning = false;
            clearTimeout(this.spawnTimeout);
            this.spawnTimeout = null;
            if (this.waveTimer) { clearInterval(this.waveTimer); this.waveTimer = null; }
            if (this.dayNightTimer) { clearInterval(this.dayNightTimer); this.dayNightTimer = null; }
            this.intervals.forEach(id => clearInterval(id));
            this.intervals = [];
            this.timeouts.forEach(id => clearTimeout(id));
            this.timeouts = [];
            this.projectiles.forEach(p => { p.active = false; if (p.element && p.element.parentNode) p.element.remove(); });
            this.projectiles = [];
            this.suns.forEach(s => { if (s.parentNode) s.remove(); });
            this.suns = [];
            if (this.nightOverlay) this.nightOverlay.classList.remove('active');
            if (this.hawaiiOverlay) this.hawaiiOverlay.classList.remove('active');
            this.isNight = false;
        }

        showEndScreen(kind) {
            if (kind === 'win') this.audioManager.playSound('win');
            else this.audioManager.playSound('gameover');
            this.dom.gameOverScreen.classList.remove('hidden');
            this.dom.gameOverScreen.onclick = () => { location.reload(); };
        }

        gameOver() {
            if (!this.gameRunning) return;
            this.cleanup();
            this.audioManager.stopBackground();
            this.showEndScreen('lose');
        }

        endGame() {
            if (!this.gameRunning) return;
            this.cleanup();
            this.audioManager.stopBackground();
            this.showEndScreen('win');
            if (window.Locations && window.Locations.onLevelComplete) {
                setTimeout(() => window.Locations.onLevelComplete(), 1500);
            }
        }
    }

    window.AudioManager = AudioManager;
    window.Game = Game;
    window.IMAGES = IMAGES;
    window.AUDIO_FILES = AUDIO_FILES;
    window.PLANT_COOLDOWNS = PLANT_COOLDOWNS;
    window.CONE_HP = CONE_HP;
    window.ZOMBIE_HP = ZOMBIE_HP;
    window.USHLEPOK_CHEW_TIME = USHLEPOK_CHEW_TIME;
    window.USHLEPOK_BITE_TIME = USHLEPOK_BITE_TIME;
    window.USHLEPOK_SHOOT_DELAY = USHLEPOK_SHOOT_DELAY;
    window.USHLEPOK_SHOOT_DAMAGE = USHLEPOK_SHOOT_DAMAGE;
    window.USHLEPOK_RANGE_CELLS = USHLEPOK_RANGE_CELLS;
    window.EGG_KRUMI_CHANCE = EGG_KRUMI_CHANCE;
    window.MINA_ARM_TIME = MINA_ARM_TIME;
    window.MINA_DAMAGE = MINA_DAMAGE;
    window.MINA_HP = MINA_HP;
    window.MINA_DAMAGE_SECOND = MINA_DAMAGE_SECOND;
    window.MINA_SECOND_HIT_DELAY = MINA_SECOND_HIT_DELAY;
    window.ALL_PLANT_TYPES = ALL_PLANT_TYPES;
    try {
        window.__game = new window.Game();
        setTimeout(() => { if (window.__game) window.__game.adjustScale(); }, 100);
        window.addEventListener('orientationchange', () => {
            setTimeout(() => { if (window.__game) window.__game.adjustScale(); }, 300);
        });
    } catch (e) {
        console.error('Game init error:', e);
        const loading = document.getElementById('loadingScreen');
        const menu = document.getElementById('menuOverlay');
        if (loading) loading.classList.add('hidden');
        if (menu) { menu.classList.remove('hidden'); menu.style.display = ''; }
    }
})();
