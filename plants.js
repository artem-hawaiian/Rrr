(function () {
    'use strict';

    const Game = window.Game;
    const IMAGES = window.IMAGES;
    const MINA_ARM_TIME = window.MINA_ARM_TIME;
    const MINA_DAMAGE = window.MINA_DAMAGE;
    const MINA_HP = window.MINA_HP;
    const MINA_DAMAGE_SECOND = window.MINA_DAMAGE_SECOND;
    const MINA_SECOND_HIT_DELAY = window.MINA_SECOND_HIT_DELAY;
    const EGG_KRUMI_CHANCE = window.EGG_KRUMI_CHANCE;
    const USHLEPOK_CHEW_TIME = window.USHLEPOK_CHEW_TIME;
    const USHLEPOK_BITE_TIME = window.USHLEPOK_BITE_TIME;
    const USHLEPOK_SHOOT_DELAY = window.USHLEPOK_SHOOT_DELAY;
    const USHLEPOK_SHOOT_DAMAGE = window.USHLEPOK_SHOOT_DAMAGE;
    const USHLEPOK_RANGE_CELLS = window.USHLEPOK_RANGE_CELLS;

    Game.prototype.plantOnCell = function (row, col, type) {
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        const plant = document.createElement('img');
        let imgSrc, plantData;
        if (type === 'sunflower') {
            imgSrc = IMAGES.sunflower;
            plantData = { type: 'sunflower', element: plant, lastSun: Date.now(), hp: 100, maxHp: 100, firstSunDelay: 5000 + Math.random() * 2000, firstSunDone: false, row, col };
        } else if (type === 'peashooter') {
            imgSrc = IMAGES.peashooter;
            plant.onerror = function () { this.src = IMAGES.peashooter_fallback; };
            plantData = { type: 'peashooter', element: plant, lastShot: 0, hp: 100, maxHp: 100, row, col, originalSrc: imgSrc };
        } else if (type === 'egg') {
            const isKrumi = Math.random() < EGG_KRUMI_CHANCE;
            imgSrc = isKrumi ? IMAGES.krumi1 : IMAGES.egg;
            plantData = { type: 'egg', element: plant, hp: 4000, maxHp: 4000, phase: 1, row, col, isKrumi };
        } else if (type === 'ushlepok') {
            imgSrc = IMAGES.ushlepok_idle;
            plantData = { type: 'ushlepok', element: plant, hp: 300, maxHp: 300, row, col, state: 'idle', chewEndTime: 0, originalSrc: imgSrc };
        } else if (type === 'mina') {
            imgSrc = IMAGES.mina_sleep;
            plantData = { type: 'mina', element: plant, hp: MINA_HP, maxHp: MINA_HP, row, col, armed: false, armTime: Date.now() + MINA_ARM_TIME, exploded: false };
        }
        plant.src = imgSrc;
        plant.className = 'plant' + (type === 'ushlepok' ? ' ushlepok' : '') + (type === 'mina' ? ' mina mina-sleep' : '');
        cell.appendChild(plant);
        cell.classList.add('occupied');
        this.plants[row][col] = plantData;
    };

    Game.prototype.updateEggPhase = function (plantData) {
        if (plantData.type !== 'egg') return;
        const ratio = plantData.hp / plantData.maxHp;
        let newPhase;
        if (plantData.hp <= 0) newPhase = 4;
        else if (ratio > 0.66) newPhase = 1;
        else if (ratio > 0.33) newPhase = 2;
        else newPhase = 3;
        if (newPhase === plantData.phase) return;
        plantData.phase = newPhase;
        const el = plantData.element;
        if (plantData.isKrumi) {
            if (newPhase === 1) { el.src = IMAGES.krumi1; el.classList.remove('egg-black'); }
            else if (newPhase === 2) { el.src = IMAGES.krumi2; el.classList.remove('egg-black'); }
            else if (newPhase === 3) { el.src = IMAGES.krumi3; el.classList.add('egg-black'); }
            else if (newPhase === 4) { el.src = IMAGES.krumi4; el.classList.add('egg-black'); }
        } else {
            el.classList.remove('egg-black');
            if (newPhase === 1) { el.src = IMAGES.egg; el.classList.remove('phase-2', 'phase-3'); }
            else if (newPhase === 2) { el.src = IMAGES.egg_cracked; el.classList.add('phase-2'); el.classList.remove('phase-3'); }
            else if (newPhase === 3) { el.src = IMAGES.egg_broken; el.classList.remove('phase-2'); el.classList.add('phase-3'); }
            else if (newPhase === 4) { el.src = IMAGES.egg_dead; el.classList.remove('phase-2', 'phase-3'); }
        }
    };

    Game.prototype.spawnParticle = function (row, col) {
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        if (!cell) return;
        const p = document.createElement('img');
        p.src = IMAGES.particle;
        p.className = 'particle';
        p.style.left = `calc(50% + ${(Math.random() - 0.5) * 30}px)`;
        p.style.top = `calc(50% + ${(Math.random() - 0.5) * 30}px)`;
        p.style.setProperty('--tx', (Math.random() - 0.5) * 80 + 'px');
        p.style.setProperty('--ty', (Math.random() - 0.5) * 80 - 30 + 'px');
        cell.appendChild(p);
        setTimeout(() => { if (p.parentNode) p.remove(); }, 800);
    };

    Game.prototype.spawnSunFromPlant = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData || plantData.type !== 'sunflower') return;
        plantData.element.classList.add('sun-flash');
        setTimeout(() => {
            if (!this.gameRunning || !plantData.element.parentNode) return;
            const sun = document.createElement('img');
            sun.src = IMAGES.sun;
            sun.className = 'sun';
            const plantRect = plantData.element.getBoundingClientRect();
            const rowEl = document.querySelector(`.row[data-row="${row}"]`);
            const rowRect = rowEl.getBoundingClientRect();
            sun.style.left = `${(plantRect.left - rowRect.left + plantRect.width / 2 - 30) / (this._scale || 1)}px`;
            sun.style.top = `${(plantRect.top - rowRect.top + plantRect.height / 2 - 30) / (this._scale || 1)}px`;
            sun.addEventListener('click', (e) => { e.stopPropagation(); this.collectSun(sun); });
            rowEl.appendChild(sun);
            this.suns.push(sun);
            setTimeout(() => {
                if (sun.parentNode) {
                    sun.classList.add('sun-fade-out');
                    setTimeout(() => { if (sun.parentNode) sun.remove(); }, 500);
                }
            }, 2000);
        }, 1500);
        setTimeout(() => { if (plantData.element) plantData.element.classList.remove('sun-flash'); }, 1500);
    };

    Game.prototype.spawnSkySun = function () {
        if (!this.gameRunning) return;
        const row = Math.floor(Math.random() * this.rows);
        const col = Math.floor(Math.random() * this.cols);
        const rowEl = document.querySelector(`.row[data-row="${row}"]`);
        if (!rowEl) return;
        const sun = document.createElement('img');
        sun.src = IMAGES.sun;
        sun.className = 'sun';
        const targetX = col * this.cellWidth + this.cellWidth / 2 - 20;
        const targetY = this.cellHeight / 2 - 20;
        sun.style.left = `${targetX}px`;
        sun.style.top = '-60px';
        sun.style.opacity = '0';
        sun.addEventListener('click', (e) => { e.stopPropagation(); this.collectSun(sun); });
        rowEl.appendChild(sun);
        this.suns.push(sun);
        requestAnimationFrame(() => {
            sun.style.transition = 'top 1.2s ease-out, opacity .4s ease';
            sun.style.top = `${targetY}px`;
            sun.style.opacity = '1';
        });
        setTimeout(() => {
            if (sun.parentNode) {
                sun.classList.add('sun-fade-out');
                setTimeout(() => { if (sun.parentNode) sun.remove(); }, 500);
            }
        }, 9000);
    };

    Game.prototype.collectSun = function (el) {
        if (!el.parentNode) return;
        this.sunCount += 25;
        this.dom.sunCount.textContent = this.sunCount;
        this.audioManager.playSound('sunPickup');
        el.remove();
        const idx = this.suns.indexOf(el);
        if (idx > -1) this.suns.splice(idx, 1);
        this.updateCooldowns();
    };

    Game.prototype.shootProjectile = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData) return;
        const originalSrc = plantData.originalSrc || IMAGES.peashooter;
        plantData.element.src = IMAGES.peashooter_shoot;
        plantData.element.onerror = function () { this.src = IMAGES.peashooter_fallback; };
        setTimeout(() => {
            if (plantData.element.parentNode) {
                plantData.element.src = originalSrc;
                plantData.element.onerror = function () { this.src = IMAGES.peashooter_fallback; };
            }
        }, 1030);
        setTimeout(() => {
            if (!this.gameRunning) return;
            const projectile = document.createElement('img');
            projectile.src = IMAGES.projectile;
            projectile.className = 'projectile';
            const centerX = col * this.cellWidth + this.cellWidth / 2 + 10;
            const centerY = this.cellHeight / 2;
            projectile.style.left = `${centerX}px`;
            projectile.style.top = `${centerY - 14}px`;
            const rowEl = document.querySelector(`.row[data-row="${row}"]`);
            rowEl.appendChild(projectile);
            const projectileObj = { row, x: centerX, element: projectile, active: true, damage: 20 };
            this.projectiles.push(projectileObj);
            const interval = setInterval(() => {
                if (!projectileObj.active || !this.gameRunning) { clearInterval(interval); return; }
                projectileObj.x += 8;
                projectileObj.element.style.left = `${projectileObj.x}px`;
                this.zombies.forEach(zombie => {
                    if (zombie.row === row && zombie.alive && Math.abs(projectileObj.x - zombie.x) < 30) {
                        projectileObj.active = false;
                        projectileObj.element.remove();
                        this.audioManager.playSound('hit');
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, projectileObj.damage);
                    }
                });
                if (projectileObj.x > 1300) {
                    projectileObj.active = false;
                    projectileObj.element.remove();
                    clearInterval(interval);
                }
            }, 30);
            this.intervals.push(interval);
        }, 500);
    };

    Game.prototype.ushlepokShoot = function (row, col) {
        if (!this.gameRunning) return;
        const plantData = this.plants[row][col];
        if (!plantData || plantData.type !== 'ushlepok') return;
        plantData.element.src = IMAGES.ushlepok_shoot;
        setTimeout(() => {
            if (plantData.element.parentNode && plantData.state === 'shoot') {
                plantData.element.src = IMAGES.ushlepok_idle;
            }
        }, 1500);
        setTimeout(() => {
            if (!this.gameRunning) return;
            const projectile = document.createElement('img');
            projectile.src = IMAGES.projectile;
            projectile.className = 'projectile';
            const centerX = col * this.cellWidth + this.cellWidth / 2 + 10;
            const centerY = this.cellHeight / 2;
            projectile.style.left = `${centerX}px`;
            projectile.style.top = `${centerY - 14}px`;
            const rowEl = document.querySelector(`.row[data-row="${row}"]`);
            rowEl.appendChild(projectile);
            const projectileObj = { row, x: centerX, element: projectile, active: true, damage: USHLEPOK_SHOOT_DAMAGE };
            this.projectiles.push(projectileObj);
            const interval = setInterval(() => {
                if (!projectileObj.active || !this.gameRunning) { clearInterval(interval); return; }
                projectileObj.x += 8;
                projectileObj.element.style.left = `${projectileObj.x}px`;
                this.zombies.forEach(zombie => {
                    if (zombie.row === row && zombie.alive && Math.abs(projectileObj.x - zombie.x) < 30) {
                        projectileObj.active = false;
                        projectileObj.element.remove();
                        this.audioManager.playSound('hit');
                        this.flashElement(zombie.element, 'flash-white', 300);
                        this.damageZombie(zombie, projectileObj.damage);
                    }
                });
                if (projectileObj.x > 1300) {
                    projectileObj.active = false;
                    projectileObj.element.remove();
                    clearInterval(interval);
                }
            }, 30);
            this.intervals.push(interval);
        }, USHLEPOK_SHOOT_DELAY);
    };

    Game.prototype.flashElement = function (el, cls, ms) {
        if (!el) return;
        el.classList.add(cls);
        setTimeout(() => { if (el) el.classList.remove(cls); }, ms);
    };

    Game.prototype.checkUshlepoks = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const plant = this.plants[r][c];
                if (!plant || plant.type !== 'ushlepok') continue;
                if (plant.state === 'idle') {
                    for (const zombie of this.zombies) {
                        if (!zombie.alive || zombie.row !== r) continue;
                        const plantX = c * this.cellWidth;
                        const dist = zombie.x - plantX;
                        if (dist >= 0 && dist <= USHLEPOK_RANGE_CELLS * this.cellWidth) {
                            plant.state = 'bite';
                            plant.element.src = IMAGES.ushlepok_bite;
                            const captured = zombie;
                            setTimeout(() => {
                                if (this.plants[r][c] !== plant) return;
                                if (captured.alive) this.damageZombie(captured, 500);
                                plant.state = 'chew';
                                plant.element.src = IMAGES.ushlepok_chew;
                                plant.chewEndTime = Date.now() + USHLEPOK_CHEW_TIME;
                            }, USHLEPOK_BITE_TIME);
                            break;
                        }
                    }
                } else if (plant.state === 'chew') {
                    if (now >= plant.chewEndTime) {
                        plant.state = 'shoot';
                        this.ushlepokShoot(r, c);
                        setTimeout(() => {
                            if (this.plants[r][c] === plant && plant.state === 'shoot') {
                                plant.state = 'idle';
                                plant.element.src = IMAGES.ushlepok_idle;
                            }
                        }, 1500);
                    }
                }
            }
        }
    };

    Game.prototype.checkPeashooters = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            const hasZombie = this.zombies.some(z => z.row === r && z.alive && z.hasEntered);
            if (hasZombie) {
                for (let c = 0; c < this.cols; c++) {
                    if (this.plants[r][c] && this.plants[r][c].type === 'peashooter') {
                        if (now - this.plants[r][c].lastShot >= 1500) {
                            this.plants[r][c].lastShot = now;
                            this.shootProjectile(r, c);
                        }
                    }
                }
            }
        }
    };

    Game.prototype.checkSunflowers = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const plant = this.plants[r][c];
                if (plant && plant.type === 'sunflower') {
                    if (!plant.firstSunDone) {
                        if (now - plant.lastSun >= plant.firstSunDelay) {
                            plant.firstSunDone = true;
                            plant.lastSun = now;
                            this.spawnSunFromPlant(r, c);
                        }
                    } else if (now - plant.lastSun >= 24000) {
                        plant.lastSun = now;
                        this.spawnSunFromPlant(r, c);
                    }
                }
            }
        }
    };

    Game.prototype.explodeMina = function (row, col, mina) {
        if (mina.exploded) return;
        mina.exploded = true;
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        const explosion = document.createElement('img');
        explosion.src = IMAGES.explosion;
        explosion.className = 'explosion';
        if (cell) {
            explosion.style.left = '50%';
            explosion.style.top = '50%';
            cell.appendChild(explosion);
            setTimeout(() => { if (explosion.parentNode) explosion.remove(); }, 800);
        }
        this.audioManager.playSound('boom');
        this.zombies.slice().forEach(zombie => {
            if (!zombie.alive) return;
            const zombieCol = Math.floor(zombie.x / this.cellWidth);
            if (zombie.row === row && zombieCol === col) this.damageZombie(zombie, 99999);
        });
        if (mina.element && mina.element.parentNode) mina.element.remove();
        this.plants[row][col] = null;
        if (cell) cell.classList.remove('occupied');
    };

    Game.prototype.checkMinas = function () {
        const now = Date.now();
        for (let r = 0; r < this.rows; r++) {
            for (let c = 0; c < this.cols; c++) {
                const mina = this.plants[r][c];
                if (!mina || mina.type !== 'mina' || mina.exploded) continue;
                if (!mina.armed) {
                    if (now >= mina.armTime) {
                        mina.armed = true;
                        mina.element.src = IMAGES.mina_armed;
                        mina.element.classList.remove('mina-sleep');
                        mina.element.classList.add('mina-armed');
                    }
                    continue;
                }
                for (const zombie of this.zombies) {
                    if (!zombie.alive || zombie.row !== r) continue;
                    const zombieCol = Math.floor(zombie.x / this.cellWidth);
                    if (zombieCol === c) { this.explodeMina(r, c, mina); break; }
                }
            }
        }
    };
})();
