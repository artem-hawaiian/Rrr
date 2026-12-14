(function () {
    'use strict';

    const STORAGE_KEY = 'pvm_account_v1';
    const DEFAULT_NICK = 'аноним';
    const NICK_MAX = 20;

    function loadAccount() {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (raw) return JSON.parse(raw);
        } catch (e) {}
        const acc = {
            nick: DEFAULT_NICK, avatar: 'avatar/avatar1.png', coins: 0, round: 1,
            progress: { zombiesKilled: 0, gamesPlayed: 0, bestWave: 0 },
            purchasedPlants: [], equippedPlant: null, locations: {}
        };
        saveAccount(acc);
        return acc;
    }

    function saveAccount(acc) {
        try { localStorage.setItem(STORAGE_KEY, JSON.stringify(acc)); } catch (e) {}
    }

    const Account = {
        data: null,
        listeners: [],
        init() {
            this.data = loadAccount();
            if (typeof this.data.nick !== 'string') this.data.nick = DEFAULT_NICK;
            if (this.data.nick.length > NICK_MAX) this.data.nick = this.data.nick.slice(0, NICK_MAX);
            if (!this.data.avatar) this.data.avatar = 'avatar/avatar1.png';
            if (typeof this.data.coins !== 'number') this.data.coins = 0;
            if (typeof this.data.round !== 'number') this.data.round = 1;
            if (!this.data.progress) this.data.progress = { zombiesKilled: 0, gamesPlayed: 0, bestWave: 0 };
            if (!Array.isArray(this.data.purchasedPlants)) this.data.purchasedPlants = [];
            if (!this.data.locations) this.data.locations = {};
            saveAccount(this.data);
            this.render();
            const resetBtn = document.getElementById('resetProgressBtn');
            if (resetBtn) {
                resetBtn.addEventListener('click', () => {
                    if (confirm('Сбросить весь прогресс?')) {
                        localStorage.removeItem(STORAGE_KEY);
                        location.reload();
                    }
                });
            }
        },
        onChange(fn) { this.listeners.push(fn); },
        emit() {
            saveAccount(this.data);
            this.render();
            this.listeners.forEach(fn => { try { fn(this.data); } catch (e) {} });
        },
        get nick() { return this.data.nick; },
        get avatar() { return this.data.avatar; },
        get coins() { return this.data.coins; },
        setNick(nick) {
            nick = (nick || '').trim();
            if (!nick) nick = DEFAULT_NICK;
            if (nick.length > NICK_MAX) nick = nick.slice(0, NICK_MAX);
            this.data.nick = nick;
            this.emit();
        },
        addCoins(n) { this.data.coins = Math.max(0, this.data.coins + n); this.emit(); },
        spendCoins(n) { if (this.data.coins < n) return false; this.data.coins -= n; this.emit(); return true; },
        addKill() { this.data.progress.zombiesKilled++; this.emit(); },
        exportProgress() {
            const data = JSON.stringify(this.data, null, 2);
            const blob = new Blob([data], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'pvm_progress.json';
            a.click();
            URL.revokeObjectURL(url);
        },
        importProgress(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => {
                    try {
                        const parsed = JSON.parse(reader.result);
                        if (!parsed || typeof parsed !== 'object') throw new Error('bad');
                        this.data = parsed;
                        if (!this.data.locations) this.data.locations = {};
                        if (!Array.isArray(this.data.purchasedPlants)) this.data.purchasedPlants = [];
                        if (typeof this.data.coins !== 'number') this.data.coins = 0;
                        if (!this.data.progress) this.data.progress = { zombiesKilled: 0, gamesPlayed: 0, bestWave: 0 };
                        saveAccount(this.data);
                        this.emit();
                        resolve(true);
                    } catch (e) { reject(e); }
                };
                reader.onerror = reject;
                reader.readAsText(file);
            });
        },
        render() {}
    };

    window.Account = Account;
    document.addEventListener('DOMContentLoaded', () => Account.init());
})();
