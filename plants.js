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

    function getUpgrades() {
        if (window.Account && window.Account.data && window.Account.data.upgrades) {
            return window.Account.data.upgrades;
        }
        return { damage: {}, health: {}, cooldown: 0, chew: 0, boom: 0 };
    }
    function getDamageBonus(type) {
        const up = getUpgrades();
        const cards = (up.damage && up.damage[type]) ? up.damage[type] : 0;
        return cards * 10;
    }
    function getHealthBonus(type) {
        const up = getUpgrades();
        const cards = (up.health && up.health[type]) ? up.health[type] : 0;
        if (type === 'egg') return cards * 200;
        return cards * 25;
    }
    function getChewReduction() {
        const up = getUpgrades();
        return Math.min(0.6, (up.chew || 0) * 0.15);
    }
    function getBoomLevel() {
        const up = getUpgrades();
        return up.boom || 0;
    }

    Game.prototype.plantOnCell = function (row, col, type) {
        const cell = this.dom.lawn.querySelector(`.cell[data-row="${row}"][data-col="${col}"]`);
        const plant = document.createElement('img');
        let imgSrc;
        let plantData;
        const dmgBonus = getDamageBonus(type);
        const hpBonus = getHealthBonus(type);

        if (type === 'sunflower') {
            imgSrc = IMAGES.sunflower;
            plantData = { type: 'sunflower', element: plant, lastShot: 0, lastSun: Date.now(), hp: 100 + hpBonus, maxHp: 100 + hpBonus, firstSunDelay: 5000 + Math.random() * 2000, firstSunDone: false, isShooting: false, row, col, dmgBonus };
        } else if (type === 'peashooter') {
            imgSrc = IMAGES.peashooter;
            plant.onerror = function () { this.src = IMAGES.peashooter_fallback; };
            plantData = { type: 'peashooter', element: plant, lastShot: 0, lastSun: Date.now(), hp: 100 + hpBonus, maxHp: 100 + hpBonus, firstSunDelay: 0, firstSunDone: true, isShooting: false, row, col, originalSrc: imgSrc, dmgBonus };
        } else if (type === 'egg') {
            const isKrumi = Math.random() < EGG_KRUMI_CHANCE;
            imgSrc = isKrumi ? IMAGES.krumi1 : IMAGES.egg;
            plantData = { type: 'egg', element: plant, lastShot: 0, lastSun: Date.now(), hp: 4000 + hpBonus, maxHp: 4000 + hpBonus, firstSunDelay: 0, firstSunDone: true, isShooting: false, phase: 1, row, col, isKrumi, dmgBonus };
        } else if (type === 'ushlepok') {
            imgSrc = IMAGES.ushlepok_idle;
            plantData = { type: 'ushlepok', element: plant, hp: 300 + hpBonus, maxHp: 300 + hpBonus, row, col, state: 'idle', chewEndTime: 0, originalSrc: imgSrc, dmgBonus };
        } else if (type === 'mina') {
            imgSrc = IMAGES.mina_sleep;
            plantData = { type: 'mina', element: plant, hp: MINA_HP + hpBonus, maxHp: MINA_HP + hpBonus, row, col, armed: false, armTime: Date.now() + MINA_ARM_TIME, exploded: false, dmgBonus };
        }
        plant.src = imgSrc;
        plant.className = 'plant' + (type === 'ushlepok' ? ' ushlepok' : '') + (type === 'mina' ? ' mina mina-sleep' : '');
        cell.appendChild(plant);
        cell.classList.add('occupied');
        this.plants[row][col] = plantData;
    };

    Game.prototype.updateEggPhase = function (plantData, row, col) {
        if (plantData.type !== 'egg') return;
        const ratio = plantData.hp / plantData.maxHp;
        let newPhase;
        if (plantData.hp <= 0) newPhase = 4;
        else if (ratio > 0.66) newPhase = 1;
        else if (ratio > 0.33) newPhase = 2;
        else newPhase = 3;
        if (newPhase !== plantData.phase) {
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
        }
   
