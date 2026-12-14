(function () {
    'use strict';

    const Game = window.Game;
    const IMAGES = window.IMAGES;
    const CONE_HP = window.CONE_HP;
    const ZOMBIE_HP = window.ZOMBIE_HP;

    const ZOMBIE_TYPES = {
        normal:   { img: IMAGES.zombie,        eat: IMAGES.zombie_eat,        hp: ZOMBIE_HP, speed: 0.67, dmg: 25,  scale: 1,   coinMin: 1, coinMax: 3, coinChance: 0.12 },
        cone:     { img: IMAGES.cone_zombie,   eat: IMAGES.cone_zombie_eat,   hp: CONE_HP,   speed: 0.67, dmg: 25,  scale: 1,   coinMin: 1, coinMax: 3, coinChance: 0.15 },
        giga:     { img: IMAGES.giga_walk,     eat: IMAGES.giga_attack,       hp: 3000,      speed: 0.55, dmg: 1000, scale: 1.4, coinMin: 1, coinMax: 3, coinChance: 0.35 },
        micro:    { img: IMAGES.micro_walk,    eat: IMAGES.micro_eat,         hp: 60,        speed: 1.15, dmg: 15,  scale: 0.5, coinMin: 1, coinMax: 3, coinChance: 0.08 },
        kamikaze: { img: IMAGES.kamikaze_walk, eat: IMAGES.kamikaze_walk,     hp: 500,       speed: 0.45, dmg: 50,  scale: 1,   coinMin: 1, coinMax: 3, coinChance: 0.10, kamikaze: true }
    };

    window.ZOMBIE_TYPES = ZOMBIE_TYPES;

    Game.prototype.spawnZombie = function () {
        if (!this.gameRunning) return;
        const row = Math.floor(Math.random() * this.rows);
        const allowed = this.zoneZombies || ['normal', 'cone'];
        let typeKey = 'normal';
        const rnd = Math.random();
        if (allowed.includes('giga') && rnd < 0.05) typeKey = 'giga';
        else if (allowed.includes('micro') && rnd < 0.20) typeKey = 'micro';
        else if (allowed.includes('kamikaze') && rnd < 0.32) typeKey = 'kamikaze';
        else if (allowed.includes('cone') && rnd < 0.60) typeKey = 'cone';
        else typeKey = allowed[Math.floor(Math.random() * allowed.length)] || 'normal';

        const t = ZOMBIE_TYPES[typeKey];
        const rowEl = document.querySelector(`.row[data-row="${row}"]`);
        const rowRect = rowEl.getBoundingClientRect();
        const scale = this._scale || 1;
        const logicalRowWidth = rowRect.width / scale;
        const logicalRowHeight = rowRect.height / scale;
        const startX = logicalRowWidth + this.cellWidth * 1.5;
        const zombie = document.createElement('img');
        zombie.src = t.img;
        zombie.className = 'zombie';
        const zw = 100 * t.scale;
        const zh = 115 * t.scale;
        zombie.style.width = `${zw}px`;
        zombie.style.height = `${zh}px`;
        zombie.style.left = `${startX}px`;
        zombie.style.top = `${logicalRowHeight / 2 - zh / 2}px`;
        rowEl.appendChild(zombie);

        const zObj = {
            id: Date.now() + Math.random(), type: typeKey, row, x: startX,
            hp: t.hp, maxHp: t.hp, element: zombie, alive: true,
            speed: t.speed * 0.6, eating: false, damageInterval: null, eatingPlantCol: -1,
            hasEntered: false, dmg: t.dmg,
            coinMin: t.coinMin, coinMax: t.coinMax, coinChance: t.coinChance,
            kamikaze: !!t.kamikaze, scale: t.scale, width: zw, height: zh
        };
        this.zombies.push(zObj);
        this.moveZombie(zObj);
    };

    Game.prototype.moveZombie = function (zombie) {
        if (!zombie.alive || !this.gameRunning) return;
        const interval = setInterval(() => {
            if (!zombie.alive || !this.gameRunning) { clearInterval(interval); return; }
            if (!zombie.hasEntered) {
                const rightCol = this.cols - 1;
                const enterX = rightCol * this.cellWidth;
                if (zombie.x <= enterX + this.cellWidth) {
                    zombie.hasEntered = true;
                    if (!this.firstZombieEntered) {
                        this.firstZombieEntered = true;
                        this.audioManager.playSound('zombie');
                    }
                }
            }
            let hasPlant = false;
            for (let c = 0; c < this.cols; c++) {
                if (this.plants[zombie.row][c]) {
                    const plantX = c * this.cellWidth;
                    const zombieHitbox = { left: zombie.x, right: zombie.x + zombie.width, top: 0, bottom: zombie.height };
                    if (zombieHitbox.right > plantX && zombieHitbox.left < plantX + this.cellWidth) {
                        hasPlant = true;
                        if (!zombie.eating) {
                            zombie.eating = true;
                            zombie.eatingPlantCol = c;
                            zombie.element.src = ZOMBIE_TYPES[zombie.type].eat;
                            this.startEating(zombie, c);
                        }
                        break;
                    }
                }
            }
            if (!hasPlant) {
                if (zombie.eating) {
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    if (zombie.damageInterval) clearInterval(zombie.damageInterval);
                    zombie.element.src = ZOMBIE_TYPES[zombie.type].img;
                }
                zombie.x -= zombie.speed;
                zombie.element.style.left = `${zombie.x}px`;
            }
            if (zombie.x < 0) {
                const mower = this.mowers.find(m => m.row === zombie.row && !m.used);
                if (mower) this.activateMower(zombie.row);
                else if (zombie.x < -this.cellWidth * 2) {
                    this.gameOver();
                    clearInterval(interval);
                    return;
                }
            }
        }, 50);
        this.intervals.push(interval);
    };

    Game.prototype.startEating = function (zombie, plantCol) {
        if (zombie.damageInterval) clearInterval(zombie.damageInterval);
        zombie.damageInterval = setInterval(() => {
            if (!zombie.alive || !this.gameRunning) { clearInterval(zombie.damageInterval); return; }
            const plant = this.plants[zombie.row][plantCol];
            if (plant) {
                this.audioManager.playChomp();
                plant.hp -= zombie.dmg;
                if (plant.type === 'egg') {
                    this.updateEggPhase(plant, zombie.row, plantCol);
                    this.spawnParticle(zombie.row, plantCol);
                } else {
                    this.flashElement(plant.element, 'flash-white', 300);
                }
                if (plant.type === 'mina' && plant.armed) {
                    this.explodeMina(zombie.row, plantCol, plant);
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    clearInterval(zombie.damageInterval);
                    zombie.element.src = ZOMBIE_TYPES[zombie.type].img;
                    return;
                }
                if (zombie.kamikaze) {
                    this.kamikazeExplode(zombie);
                    return;
                }
                if (plant.hp <= 0) {
                    if (plant.type === 'egg') {
                        this.updateEggPhase(plant, zombie.row, plantCol);
                        setTimeout(() => {
                            if (plant.element.parentNode) plant.element.remove();
                            this.plants[zombie.row][plantCol] = null;
                            const cell = document.querySelector(`.cell[data-row="${zombie.row}"][data-col="${plantCol}"]`);
                            if (cell) cell.classList.remove('occupied');
                        }, 500);
                    } else {
                        plant.element.remove();
                        this.plants[zombie.row][plantCol] = null;
                        const cell = document.querySelector(`.cell[data-row="${zombie.row}"][data-col="${plantCol}"]`);
                        if (cell) cell.classList.remove('occupied');
                    }
                    zombie.eating = false;
                    zombie.eatingPlantCol = -1;
                    clearInterval(zombie.damageInterval);
                    zombie.element.src = ZOMBIE_TYPES[zombie.type].img;
                }
            } else {
                zombie.eating = false;
                zombie.eatingPlantCol = -1;
                clearInterval(zombie.damageInterval);
                zombie.element.src = ZOMBIE_TYPES[zombie.type].img;
            }
        }, 1000);
        this.intervals.push(zombie.damageInterval);
    };

    Game.prototype.kamikazeExplode = function (zombie) {
        if (!zombie.alive) return;
        zombie.alive = false;
        if (zombie.damageInterval) clearInterval(zombie.damageInterval);
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${zombie.row}"][data-col="${Math.floor(zombie.x / this.cellWidth)}"]`);
        const ex = document.createElement('img');
        ex.src = IMAGES.explosion;
        ex.className = 'explosion';
        if (cell) {
            ex.style.left = '50%';
            ex.style.top = '50%';
            cell.appendChild(ex);
            setTimeout(() => { if (ex.parentNode) ex.remove(); }, 800);
        }
        this.audioManager.playSound('boom');
        this.zombies.slice().forEach(z => {
            if (!z.alive || !this.gameRunning) return;
            if (z.row === zombie.row && Math.abs(z.x - zombie.x) < this.cellWidth) this.damageZombie(z, 99999);
        });
        for (let c = 0; c < this.cols; c++) {
            if (this.plants[zombie.row][c]) {
                const plantX = c * this.cellWidth;
                if (Math.abs(plantX - zombie.x) < this.cellWidth) {
                    const p = this.plants[zombie.row][c];
                    if (p.element.parentNode) p.element.remove();
                    this.plants[zombie.row][c] = null;
                    const cellEl = this.dom.lawn.querySelector(`.cell[data-row="${zombie.row}"][data-col="${c}"]`);
                    if (cellEl) cellEl.classList.remove('occupied');
                }
            }
        }
        if (zombie.element.parentNode) zombie.element.remove();
        const idx = this.zombies.indexOf(zombie);
        if (idx > -1) this.zombies.splice(idx, 1);
        this.onZombieKilled(zombie);
    };

    Game.prototype.damageZombie = function (zombie, amount) {
        if (!zombie.alive) return;
        if (zombie.type === 'cone') {
            zombie.hp -= amount;
            if (zombie.hp <= ZOMBIE_HP) {
                zombie.type = 'normal';
                zombie.hp = ZOMBIE_HP;
                const t = ZOMBIE_TYPES.normal;
                zombie.element.src = t.img;
                zombie.maxHp = t.hp;
            }
        } else {
            zombie.hp -= amount;
        }
        if (zombie.hp <= 0) {
            zombie.alive = false;
            if (zombie.damageInterval) clearInterval(zombie.damageInterval);
            if (zombie.element.parentNode) zombie.element.remove();
            const idx = this.zombies.indexOf(zombie);
            if (idx > -1) this.zombies.splice(idx, 1);
            this.onZombieKilled(zombie);
        }
    };

    Game.prototype.onZombieKilled = function (zombie) {
        this.killedZombies++;
        if (window.Tickets) window.Tickets.onZombieKilled(zombie.row, zombie.x);
        const chance = zombie.coinChance || 0.1;
        if (Math.random() < chance) {
            const amount = Math.floor(Math.random() * (zombie.coinMax - zombie.coinMin + 1)) + zombie.coinMin;
            this.coins += amount;
            this.updateBottomCoins();
            this.audioManager.playSound('coin');
        }
        this.updateProgressBar();
        if (this.gameRunning && this.killedZombies >= this.totalZombies && this.spawnedZombies >= this.totalZombies) {
            this.endGame();
        }
    };

    Game.prototype.updateProgressBar = function () {
        if (this.dom.progressContainer) {
            this.dom.progressContainer.style.display = 'block';
            const total = Math.max(1, this.totalZombies);
            const progress = Math.min(1, this.killedZombies / total);
            this.dom.progressBar.style.width = (progress * 100) + '%';
            this.dom.progressHead.style.right = (progress * 100) + '%';
        }
    };

    Game.prototype.activateMower = function (row) {
        const mower = this.mowers.find(m => m.row === row);
        if (!mower || mower.active || mower.used) return;
        mower.active = true;
        mower.used = true;
        let x = -15;
        const interval = setInterval(() => {
            if (!this.gameRunning) { clearInterval(interval); return; }
            x += 10;
            mower.element.style.left = `${x}px`;
            this.zombies.forEach(zombie => {
                if (zombie.row === row && zombie.alive) {
                    if (Math.abs(x - zombie.x) < 40) {
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, 200);
                    }
                }
            });
            if (x > 1300) {
                clearInterval(interval);
                mower.element.remove();
            }
        }, 50);
        this.intervals.push(interval);
    };
})();
