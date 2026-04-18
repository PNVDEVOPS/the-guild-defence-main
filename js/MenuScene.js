/**
 * MENUSCENE — Main Menu, Level Select, Talents, Weapons Shop, Loadout Picker, Artifacts
 */
class MenuScene extends Phaser.Scene {
    constructor() { super({ key: 'MenuScene' }); }

    create() {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var prog = window.gameProgress || {};
        this.prog = prog;

        // Background
        var bg = this.add.graphics();
        bg.fillGradientStyle(0x0d0716, 0x0d0716, 0x1a0e2e, 0x1a0e2e);
        bg.fillRect(0, 0, W, H);
        // Stars
        for (var s = 0; s < 40; s++) {
            bg.fillStyle(0xffeedd, 0.15 + Math.random() * 0.3);
            bg.fillRect(Math.floor(Math.random() * W), Math.floor(Math.random() * H), 1, 1);
        }

        // Title
        this.add.text(W/2, 40, 'THE GUILD DEFENCE', {
            fontSize: '16px', color: '#f0c866', fontFamily: FONT,
            stroke: '#1a0e0a', strokeThickness: 4
        }).setOrigin(0.5);

        // Gems display
        this.gemsText = this.add.text(W-20, 12, 'Gems: ' + (prog.gems || 0), {
            fontSize: '8px', color: '#66aaee', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(1, 0);

        // Gold display
        this.goldText = this.add.text(W-20, 28, 'Gold: ' + (prog.gold || 0), {
            fontSize: '8px', color: '#f0c866', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(1, 0);

        this.currentView = 'menu';
        this.container = this.add.container(0, 0);
        // Reset loadout picker state
        this.ldWeapons = null;
        this.ldMages = null;
        this.ldLevelNum = null;
        this.showMainMenu();
    }

    clearContainer() {
        this.container.removeAll(true);
    }

    showMainMenu() {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;

        this.createMenuButton(W/2, H/2 - 28, 'ИГРАТЬ', '#aaee88', 0x2a4a1a, 0x6a9a3a, function() {
            self.showLevelSelect();
        });

        this.createMenuButton(W/2, H/2 + 40, 'СНАРЯЖЕНИЕ', '#f0c866', 0x3a2a0e, 0x8a6a2a, function() {
            self.showLoadoutPicker(null);
        });

        // Tester mode toggle (bottom center)
        var tMode = !!(prog.testerMode);
        var tmBg = this.add.graphics();
        tmBg.fillStyle(tMode ? 0x1a4a1a : 0x1a1a1a, 0.8);
        tmBg.fillRect(W/2 - 60, H - 36, 120, 26);
        tmBg.lineStyle(1, tMode ? 0x44aa44 : 0x444444, 0.7);
        tmBg.strokeRect(W/2 - 60, H - 36, 120, 26);
        this.container.add(tmBg);
        var tmBtn = this.add.rectangle(W/2, H - 23, 120, 26, 0x000000, 0).setInteractive({useHandCursor: true});
        tmBtn.on('pointerdown', function() {
            prog.testerMode = !tMode;
            window.gameProgress = prog;
            saveGameProgress();
            self.showMainMenu();
        });
        this.container.add(tmBtn);
        this.container.add(this.add.text(W/2, H - 23, tMode ? '🔧 ТЕСТ: ВКЛ' : '🔧 ТЕСТ: ВЫКЛ', {
            fontSize: '7px', fontFamily: FONT, color: tMode ? '#88ee88' : '#888888', stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5));
    }

    createMenuButton(x, y, text, textColor, bgColor, borderColor, callback) {
        var bg = this.add.graphics();
        bg.fillStyle(bgColor, 0.8); bg.fillRect(x-80, y-18, 160, 36);
        bg.lineStyle(2, borderColor, 0.7); bg.strokeRect(x-80, y-18, 160, 36);
        bg.lineStyle(1, borderColor, 0.2); bg.strokeRect(x-78, y-16, 156, 32);
        this.container.add(bg);

        var btn = this.add.rectangle(x, y, 160, 36, 0x000000, 0).setInteractive({useHandCursor: true});
        btn.on('pointerdown', callback);
        this.container.add(btn);

        var txt = this.add.text(x, y, text, {fontSize: '10px', color: textColor, fontFamily: FONT}).setOrigin(0.5);
        this.container.add(txt);
    }

    showLevelSelect() {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        var unlocked = prog.unlockedLevels || [1];

        this.container.add(this.add.text(W/2, 70, 'SELECT LEVEL', {
            fontSize: '11px', color: '#f0c866', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 3
        }).setOrigin(0.5));

        var cols = 5, startX = 120, startY = 130, cellW = 150, cellH = 80;
        var levelKeys = Object.keys(CONFIG.LEVELS);

        for (var i = 0; i < levelKeys.length; i++) {
            var levelNum = parseInt(levelKeys[i]);
            var level = CONFIG.LEVELS[levelNum];
            var col = i % cols, row = Math.floor(i / cols);
            var x = startX + col * cellW, y = startY + row * cellH;
            var isUnlocked = unlocked.indexOf(levelNum) !== -1;
            var bestWave = (prog.bestWavePerLevel && prog.bestWavePerLevel[levelNum]) || 0;

            var bg = this.add.graphics();
            if (isUnlocked) {
                bg.fillStyle(0x2a1a0e, 0.8); bg.fillRect(x-60, y-28, 120, 56);
                bg.lineStyle(1, 0x6a4a2a, 0.6); bg.strokeRect(x-60, y-28, 120, 56);
            } else {
                bg.fillStyle(0x0a0a0a, 0.6); bg.fillRect(x-60, y-28, 120, 56);
                bg.lineStyle(1, 0x333333, 0.3); bg.strokeRect(x-60, y-28, 120, 56);
            }
            this.container.add(bg);

            var numColor = isUnlocked ? '#f0c866' : '#666666';
            this.container.add(this.add.text(x, y-12, (level.icon || '') + ' ' + levelNum, {fontSize: '11px', color: numColor, fontFamily: FONT}).setOrigin(0.5));
            this.container.add(this.add.text(x, y+8, level.name || '', {fontSize: '5px', color: isUnlocked ? '#aa9988' : '#444444', fontFamily: FONT}).setOrigin(0.5));
            if (bestWave > 0) {
                this.container.add(this.add.text(x, y+22, '🏆 ' + bestWave, {fontSize: '6px', color: '#f0c866', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2}).setOrigin(0.5));
            }

            if (!isUnlocked) {
                this.container.add(this.add.text(x+44, y-14, '🔒', {fontSize: '10px'}).setOrigin(0.5));
            }

            if (isUnlocked) {
                var btn = this.add.rectangle(x, y+2, 120, 56, 0x000000, 0).setInteractive({useHandCursor: true});
                (function(ln) {
                    btn.on('pointerdown', function() {
                        self.ldWeapons = null;
                        self.ldMages = null;
                        self.showLoadoutPicker(ln);
                    });
                })(levelNum);
                this.container.add(btn);
            }
        }

        this.createBackButton();
    }

    // =============================================
    // EQUIPMENT TABS — tab bar helper for equipment screens
    // =============================================
    drawEquipmentTabs(activeIdx) {
        var W = CONFIG.GAME_WIDTH, self = this;
        var tabs = ['ТАЛАНТЫ', 'ОРУЖИЕ', 'МАГИ', 'АРТЕФАКТЫ'];
        var cbs = [
            function() { self.showTalents(); },
            function() { self.showWeaponsShop(); },
            function() { self.showMageUpgrades(); },
            function() { self.showArtifacts(); }
        ];
        // Back to main menu (top-left, above title)
        var backBg = this.add.graphics();
        backBg.fillStyle(0x1a0e0a, 0.7); backBg.fillRect(10, 8, 60, 18);
        backBg.lineStyle(1, 0x6a3a1a, 0.5); backBg.strokeRect(10, 8, 60, 18);
        this.container.add(backBg);
        var backBtn = this.add.rectangle(40, 17, 60, 18, 0x000000, 0).setInteractive({ useHandCursor: true });
        this.container.add(backBtn);
        this.container.add(this.add.text(40, 17, '← МЕНЮ', {
            fontSize: '6px', fontFamily: FONT, color: '#cc8844', stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5));
        backBtn.on('pointerdown', function() { self.showMainMenu(); });
        // Tab buttons (below title)
        var tabW = Math.floor((W - 20) / 4), tabH = 20, tabY = 46;
        for (var i = 0; i < 4; i++) {
            var tx = 10 + i * tabW;
            var isActive = i === activeIdx;
            var tBg = this.add.graphics();
            tBg.fillStyle(isActive ? 0x334466 : 0x1a1a2a, isActive ? 0.9 : 0.7);
            tBg.fillRect(tx, tabY, tabW - 2, tabH);
            tBg.lineStyle(1, isActive ? 0x6699cc : 0x3a3a5a, 0.7);
            tBg.strokeRect(tx, tabY, tabW - 2, tabH);
            this.container.add(tBg);
            var tTxt = this.add.text(tx + (tabW - 2) / 2, tabY + tabH / 2, tabs[i], {
                fontSize: '6px', fontFamily: FONT,
                color: isActive ? '#aaccee' : '#666688',
                stroke: '#1a0e0a', strokeThickness: 2
            }).setOrigin(0.5);
            this.container.add(tTxt);
            if (!isActive) {
                var tBtn = this.add.rectangle(tx + (tabW - 2) / 2, tabY + tabH / 2, tabW - 2, tabH, 0x000000, 0).setInteractive({ useHandCursor: true });
                this.container.add(tBtn);
                (function(cb) { tBtn.on('pointerdown', cb); })(cbs[i]);
            }
        }
    }

    // =============================================
    // TALENTS — costs are in GOLD
    // =============================================
    showTalents() {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        var gold = prog.gold || 0;
        if (!prog.talents) prog.talents = {};

        this.drawEquipmentTabs(0);

        this.talentGoldText = this.add.text(W/2, 86, 'Gold: ' + gold, {
            fontSize: '7px', color: '#f0c866', fontFamily: FONT
        }).setOrigin(0.5);
        this.container.add(this.talentGoldText);

        var categories = ['ATTACK', 'DEFENSE', 'MAGIC'];
        var catColors = { ATTACK: '#ee6644', DEFENSE: '#44cc88', MAGIC: '#8888ee' };
        var catIcons = { ATTACK: '⚔️', DEFENSE: '🛡️', MAGIC: '✨' };
        var colWidth = 290, startX = 45, startY = 108;

        for (var c = 0; c < categories.length; c++) {
            var cat = categories[c];
            var cx = startX + c * colWidth;

            this.container.add(this.add.text(cx + 80, startY, catIcons[cat] + ' ' + cat, {
                fontSize: '8px', color: catColors[cat], fontFamily: FONT
            }).setOrigin(0.5));

            var talents = CONFIG.TALENTS[cat];
            var tKeys = Object.keys(talents);
            for (var t = 0; t < tKeys.length; t++) {
                var tk = tKeys[t];
                var talent = talents[tk];
                var ty = startY + 22 + t * 112;
                var currentLevel = (prog.talents[cat] && prog.talents[cat][tk]) || 0;
                var isMaxed = currentLevel >= talent.maxLevel;
                var cost = isMaxed ? 0 : talent.costPerLevel[currentLevel];
                var canAfford = gold >= cost && !isMaxed;

                var tbg = this.add.graphics();
                tbg.fillStyle(0x1a0e0a, 0.6); tbg.fillRect(cx, ty, colWidth - 20, 100);
                tbg.lineStyle(1, 0x6a4a2a, 0.3); tbg.strokeRect(cx, ty, colWidth - 20, 100);
                this.container.add(tbg);

                this.container.add(this.add.text(cx + 8, ty + 6, talent.icon + ' ' + talent.name, {
                    fontSize: '8px', color: '#d4c4a4', fontFamily: FONT
                }));

                // Talent effect description
                var effectDesc = '+' + Math.round(talent.effectPerLevel * 100) + '% per level';
                this.container.add(this.add.text(cx + 8, ty + 24, effectDesc, {
                    fontSize: '6px', color: '#888877', fontFamily: FONT
                }));

                // Level dots
                var dotX = cx + 8;
                for (var d = 0; d < talent.maxLevel; d++) {
                    var dotColor = d < currentLevel ? 0xf0c866 : 0x333333;
                    var dot = this.add.circle(dotX + d * 22, ty + 50, 8, dotColor);
                    if (d < currentLevel) dot.setStrokeStyle(1, 0xaa8844);
                    this.container.add(dot);
                    this.container.add(this.add.text(dotX + d * 22, ty + 50, '' + (d + 1), {fontSize: '5px', color: d < currentLevel ? '#1a0e0a' : '#444444', fontFamily: FONT}).setOrigin(0.5));
                }

                if (!isMaxed) {
                    this.container.add(this.add.text(cx + 8, ty + 72, '💰 ' + cost + ' золота', {
                        fontSize: '7px', color: canAfford ? '#88cc66' : '#cc4444', fontFamily: FONT
                    }));

                    if (canAfford) {
                        var buyBg = this.add.graphics();
                        buyBg.fillStyle(0x2a4a1a, 0.7); buyBg.fillRect(cx + colWidth - 74, ty + 66, 50, 20);
                        buyBg.lineStyle(1, 0x6a9a3a, 0.5); buyBg.strokeRect(cx + colWidth - 74, ty + 66, 50, 20);
                        this.container.add(buyBg);
                        var buyBtn = this.add.rectangle(cx + colWidth - 49, ty + 76, 50, 20, 0x000000, 0).setInteractive({useHandCursor: true});
                        this.container.add(buyBtn);
                        this.container.add(this.add.text(cx + colWidth - 49, ty + 76, 'BUY', {fontSize: '6px', color: '#aaee88', fontFamily: FONT}).setOrigin(0.5));
                        (function(ca, tkey, co) {
                            buyBtn.on('pointerdown', function() {
                                if ((prog.gold || 0) < co) return;
                                prog.gold -= co;
                                if (!prog.talents[ca]) prog.talents[ca] = {};
                                prog.talents[ca][tkey] = (prog.talents[ca][tkey] || 0) + 1;
                                window.gameProgress = prog;
                                saveGameProgress();
                                self.showTalents();
                                self.gemsText.setText('Gems: ' + (prog.gems || 0));
                                self.goldText.setText('Gold: ' + (prog.gold || 0));
                            });
                        })(cat, tk, cost);
                    }
                } else {
                    this.container.add(this.add.text(cx + 8, ty + 72, '✓ МАКСИМУМ', {
                        fontSize: '7px', color: '#cc88ee', fontFamily: FONT
                    }));
                }
            }
        }
    }

    // =============================================
    // WEAPONS SHOP — buy with gems permanently
    // =============================================
    showWeaponsShop() {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
        var gems = prog.gems || 0;

        this.drawEquipmentTabs(1);

        this.container.add(this.add.text(W/2, 86, 'Gems: ' + gems, {
            fontSize: '7px', color: '#66aaee', fontFamily: FONT
        }).setOrigin(0.5));

        var weaponKeys = Object.keys(CONFIG.WEAPONS);
        var cols = 3, cellW = 290, cellH = 56, startX = 45, startY = 108;

        for (var i = 0; i < weaponKeys.length; i++) {
            var wk = weaponKeys[i];
            var w = CONFIG.WEAPONS[wk];
            var col = i % cols, row = Math.floor(i / cols);
            var x = startX + col * cellW, y = startY + row * cellH;
            var isOwned = prog.ownedWeapons.indexOf(wk) !== -1;
            var cost = w.gemCost || 0;
            var canAfford = gems >= cost && !isOwned;

            var wbg = this.add.graphics();
            if (isOwned) {
                wbg.fillStyle(0x1a2a1a, 0.7); wbg.fillRect(x, y, cellW - 20, cellH - 6);
                wbg.lineStyle(1, 0x6a9a3a, 0.5); wbg.strokeRect(x, y, cellW - 20, cellH - 6);
            } else {
                wbg.fillStyle(0x1a0e0a, 0.6); wbg.fillRect(x, y, cellW - 20, cellH - 6);
                wbg.lineStyle(1, 0x4a3a2a, 0.4); wbg.strokeRect(x, y, cellW - 20, cellH - 6);
            }
            this.container.add(wbg);

            this.container.add(this.add.text(x + 8, y + 6, w.icon + ' ' + w.name, {
                fontSize: '8px', color: isOwned ? '#d4c4a4' : '#888888', fontFamily: FONT
            }));
            this.container.add(this.add.text(x + 8, y + 26, w.name === 'Арбалет' ? 'Стартовое оружие' : (w.baseDamage + ' dmg / ' + w.baseFireRate + 'ms'), {
                fontSize: '5px', color: '#666666', fontFamily: FONT
            }));

            if (isOwned) {
                this.container.add(this.add.text(x + cellW - 55, y + 18, '✓ ЕСТЬ', {
                    fontSize: '7px', color: '#88ee66', fontFamily: FONT
                }));
            } else {
                this.container.add(this.add.text(x + cellW - 95, y + 8, '💎 ' + cost, {
                    fontSize: '7px', color: canAfford ? '#66aaee' : '#cc4444', fontFamily: FONT
                }));
                if (canAfford) {
                    var wBuyBg = this.add.graphics();
                    wBuyBg.fillStyle(0x1a2a3a, 0.7); wBuyBg.fillRect(x + cellW - 90, y + 26, 60, 18);
                    wBuyBg.lineStyle(1, 0x4488cc, 0.5); wBuyBg.strokeRect(x + cellW - 90, y + 26, 60, 18);
                    this.container.add(wBuyBg);
                    var wBuyBtn = this.add.rectangle(x + cellW - 60, y + 35, 60, 18, 0x000000, 0).setInteractive({useHandCursor: true});
                    this.container.add(wBuyBtn);
                    this.container.add(this.add.text(x + cellW - 60, y + 35, 'КУПИТЬ', {fontSize: '5px', color: '#88ccee', fontFamily: FONT}).setOrigin(0.5));
                    (function(wkey, co) {
                        wBuyBtn.on('pointerdown', function() {
                            if ((prog.gems || 0) < co) return;
                            prog.gems -= co;
                            if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
                            prog.ownedWeapons.push(wkey);
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.showWeaponsShop();
                            self.gemsText.setText('Gems: ' + (prog.gems || 0));
                            self.goldText.setText('Gold: ' + (prog.gold || 0));
                        });
                    })(wk, cost);
                }
            }
        }

    }

    // =============================================
    // MAGE UPGRADES — unlock and upgrade mage abilities with gold
    // =============================================
    showMageUpgrades(selectedMageKey) {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        this.drawEquipmentTabs(2);
        var prog = this.prog;
        if (!prog.mageUpgrades) prog.mageUpgrades = {};
        if (!prog.ownedMages) prog.ownedMages = ['AEROMANCER'];
        var mageKeys = Object.keys(CONFIG.MAGES);
        for (var i = 0; i < mageKeys.length; i++) {
            var mki = mageKeys[i];
            if (!prog.mageUpgrades[mki]) {
                prog.mageUpgrades[mki] = {};
                for (var j = 0; j < 4; j++) prog.mageUpgrades[mki][j] = { unlocked: j === 0, level: 0 };
            }
        }
        if (!selectedMageKey || !CONFIG.MAGES[selectedMageKey]) selectedMageKey = mageKeys[0];
        var gold = prog.gold || 0;
        var ts = { fontSize: '7px', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2 };

        this.container.add(this.add.text(W - 10, 80, '💰 ' + gold, Object.assign({}, ts, { color: '#f0c866', fontSize: '8px' })).setOrigin(1, 0.5));

        // LEFT COLUMN: mage list (x=10..220)
        var lColX = 10, lColW = 210, rowH = 50, startY = 86;
        this.container.add(this.add.text(lColX + lColW / 2, startY - 8, 'МАГИ', Object.assign({}, ts, { color: '#aabbee' })).setOrigin(0.5));

        for (var mi = 0; mi < mageKeys.length; mi++) {
            var mk = mageKeys[mi];
            var mage = CONFIG.MAGES[mk];
            var isOwned = prog.ownedMages.indexOf(mk) !== -1;
            var isSelected = mk === selectedMageKey;
            var my = startY + mi * rowH;

            var mgBg = this.add.graphics();
            if (isSelected) {
                mgBg.fillStyle(0x223355, 0.85); mgBg.fillRect(lColX, my, lColW, rowH - 4);
                mgBg.lineStyle(1, 0x6699cc, 0.8); mgBg.strokeRect(lColX, my, lColW, rowH - 4);
            } else if (isOwned) {
                mgBg.fillStyle(0x1a1a2a, 0.7); mgBg.fillRect(lColX, my, lColW, rowH - 4);
                mgBg.lineStyle(1, 0x4a4a6a, 0.5); mgBg.strokeRect(lColX, my, lColW, rowH - 4);
            } else {
                mgBg.fillStyle(0x0e0e0e, 0.5); mgBg.fillRect(lColX, my, lColW, rowH - 4);
                mgBg.lineStyle(1, 0x2a2a2a, 0.4); mgBg.strokeRect(lColX, my, lColW, rowH - 4);
            }
            this.container.add(mgBg);

            this.container.add(this.add.text(lColX + 20, my + (rowH - 4) / 2, mage.portrait || '🧙', { fontSize: '16px' }).setOrigin(0.5));
            this.container.add(this.add.text(lColX + 42, my + 6, mage.name, Object.assign({}, ts, { color: isOwned ? '#ddddee' : '#666677' })));

            if (!isOwned) {
                this.container.add(this.add.text(lColX + 42, my + 20, '🔒 ' + (mage.unlockCost || 0) + '💎', Object.assign({}, ts, { color: '#cc8844', fontSize: '6px' })));
            } else {
                var unlCnt = 0;
                for (var j = 0; j < 4; j++) { var us = (prog.mageUpgrades[mk] || {})[j]; if (us && us.unlocked) unlCnt++; }
                this.container.add(this.add.text(lColX + 42, my + 20, unlCnt + '/4 открыто', Object.assign({}, ts, { color: '#77aa66', fontSize: '6px' })));
            }

            if (isOwned) {
                var clickArea = this.add.rectangle(lColX + lColW / 2, my + (rowH - 4) / 2, lColW, rowH - 4, 0x000000, 0).setInteractive({ useHandCursor: true });
                this.container.add(clickArea);
                (function(mkey) { clickArea.on('pointerdown', function() { self.showMageUpgrades(mkey); }); })(mk);
            }
        }

        // RIGHT COLUMN: abilities of selected mage (x=230..W-10)
        var rColX = 230, rColW = W - rColX - 10;
        var selectedMage = CONFIG.MAGES[selectedMageKey];
        var mUpg = prog.mageUpgrades[selectedMageKey] || {};

        this.container.add(this.add.text(rColX + rColW / 2, startY - 8, selectedMage.name + ' — способности', Object.assign({}, ts, { color: '#aabbee' })).setOrigin(0.5));

        var abRowH = 60;
        for (var ai = 0; ai < selectedMage.abilities.length; ai++) {
            var ability = selectedMage.abilities[ai];
            var upgState = mUpg[ai] || { unlocked: ai === 0, level: 0 };
            var isUnlocked = upgState.unlocked;
            var upLvl = upgState.level || 0;
            var ay = startY + ai * abRowH;

            var abBg = this.add.graphics();
            if (isUnlocked) {
                abBg.fillStyle(0x1a1a2a, 0.75); abBg.fillRect(rColX, ay, rColW, abRowH - 4);
                abBg.lineStyle(1, 0x5566aa, 0.5); abBg.strokeRect(rColX, ay, rColW, abRowH - 4);
            } else {
                abBg.fillStyle(0x0e0e0e, 0.5); abBg.fillRect(rColX, ay, rColW, abRowH - 4);
                abBg.lineStyle(1, 0x2a2a2a, 0.4); abBg.strokeRect(rColX, ay, rColW, abRowH - 4);
            }
            this.container.add(abBg);

            var abilityNum = ability.isUlt ? '⚡' : String(ai + 1);
            this.container.add(this.add.text(rColX + 6, ay + 5, abilityNum + '. ' + (ability.name || ability.key), Object.assign({}, ts, { color: isUnlocked ? '#ddddee' : '#666677', fontSize: '8px' })));

            var dParts = [];
            if (ability.damage) dParts.push('урон:' + ability.damage);
            if (ability.cooldown) dParts.push('КД:' + (ability.cooldown / 1000).toFixed(1) + 'с');
            if (ability.isUlt) dParts.push('[ULT]');
            if (dParts.length) this.container.add(this.add.text(rColX + 6, ay + 18, dParts.join(' | '), Object.assign({}, ts, { color: '#666688', fontSize: '5px' })));

            if (!isUnlocked) {
                var canAffordUnl = gold >= ability.unlockCost;
                var uBtnBg = this.add.graphics();
                uBtnBg.fillStyle(canAffordUnl ? 0x1a3a1a : 0x2a1a1a, 0.8);
                uBtnBg.fillRect(rColX + 6, ay + 30, rColW - 12, 22);
                uBtnBg.lineStyle(1, canAffordUnl ? 0x44aa44 : 0x662222, 0.7);
                uBtnBg.strokeRect(rColX + 6, ay + 30, rColW - 12, 22);
                this.container.add(uBtnBg);
                this.container.add(this.add.text(rColX + rColW / 2 + 3, ay + 41, '🔒 Открыть: ' + ability.unlockCost + '💰', Object.assign({}, ts, { color: canAffordUnl ? '#88ee88' : '#ee6666', fontSize: '6px' })).setOrigin(0.5));
                if (canAffordUnl) {
                    var unlBtn = this.add.rectangle(rColX + rColW / 2 + 3, ay + 41, rColW - 12, 22, 0x000000, 0).setInteractive({ useHandCursor: true });
                    this.container.add(unlBtn);
                    (function(mkey, abIdx, cost) {
                        unlBtn.on('pointerdown', function() {
                            if ((prog.gold || 0) < cost) return;
                            prog.gold -= cost;
                            if (!prog.mageUpgrades[mkey]) prog.mageUpgrades[mkey] = {};
                            if (!prog.mageUpgrades[mkey][abIdx]) prog.mageUpgrades[mkey][abIdx] = { unlocked: false, level: 0 };
                            prog.mageUpgrades[mkey][abIdx].unlocked = true;
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.goldText.setText('Gold: ' + (prog.gold || 0));
                            self.showMageUpgrades(mkey);
                        });
                    })(selectedMageKey, ai, ability.unlockCost);
                }
            } else if (upLvl >= (ability.maxUpgrade || 3)) {
                this.container.add(this.add.text(rColX + 8, ay + 30, 'Lv.' + upLvl + ' ★ МАКС', Object.assign({}, ts, { color: '#f0c866', fontSize: '6px' })));
            } else {
                var upgCost = Math.round((ability.upgradeCostBase || 200) * Math.pow(ability.upgradeCostMult || 1.8, upLvl));
                var canUpg = gold >= upgCost;
                this.container.add(this.add.text(rColX + 8, ay + 30, 'Lv.' + upLvl, Object.assign({}, ts, { color: '#aaddaa', fontSize: '7px' })));
                var upgBg = this.add.graphics();
                var upgBtnX = rColX + rColW / 2 + 10, upgBtnW = rColW / 2 - 18;
                upgBg.fillStyle(canUpg ? 0x1a2a3a : 0x1a1a1a, 0.8);
                upgBg.fillRect(upgBtnX, ay + 24, upgBtnW, 22);
                upgBg.lineStyle(1, canUpg ? 0x4488cc : 0x333333, 0.7);
                upgBg.strokeRect(upgBtnX, ay + 24, upgBtnW, 22);
                this.container.add(upgBg);
                this.container.add(this.add.text(upgBtnX + upgBtnW / 2, ay + 35, '⬆ ' + upgCost + '💰', Object.assign({}, ts, { color: canUpg ? '#88ccee' : '#555566', fontSize: '6px' })).setOrigin(0.5));
                if (canUpg) {
                    var upgBtn = this.add.rectangle(upgBtnX + upgBtnW / 2, ay + 35, upgBtnW, 22, 0x000000, 0).setInteractive({ useHandCursor: true });
                    this.container.add(upgBtn);
                    (function(mkey, abIdx, cost) {
                        upgBtn.on('pointerdown', function() {
                            if ((prog.gold || 0) < cost) return;
                            prog.gold -= cost;
                            prog.mageUpgrades[mkey][abIdx].level = (prog.mageUpgrades[mkey][abIdx].level || 0) + 1;
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.goldText.setText('Gold: ' + (prog.gold || 0));
                            self.showMageUpgrades(mkey);
                        });
                    })(selectedMageKey, ai, upgCost);
                }
            }
        }
    }

    // =============================================
    // LOADOUT PICKER — tower-themed loadout screen
    // =============================================
    showLoadoutPicker(levelNum, activeTab) {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
        var tester = !!(prog.testerMode);

        // Parse activeTab — supports 'МАГИ#MAGEKEY' format
        var selectedMageKey = null;
        if (activeTab && activeTab.indexOf('#') !== -1) {
            var parts = activeTab.split('#');
            activeTab = parts[0];
            selectedMageKey = parts[1];
        }
        this.ldActiveTab = activeTab || this.ldActiveTab || 'МАГИ';
        this.ldLevelNum = levelNum;

        var LC = CONFIG.LOADOUT || { defaultWeaponSlots: 1, defaultMageSlots: 2, maxMageSlots: 4 };
        var weaponSlots = 1;
        var mageSlots = LC.defaultMageSlots || 2;
        if (!prog.ownedMages) prog.ownedMages = ['AEROMANCER'];

        // Initialize loadout arrays
        if (!this.ldWeapons) {
            var saved = prog.loadout || { weapons: ['CROSSBOW'], mages: ['AEROMANCER', 'CRYOMANCER'] };
            this.ldWeapons = saved.weapons.slice(0, weaponSlots);
            this.ldMages   = (saved.mages || []).slice(0, mageSlots);
        }
        while (this.ldWeapons.length < weaponSlots) this.ldWeapons.push(null);
        this.ldWeapons = this.ldWeapons.slice(0, weaponSlots);
        while (this.ldMages.length < mageSlots) this.ldMages.push(null);
        this.ldMages = this.ldMages.slice(0, mageSlots);
        // Validate owned weapons (skip in tester mode — all weapons are treated as owned)
        if (!tester) {
            for (var ni = 0; ni < this.ldWeapons.length; ni++) {
                if (this.ldWeapons[ni] && prog.ownedWeapons.indexOf(this.ldWeapons[ni]) === -1) this.ldWeapons[ni] = null;
            }
            // Validate owned mages
            for (var nj = 0; nj < this.ldMages.length; nj++) {
                if (this.ldMages[nj] && prog.ownedMages.indexOf(this.ldMages[nj]) === -1) this.ldMages[nj] = null;
            }
        }

        var level = CONFIG.LEVELS[levelNum];
        var levelIcon = level ? level.icon : '⚔️';
        var levelName = level ? level.name : (levelNum ? 'Level ' + levelNum : 'СНАРЯЖЕНИЕ');

        // === TITLE ===
        this.container.add(this.add.text(W/2, 16, 'СНАРЯЖЕНИЕ', {
            fontSize: '11px', color: '#f0c866', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 3
        }).setOrigin(0.5));
        if (tester) {
            this.container.add(this.add.text(W/2, 32, '🔧 ТЕСТ', {fontSize:'6px', color:'#88ee88', fontFamily:FONT}).setOrigin(0.5));
        }

        // ============================================================
        // CENTRAL TOWER GRAPHIC (moved up to ty=160)
        // ============================================================
        var tx = W / 2, ty = 160;
        var tg = this.add.graphics();
        // Tower base shadow
        tg.fillStyle(0x000000, 0.3); tg.fillRect(tx - 38, ty + 55, 76, 8);
        // Tower body
        tg.fillStyle(0x2e3040, 1); tg.fillRect(tx - 38, ty - 80, 76, 138);
        tg.fillStyle(0x3a3c50, 1); tg.fillRect(tx - 34, ty - 76, 68, 130);
        // Stone rows
        tg.lineStyle(1, 0x22232e, 0.7);
        for (var ri = 0; ri < 5; ri++) {
            tg.beginPath(); tg.moveTo(tx - 34, ty - 52 + ri * 28);
            tg.lineTo(tx + 34, ty - 52 + ri * 28); tg.strokePath();
        }
        // Stone brick alternating pattern
        tg.lineStyle(1, 0x22232e, 0.4);
        for (var bri = 0; bri < 5; bri++) {
            var offset = bri % 2 === 0 ? 0 : 17;
            for (var bci = 0; bci < 2; bci++) {
                tg.beginPath();
                tg.moveTo(tx - 34 + offset + bci * 34, ty - 52 + bri * 28);
                tg.lineTo(tx - 34 + offset + bci * 34, ty - 52 + (bri + 1) * 28);
                tg.strokePath();
            }
        }
        // Crenellations (battlements)
        for (var cbi = 0; cbi < 5; cbi++) {
            var cbx = tx - 34 + cbi * 17;
            if (cbi % 2 === 0) {
                tg.fillStyle(0x3a3c50, 1); tg.fillRect(cbx, ty - 94, 14, 18);
                tg.lineStyle(1, 0x22232e, 0.6);
                tg.strokeRect(cbx, ty - 94, 14, 18);
            }
        }
        // Door arch
        tg.fillStyle(0x120a06, 1); tg.fillRect(tx - 14, ty + 28, 28, 34);
        tg.fillStyle(0x1a0e0a, 1);
        tg.fillTriangle(tx - 14, ty + 28, tx + 14, ty + 28, tx, ty + 14);
        // Door studs
        tg.fillStyle(0x6a4a2a, 0.8);
        tg.fillRect(tx - 12, ty + 30, 4, 4); tg.fillRect(tx + 8, ty + 30, 4, 4);
        tg.fillRect(tx - 12, ty + 40, 4, 4); tg.fillRect(tx + 8, ty + 40, 4, 4);
        // Main window (glowing)
        tg.fillStyle(0x998844, 0.3); tg.fillRect(tx - 12, ty - 50, 24, 24);
        tg.fillStyle(0xddcc66, 0.5); tg.fillRect(tx - 9, ty - 47, 18, 18);
        tg.lineStyle(2, 0xaa8833, 0.8); tg.strokeRect(tx - 12, ty - 50, 24, 24);
        // Cross window divider
        tg.lineStyle(1, 0x333322, 0.9);
        tg.lineBetween(tx, ty - 50, tx, ty - 26);
        tg.lineBetween(tx - 12, ty - 38, tx + 12, ty - 38);
        // Small side windows
        tg.fillStyle(0x887733, 0.4); tg.fillRect(tx - 30, ty - 18, 10, 14);
        tg.fillRect(tx + 20, ty - 18, 10, 14);
        tg.lineStyle(1, 0x6a5a22, 0.6);
        tg.strokeRect(tx - 30, ty - 18, 10, 14); tg.strokeRect(tx + 20, ty - 18, 10, 14);
        // Flag pole
        tg.fillStyle(0x707080, 1); tg.fillRect(tx - 1, ty - 94, 2, -28);
        // Flag
        tg.fillStyle(0xcc3333, 1); tg.fillTriangle(tx + 1, ty - 122, tx + 22, ty - 113, tx + 1, ty - 104);
        tg.fillStyle(0xeeee44, 1); tg.fillCircle(tx + 8, ty - 113, 3);
        // Outer glow border
        tg.lineStyle(1, 0xf0c866, 0.18); tg.strokeRect(tx - 40, ty - 96, 80, 152);
        this.container.add(tg);

        // Level label below tower
        this.container.add(this.add.text(tx, ty + 72, levelIcon + ' ' + levelName, {
            fontSize: '7px', color: '#c8b898', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5));

        // ============================================================
        // WEAPON SLOT (left side)
        // ============================================================
        var wCenterX = 130, wTopY = ty - 55;
        this.container.add(this.add.text(wCenterX, wTopY - 20, '⚔️ ОРУЖИЕ', {
            fontSize: '8px', color: '#ee9944', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5));

        var wt = this.ldWeapons[0];
        var wCfg = wt ? CONFIG.WEAPONS[wt] : null;
        var wSlotW = 150, wSlotH = 90;
        var wxl = wCenterX - wSlotW / 2, wyt = wTopY;

        var wSlotBg = this.add.graphics();
        wSlotBg.fillStyle(0x1a0e20, 0.88); wSlotBg.fillRect(wxl, wyt, wSlotW, wSlotH);
        wSlotBg.lineStyle(2, wt ? 0xf0c866 : 0x4a3a2a, 0.85); wSlotBg.strokeRect(wxl, wyt, wSlotW, wSlotH);
        if (wt) { wSlotBg.lineStyle(1, 0xf0c866, 0.2); wSlotBg.strokeRect(wxl + 2, wyt + 2, wSlotW - 4, wSlotH - 4); }
        this.container.add(wSlotBg);

        if (wt) {
            this.container.add(this.add.text(wCenterX, wyt + 32, wCfg.icon, {fontSize: '28px'}).setOrigin(0.5));
            this.container.add(this.add.text(wCenterX, wyt + 62, wCfg.name, {
                fontSize: '6px', color: '#d4c4a4', fontFamily: FONT
            }).setOrigin(0.5));
        } else {
            this.container.add(this.add.text(wCenterX, wyt + wSlotH / 2, '[ выбрать\nоружие ]', {
                fontSize: '7px', color: '#666655', fontFamily: FONT, align: 'center'
            }).setOrigin(0.5));
        }
        var wBtn = this.add.rectangle(wCenterX, wyt + wSlotH / 2, wSlotW, wSlotH, 0x000000, 0).setInteractive({useHandCursor: true});
        wBtn.on('pointerdown', function() { self.openWeaponSelector(0); });
        this.container.add(wBtn);

        // ============================================================
        // MAGE SLOTS (right side)
        // ============================================================
        var mCenterX = W - 190;
        this.container.add(this.add.text(mCenterX, ty - 110, '🔮 МАГИ', {
            fontSize: '7px', color: '#8888ee', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5));

        var mSlotW = 168, mSlotH = 76, mSlotGap = 6;
        var totalMH = mageSlots * mSlotH + (mageSlots - 1) * mSlotGap;
        var mStartY = ty - totalMH / 2 - 10;
        var mxl = mCenterX - mSlotW / 2;

        for (var mi = 0; mi < mageSlots; mi++) {
            var msy = mStartY + mi * (mSlotH + mSlotGap);
            var mgSlotKey = this.ldMages[mi];
            var mgSlotCfg = mgSlotKey && CONFIG.MAGES ? CONFIG.MAGES[mgSlotKey] : null;

            var mSlotBg = this.add.graphics();
            var mFillClr = mgSlotCfg ? 0x0e1030 : 0x08080e;
            var mBdrClr = mgSlotCfg ? (mgSlotCfg.color || 0x6666ee) : 0x2a2a5a;
            mSlotBg.fillStyle(mFillClr, 0.9); mSlotBg.fillRect(mxl, msy, mSlotW, mSlotH);
            mSlotBg.lineStyle(mgSlotCfg ? 2 : 1, mBdrClr, mgSlotCfg ? 0.85 : 0.5);
            mSlotBg.strokeRect(mxl, msy, mSlotW, mSlotH);
            if (mgSlotCfg) {
                mSlotBg.lineStyle(1, mBdrClr, 0.2);
                mSlotBg.strokeRect(mxl+2, msy+2, mSlotW-4, mSlotH-4);
            }
            this.container.add(mSlotBg);

            if (mgSlotCfg) {
                this.container.add(this.add.text(mxl+24, msy+mSlotH/2-8, mgSlotCfg.portrait || mgSlotCfg.icon, {fontSize:'22px'}).setOrigin(0.5));
                this.container.add(this.add.text(mxl+52, msy+10, mgSlotCfg.name, {fontSize:'7px', color:'#c8d8ff', fontFamily:FONT}).setOrigin(0,0.5));
                this.container.add(this.add.text(mxl+52, msy+26, mgSlotCfg.desc || '', {fontSize:'5px', color:'#7788aa', fontFamily:FONT, wordWrap:{width:mSlotW-58}}).setOrigin(0,0.5));
                var abIcons = '';
                for (var abI = 0; abI < mgSlotCfg.abilities.length; abI++) abIcons += mgSlotCfg.abilities[abI].icon;
                this.container.add(this.add.text(mxl+52, msy+mSlotH-12, abIcons, {fontSize:'11px'}).setOrigin(0,0.5));
            } else {
                this.container.add(this.add.text(mCenterX, msy+mSlotH/2, '[ выбрать мага ]', {fontSize:'6px', color:'#444466', fontFamily:FONT}).setOrigin(0.5));
            }

            var mBtn = this.add.rectangle(mCenterX, msy+mSlotH/2, mSlotW, mSlotH, 0x000000, 0).setInteractive({useHandCursor:true});
            (function(idx) { mBtn.on('pointerdown', function() { self.openMageSelector(idx); }); })(mi);
            this.container.add(mBtn);
        }

        // ============================================================
        // UPGRADE TABS (bottom half)
        // ============================================================
        var tabNames = ['ТАЛАНТЫ', 'МАГИ', 'ОРУЖИЕ', 'АРТЕФАКТЫ'];
        var tabY = ty + 82, tabH = 22;
        var tabW = Math.floor((W - 20) / 4);
        for (var ti = 0; ti < 4; ti++) {
            var ttx = 10 + ti * tabW;
            var isActiveT = tabNames[ti] === self.ldActiveTab;
            var ttBg = this.add.graphics();
            ttBg.fillStyle(isActiveT ? 0x334466 : 0x1a1a2a, isActiveT ? 0.9 : 0.7);
            ttBg.fillRect(ttx, tabY, tabW - 2, tabH);
            ttBg.lineStyle(1, isActiveT ? 0x6699cc : 0x3a3a5a, 0.7);
            ttBg.strokeRect(ttx, tabY, tabW - 2, tabH);
            this.container.add(ttBg);
            this.container.add(this.add.text(ttx + (tabW - 2) / 2, tabY + tabH / 2, tabNames[ti], {
                fontSize: '6px', fontFamily: FONT, color: isActiveT ? '#aaccee' : '#666688',
                stroke: '#1a0e0a', strokeThickness: 2
            }).setOrigin(0.5));
            if (!isActiveT) {
                var ttBtn = this.add.rectangle(ttx + (tabW-2)/2, tabY + tabH/2, tabW-2, tabH, 0x000000, 0).setInteractive({useHandCursor:true});
                this.container.add(ttBtn);
                (function(tname) {
                    ttBtn.on('pointerdown', function() { self.showLoadoutPicker(self.ldLevelNum, tname); });
                })(tabNames[ti]);
            }
        }

        // Tab content area
        var cX = 10, cY = tabY + tabH + 4, cW = W - 20, cH = H - 44 - cY;
        if (self.ldActiveTab === 'ТАЛАНТЫ') {
            this._drawTabTalents(cX, cY, cW, cH);
        } else if (self.ldActiveTab === 'МАГИ') {
            this._drawTabMages(selectedMageKey, cX, cY, cW, cH);
        } else if (self.ldActiveTab === 'ОРУЖИЕ') {
            this._drawTabWeapons(cX, cY, cW, cH);
        } else if (self.ldActiveTab === 'АРТЕФАКТЫ') {
            this._drawTabArtifacts(cX, cY, cW, cH);
        }

        // ============================================================
        // BACK + START buttons (bottom bar)
        // ============================================================
        var backBg = this.add.graphics();
        backBg.fillStyle(0x4a1a0e, 0.7); backBg.fillRect(10, H - 38, 76, 28);
        backBg.lineStyle(1, 0x8a3a1a, 0.5); backBg.strokeRect(10, H - 38, 76, 28);
        this.container.add(backBg);
        var backBtn2 = this.add.rectangle(48, H - 24, 76, 28, 0x000000, 0).setInteractive({useHandCursor: true});
        backBtn2.on('pointerdown', function() {
            self.ldWeapons = null; self.ldMages = null;
            if (self.ldLevelNum !== null && self.ldLevelNum !== undefined) {
                self.showLevelSelect();
            } else {
                self.showMainMenu();
            }
        });
        this.container.add(backBtn2);
        this.container.add(this.add.text(48, H - 24, 'НАЗАД', {fontSize:'7px', color:'#ee8866', fontFamily:FONT}).setOrigin(0.5));

        // START button only if level is selected
        if (levelNum !== null && levelNum !== undefined) {
            var atLeastOneWeapon = !!this.ldWeapons[0];
            var startBg = this.add.graphics();
            startBg.fillStyle(atLeastOneWeapon ? 0x2a4a1a : 0x151515, 0.9);
            startBg.fillRect(W - 210, H - 38, 200, 28);
            startBg.lineStyle(2, atLeastOneWeapon ? 0x6a9a3a : 0x333333, 0.9);
            startBg.strokeRect(W - 210, H - 38, 200, 28);
            this.container.add(startBg);
            this.container.add(this.add.text(W - 110, H - 24, atLeastOneWeapon ? 'НАЧАТЬ ИГРУ ▶' : 'Выбери оружие', {
                fontSize: '8px', color: atLeastOneWeapon ? '#aaee88' : '#665544', fontFamily: FONT
            }).setOrigin(0.5));
            if (atLeastOneWeapon) {
                var startBtn2 = this.add.rectangle(W - 110, H - 24, 200, 28, 0x000000, 0).setInteractive({useHandCursor: true});
                startBtn2.on('pointerdown', function() {
                    var finalWeapons = self.ldWeapons.filter(function(w) { return w !== null; });
                    var finalMages = self.ldMages.filter(function(m) { return m !== null; });
                    if (finalMages.length === 0) finalMages = ['AEROMANCER'];
                    var loadout = { weapons: finalWeapons, mages: finalMages };
                    prog.loadout = loadout;
                    window.gameProgress = prog;
                    saveGameProgress();
                    self.ldWeapons = null; self.ldMages = null;
                    self.scene.start('GameScene', { level: levelNum, loadout: loadout });
                });
                this.container.add(startBtn2);
            }
        }
    }

    // ============================================================
    // TAB CONTENT HELPERS (compact, render inside loadout picker)
    // ============================================================

    _drawTabTalents(cX, cY, cW, cH) {
        var self = this, prog = this.prog;
        if (!prog.talents) prog.talents = {};
        var gold = prog.gold || 0;
        var ts = { fontSize: '6px', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2 };

        this.container.add(this.add.text(cX + cW - 4, cY + 6, '💰 ' + gold, Object.assign({}, ts, { color: '#f0c866', fontSize: '7px' })).setOrigin(1, 0));

        var categories = ['ATTACK', 'DEFENSE', 'MAGIC'];
        var catColors = { ATTACK: '#ee6644', DEFENSE: '#44cc88', MAGIC: '#8888ee' };
        var colW = Math.floor(cW / 3);

        for (var c = 0; c < categories.length; c++) {
            var cat = categories[c];
            var cx = cX + c * colW;
            this.container.add(this.add.text(cx + colW / 2, cY + 4, cat, Object.assign({}, ts, { color: catColors[cat], fontSize: '7px' })).setOrigin(0.5, 0));

            var talents = CONFIG.TALENTS[cat];
            var tKeys = Object.keys(talents);
            for (var t = 0; t < tKeys.length; t++) {
                var tk = tKeys[t];
                var talent = talents[tk];
                var ty2 = cY + 20 + t * 40;
                var currentLevel = (prog.talents[cat] && prog.talents[cat][tk]) || 0;
                var isMaxed = currentLevel >= talent.maxLevel;
                var cost = isMaxed ? 0 : talent.costPerLevel[currentLevel];
                var canAfford = gold >= cost && !isMaxed;

                var tbg = this.add.graphics();
                tbg.fillStyle(0x1a0e0a, 0.6); tbg.fillRect(cx + 2, ty2, colW - 6, 36);
                tbg.lineStyle(1, isMaxed ? 0xf0c866 : (canAfford ? 0x6a4a2a : 0x2a1a0a), 0.5);
                tbg.strokeRect(cx + 2, ty2, colW - 6, 36);
                this.container.add(tbg);

                this.container.add(this.add.text(cx + 6, ty2 + 4, (talent.icon || '') + ' ' + talent.name, Object.assign({}, ts, { color: '#c4a888' })));
                this.container.add(this.add.text(cx + 6, ty2 + 16, 'Lv.' + currentLevel + '/' + talent.maxLevel, Object.assign({}, ts, { color: isMaxed ? '#f0c866' : '#aaaaaa' })));

                if (!isMaxed) {
                    var canAff = canAfford;
                    var tBtnBg = this.add.graphics();
                    tBtnBg.fillStyle(canAff ? 0x1a3a1a : 0x1a1a1a, 0.8);
                    tBtnBg.fillRect(cx + colW - 74, ty2 + 4, 68, 28);
                    tBtnBg.lineStyle(1, canAff ? 0x44aa44 : 0x333333, 0.7);
                    tBtnBg.strokeRect(cx + colW - 74, ty2 + 4, 68, 28);
                    this.container.add(tBtnBg);
                    this.container.add(this.add.text(cx + colW - 40, ty2 + 18, cost + '💰', Object.assign({}, ts, { color: canAff ? '#88ee88' : '#666666' })).setOrigin(0.5));
                    if (canAff) {
                        var tBtn = this.add.rectangle(cx + colW - 40, ty2 + 18, 68, 28, 0x000000, 0).setInteractive({useHandCursor: true});
                        this.container.add(tBtn);
                        (function(category, talentKey, co) {
                            tBtn.on('pointerdown', function() {
                                if ((prog.gold || 0) < co) return;
                                prog.gold -= co;
                                if (!prog.talents[category]) prog.talents[category] = {};
                                prog.talents[category][talentKey] = (prog.talents[category][talentKey] || 0) + 1;
                                window.gameProgress = prog;
                                saveGameProgress();
                                self.goldText.setText('Gold: ' + prog.gold);
                                self.showLoadoutPicker(self.ldLevelNum, 'ТАЛАНТЫ');
                            });
                        })(cat, tk, cost);
                    }
                } else {
                    this.container.add(this.add.text(cx + colW - 8, ty2 + 18, '★ МАКС', Object.assign({}, ts, { color: '#f0c866' })).setOrigin(1, 0.5));
                }
            }
        }
    }

    _drawTabMages(selectedMageKey, cX, cY, cW, cH) {
        var self = this, prog = this.prog, tester = !!(prog.testerMode);
        if (!prog.mageUpgrades) prog.mageUpgrades = {};
        if (!prog.ownedMages) prog.ownedMages = ['AEROMANCER'];
        var mageKeys = Object.keys(CONFIG.MAGES);
        for (var i = 0; i < mageKeys.length; i++) {
            var mki = mageKeys[i];
            if (!prog.mageUpgrades[mki]) {
                prog.mageUpgrades[mki] = {};
                for (var j = 0; j < 4; j++) prog.mageUpgrades[mki][j] = { unlocked: j === 0, level: 0 };
            }
        }
        if (!selectedMageKey || !CONFIG.MAGES[selectedMageKey]) selectedMageKey = mageKeys[0];
        var gold = prog.gold || 0;
        var ts = { fontSize: '6px', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2 };

        this.container.add(this.add.text(cX + cW - 4, cY + 6, '💰 ' + gold, Object.assign({}, ts, { color: '#f0c866', fontSize: '7px' })).setOrigin(1, 0));

        // Left column: mage list
        var lColW = 160, rowH = 36;
        for (var mi = 0; mi < mageKeys.length; mi++) {
            var mk = mageKeys[mi];
            var mage = CONFIG.MAGES[mk];
            var isOwned = tester || prog.ownedMages.indexOf(mk) !== -1;
            var isSelected = mk === selectedMageKey;
            var my = cY + mi * rowH;

            var mgBg = this.add.graphics();
            if (isSelected) { mgBg.fillStyle(0x223355, 0.9); mgBg.lineStyle(1, 0x6699cc, 0.9); }
            else if (isOwned) { mgBg.fillStyle(0x1a1a2a, 0.7); mgBg.lineStyle(1, 0x4a4a6a, 0.5); }
            else { mgBg.fillStyle(0x0e0e0e, 0.5); mgBg.lineStyle(1, 0x2a2a2a, 0.4); }
            mgBg.fillRect(cX, my, lColW - 4, rowH - 3);
            mgBg.strokeRect(cX, my, lColW - 4, rowH - 3);
            this.container.add(mgBg);

            this.container.add(this.add.text(cX + 14, my + (rowH - 3) / 2, mage.portrait || '🧙', { fontSize: '13px' }).setOrigin(0.5));
            this.container.add(this.add.text(cX + 28, my + 4, mage.name, Object.assign({}, ts, { color: isOwned ? '#ddddee' : '#555566', fontSize: '6px' })));
            if (!isOwned) {
                this.container.add(this.add.text(cX + 28, my + 16, '🔒 ' + (mage.unlockCost || 0) + '💎', Object.assign({}, ts, { color: '#cc8844', fontSize: '5px' })));
            }
            if (isOwned) {
                var mgBtn = this.add.rectangle(cX + lColW / 2 - 2, my + (rowH - 3) / 2, lColW - 4, rowH - 3, 0x000000, 0).setInteractive({useHandCursor:true});
                this.container.add(mgBtn);
                (function(mkey) { mgBtn.on('pointerdown', function() { self.showLoadoutPicker(self.ldLevelNum, 'МАГИ#' + mkey); }); })(mk);
            }
        }

        // Right column: abilities
        var rColX = cX + lColW + 6, rColW = cW - lColW - 10;
        var selectedMage = CONFIG.MAGES[selectedMageKey];
        var mUpg = prog.mageUpgrades[selectedMageKey] || {};
        var abRowH = Math.floor(cH / 4) - 1;

        this.container.add(this.add.text(rColX + rColW / 2, cY - 2, selectedMage.name, Object.assign({}, ts, { color: '#aabbee', fontSize: '7px' })).setOrigin(0.5, 1));

        for (var ai = 0; ai < selectedMage.abilities.length; ai++) {
            var ability = selectedMage.abilities[ai];
            var upgState = mUpg[ai] || { unlocked: ai === 0, level: 0 };
            var isUnlocked = tester || upgState.unlocked;
            var upLvl = upgState.level || 0;
            var ay = cY + ai * abRowH;

            var abBg = this.add.graphics();
            abBg.fillStyle(isUnlocked ? 0x1a1a2a : 0x0e0e0e, isUnlocked ? 0.75 : 0.5);
            abBg.fillRect(rColX, ay, rColW, abRowH - 3);
            abBg.lineStyle(1, isUnlocked ? 0x5566aa : 0x2a2a2a, 0.5);
            abBg.strokeRect(rColX, ay, rColW, abRowH - 3);
            this.container.add(abBg);

            var anum = ability.isUlt ? '⚡' : String(ai + 1);
            this.container.add(this.add.text(rColX + 4, ay + 3, anum + '. ' + (ability.name || ability.key), Object.assign({}, ts, { color: isUnlocked ? '#ddddee' : '#555566', fontSize: '7px' })));

            var dParts = [];
            if (ability.damage) dParts.push(ability.damage);
            if (ability.cooldown) dParts.push('КД:' + (ability.cooldown / 1000).toFixed(0) + 'с');
            if (dParts.length) this.container.add(this.add.text(rColX + 4, ay + 14, dParts.join(' '), Object.assign({}, ts, { color: '#666688', fontSize: '5px' })));

            if (!isUnlocked && !tester) {
                var canAffordUnl = gold >= ability.unlockCost;
                var uBg = this.add.graphics();
                uBg.fillStyle(canAffordUnl ? 0x1a3a1a : 0x2a1a1a, 0.8);
                uBg.fillRect(rColX + rColW - 120, ay + 4, 116, abRowH - 10);
                uBg.lineStyle(1, canAffordUnl ? 0x44aa44 : 0x662222, 0.7);
                uBg.strokeRect(rColX + rColW - 120, ay + 4, 116, abRowH - 10);
                this.container.add(uBg);
                this.container.add(this.add.text(rColX + rColW - 62, ay + abRowH / 2 - 2, '🔒 ' + ability.unlockCost + '💰', Object.assign({}, ts, { color: canAffordUnl ? '#88ee88' : '#ee6666', fontSize: '6px' })).setOrigin(0.5));
                if (canAffordUnl) {
                    var unlB = this.add.rectangle(rColX + rColW - 62, ay + abRowH / 2 - 2, 116, abRowH - 10, 0x000000, 0).setInteractive({useHandCursor:true});
                    this.container.add(unlB);
                    (function(mkey, abIdx, cost) {
                        unlB.on('pointerdown', function() {
                            if ((prog.gold || 0) < cost) return;
                            prog.gold -= cost;
                            if (!prog.mageUpgrades[mkey][abIdx]) prog.mageUpgrades[mkey][abIdx] = {unlocked:false,level:0};
                            prog.mageUpgrades[mkey][abIdx].unlocked = true;
                            window.gameProgress = prog; saveGameProgress();
                            self.goldText.setText('Gold: ' + prog.gold);
                            self.showLoadoutPicker(self.ldLevelNum, 'МАГИ#' + mkey);
                        });
                    })(selectedMageKey, ai, ability.unlockCost);
                }
            } else if (upLvl >= (ability.maxUpgrade || 3)) {
                this.container.add(this.add.text(rColX + rColW - 4, ay + abRowH / 2 - 2, '★ МАКС Lv.' + upLvl, Object.assign({}, ts, { color: '#f0c866', fontSize: '6px' })).setOrigin(1, 0.5));
            } else {
                this.container.add(this.add.text(rColX + 4, ay + abRowH - 14, 'Lv.' + upLvl, Object.assign({}, ts, { color: '#aaddaa' })));
                var upgCost = tester ? 0 : Math.round((ability.upgradeCostBase || 200) * Math.pow(ability.upgradeCostMult || 1.8, upLvl));
                var canUpg = tester || gold >= upgCost;
                var ugBg = this.add.graphics();
                ugBg.fillStyle(canUpg ? 0x1a2a3a : 0x1a1a1a, 0.8);
                ugBg.fillRect(rColX + rColW - 120, ay + 4, 116, abRowH - 10);
                ugBg.lineStyle(1, canUpg ? 0x4488cc : 0x333333, 0.7);
                ugBg.strokeRect(rColX + rColW - 120, ay + 4, 116, abRowH - 10);
                this.container.add(ugBg);
                this.container.add(this.add.text(rColX + rColW - 62, ay + abRowH / 2 - 2, '⬆ ' + (tester ? 'БЕСПЛАТНО' : upgCost + '💰'), Object.assign({}, ts, { color: canUpg ? '#88ccee' : '#555566', fontSize: '6px' })).setOrigin(0.5));
                if (canUpg) {
                    var ugBtn = this.add.rectangle(rColX + rColW - 62, ay + abRowH / 2 - 2, 116, abRowH - 10, 0x000000, 0).setInteractive({useHandCursor:true});
                    this.container.add(ugBtn);
                    (function(mkey, abIdx, cost) {
                        ugBtn.on('pointerdown', function() {
                            if (!tester && (prog.gold || 0) < cost) return;
                            if (!tester) prog.gold -= cost;
                            prog.mageUpgrades[mkey][abIdx].level = (prog.mageUpgrades[mkey][abIdx].level || 0) + 1;
                            window.gameProgress = prog; saveGameProgress();
                            if (!tester) self.goldText.setText('Gold: ' + prog.gold);
                            self.showLoadoutPicker(self.ldLevelNum, 'МАГИ#' + mkey);
                        });
                    })(selectedMageKey, ai, upgCost);
                }
            }
        }
    }

    _drawTabWeapons(cX, cY, cW, cH) {
        var self = this, prog = this.prog, tester = !!(prog.testerMode);
        if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
        var gems = prog.gems || 0;
        var ts = { fontSize: '6px', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2 };

        this.container.add(this.add.text(cX + cW - 4, cY + 6, '💎 ' + gems, Object.assign({}, ts, { color: '#66aaee', fontSize: '7px' })).setOrigin(1, 0));

        var wKeys = Object.keys(CONFIG.WEAPONS);
        var cols = 2, cellW = Math.floor(cW / cols), cellH = 56;
        for (var wi = 0; wi < wKeys.length; wi++) {
            var wk = wKeys[wi];
            var wCfg = CONFIG.WEAPONS[wk];
            var col = wi % cols, row = Math.floor(wi / cols);
            var wx = cX + col * cellW, wy = cY + row * cellH;
            var isOwned = tester || prog.ownedWeapons.indexOf(wk) !== -1;
            var cost = wCfg.gemCost || 0;
            var canAfford = tester || (gems >= cost && !isOwned);

            var wBg = this.add.graphics();
            wBg.fillStyle(isOwned ? 0x1a0e0a : 0x0a0a0a, isOwned ? 0.7 : 0.5);
            wBg.fillRect(wx + 2, wy + 2, cellW - 6, cellH - 4);
            wBg.lineStyle(1, isOwned ? 0xf0c866 : 0x2a2a2a, isOwned ? 0.5 : 0.3);
            wBg.strokeRect(wx + 2, wy + 2, cellW - 6, cellH - 4);
            this.container.add(wBg);

            this.container.add(this.add.text(wx + 14, wy + cellH / 2 - 4, wCfg.icon || '⚔️', { fontSize: '20px' }).setOrigin(0.5));
            this.container.add(this.add.text(wx + 30, wy + 6, wCfg.name, Object.assign({}, ts, { color: isOwned ? '#d4c4a4' : '#666655', fontSize: '7px' })));
            this.container.add(this.add.text(wx + 30, wy + 20, wCfg.desc || '', Object.assign({}, ts, { color: '#666666', fontSize: '5px', wordWrap: {width: cellW - 90} })));

            if (isOwned) {
                this.container.add(this.add.text(wx + cellW - 10, wy + 10, '✓', Object.assign({}, ts, { color: '#88ee66', fontSize: '10px' })).setOrigin(1, 0));
            } else {
                var wBtnBg = this.add.graphics();
                wBtnBg.fillStyle(canAfford ? 0x1a2a3a : 0x1a1a1a, 0.8);
                wBtnBg.fillRect(wx + cellW - 76, wy + 8, 68, 36);
                wBtnBg.lineStyle(1, canAfford ? 0x4488cc : 0x333333, 0.7);
                wBtnBg.strokeRect(wx + cellW - 76, wy + 8, 68, 36);
                this.container.add(wBtnBg);
                this.container.add(this.add.text(wx + cellW - 42, wy + 22, (tester ? 'БЕСПЛАТНО' : cost + '💎'), Object.assign({}, ts, { color: canAfford ? '#88ccee' : '#555566', fontSize: '6px' })).setOrigin(0.5));
                if (canAfford) {
                    var wBtn = this.add.rectangle(wx + cellW - 42, wy + 26, 68, 36, 0x000000, 0).setInteractive({useHandCursor:true});
                    this.container.add(wBtn);
                    (function(wkey, co) {
                        wBtn.on('pointerdown', function() {
                            if (!tester && (prog.gems || 0) < co) return;
                            if (!tester) { prog.gems -= co; self.gemsText.setText('Gems: ' + prog.gems); }
                            prog.ownedWeapons.push(wkey);
                            window.gameProgress = prog; saveGameProgress();
                            self.showLoadoutPicker(self.ldLevelNum, 'ОРУЖИЕ');
                        });
                    })(wk, cost);
                }
            }
        }
    }

    _drawTabArtifacts(cX, cY, cW, cH) {
        var self = this, prog = this.prog, tester = !!(prog.testerMode);
        if (!prog.ownedArtifacts) prog.ownedArtifacts = [];
        if (!prog.equippedArtifacts) prog.equippedArtifacts = [];
        var gems = prog.gems || 0;
        var ts = { fontSize: '6px', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2 };

        this.container.add(this.add.text(cX + cW - 4, cY + 6, '💎 ' + gems, Object.assign({}, ts, { color: '#66aaee', fontSize: '7px' })).setOrigin(1, 0));

        // Equipped bar
        this.container.add(this.add.text(cX + 4, cY + 4, 'ЭКИПИРОВАНО:', Object.assign({}, ts, { color: '#aa9988' })));
        for (var s = 0; s < CONFIG.MAX_EQUIPPED_ARTIFACTS; s++) {
            var sx = cX + 90 + s * 52;
            var sBg = this.add.graphics();
            sBg.fillStyle(0x1a0e0a, 0.6); sBg.fillRect(sx - 20, cY, 44, 24);
            sBg.lineStyle(1, 0xf0c866, 0.4); sBg.strokeRect(sx - 20, cY, 44, 24);
            this.container.add(sBg);
            var eArt = prog.equippedArtifacts[s] ? CONFIG.ARTIFACTS[prog.equippedArtifacts[s]] : null;
            this.container.add(this.add.text(sx, cY + 12, eArt ? eArt.icon : '—', {fontSize: eArt ? '14px' : '8px', color: '#444444'}).setOrigin(0.5));
            if (eArt) {
                var unBtn = this.add.rectangle(sx, cY + 12, 44, 24, 0x000000, 0).setInteractive({useHandCursor:true});
                this.container.add(unBtn);
                (function(idx) {
                    unBtn.on('pointerdown', function() {
                        prog.equippedArtifacts.splice(idx, 1);
                        window.gameProgress = prog; saveGameProgress();
                        self.showLoadoutPicker(self.ldLevelNum, 'АРТЕФАКТЫ');
                    });
                })(s);
            }
        }

        // Artifact grid
        var artKeys = Object.keys(CONFIG.ARTIFACTS);
        var cols = 3, cellW = Math.floor(cW / cols), cellH = 40, artStartY = cY + 30;
        for (var i = 0; i < artKeys.length; i++) {
            var ak = artKeys[i];
            var art = CONFIG.ARTIFACTS[ak];
            var col = i % cols, row = Math.floor(i / cols);
            var ax = cX + col * cellW, ay2 = artStartY + row * cellH;
            var isOwned = tester || prog.ownedArtifacts.indexOf(ak) !== -1;
            var isEquipped = prog.equippedArtifacts.indexOf(ak) !== -1;
            var canAfford = tester || gems >= art.cost;

            var aBg = this.add.graphics();
            aBg.fillStyle(isEquipped ? 0x1a2a1a : (isOwned ? 0x1a0e0a : 0x0a0a0a), isOwned ? 0.7 : 0.5);
            aBg.fillRect(ax + 2, ay2 + 2, cellW - 6, cellH - 4);
            aBg.lineStyle(1, isEquipped ? 0xf0c866 : (isOwned ? 0x6a4a2a : 0x2a2a2a), isOwned ? 0.5 : 0.3);
            aBg.strokeRect(ax + 2, ay2 + 2, cellW - 6, cellH - 4);
            this.container.add(aBg);

            this.container.add(this.add.text(ax + 14, ay2 + cellH / 2, art.icon, {fontSize:'14px'}).setOrigin(0.5));
            this.container.add(this.add.text(ax + 26, ay2 + 5, art.name, Object.assign({}, ts, { color: isOwned ? '#d4c4a4' : '#555555' })));
            this.container.add(this.add.text(ax + 26, ay2 + 17, art.desc, Object.assign({}, ts, { color: '#666666', fontSize: '5px', wordWrap: {width: cellW - 90} })));

            if (!isOwned) {
                var aBtnBg = this.add.graphics();
                aBtnBg.fillStyle(canAfford ? 0x3a2a0e : 0x1a1a1a, 0.8);
                aBtnBg.fillRect(ax + cellW - 74, ay2 + 6, 68, 28);
                aBtnBg.lineStyle(1, canAfford ? 0xf0c866 : 0x333333, 0.7);
                aBtnBg.strokeRect(ax + cellW - 74, ay2 + 6, 68, 28);
                this.container.add(aBtnBg);
                this.container.add(this.add.text(ax + cellW - 40, ay2 + 20, tester ? 'БЕСПЛАТНО' : art.cost + '💎', Object.assign({}, ts, { color: canAfford ? '#f0c866' : '#555555', fontSize: '5px' })).setOrigin(0.5));
                if (canAfford) {
                    var aBtn = this.add.rectangle(ax + cellW - 40, ay2 + 20, 68, 28, 0x000000, 0).setInteractive({useHandCursor:true});
                    this.container.add(aBtn);
                    (function(akey, co) {
                        aBtn.on('pointerdown', function() {
                            if (!tester && (prog.gems || 0) < co) return;
                            if (!tester) { prog.gems -= co; self.gemsText.setText('Gems: ' + prog.gems); }
                            prog.ownedArtifacts.push(akey);
                            window.gameProgress = prog; saveGameProgress();
                            self.showLoadoutPicker(self.ldLevelNum, 'АРТЕФАКТЫ');
                        });
                    })(ak, art.cost);
                }
            } else if (!isEquipped && prog.equippedArtifacts.length < CONFIG.MAX_EQUIPPED_ARTIFACTS) {
                var eqBtnBg = this.add.graphics();
                eqBtnBg.fillStyle(0x1a2a1a, 0.8);
                eqBtnBg.fillRect(ax + cellW - 74, ay2 + 6, 68, 28);
                eqBtnBg.lineStyle(1, 0x6a9a3a, 0.7);
                eqBtnBg.strokeRect(ax + cellW - 74, ay2 + 6, 68, 28);
                this.container.add(eqBtnBg);
                this.container.add(this.add.text(ax + cellW - 40, ay2 + 20, 'НАДЕТЬ', Object.assign({}, ts, { color: '#aaee88' })).setOrigin(0.5));
                var eqBtn = this.add.rectangle(ax + cellW - 40, ay2 + 20, 68, 28, 0x000000, 0).setInteractive({useHandCursor:true});
                this.container.add(eqBtn);
                (function(akey) {
                    eqBtn.on('pointerdown', function() {
                        prog.equippedArtifacts.push(akey);
                        window.gameProgress = prog; saveGameProgress();
                        self.showLoadoutPicker(self.ldLevelNum, 'АРТЕФАКТЫ');
                    });
                })(ak);
            } else if (isEquipped) {
                this.container.add(this.add.text(ax + cellW - 8, ay2 + 20, '✓', Object.assign({}, ts, { color: '#88ee66', fontSize: '10px' })).setOrigin(1, 0.5));
            }
        }
    }

    openWeaponSelector(slotIdx) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        var tester = !!(prog.testerMode);
        if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
        var gems = prog.gems || 0;
        var allWeapons = Object.keys(CONFIG.WEAPONS);
        var elements = [];

        var ov = this.add.rectangle(W/2, H/2, W, H, 0x000000, 0.88).setDepth(200);
        elements.push(ov);
        elements.push(this.add.text(W/2, 55, '⚔️ ОРУЖИЕ — слот ' + (slotIdx + 1), {
            fontSize: '9px', color: '#ee9944', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 3
        }).setOrigin(0.5).setDepth(201));
        var gemsLabel = this.add.text(W/2, 72, '💎 ' + gems, {fontSize: '7px', color: '#66aaee', fontFamily: FONT}).setOrigin(0.5).setDepth(201);
        elements.push(gemsLabel);

        var cols = 2, btnW = 220, btnH = 48, gap = 8;
        var totalW = cols * btnW + (cols - 1) * gap;
        var sx = W/2 - totalW/2, sy = 88;

        for (var i = 0; i < allWeapons.length; i++) {
            var wk = allWeapons[i], w = CONFIG.WEAPONS[wk];
            var col = i % cols, row = Math.floor(i / cols);
            var bx = sx + col * (btnW + gap), by = sy + row * (btnH + gap);
            var owned = tester || prog.ownedWeapons.indexOf(wk) !== -1;
            var alreadyUsed = false;
            for (var ci = 0; ci < self.ldWeapons.length; ci++) {
                if (self.ldWeapons[ci] === wk && ci !== slotIdx) { alreadyUsed = true; break; }
            }
            var selected = self.ldWeapons[slotIdx] === wk;
            var canAfford = owned || tester || (w.gemCost > 0 && gems >= w.gemCost);

            var bbg = this.add.graphics().setDepth(201);
            var bdrColor = selected ? 0xf0c866 : (owned ? 0x6a4a2a : (canAfford ? 0x2255aa : 0x333333));
            var fillColor = selected ? 0x1a3a1a : (owned ? 0x2a1a0e : (canAfford ? 0x0e1a2a : 0x0a0a0a));
            bbg.fillStyle(fillColor, 0.9); bbg.fillRect(bx, by, btnW, btnH);
            bbg.lineStyle(owned ? 2 : 1, bdrColor, owned ? 0.9 : 0.6); bbg.strokeRect(bx, by, btnW, btnH);
            elements.push(bbg);

            var nameColor = selected ? '#f0c866' : (owned ? '#d4c4a4' : (canAfford ? '#88aaff' : '#555555'));
            elements.push(this.add.text(bx + 10, by + 8, (selected ? '✓ ' : '') + w.icon + ' ' + w.name, {
                fontSize: '8px', color: nameColor, fontFamily: FONT
            }).setDepth(202));

            if (!owned) {
                var costStr = w.gemCost > 0 ? ('💎 ' + w.gemCost) : 'БЕСПЛАТНО';
                var costColor = canAfford ? '#66aaee' : '#884444';
                elements.push(this.add.text(bx + 10, by + 28, canAfford ? ('Купить: ' + costStr) : ('Нужно: ' + costStr), {
                    fontSize: '6px', color: costColor, fontFamily: FONT
                }).setDepth(202));
            } else if (alreadyUsed) {
                elements.push(this.add.text(bx + 10, by + 28, 'Уже в другом слоте', {fontSize: '6px', color: '#666644', fontFamily: FONT}).setDepth(202));
            }

            if (!alreadyUsed && (owned || canAfford)) {
                var btn = this.add.rectangle(bx + btnW/2, by + btnH/2, btnW, btnH, 0x000000, 0)
                    .setInteractive({useHandCursor: true}).setDepth(203);
                elements.push(btn);
                (function(weapon, isOwned, cost) {
                    btn.on('pointerdown', function() {
                        if (!isOwned) {
                            if ((prog.gems || 0) < cost) return;
                            prog.gems -= cost;
                            if (!prog.ownedWeapons) prog.ownedWeapons = ['CROSSBOW'];
                            prog.ownedWeapons.push(weapon);
                            window.gameProgress = prog;
                            saveGameProgress();
                        }
                        for (var e = 0; e < elements.length; e++) if (elements[e] && elements[e].destroy) elements[e].destroy();
                        self.ldWeapons[slotIdx] = weapon;
                        self.showLoadoutPicker(self.ldLevelNum);
                    });
                })(wk, owned, w.gemCost || 0);
            }
        }

        // Cancel
        var closeBg = this.add.graphics().setDepth(201);
        closeBg.fillStyle(0x4a1a0e, 0.8); closeBg.fillRect(W/2 - 50, H - 50, 100, 28);
        closeBg.lineStyle(1, 0x8a3a1a, 0.5); closeBg.strokeRect(W/2 - 50, H - 50, 100, 28);
        elements.push(closeBg);
        var closeBtn = this.add.rectangle(W/2, H - 36, 100, 28, 0x000000, 0).setInteractive({useHandCursor: true}).setDepth(203);
        elements.push(closeBtn);
        elements.push(this.add.text(W/2, H - 36, 'ОТМЕНА', {fontSize: '6px', color: '#ee8866', fontFamily: FONT}).setOrigin(0.5).setDepth(202));
        closeBtn.on('pointerdown', function() { for (var e = 0; e < elements.length; e++) if (elements[e] && elements[e].destroy) elements[e].destroy(); });
    }

    openMageSelector(slotIdx) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        var tester = !!(prog.testerMode);
        if (!prog.ownedMages) prog.ownedMages = ['AEROMANCER'];
        var allMages = Object.keys(CONFIG.MAGES || {});
        var elements = [];

        var ov = this.add.rectangle(W/2, H/2, W, H, 0x000000, 0.88).setDepth(200);
        elements.push(ov);
        elements.push(this.add.text(W/2, 36, '🔮 ВЫБОР МАГА — слот ' + (slotIdx + 1), {
            fontSize: '9px', color: '#8888ee', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 3
        }).setOrigin(0.5).setDepth(201));
        elements.push(this.add.text(W/2, 56, 'Самоцветов: ' + (prog.gems || 0), {
            fontSize: '7px', color: '#66aaee', fontFamily: FONT
        }).setOrigin(0.5).setDepth(201));

        var cols = 2, btnW = 230, btnH = 90, gap = 6;
        var totalW = cols * btnW + (cols - 1) * gap;
        var sx = W/2 - totalW/2, sy = 68;

        for (var i = 0; i < allMages.length; i++) {
            var mk = allMages[i];
            var mgCfg5 = CONFIG.MAGES[mk];
            var col = i % cols, row = Math.floor(i / cols);
            var bx = sx + col * (btnW + gap), by = sy + row * (btnH + gap);
            var selected = self.ldMages[slotIdx] === mk;
            var owned = tester || prog.ownedMages.indexOf(mk) !== -1;
            var charColor = mgCfg5.color || 0x4444aa;
            var gemCost = tester ? 0 : (mgCfg5.unlockCost || 0);

            var mbg = this.add.graphics().setDepth(201);
            var mFill = selected ? 0x0c1230 : (owned ? 0x08090e : 0x0a0808);
            mbg.fillStyle(mFill, 0.95); mbg.fillRect(bx, by, btnW, btnH);
            mbg.lineStyle(selected ? 3 : 1, owned ? charColor : 0x444444, selected ? 1.0 : 0.55);
            mbg.strokeRect(bx, by, btnW, btnH);
            if (selected) { mbg.lineStyle(1, charColor, 0.25); mbg.strokeRect(bx+3, by+3, btnW-6, btnH-6); }
            elements.push(mbg);

            elements.push(this.add.text(bx+32, by+btnH/2-8, mgCfg5.portrait || mgCfg5.icon, {fontSize:'26px'}).setOrigin(0.5).setDepth(202));
            var nameClr = selected ? '#f0c866' : (owned ? '#c8d8ff' : '#888888');
            elements.push(this.add.text(bx+62, by+9, (selected ? '✓ ' : '') + mgCfg5.name, {fontSize:'8px', color:nameClr, fontFamily:FONT}).setDepth(202));
            elements.push(this.add.text(bx+62, by+26, mgCfg5.desc || '', {fontSize:'5px', color: owned ? '#7788aa' : '#555566', fontFamily:FONT, wordWrap:{width:btnW-68}}).setDepth(202));
            // Ability icons
            var abRow = '';
            for (var abJ = 0; abJ < mgCfg5.abilities.length; abJ++) abRow += mgCfg5.abilities[abJ].icon;
            elements.push(this.add.text(bx+62, by+btnH-20, abRow, {fontSize:'11px', color: owned ? '#aabbcc' : '#444444'}).setDepth(202));

            if (!owned && gemCost > 0) {
                // Buy button
                var buyBg = this.add.graphics().setDepth(202);
                buyBg.fillStyle(0x2a2a0a, 0.9); buyBg.fillRect(bx+62, by+btnH-38, 100, 18);
                buyBg.lineStyle(1, 0xddaa33, 0.7); buyBg.strokeRect(bx+62, by+btnH-38, 100, 18);
                elements.push(buyBg);
                elements.push(this.add.text(bx+112, by+btnH-29, '🔒 ' + gemCost + ' 💎 КУПИТЬ', {fontSize:'6px', color:'#f0c866', fontFamily:FONT}).setOrigin(0.5).setDepth(203));
            }

            var mbtn = this.add.rectangle(bx+btnW/2, by+btnH/2, btnW, btnH, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
            elements.push(mbtn);
            (function(mageKey2, isOwned, cost) {
                mbtn.on('pointerdown', function() {
                    if (!isOwned) {
                        if (!tester) {
                            var gems = prog.gems || 0;
                            if (gems < cost) { return; }
                            prog.gems = gems - cost;
                        }
                        if (!prog.ownedMages) prog.ownedMages = ['AEROMANCER'];
                        prog.ownedMages.push(mageKey2);
                        window.gameProgress = prog;
                        saveGameProgress();
                        for (var e = 0; e < elements.length; e++) if (elements[e] && elements[e].destroy) elements[e].destroy();
                        self.openMageSelector(slotIdx);
                        return;
                    }
                    for (var e = 0; e < elements.length; e++) if (elements[e] && elements[e].destroy) elements[e].destroy();
                    self.ldMages[slotIdx] = mageKey2;
                    self.showLoadoutPicker(self.ldLevelNum);
                });
            })(mk, owned, gemCost);
        }

        // Cancel button
        var closeBg2 = this.add.graphics().setDepth(201);
        closeBg2.fillStyle(0x4a1a0e, 0.8); closeBg2.fillRect(W/2-50, H-42, 100, 28);
        closeBg2.lineStyle(1, 0x8a3a1a, 0.5); closeBg2.strokeRect(W/2-50, H-42, 100, 28);
        elements.push(closeBg2);
        var closeBtn2 = this.add.rectangle(W/2, H-28, 100, 28, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
        elements.push(closeBtn2);
        elements.push(this.add.text(W/2, H-28, 'ОТМЕНА', {fontSize:'6px', color:'#ee8866', fontFamily:FONT}).setOrigin(0.5).setDepth(202));
        closeBtn2.on('pointerdown', function() { for (var e = 0; e < elements.length; e++) if (elements[e] && elements[e].destroy) elements[e].destroy(); });
    }

    showArtifacts() {
        this.clearContainer();
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var prog = this.prog;
        var gems = prog.gems || 0;
        if (!prog.ownedArtifacts) prog.ownedArtifacts = [];
        if (!prog.equippedArtifacts) prog.equippedArtifacts = [];

        this.drawEquipmentTabs(3);

        this.container.add(this.add.text(W - 10, 80, '💎 ' + gems, {
            fontSize: '7px', color: '#66aaee', fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(1, 0.5));

        // Equipped slots
        this.container.add(this.add.text(50, 80, 'EQUIPPED (' + prog.equippedArtifacts.length + '/' + CONFIG.MAX_EQUIPPED_ARTIFACTS + '):', {
            fontSize: '7px', color: '#aa9988', fontFamily: FONT
        }));

        for (var s = 0; s < CONFIG.MAX_EQUIPPED_ARTIFACTS; s++) {
            var sx = 50 + s * 70;
            var slotBg = this.add.graphics();
            slotBg.fillStyle(0x1a0e0a, 0.6); slotBg.fillRect(sx, 96, 60, 30);
            slotBg.lineStyle(1, 0xf0c866, 0.4); slotBg.strokeRect(sx, 96, 60, 30);
            this.container.add(slotBg);

            if (prog.equippedArtifacts[s]) {
                var eArt = CONFIG.ARTIFACTS[prog.equippedArtifacts[s]];
                if (eArt) {
                    this.container.add(this.add.text(sx + 30, 111, eArt.icon, {fontSize: '14px'}).setOrigin(0.5));
                    var unequipBtn = this.add.rectangle(sx + 30, 111, 60, 30, 0x000000, 0).setInteractive({useHandCursor: true});
                    (function(idx) {
                        unequipBtn.on('pointerdown', function() {
                            prog.equippedArtifacts.splice(idx, 1);
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.showArtifacts();
                            self.gemsText.setText('Gems: ' + (prog.gems || 0));
                        });
                    })(s);
                    this.container.add(unequipBtn);
                }
            } else {
                this.container.add(this.add.text(sx + 30, 111, '—', {fontSize: '10px', color: '#444444', fontFamily: FONT}).setOrigin(0.5));
            }
        }

        // All artifacts
        var artKeys = Object.keys(CONFIG.ARTIFACTS);
        var cols = 3, startX = 50, startY = 175, cellW = 290, cellH = 52;

        for (var i = 0; i < artKeys.length; i++) {
            var ak = artKeys[i];
            var art = CONFIG.ARTIFACTS[ak];
            var col = i % cols, row = Math.floor(i / cols);
            var x = startX + col * cellW, y = startY + row * cellH;
            var isOwned = prog.ownedArtifacts.indexOf(ak) !== -1;
            var isEquipped = prog.equippedArtifacts.indexOf(ak) !== -1;
            var canAfford = gems >= art.cost;

            var abg = this.add.graphics();
            if (isEquipped) {
                abg.fillStyle(0x1a2a1a, 0.7); abg.fillRect(x, y, cellW - 20, 44);
                abg.lineStyle(1, 0xf0c866, 0.5); abg.strokeRect(x, y, cellW - 20, 44);
            } else if (isOwned) {
                abg.fillStyle(0x1a0e0a, 0.6); abg.fillRect(x, y, cellW - 20, 44);
                abg.lineStyle(1, 0x6a4a2a, 0.4); abg.strokeRect(x, y, cellW - 20, 44);
            } else {
                abg.fillStyle(0x0a0a0a, 0.5); abg.fillRect(x, y, cellW - 20, 44);
                abg.lineStyle(1, 0x333333, 0.3); abg.strokeRect(x, y, cellW - 20, 44);
            }
            this.container.add(abg);

            this.container.add(this.add.text(x + 8, y + 6, art.icon + ' ' + art.name, {
                fontSize: '6px', color: isOwned ? '#d4c4a4' : '#888888', fontFamily: FONT
            }));
            this.container.add(this.add.text(x + 8, y + 22, art.desc, {
                fontSize: '5px', color: '#888888', fontFamily: FONT
            }));

            if (!isOwned) {
                this.container.add(this.add.text(x + cellW - 80, y + 8, art.cost + ' gems', {
                    fontSize: '6px', color: canAfford ? '#88cc66' : '#cc4444', fontFamily: FONT
                }));
                if (canAfford) {
                    var buyBg2 = this.add.graphics();
                    buyBg2.fillStyle(0x3a2a0e, 0.7); buyBg2.fillRect(x + cellW - 70, y + 22, 44, 16);
                    buyBg2.lineStyle(1, 0xf0c866, 0.4); buyBg2.strokeRect(x + cellW - 70, y + 22, 44, 16);
                    this.container.add(buyBg2);
                    var buyBtn2 = this.add.rectangle(x + cellW - 48, y + 30, 44, 16, 0x000000, 0).setInteractive({useHandCursor: true});
                    this.container.add(buyBtn2);
                    this.container.add(this.add.text(x + cellW - 48, y + 30, 'BUY', {fontSize: '5px', color: '#f0c866', fontFamily: FONT}).setOrigin(0.5));
                    (function(akey, co) {
                        buyBtn2.on('pointerdown', function() {
                            if ((prog.gems || 0) < co) return;
                            prog.gems -= co;
                            prog.ownedArtifacts.push(akey);
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.showArtifacts();
                            self.gemsText.setText('Gems: ' + (prog.gems || 0));
                        });
                    })(ak, art.cost);
                }
            } else if (!isEquipped) {
                if (prog.equippedArtifacts.length < CONFIG.MAX_EQUIPPED_ARTIFACTS) {
                    var eqBg = this.add.graphics();
                    eqBg.fillStyle(0x1a2a1a, 0.6); eqBg.fillRect(x + cellW - 70, y + 14, 44, 18);
                    eqBg.lineStyle(1, 0x6a9a3a, 0.4); eqBg.strokeRect(x + cellW - 70, y + 14, 44, 18);
                    this.container.add(eqBg);
                    var eqBtn = this.add.rectangle(x + cellW - 48, y + 23, 44, 18, 0x000000, 0).setInteractive({useHandCursor: true});
                    this.container.add(eqBtn);
                    this.container.add(this.add.text(x + cellW - 48, y + 23, 'EQUIP', {fontSize: '5px', color: '#aaee88', fontFamily: FONT}).setOrigin(0.5));
                    (function(akey) {
                        eqBtn.on('pointerdown', function() {
                            prog.equippedArtifacts.push(akey);
                            window.gameProgress = prog;
                            saveGameProgress();
                            self.showArtifacts();
                        });
                    })(ak);
                }
            } else {
                this.container.add(this.add.text(x + cellW - 55, y + 18, 'EQUIPPED', {
                    fontSize: '5px', color: '#88ee66', fontFamily: FONT
                }));
            }
        }
    }

    createBackButton() {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, self = this;
        var bg = this.add.graphics();
        bg.fillStyle(0x4a1a0e, 0.7); bg.fillRect(20, H-40, 80, 28);
        bg.lineStyle(1, 0x8a3a1a, 0.5); bg.strokeRect(20, H-40, 80, 28);
        this.container.add(bg);
        var btn = this.add.rectangle(60, H-26, 80, 28, 0x000000, 0).setInteractive({useHandCursor: true});
        btn.on('pointerdown', function() { self.showMainMenu(); });
        this.container.add(btn);
        this.container.add(this.add.text(60, H-26, 'BACK', {fontSize: '7px', color: '#ee8866', fontFamily: FONT}).setOrigin(0.5));
    }
}
