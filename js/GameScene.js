/**
 * GAMESCENE v6.0 — Levels, Progression, New Weapons, Ad Overhaul
 */
class GameScene extends Phaser.Scene {
    constructor() { super({ key: 'GameScene' }); }

    preload() {
        this.load.on('loaderror', function(file) { console.warn('Asset missing:', file.key); });
        if (CONFIG.BACKGROUND.image) this.load.image('background', CONFIG.BACKGROUND.image);
        if (CONFIG.ENV) {
            if (CONFIG.ENV.BACKGROUND) this.load.image('env_background', CONFIG.ENV.BACKGROUND);
            if (CONFIG.ENV.CASTLE) this.load.image('env_castle', CONFIG.ENV.CASTLE);
            // Per-level backgrounds
            var bgLevels = CONFIG.ENV.BACKGROUND_LEVELS;
            if (bgLevels) {
                for (var lvl in bgLevels) {
                    if (bgLevels[lvl]) this.load.image('env_bg_' + lvl, bgLevels[lvl]);
                }
            }
        }
        var sprites = CONFIG.SPRITES;
        if (sprites) {
            for (var key in sprites) {
                var sp = sprites[key];
                if (sp && sp.file) {
                    // Single anim format
                    this.load.spritesheet('sprite_' + key, sp.file, { frameWidth: sp.fw, frameHeight: sp.fh });
                } else if (sp && sp.walk) {
                    // Multi-anim format (walk/attack/death)
                    var states = ['walk', 'attack', 'death'];
                    for (var s = 0; s < states.length; s++) {
                        var st = states[s];
                        if (sp[st] && sp[st].file) {
                            this.load.spritesheet('sprite_' + key + '_' + st, sp[st].file, { frameWidth: sp[st].fw, frameHeight: sp[st].fh });
                        }
                    }
                }
            }
        }
        var images = CONFIG.IMAGES;
        for (var imgKey in images) { if (images[imgKey]) this.load.image('enemy_' + imgKey, images[imgKey]); }
        if (CONFIG.WEAPON_SPRITES) { for (var wk in CONFIG.WEAPON_SPRITES) { if (CONFIG.WEAPON_SPRITES[wk]) this.load.image('weapon_' + wk, CONFIG.WEAPON_SPRITES[wk]); } }
        if (CONFIG.PROJECTILE_SPRITES) { for (var pk in CONFIG.PROJECTILE_SPRITES) { if (CONFIG.PROJECTILE_SPRITES[pk]) this.load.image('proj_' + pk, CONFIG.PROJECTILE_SPRITES[pk]); } }
        if (CONFIG.MAGIC_SPRITES) { for (var mk in CONFIG.MAGIC_SPRITES) { if (CONFIG.MAGIC_SPRITES[mk]) this.load.image('magic_' + mk, CONFIG.MAGIC_SPRITES[mk]); } }
        if (CONFIG.VFX_SPRITES) { for (var vk in CONFIG.VFX_SPRITES) { var v = CONFIG.VFX_SPRITES[vk]; this.load.spritesheet('vfx_'+vk, v.file, {frameWidth:v.fw, frameHeight:v.fh}); } }
    }

    init(data) {
        this.currentLevel = (data && data.level) || 1;
        this.levelConfig = CONFIG.LEVELS[this.currentLevel] || CONFIG.LEVELS[1];
        this.maxWavesInLevel = this.levelConfig.endless ? 9999 : (this.levelConfig.waves || 10);
        // Load loadout from data or from saved progress
        var prog = window.gameProgress || {};
        var savedLoadout = prog.loadout || { weapons: ['CROSSBOW'], mages: ['AEROMANCER', 'CRYOMANCER'] };
        this.runLoadout = (data && data.loadout) ? data.loadout : savedLoadout;
    }

    create() {
        // Load persistent progression
        var prog = window.gameProgress || {};
        var talentLevels = prog.talents || {};
        var equippedArtifacts = prog.equippedArtifacts || [];
        var artifactEffects = this.calculateArtifactEffects(equippedArtifacts);
        var talentEffects = this.calculateTalentEffects(talentLevels);
        this.mageUpgrades = prog.mageUpgrades || {};
        this.mageAutoRangeBonus = artifactEffects.mageAutoRange || 0;

        this.gold = CONFIG.START_GOLD; this.gems = CONFIG.START_GEMS;
        this.runGoldEarned = 0; this.megaBossKilledInRun = 0;
        this.maxCastleHp = Math.floor(CONFIG.CASTLE.maxHp * (1 + talentEffects.maxHpBonus) * (artifactEffects.castleHpMult || 1));
        this.castleHp = this.maxCastleHp;
        this.currentWave = 0; this.bossesKilled = 0; this.isGameOver = false;
        this.waveInProgress = false; this.waitingForNextWave = false; this.totalKills = 0;
        // Mana system
        this.maxMana = CONFIG.MANA ? CONFIG.MANA.max : 100;
        this.mana = this.maxMana;
        this.manaRegenRate = (CONFIG.MANA ? CONFIG.MANA.regenPerSec : 2) + (artifactEffects.manaRegenArt || 0);
        // Roguelike XP system
        this.xp = 0; this.rogueLevel = 0;
        this.xpToNextLevel = (CONFIG.XP_CONFIG && CONFIG.XP_CONFIG.xpToFirstLevel) || 60;
        this.pendingRoguePicks = 0; this.roguePickerOpen = false; this.pendingBossReward = null;
        this.currentEvent = null; this.waveGoldMult = 1;
        this.manaOnKillValue = 0; this.enemySlowAllValue = 0;
        // Ammo perk stacks (from roguelike perk picks)
        this.ammoEffects = { electric: 0, fire: 0, ice: 0, multi: 0 };
        this.castleShieldActive = false; this.castleShieldReduction = 0; this.chainShotPairs = [];
        this.isPaused = false; this.pauseOverlay = null;
        // Late-game perks
        this.bountyKillGold = 0; this.deathNovaPercent = 0; this.cursedRoundsValue = 0;
        this.berserkerBonus = 0; this.berserkerStacks = 0;
        this.adrenalinePerk = false; this.voidPierce = false;
        // Last Stand state (HP<20% → bufs; exits above 50%). Phoenix cooldown.
        this.lastStandActive = false; this.lastStandCooldownEnd = 0;
        this.phoenixCooldownEnd = 0;
        this.explosiveDeathValue = 0; this.toxicAuraDmg = 0;
        this.soulboundCharges = Math.round(talentEffects.soulShield || 0);
        // VS-style orbit/chaos perks
        this.orbitShardsCount = 0; this.orbitObjects = []; this.orbitAngle = 0;
        this.chaosBoltActive = false; this._chaosTimer = 0;
        this.enemyStartHpReduction = artifactEffects.enemyStartHpPct || 0;
        // All roguelike perk bonuses — must be reset each run
        this.flameSpreadBonus = 0; this.windPushBonus = 0; this.freezeExtendBonus = 0;
        this.healPowerBonus = 0; this.extraElectricChain = 0; this.magicDamageMult = 1;
        this.magicCdMult = 1; this.magicDurationMult = 1;
        this.boomerangTriple = 0; this.crossbowBarrage = 0; this.spreadShotBonus = 0;
        this.baseDamageBuff = 1 + talentEffects.damageBonus;
        this.baseDamageBuffPure = this.baseDamageBuff; // talent-only base, used for BERSERKER_AXE scaling
        this.damageBuff = this.baseDamageBuff; this.damageBuffEndTime = 0;
        this.reviveUsed = false; this.gemAdUsed = 0;
        // Loadout-based weapon/mage init
        var loadout = this.runLoadout || { weapons: ['CROSSBOW'], mages: ['AEROMANCER'] };
        this.unlockedWeapons = loadout.weapons.slice();
        this.currentWeapon = this.unlockedWeapons[0] || 'CROSSBOW';
        this.activeMages = loadout.mages ? loadout.mages.slice() : ['AEROMANCER'];

        // Mage states — per mage: lastAutoTime + 4 ability cooldowns
        this.mageStates = {};
        this.mageGolemObjects = [];
        for (var mgi = 0; mgi < this.activeMages.length; mgi++) {
            var mgKey = this.activeMages[mgi];
            this.mageStates[mgKey] = { lastAutoTime: 0, abilityCooldowns: [0, 0, 0, 0] };
        }

        // Progression effects stored for use
        this.armorReduction = Math.min(0.7, (talentEffects.armorReduction || 0) + (artifactEffects.damageReductArt || 0));
        this.lifestealPercent = artifactEffects.lifesteal || 0;
        this.goldMult = artifactEffects.goldMult || 1;
        this.magicCdMult = (1 - talentEffects.cdReduction) * (artifactEffects.magicCdMult || 1);
        this.magicDamageMult = (1 + talentEffects.magicDamageBonus) * (artifactEffects.magicDamageMult || 1);
        this.magicDurationMult = (1 + talentEffects.durationBonus) * (artifactEffects.freezeDurMult || 1);
        this.baseCritBonus = talentEffects.critBonus || 0;
        this.fireRateMult = artifactEffects.fireRateMult || 1;
        this.waveScalingDmgArt = artifactEffects.waveScalingDmg || 0;

        this.deadEnemyPositions = [];

        this.weaponStates = {};
        for (var wk in CONFIG.WEAPONS) {
            var w = CONFIG.WEAPONS[wk];
            this.weaponStates[wk] = {
                damage: w.baseDamage, fireRate: Math.floor(w.baseFireRate * this.fireRateMult),
                speed: w.baseSpeed,
                splashRadius: w.baseSplashRadius||0, pushback: w.basePushback||0,
                bounces: w.baseBounces||0, damageGrowth: w.baseDamageGrowth||0,
                maxRange: w.baseMaxRange||400,
                critChance: this.baseCritBonus * 100,
                ammoType: w.ammoType || 'NORMAL',
                upgrades: JSON.parse(JSON.stringify(w.upgrades))
            };
        }

        // Apply artifact bonusPierce and critBonus to all weapon states
        if (artifactEffects.bonusPierce > 0) {
            for (var wkA in this.weaponStates) this.weaponStates[wkA].bounces = (this.weaponStates[wkA].bounces || 0) + artifactEffects.bonusPierce;
        }
        if (artifactEffects.critBonus > 0) {
            for (var wkB in this.weaponStates) this.weaponStates[wkB].critChance = (this.weaponStates[wkB].critChance || 0) + artifactEffects.critBonus;
        }
        // Apply startAmmo artifact effect
        if (artifactEffects.startAmmo) {
            for (var wkC in this.weaponStates) this.weaponStates[wkC].ammoType = artifactEffects.startAmmo;
        }

        this.lastFireTime = 0; this.enemies = []; this.projectiles = []; this.xpOrbs = [];
        this.pendingSpawnCount = 0;
        this.magicInProgress = false;

        // Ad timer
        this.lastAdTime = Date.now();

        this.vfx = new VFX(this);
        this.createAnimations(); this.createBackground(); this.createCastle();
        this.createCrosshair(); this.createUI(); this.setupInput();

        var self = this;
        this.time.addEvent({ delay: 1000, callback: function() {
            // Check timed ad
            if (Date.now() - self.lastAdTime >= CONFIG.ADS.interstitialIntervalMs) {
                self.lastAdTime = Date.now();
                showInterstitialAd(function(){});
            }
        }, loop: true });
        this.time.delayedCall(1000, function() { self.startWave(); });
        // Начальное отображение хинта эволюции (если артефакт уже стартовый триггер)
        this.time.delayedCall(500, function() { if (self._updateEvoHint) self._updateEvoHint(); });
    }

    calculateArtifactEffects(equipped) {
        var effects = { castleHpMult: 1, fireRateMult: 1, magicCdMult: 1, goldMult: 1, lifesteal: 0, startAmmo: null,
            damageReductArt: 0, manaRegenArt: 0, enemyStartHpPct: 0, bonusPierce: 0, critBonus: 0,
            magicDamageMult: 1, freezeDurMult: 1, waveScalingDmg: 0, mageAutoRange: 0 };
        for (var i = 0; i < equipped.length; i++) {
            var art = CONFIG.ARTIFACTS && CONFIG.ARTIFACTS[equipped[i]];
            if (!art || !art.effect) continue;
            var e = art.effect;
            if (e.castleHpMult) effects.castleHpMult *= e.castleHpMult;
            if (e.fireRateMult) effects.fireRateMult *= e.fireRateMult;
            if (e.magicCdMult) effects.magicCdMult *= e.magicCdMult;
            if (e.goldMult) effects.goldMult *= e.goldMult;
            if (e.lifesteal) effects.lifesteal += e.lifesteal;
            if (e.startAmmo) effects.startAmmo = e.startAmmo;
            if (e.damageReductArt) effects.damageReductArt += e.damageReductArt;
            if (e.manaRegenArt) effects.manaRegenArt += e.manaRegenArt;
            if (e.enemyStartHpPct) effects.enemyStartHpPct += e.enemyStartHpPct;
            if (e.bonusPierce) effects.bonusPierce += e.bonusPierce;
            if (e.critBonus) effects.critBonus += e.critBonus;
            if (e.magicDamageMult) effects.magicDamageMult *= e.magicDamageMult;
            if (e.freezeDurMult) effects.freezeDurMult *= e.freezeDurMult;
            if (e.waveScalingDmg) effects.waveScalingDmg += e.waveScalingDmg;
            if (e.mageAutoRange) effects.mageAutoRange += e.mageAutoRange;
        }
        return effects;
    }

    calculateTalentEffects(talents) {
        var effects = { damageBonus: 0, fireRateBonus: 0, critBonus: 0, maxHpBonus: 0, soulShield: 0, armorReduction: 0, cdReduction: 0, magicDamageBonus: 0, durationBonus: 0 };
        var T = CONFIG.TALENTS;
        if (talents.ATTACK && T && T.ATTACK) {
            if (talents.ATTACK.damage && T.ATTACK.damage) effects.damageBonus = talents.ATTACK.damage * T.ATTACK.damage.effectPerLevel;
            if (talents.ATTACK.fireRate && T.ATTACK.fireRate) effects.fireRateBonus = talents.ATTACK.fireRate * T.ATTACK.fireRate.effectPerLevel;
            if (talents.ATTACK.crit && T.ATTACK.crit) effects.critBonus = talents.ATTACK.crit * T.ATTACK.crit.effectPerLevel;
        }
        if (talents.DEFENSE && T && T.DEFENSE) {
            if (talents.DEFENSE.maxHp && T.DEFENSE.maxHp) effects.maxHpBonus = talents.DEFENSE.maxHp * T.DEFENSE.maxHp.effectPerLevel;
            if (talents.DEFENSE.soulShield && T.DEFENSE.soulShield) effects.soulShield = talents.DEFENSE.soulShield * T.DEFENSE.soulShield.effectPerLevel;
            if (talents.DEFENSE.armor && T.DEFENSE.armor) effects.armorReduction = talents.DEFENSE.armor * T.DEFENSE.armor.effectPerLevel;
        }
        if (talents.MAGIC && T && T.MAGIC) {
            if (talents.MAGIC.cooldown && T.MAGIC.cooldown) effects.cdReduction = talents.MAGIC.cooldown * T.MAGIC.cooldown.effectPerLevel;
            if (talents.MAGIC.magicDamage && T.MAGIC.magicDamage) effects.magicDamageBonus = talents.MAGIC.magicDamage * T.MAGIC.magicDamage.effectPerLevel;
            if (talents.MAGIC.duration && T.MAGIC.duration) effects.durationBonus = talents.MAGIC.duration * T.MAGIC.duration.effectPerLevel;
        }
        return effects;
    }

    createAnimations() {
        var sprites = CONFIG.SPRITES; if (!sprites) return;
        for (var key in sprites) {
            var sp = sprites[key];
            if (sp && sp.file) {
                // Single anim
                var texKey = 'sprite_' + key;
                if (!this.textures.exists(texKey)) continue;
                var animKey = 'anim_' + key;
                if (this.anims.exists(animKey)) continue;
                this.anims.create({ key: animKey, frames: this.anims.generateFrameNumbers(texKey, { start: 0, end: sp.frames - 1 }), frameRate: sp.fps, repeat: -1 });
            } else if (sp && sp.walk) {
                // Multi-anim
                var states = ['walk', 'attack', 'death'];
                for (var s = 0; s < states.length; s++) {
                    var st = states[s];
                    if (!sp[st]) continue;
                    var texKey2 = 'sprite_' + key + '_' + st;
                    var animKey2 = 'anim_' + key + '_' + st;
                    if (!this.textures.exists(texKey2) || this.anims.exists(animKey2)) continue;
                    this.anims.create({ key: animKey2, frames: this.anims.generateFrameNumbers(texKey2, { start: 0, end: sp[st].frames - 1 }), frameRate: sp[st].fps, repeat: st === 'death' ? 0 : -1 });
                }
            }
        }
        if (CONFIG.VFX_SPRITES) {
            for (var vk in CONFIG.VFX_SPRITES) {
                var v = CONFIG.VFX_SPRITES[vk];
                if (this.textures.exists('vfx_'+vk) && !this.anims.exists('vfxanim_'+vk)) {
                    this.anims.create({ key:'vfxanim_'+vk, frames:this.anims.generateFrameNumbers('vfx_'+vk,{start:0,end:v.frames-1}), frameRate:v.fps, repeat:0 });
                }
            }
        }
    }

    createBackground() {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        // Try per-level background first, then generic, then procedural
        var levelBgKey = 'env_bg_' + this.currentLevel;
        if (this.textures.exists(levelBgKey)) { this.add.image(W/2, H/2, levelBgKey).setDisplaySize(W, H); }
        else if (this.textures.exists('env_background')) { this.add.image(W/2, H/2, 'env_background').setDisplaySize(W, H); }
        else if (this.textures.exists('background')) { this.add.image(W/2, H/2, 'background').setDisplaySize(W, H); }
        else {
            var sky = this.add.graphics();
            sky.fillGradientStyle(0x0d0716, 0x0d0716, 0x1a0e2e, 0x1a0e2e); sky.fillRect(0, 0, W, H*0.35);
            sky.fillGradientStyle(0x1a0e2e, 0x1a0e2e, 0x1a1a3a, 0x1a1a3a); sky.fillRect(0, H*0.35, W, H*0.25);
            var stars = this.add.graphics();
            for (var s = 0; s < 30; s++) { stars.fillStyle(0xffeedd, 0.2+Math.random()*0.4); stars.fillRect(Math.floor(Math.random()*W), Math.floor(Math.random()*H*0.4), 1, 1); }
            var mt = this.add.graphics(); mt.fillStyle(0x1a1a2a, 0.9);
            mt.beginPath(); mt.moveTo(0, H*0.52);
            for (var mx = 0; mx <= W; mx += 8) { var my = H*0.44 + Math.sin(mx*0.007)*20 + Math.sin(mx*0.02)*10; my = Math.floor(my/4)*4; mt.lineTo(mx, my); }
            mt.lineTo(W, H*0.6); mt.lineTo(0, H*0.6); mt.closePath(); mt.fill();
            var hl = this.add.graphics(); hl.fillStyle(0x1a2a16, 0.9);
            hl.beginPath(); hl.moveTo(0, H*0.65);
            for (var hx = 0; hx <= W; hx += 6) { var hy = H*0.58 + Math.sin(hx*0.01+1)*15 + Math.sin(hx*0.025)*8; hy = Math.floor(hy/3)*3; hl.lineTo(hx, hy); }
            hl.lineTo(W, H*0.72); hl.lineTo(0, H*0.72); hl.closePath(); hl.fill();
            var gr = this.add.graphics();
            gr.fillStyle(0x2a1a0e); gr.fillRect(0, H*0.70, W, H*0.3);
            gr.fillStyle(0x3a5a22); gr.fillRect(0, H*0.695, W, 4);
            gr.fillStyle(0x2a1a0e, 0.4); gr.fillRect(0, H*0.72, W, 2);
        }
    }

    createCastle() {
        var x = CONFIG.CASTLE.x, y = CONFIG.CASTLE.y, size = CONFIG.CASTLE.size;
        // Invisible rectangle used for shake tween reference and HP bar positioning
        this.castle = this.add.rectangle(x, y, size, size*1.5, 0x000000, 0).setDepth(10);

        // ==== Procedural tower (drawn via graphics) ====
        var tower = this.add.graphics().setDepth(8);
        var tw = size, th = size*1.6;
        var tx = x - tw/2, ty = y - th*0.55;
        // Base shadow
        tower.fillStyle(0x000000, 0.35);
        tower.fillEllipse(x, y + th*0.45, tw*0.9, 12);
        // Main stone body
        tower.fillStyle(0x6a6a6a, 1); tower.fillRect(tx, ty, tw, th);
        // Darker stone side (right) for 3D feel
        tower.fillStyle(0x4a4a4a, 1); tower.fillRect(tx + tw*0.82, ty, tw*0.18, th);
        // Brick texture — horizontal lines
        tower.lineStyle(1, 0x3a3a3a, 0.6);
        for (var br = 0; br < 8; br++) {
            var ly = ty + 10 + br * (th/8);
            tower.lineBetween(tx, ly, tx + tw, ly);
            // Offset vertical bricks
            var vxOffset = (br % 2 === 0) ? tw*0.33 : tw*0.66;
            tower.lineBetween(tx + vxOffset, ly, tx + vxOffset, ly + th/8);
        }
        // Battlements (crenellations) at top
        var battleCount = 4, bw = tw / (battleCount*2 - 1);
        tower.fillStyle(0x6a6a6a, 1);
        for (var bi = 0; bi < battleCount; bi++) {
            var bxp = tx + bi * bw * 2;
            tower.fillRect(bxp, ty - 8, bw, 8);
        }
        // Highlighted top edge
        tower.fillStyle(0x8a8a8a, 0.8); tower.fillRect(tx, ty, tw, 3);
        // Arched window
        var wnX = x, wnY = ty + th*0.35, wnW = tw*0.25, wnH = th*0.22;
        tower.fillStyle(0x1a0e0a, 1);
        tower.fillRect(wnX - wnW/2, wnY, wnW, wnH);
        tower.fillCircle(wnX, wnY, wnW/2);
        // Dim light in window
        tower.fillStyle(0xffcc66, 0.4);
        tower.fillRect(wnX - wnW/2 + 2, wnY + 3, wnW - 4, wnH - 6);
        // Door at bottom
        var drW = tw*0.28, drH = th*0.18;
        tower.fillStyle(0x3a2a1a, 1);
        tower.fillRect(x - drW/2, ty + th - drH, drW, drH);
        tower.fillCircle(x, ty + th - drH, drW/2);
        tower.fillStyle(0x2a1a0a, 1);
        tower.fillRect(x - drW/2 + 3, ty + th - drH + 5, drW - 6, drH - 5);

        // Mage portraits spread along the wall (battlements area)
        this.magePortraits = [];
        var numMages = this.activeMages.length;
        var wallTopY = ty - 4;                       // top of battlement
        var wallLeft  = tx + tw*0.15;
        var wallRight = tx + tw*0.85;
        var wallSpacing = numMages > 1 ? (wallRight - wallLeft) / (numMages - 1) : 0;
        for (var mpi = 0; mpi < numMages; mpi++) {
            var mgpCfg = CONFIG.MAGES && CONFIG.MAGES[this.activeMages[mpi]];
            if (!mgpCfg) continue;
            var mpX = numMages > 1 ? wallLeft + mpi * wallSpacing : x;
            var mpt = this.add.text(mpX, wallTopY, mgpCfg.portrait || mgpCfg.icon, {fontSize:'20px'}).setOrigin(0.5, 1).setDepth(20);
            this.magePortraits.push(mpt);
        }
        // Weapon position: pointing right from the tower top
        this.crossbowX = x + tw*0.25; this.crossbowY = ty + th*0.12;
        this.weaponSprite = null; this.weaponEmoji = null;
        var wtk = 'weapon_' + this.currentWeapon;
        if (this.textures.exists(wtk)) { this.weaponSprite = this.add.image(this.crossbowX, this.crossbowY, wtk).setDisplaySize(48,48).setOrigin(0.3,0.5).setDepth(50); }
        else { this.weaponEmoji = this.add.text(this.crossbowX, this.crossbowY, CONFIG.WEAPONS[this.currentWeapon].icon, {fontSize:'28px'}).setOrigin(0.5).setDepth(50); }
    }

    createCrosshair() { this.crosshairLines = this.add.graphics().setDepth(200); }

    updateCrosshair(x, y) {
        var g = this.crosshairLines; g.clear();
        g.lineStyle(2, 0xcc3333, 0.7); g.strokeRect(x-10, y-10, 20, 20);
        g.fillStyle(0xcc3333, 0.9); g.fillRect(x-1, y-1, 2, 2);
        g.lineStyle(1, 0xcc3333, 0.5);
        g.lineBetween(x-16, y, x-12, y); g.lineBetween(x+12, y, x+16, y);
        g.lineBetween(x, y-16, x, y-12); g.lineBetween(x, y+12, x, y+16);
        var angle = Phaser.Math.Angle.Between(this.crossbowX, this.crossbowY, x, y);
        if (this.weaponSprite) { this.weaponSprite.setRotation(angle); this.weaponSprite.setFlipY(Math.abs(angle) > Math.PI/2); }
        else if (this.weaponEmoji) { this.weaponEmoji.setRotation(angle); }
    }

    createUI() {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;

        this.drawPixelPanel(6, 4, W-12, 44, 90, true);
        var ts = {fontSize:'8px', fontFamily:FONT, stroke:'#1a0e0a', strokeThickness:2};
        this.goldText = this.add.text(16, 14, 'Gold:'+this.gold, Object.assign({},ts,{color:'#f0c866'})).setDepth(91);
        this.gemsText = this.add.text(16, 30, 'Gems:'+this.gems, Object.assign({},ts,{color:'#66aaee'})).setDepth(91);
        this.killText = this.add.text(140, 14, 'Kills:0', Object.assign({},ts,{color:'#aa9988'})).setDepth(91);

        // Level and wave info
        var levelName = this.levelConfig.name || ('Level ' + this.currentLevel);
        var waveSuffix = this.levelConfig.endless ? '∞' : this.maxWavesInLevel;
        this.waveText = this.add.text(W-14, 12, levelName + ' - Wave 1/' + waveSuffix, Object.assign({},ts,{color:'#e8d8c8',fontSize:'8px'})).setOrigin(1,0).setDepth(91);
        this.bossText = this.add.text(W-14, 30, 'Bosses:0', Object.assign({},ts,{color:'#cc8844',fontSize:'7px'})).setOrigin(1,0).setDepth(91);

        this.weaponText = this.add.text(W/2, 15, '', Object.assign({},ts,{color:'#d4c4a4',fontSize:'7px'})).setOrigin(0.5,0).setDepth(91);
        this.updateWeaponText();
        this.buffText = this.add.text(W/2, 32, '', Object.assign({},ts,{fontSize:'7px',color:'#ee6644'})).setOrigin(0.5,0).setDepth(91);

        this.drawPixelPanel(6, H-52, W-12, 48, 90);

        // HP / XP / MP bars inside left section of bottom panel (x=10..233)
        var bts = {fontSize:'7px', fontFamily:FONT, stroke:'#1a0e0a', strokeThickness:2};
        var barG = this.add.graphics().setDepth(93);
        // HP bar (top row)
        barG.fillStyle(0x1a0e0a, 0.9);  barG.fillRect(32, H-48, 160, 10);
        barG.lineStyle(1, 0x6a4a2a, 0.5); barG.strokeRect(32, H-48, 160, 10);
        this.castleHpBar = this.add.rectangle(32, H-48, 160, 10, 0x44cc44).setOrigin(0,0).setDepth(94);
        this.add.text(10, H-47, 'HP', Object.assign({},bts,{color:'#ee6644'})).setDepth(95);
        this.hpText = this.add.text(195, H-47, this.castleHp+'/'+this.maxCastleHp, Object.assign({},bts,{fontSize:'6px',color:'#ee8866'})).setDepth(95);
        // XP bar (middle row)
        barG.fillStyle(0x120820, 0.9);  barG.fillRect(32, H-33, 160, 7);
        barG.lineStyle(1, 0x5522aa, 0.4); barG.strokeRect(32, H-33, 160, 7);
        this.xpBarFill = this.add.rectangle(32, H-33, 160, 7, 0xaa44ee).setOrigin(0,0).setDepth(94);
        this.xpLevelText = this.add.text(10, H-33, 'Lv.0', Object.assign({},bts,{fontSize:'6px',color:'#aa66ff'})).setDepth(95);
        // MP bar (bottom row)
        barG.fillStyle(0x060814, 0.9);  barG.fillRect(32, H-20, 160, 10);
        barG.lineStyle(1, 0x224488, 0.4); barG.strokeRect(32, H-20, 160, 10);
        this.manaBarFill = this.add.rectangle(32, H-20, 160, 10, 0x3366ee).setOrigin(0,0).setDepth(94);
        this.add.text(10, H-19, 'MP', Object.assign({},bts,{color:'#4488cc'})).setDepth(95);
        this.manaValueText = this.add.text(195, H-19, '100', Object.assign({},bts,{fontSize:'6px',color:'#4477cc'})).setDepth(95);
        var sep = this.add.graphics().setDepth(91);
        sep.fillStyle(0x6a4a2a, 0.4);
        sep.fillRect(235, H-48, 2, 40);
        sep.fillRect(W-138, H-48, 2, 40);

        this.weaponButtons = [];
        this.createMageButtons(); this.createAdBonusButton(); this.createSoundToggle(); this.createMenuButton();
        if (window.gameProgress && window.gameProgress.testerMode) { this.createSkipWaveButton(); }
    }

    drawPixelPanel(x, y, w, h, depth, transparent) {
        var g = this.add.graphics().setDepth(depth);
        var fillAlpha  = transparent ? 0.35 : 0.88;
        var borderAlpha= transparent ? 0.4  : 0.8;
        var innerAlpha = transparent ? 0.15 : 0.3;
        var cornerAlpha= transparent ? 0.3  : 0.6;
        g.fillStyle(0x2a1a0e, fillAlpha); g.fillRect(x, y, w, h);
        g.lineStyle(2, 0x6a4a2a, borderAlpha); g.strokeRect(x, y, w, h);
        g.lineStyle(1, 0x8a6a42, innerAlpha); g.strokeRect(x+2, y+2, w-4, h-4);
        var cs = 4;
        g.fillStyle(0x8a6a42, cornerAlpha);
        g.fillRect(x, y, cs, cs); g.fillRect(x+w-cs, y, cs, cs);
        g.fillRect(x, y+h-cs, cs, cs); g.fillRect(x+w-cs, y+h-cs, cs, cs);
        return g;
    }

    createMageButtons() {
        var H = CONFIG.GAME_HEIGHT, bY = H-28;
        this.mageButtons = [];
        var self = this;
        // Mage 1: Q W E R | Mage 2: A S D F
        var mageHotkeys = [['Q','W','E','R'], ['A','S','D','F']];
        var bX = 248; // start after weapon section separator
        for (var mi = 0; mi < this.activeMages.length; mi++) {
            var mageKey = this.activeMages[mi];
            var mgCfg = CONFIG.MAGES && CONFIG.MAGES[mageKey];
            if (!mgCfg) continue;
            // Portrait block (40px wide)
            var portBg = this.add.graphics().setDepth(100);
            portBg.fillStyle(0x1a1a2a, 0.85); portBg.fillRect(bX, bY-18, 40, 36);
            portBg.lineStyle(2, mgCfg.color, 0.85); portBg.strokeRect(bX, bY-18, 40, 36);
            this.add.text(bX+20, bY-3, mgCfg.portrait || mgCfg.icon, {fontSize:'16px'}).setOrigin(0.5).setDepth(101);
            this.add.text(bX+20, bY+14, mgCfg.name.slice(0,6), {fontSize:'4px',color:'#c8b898',fontFamily:FONT}).setOrigin(0.5).setDepth(101);
            bX += 44; // gap to first ability
            // 4 ability buttons
            for (var ai = 0; ai < mgCfg.abilities.length; ai++) {
                var ab = mgCfg.abilities[ai];
                var isUlt = ab.isUlt;
                var btnW = isUlt ? 44 : 36;
                var btnColor = isUlt ? 0xffaa00 : mgCfg.color;
                var cx2 = bX + btnW/2;
                var bbg = this.add.graphics().setDepth(100);
                bbg.fillStyle(0x1a0e0a, 0.8); bbg.fillRect(bX, bY-18, btnW, 36);
                bbg.lineStyle(isUlt ? 2 : 1, btnColor, isUlt ? 0.9 : 0.5); bbg.strokeRect(bX, bY-18, btnW, 36);
                if (isUlt) { bbg.lineStyle(1, 0xffcc44, 0.25); bbg.strokeRect(bX+2, bY-16, btnW-4, 32); }
                var btn = this.add.rectangle(cx2, bY, btnW, 36, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(103);
                btn.mageKey = mageKey; btn.abilityIdx = ai;
                btn.btnW = btnW; btn.btnBX = cx2; btn.btnBY = bY;
                this.add.text(cx2, bY-5, ab.icon, {fontSize: isUlt ? '13px' : '11px'}).setOrigin(0.5).setDepth(101);
                this.add.text(cx2, bY+13, mageHotkeys[mi][ai] || '', {fontSize:'5px', color: isUlt ? '#f0c866' : '#8a6a42', fontFamily:FONT}).setOrigin(0.5).setDepth(101);
                btn.cooldownOverlay = this.add.rectangle(cx2, bY, btnW, 36, 0x000000, 0.7).setVisible(false).setDepth(102);
                btn.cdBar = this.add.rectangle(bX, bY+15, 0, 4, btnColor, 0.9).setOrigin(0, 0.5).setDepth(104);
                btn.cdText = this.add.text(cx2, bY, '', {fontSize:'5px', color:'#ffffff', fontFamily:FONT, stroke:'#000000', strokeThickness:2}).setOrigin(0.5).setDepth(105);
                // Lock overlay for not-yet-unlocked abilities
                var upgI = ((this.mageUpgrades || {})[mageKey] || {})[ai] || { unlocked: ai === 0 };
                if (!upgI.unlocked) {
                    this.add.rectangle(cx2, bY, btnW, 36, 0x000000, 0.65).setDepth(106);
                    this.add.text(cx2, bY, '🔒', {fontSize:'10px'}).setOrigin(0.5).setDepth(107);
                }
                (function(mk, idx) { btn.on('pointerdown', function() { self.useMageAbility(mk, idx); }); })(mageKey, ai);
                this.mageButtons.push(btn);
                bX += btnW + 2;
            }
            bX += 10; // gap between mage groups
        }
    }

    createWeaponButtons() {
        var H = CONFIG.GAME_HEIGHT, bY = H-28, bX = 250; this.weaponButtons = []; var self = this;
        var wk = this.unlockedWeapons;
        var btnW = Math.min(52, Math.floor((CONFIG.GAME_WIDTH - 250 - 140) / Math.max(1, wk.length)) - 2);
        for (var i = 0; i < wk.length; i++) {
            var wt = wk[i], wp = CONFIG.WEAPONS[wt];
            var bg = this.add.graphics().setDepth(100);
            bg.fillStyle(0x1a0e0a, 0.8); bg.fillRect(bX-btnW/2, bY-18, btnW, 36);
            bg.lineStyle(1, 0x6a4a2a, 0.5); bg.strokeRect(bX-btnW/2, bY-18, btnW, 36);
            var btn = this.add.rectangle(bX, bY, btnW, 36, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(103);
            btn.weaponType = wt; btn._bg = bg;
            this.add.text(bX, bY-4, wp.icon, {fontSize:'13px'}).setOrigin(0.5).setDepth(101);
            this.add.text(bX, bY+13, ''+(i+1), {fontSize:'5px',color:'#6a4a2a',fontFamily:FONT}).setOrigin(0.5).setDepth(101);
            var lk = this.add.text(bX, bY, '🔒', {fontSize:'9px'}).setOrigin(0.5).setDepth(104);
            (function(t) { btn.on('pointerdown', function() { if (self.unlockedWeapons.indexOf(t)!==-1) self.selectWeapon(t); }); })(wt);
            this.weaponButtons.push({btn:btn, weaponType:wt, lockIcon:lk, bg:bg}); bX += btnW + 3;
        }
        this.updateWeaponButtons();
    }

    createAdBonusButton() {
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var bx = W/2+30, by = H-28;
        this.adBonusBg = this.add.graphics().setDepth(100).setVisible(false);
        this.adBonusBg.fillStyle(0x2a1a3a, 0.7); this.adBonusBg.fillRect(bx-48, by-14, 96, 28);
        this.adBonusBg.lineStyle(1, 0x8844aa, 0.5); this.adBonusBg.strokeRect(bx-48, by-14, 96, 28);
        this.adBonusBtn = this.add.rectangle(bx, by, 96, 28, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(103).setVisible(false);
        this.adBonusBtnText = this.add.text(bx, by, 'AD BONUS', {fontSize:'7px',color:'#cc88ee',fontFamily:FONT}).setOrigin(0.5).setDepth(101).setVisible(false);
        this.adBonusBtn.on('pointerdown', function() { self.showAdBonusMenu(); });
    }

    showAdBonusButton(show) { this.adBonusBtn.setVisible(show); this.adBonusBtnText.setVisible(show); this.adBonusBg.setVisible(show); }

    showAdBonusMenu() {
        if (this._adMenuOpen) return; this._adMenuOpen = true;
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, elements = [];
        elements.push(this.add.rectangle(W/2,H/2,W,H,0x000000,0.8).setDepth(200));
        elements.push(this.add.text(W/2, 60, 'AD BONUSES', {fontSize:'12px',color:'#f0c866',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(201));
        var deco = this.add.graphics().setDepth(201);
        deco.fillStyle(0x6a4a2a, 0.5); deco.fillRect(W/2-100, 78, 200, 2);
        elements.push(deco);

        var bonuses = CONFIG.ADS.rewardedBonuses, bk = Object.keys(bonuses), y = 100;
        for (var i = 0; i < bk.length; i++) {
            var key = bk[i], bonus = bonuses[key];
            // Check gem ad limit
            var isGemBonus = bonus.type === 'gems';
            var gemLimitReached = isGemBonus && self.gemAdUsed >= CONFIG.ADS.maxGemAds;

            var bg = this.add.graphics().setDepth(201);
            bg.fillStyle(gemLimitReached ? 0x1a1a1a : 0x2a1a0e, 0.9); bg.fillRect(W/2-150, y-16, 300, 32);
            bg.lineStyle(1, gemLimitReached ? 0x333333 : 0x6a4a2a, 0.5); bg.strokeRect(W/2-150, y-16, 300, 32);
            elements.push(bg);

            var desc = bonus.desc;
            if (isGemBonus) desc += ' (' + self.gemAdUsed + '/' + CONFIG.ADS.maxGemAds + ')';
            var bt = this.add.text(W/2-20, y, desc, {fontSize:'7px',color: gemLimitReached ? '#666666' : '#d4c4a4',fontFamily:FONT}).setOrigin(0.5).setDepth(202);
            var ai = this.add.text(W/2+120, y, gemLimitReached ? 'MAX' : 'WATCH', {fontSize:'6px',color: gemLimitReached ? '#666666' : '#cc88ee',fontFamily:FONT}).setOrigin(0.5).setDepth(202);
            elements.push(bt, ai);

            if (!gemLimitReached) {
                var hitbox = this.add.rectangle(W/2, y, 300, 32, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
                elements.push(hitbox);
                (function(k,hb) { hb.on('pointerdown', function() { showRewardedAd(function(){self.applyAdBonus(k);},function(){}); }); })(key,hitbox);
            }
            y += 40;
        }
        var closeBtn = this.add.rectangle(W/2, y+20, 120, 30, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
        var closeBg = this.add.graphics().setDepth(201);
        closeBg.fillStyle(0x4a1a0e, 0.8); closeBg.fillRect(W/2-60, y+5, 120, 30);
        closeBg.lineStyle(1, 0x8a3a1a, 0.6); closeBg.strokeRect(W/2-60, y+5, 120, 30);
        var closeTxt = this.add.text(W/2, y+20, 'CLOSE', {fontSize:'8px',color:'#ee8866',fontFamily:FONT}).setOrigin(0.5).setDepth(202);
        elements.push(closeBtn, closeBg, closeTxt);
        closeBtn.on('pointerdown', function() { for(var e=0;e<elements.length;e++) elements[e].destroy(); self._adMenuOpen=false; });
    }

    applyAdBonus(k) {
        var b = CONFIG.ADS.rewardedBonuses[k]; if (!b) return;
        if (b.type==='gold') { this.addGold(b.amount, true); this.showMessage('+'+b.amount+' gold','#f0c866'); }
        else if (b.type==='gems') { this.gemAdUsed++; this.addGems(b.amount); this.showMessage('+'+b.amount+' gems','#66aaee'); }
        else if (b.type==='buff') { this.damageBuff=b.mult; this.damageBuffEndTime=this.time.now+b.duration; this.showMessage('x'+b.mult+' DMG!','#ee4444'); }
        else if (b.type==='heal') { this.castleHp=this.maxCastleHp; this.updateHpText(); this.showMessage('Castle healed!','#44cc44'); }
    }

    createSoundToggle() {
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        this.soundBtn = this.add.text(W-14, H-18, 'SFX', {fontSize:'6px',color:'#8a6a42',fontFamily:FONT}).setOrigin(1,0.5).setDepth(105).setInteractive({useHandCursor:true});
        this.soundBtn.on('pointerdown', function() { window.sfx.enabled = !window.sfx.enabled; self.soundBtn.setColor(window.sfx.enabled ? '#8a6a42' : '#4a2a1a'); });
    }

    createMenuButton() {
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var bx = W - 54, by = H - 38, bw = 38, bh = 16;
        var bg = this.add.graphics().setDepth(105);
        bg.fillStyle(0x2a1a0e, 0.85); bg.fillRect(bx - bw/2, by - bh/2, bw, bh);
        bg.lineStyle(1, 0x8a6a42, 0.6); bg.strokeRect(bx - bw/2, by - bh/2, bw, bh);
        this.add.text(bx, by, '⏸ МЕНЮ', {fontSize:'5px', color:'#c8b898', fontFamily:FONT}).setOrigin(0.5).setDepth(106);
        var btn = this.add.rectangle(bx, by, bw, bh, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(107);
        btn.on('pointerover', function() { bg.clear(); bg.fillStyle(0x3a2a1a, 0.9); bg.fillRect(bx-bw/2,by-bh/2,bw,bh); bg.lineStyle(1,0xf0c866,0.7); bg.strokeRect(bx-bw/2,by-bh/2,bw,bh); });
        btn.on('pointerout',  function() { bg.clear(); bg.fillStyle(0x2a1a0e, 0.85); bg.fillRect(bx-bw/2,by-bh/2,bw,bh); bg.lineStyle(1,0x8a6a42,0.6); bg.strokeRect(bx-bw/2,by-bh/2,bw,bh); });
        btn.on('pointerdown', function() { self.showPauseMenu(); });
    }

    createSkipWaveButton() {
        var self = this, W = CONFIG.GAME_WIDTH;
        // Positioned in top panel between killText and center weaponText
        var bx = 172, by = 30, bw = 46, bh = 14;
        var bg = this.add.graphics().setDepth(105);
        bg.fillStyle(0x1a0a2a, 0.85); bg.fillRect(bx - bw/2, by - bh/2, bw, bh);
        bg.lineStyle(1, 0x7733aa, 0.7); bg.strokeRect(bx - bw/2, by - bh/2, bw, bh);
        this.add.text(bx, by, '⏭ SKIP', {fontSize:'5px', color:'#cc88ff', fontFamily:FONT}).setOrigin(0.5).setDepth(106);
        var btn = this.add.rectangle(bx, by, bw, bh, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(107);
        btn.on('pointerover', function() { bg.clear(); bg.fillStyle(0x2a0a3a, 0.9); bg.fillRect(bx-bw/2,by-bh/2,bw,bh); bg.lineStyle(1,0xaa55ee,0.9); bg.strokeRect(bx-bw/2,by-bh/2,bw,bh); });
        btn.on('pointerout',  function() { bg.clear(); bg.fillStyle(0x1a0a2a, 0.85); bg.fillRect(bx-bw/2,by-bh/2,bw,bh); bg.lineStyle(1,0x7733aa,0.7); bg.strokeRect(bx-bw/2,by-bh/2,bw,bh); });
        btn.on('pointerdown', function() { self.skipWave(); });
    }

    skipWave() {
        // Kill all active enemies instantly (no rewards — clean skip)
        var enCopy = this.enemies.slice();
        for (var i = 0; i < enCopy.length; i++) {
            if (enCopy[i] && !enCopy[i].isDead) { enCopy[i].isDead = true; enCopy[i].destroy(); }
        }
        this.enemies = [];
        // Stop ongoing spawn timer
        if (this.spawnTimer) { this.spawnTimer.remove(); this.spawnTimer = null; }
        this.waveInProgress = false;
        this.pendingSpawnCount = 0;
        this.waitingForNextWave = false;
        // Grant XP equal to current level threshold (guarantees at least one level-up)
        this.gainXp(this.xpToNextLevel);
        this.showMessage('Волна пропущена! +' + this.xpToNextLevel + ' XP', '#cc88ff');
    }

    showPauseMenu() {
        if (this.pauseOverlay) return;
        this.isPaused = true;
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var els = [];
        var ov = this.add.rectangle(W/2, H/2, W, H, 0x000000, 0.75).setDepth(500);
        els.push(ov);
        els.push(this.add.text(W/2, H/2 - 70, '⏸ ПАУЗА', {fontSize:'20px',color:'#f0c866',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:4}).setOrigin(0.5).setDepth(501));

        var btns = [
            { label: '▶  ПРОДОЛЖИТЬ', color: '#88ee88', action: function() { self.hidePauseMenu(); } },
            { label: '↩  В МЕНЮ',     color: '#ee8866', action: function() {
                self.saveRunRecord();
                self.hidePauseMenu();
                self.scene.start('MenuScene');
            }},
            { label: window.sfx.enabled ? '🔊 ЗВУК ВКЛ' : '🔇 ЗВУК ВЫКЛ', color: '#aabbcc', action: function() {
                window.sfx.enabled = !window.sfx.enabled;
                self.soundBtn.setColor(window.sfx.enabled ? '#8a6a42' : '#4a2a1a');
                self.hidePauseMenu(); self.showPauseMenu();
            }}
        ];

        for (var i = 0; i < btns.length; i++) {
            (function(b, iy) {
                var by2 = H/2 - 20 + iy * 38, bw2 = 220, bh2 = 28;
                var bbg = self.add.graphics().setDepth(501);
                bbg.fillStyle(0x2a1a0e, 0.9); bbg.fillRect(W/2 - bw2/2, by2 - bh2/2, bw2, bh2);
                bbg.lineStyle(1, 0x6a4a2a, 0.7); bbg.strokeRect(W/2 - bw2/2, by2 - bh2/2, bw2, bh2);
                els.push(bbg);
                var bt = self.add.text(W/2, by2, b.label, {fontSize:'8px',color:b.color,fontFamily:FONT}).setOrigin(0.5).setDepth(502);
                els.push(bt);
                var hitbox = self.add.rectangle(W/2, by2, bw2, bh2, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(503);
                hitbox.on('pointerover',  function() { bbg.clear(); bbg.fillStyle(0x3a2a12,0.95); bbg.fillRect(W/2-bw2/2,by2-bh2/2,bw2,bh2); bbg.lineStyle(1,0xf0c866,0.8); bbg.strokeRect(W/2-bw2/2,by2-bh2/2,bw2,bh2); });
                hitbox.on('pointerout',   function() { bbg.clear(); bbg.fillStyle(0x2a1a0e,0.9); bbg.fillRect(W/2-bw2/2,by2-bh2/2,bw2,bh2); bbg.lineStyle(1,0x6a4a2a,0.7); bbg.strokeRect(W/2-bw2/2,by2-bh2/2,bw2,bh2); });
                hitbox.on('pointerdown', b.action);
                els.push(hitbox);
            })(btns[i], i);
        }

        this.pauseOverlay = els;
    }

    hidePauseMenu() {
        if (!this.pauseOverlay) return;
        for (var i = 0; i < this.pauseOverlay.length; i++) if (this.pauseOverlay[i]) this.pauseOverlay[i].destroy();
        this.pauseOverlay = null;
        this.isPaused = false;
    }

    updateWeaponButtons() {
        for (var i=0;i<this.weaponButtons.length;i++) {
            var wb = this.weaponButtons[i], u = this.unlockedWeapons.indexOf(wb.weaponType)!==-1, s = wb.weaponType===this.currentWeapon;
            wb.lockIcon.setVisible(!u);
            wb.bg.clear();
            var btnW = wb.btn.width;
            if (!u) {
                wb.bg.fillStyle(0x0a0a0a, 0.6); wb.bg.fillRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
                wb.bg.lineStyle(1, 0x333333, 0.3); wb.bg.strokeRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
            } else if (s) {
                wb.bg.fillStyle(0x1a2a3a, 0.8); wb.bg.fillRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
                wb.bg.lineStyle(2, 0xf0c866, 0.8); wb.bg.strokeRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
                wb.bg.lineStyle(1, 0xf0c866, 0.2); wb.bg.strokeRect(wb.btn.x-btnW/2+2, wb.btn.y-16, btnW-4, 32);
            } else {
                wb.bg.fillStyle(0x1a0e0a, 0.8); wb.bg.fillRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
                wb.bg.lineStyle(1, 0x6a4a2a, 0.5); wb.bg.strokeRect(wb.btn.x-btnW/2, wb.btn.y-18, btnW, 36);
            }
        }
    }

    selectWeapon(wt) {
        if (this.unlockedWeapons.indexOf(wt)===-1) return;
        this.currentWeapon = wt; this.updateWeaponText(); this.updateWeaponButtons(); window.sfx.purchase();
        if (this._updateEvoHint) this._updateEvoHint();
        var wtk = 'weapon_'+wt;
        if (this.textures.exists(wtk)) {
            if (this.weaponEmoji) { this.weaponEmoji.destroy(); this.weaponEmoji=null; }
            if (!this.weaponSprite) { this.weaponSprite = this.add.image(this.crossbowX,this.crossbowY,wtk).setDisplaySize(48,48).setOrigin(0.3,0.5).setDepth(50); }
            else this.weaponSprite.setTexture(wtk);
        } else {
            if (this.weaponSprite) { this.weaponSprite.destroy(); this.weaponSprite=null; }
            if (!this.weaponEmoji) { this.weaponEmoji = this.add.text(this.crossbowX,this.crossbowY,CONFIG.WEAPONS[wt].icon,{fontSize:'28px'}).setOrigin(0.5).setDepth(50); }
            else this.weaponEmoji.setText(CONFIG.WEAPONS[wt].icon);
        }
    }

    updateWeaponText() { var w=CONFIG.WEAPONS[this.currentWeapon]; this.weaponText.setText(w.icon+' '+w.name); }

    onBossKilled(enemyType) {
        this.bossesKilled++; this.bossText.setText('Bosses:'+this.bossesKilled);
        var isMega = enemyType && (enemyType.indexOf('MEGA') !== -1);
        // Track mega boss kills for loadout slot unlocking
        if (isMega) {
            this.megaBossKilledInRun = (this.megaBossKilledInRun || 0) + 1;
        }
        // Queue boss perk reward (handled in update() when no picker is open)
        this.pendingBossReward = isMega ? 'mega' : 'boss';
        // Boss kill rewarded ad
        if (CONFIG.ADS.bossKillAd) {
            var self = this;
            this.time.delayedCall(1000, function() {
                self.showBossRewardPopup();
            });
        }
    }

    showBossRewardPopup() {
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, elements = [];
        var overlay = this.add.rectangle(W/2, H/2, W, H, 0x000000, 0.6).setDepth(200);
        elements.push(overlay);
        var title = this.add.text(W/2, H/2-40, 'BOSS KILLED!', {fontSize:'12px',color:'#f0c866',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(201);
        elements.push(title);
        var adBtnBg = this.add.graphics().setDepth(201);
        adBtnBg.fillStyle(0x2a1a3a, 0.8); adBtnBg.fillRect(W/2-80, H/2-5, 160, 30);
        adBtnBg.lineStyle(1, 0x8844aa, 0.6); adBtnBg.strokeRect(W/2-80, H/2-5, 160, 30);
        elements.push(adBtnBg);
        var adBtn = this.add.rectangle(W/2, H/2+10, 160, 30, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
        var adTxt = this.add.text(W/2, H/2+10, 'x2 GOLD (AD)', {fontSize:'7px',color:'#cc88ee',fontFamily:FONT}).setOrigin(0.5).setDepth(202);
        elements.push(adBtn, adTxt);
        adBtn.on('pointerdown', function() {
            showRewardedAd(function(){
                self.addGold(200, true); self.showMessage('+200 gold!', '#f0c866');
            }, function(){});
            for(var e=0;e<elements.length;e++) elements[e].destroy();
        });
        var skipBg = this.add.graphics().setDepth(201);
        skipBg.fillStyle(0x2a1a0e, 0.6); skipBg.fillRect(W/2-40, H/2+35, 80, 22);
        skipBg.lineStyle(1, 0x6a4a2a, 0.4); skipBg.strokeRect(W/2-40, H/2+35, 80, 22);
        elements.push(skipBg);
        var skipBtn = this.add.rectangle(W/2, H/2+46, 80, 22, 0x000000, 0).setInteractive({useHandCursor:true}).setDepth(203);
        var skipTxt = this.add.text(W/2, H/2+46, 'SKIP', {fontSize:'6px',color:'#aa9988',fontFamily:FONT}).setOrigin(0.5).setDepth(202);
        elements.push(skipBtn, skipTxt);
        skipBtn.on('pointerdown', function() { for(var e=0;e<elements.length;e++) elements[e].destroy(); });
        // Auto-close after 5 seconds
        this.time.delayedCall(5000, function() {
            for(var e=0;e<elements.length;e++) { if(elements[e] && elements[e].scene) elements[e].destroy(); }
        });
    }

    showMessage(text, color) {
        var msg = this.add.text(CONFIG.GAME_WIDTH/2, 80, text, {fontSize:'10px',color:color||'#d4c4a4',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(150).setAlpha(0);
        this.tweens.add({targets:msg,alpha:1,duration:150});
        this.tweens.add({targets:msg,y:65,alpha:0,delay:1300,duration:600,onComplete:function(){msg.destroy();}});
    }

    // ==============================================
    // XP ORBS — магнитный дроп опыта (VS-style)
    // ==============================================
    spawnXpOrb(x, y, value, tier) {
        var cfg = CONFIG.XP_ORBS;
        if (!cfg || !cfg.enabled) { this.gainXp(value); return; }
        var color = (cfg.colors && cfg.colors[tier]) || cfg.colors.trash || 0x44ddff;
        // Визуальный орб: ядро + внешнее кольцо
        var sz = (tier === 'boss') ? 6 : (tier === 'elite' || tier === 'heavy') ? 5 : 3;
        var core = this.add.circle(x, y, sz, color, 1).setDepth(45);
        var halo = this.add.circle(x, y, sz + 2, color, 0.35).setDepth(44);
        // Пульс halo
        this.tweens.add({targets: halo, scale: 1.4, alpha: 0.15, duration: 600, yoyo: true, repeat: -1});
        // Начальный "прыжок" в случайную сторону
        var ang = Math.random() * Math.PI * 2;
        var jumpDist = 18 + Math.random() * 16;
        var jx = x + Math.cos(ang) * jumpDist;
        var jy = y + Math.sin(ang) * jumpDist;
        var orb = {
            core: core, halo: halo,
            x: x, y: y, vx: 0, vy: 0,
            value: value || 1, tier: tier || 'trash', color: color,
            bornAt: this.time.now, magnetized: false, collected: false,
            _targetX: jx, _targetY: jy, _phase: 'jump', _phaseStart: this.time.now
        };
        this.xpOrbs.push(orb);
        if (this.vfx) this.vfx.xpOrbBirth(x, y, color);
    }

    _updateXpOrbs(time, delta) {
        if (!this.xpOrbs || this.xpOrbs.length === 0) return;
        var cfg = CONFIG.XP_ORBS;
        var dt = Math.min(delta, 50) / 1000;
        // Цель — центр замка (верх башни)
        var cx = CONFIG.CASTLE.x + 4;
        var cy = CONFIG.CASTLE.y - 10;
        // Радиус магнита (можно расширить перками позже)
        var magnetR = cfg.magnetRadius * (this.magnetRadiusMult || 1);
        var pickupR = cfg.pickupRadius;
        var accel = cfg.accel, maxSpeed = cfg.maxSpeed;
        var alive = [];
        for (var i = 0; i < this.xpOrbs.length; i++) {
            var o = this.xpOrbs[i];
            if (!o || o.collected) continue;
            // Фаза прыжка при рождении (300мс) — плавно дрейфует к случайной точке
            if (o._phase === 'jump') {
                var pt = (time - o._phaseStart) / 300;
                if (pt >= 1) { o._phase = 'idle'; o.x = o._targetX; o.y = o._targetY; }
                else {
                    var ease = 1 - Math.pow(1 - pt, 3);
                    o.x = o.x + (o._targetX - o.x) * ease * 0.15;
                    o.y = o.y + (o._targetY - o.y) * ease * 0.15;
                }
            } else {
                // В TD замок статичен — всегда тянем орбы к нему.
                // magnetRadius только усиливает ускорение вблизи (эффект "последнего рывка").
                var dx = cx - o.x, dy = cy - o.y;
                var dist = Math.sqrt(dx*dx + dy*dy);
                var nx = dx / (dist || 1), ny = dy / (dist || 1);
                // Вдали — сильное устойчивое притяжение; вблизи — доп. ускорение (магнит-рывок)
                var accelMult = (dist < magnetR) ? 1.8 : 1.0;
                o.vx += nx * accel * accelMult * dt;
                o.vy += ny * accel * accelMult * dt;
                var sp = Math.sqrt(o.vx*o.vx + o.vy*o.vy);
                if (sp > maxSpeed) { o.vx = o.vx/sp*maxSpeed; o.vy = o.vy/sp*maxSpeed; }
                if (!o.magnetized && dist < magnetR) { o.magnetized = true; }
                o.x += o.vx * dt;
                o.y += o.vy * dt;
                // Подбор
                if (dist < pickupR) {
                    o.collected = true;
                    this.gainXp(o.value);
                    if (this.vfx) this.vfx.xpOrbPickup(cx, cy, o.color);
                    if (window.sfx && window.sfx.coinPickup) window.sfx.coinPickup();
                    o.core.destroy(); o.halo.destroy();
                    continue;
                }
                // Авто-сбор по таймауту
                if (time - o.bornAt > cfg.lifetime) {
                    o.collected = true;
                    this.gainXp(o.value);
                    o.core.destroy(); o.halo.destroy();
                    continue;
                }
            }
            o.core.x = o.x; o.core.y = o.y;
            o.halo.x = o.x; o.halo.y = o.y;
            alive.push(o);
        }
        this.xpOrbs = alive;
    }

    _tierOfEnemy(enemy) {
        if (!enemy || !enemy.config) return 'trash';
        if (enemy.config.isBoss) return 'boss';
        if (enemy.config.tier) return enemy.config.tier;
        // Фолбек по HP (если tier не задан в конфиге)
        var hp = enemy.config.hp || 30;
        if (enemy.config.isElite || hp >= 250) return 'heavy';
        if (hp >= 120) return 'elite';
        if (hp >= 60)  return 'medium';
        return 'trash';
    }

    // Visual gem drop
    spawnGemDrop(x, y, count) {
        var self = this;
        for (var i = 0; i < count; i++) {
            var gem = this.add.text(x + (Math.random()-0.5)*20, y + (Math.random()-0.5)*20, '💎', {fontSize:'14px'}).setOrigin(0.5).setDepth(70);
            var targetX = 50, targetY = 30; // Position of gems counter
            (function(g, delay){
                self.time.delayedCall(delay, function() {
                    self.tweens.add({
                        targets: g, x: targetX, y: targetY, scale: 0.5, duration: 500, ease: 'Power2',
                        onComplete: function() {
                            g.destroy();
                            self.addGems(1);
                            // Bump animation on counter
                            if (self.gemsText) {
                                self.tweens.add({targets: self.gemsText, scale: 1.3, duration: 100, yoyo: true});
                            }
                        }
                    });
                });
            })(gem, i * 150);
        }
    }

    addGold(a, raw) {
        var amt = raw ? a : Math.round(a * (this.waveGoldMult || 1));
        this.gold += amt;
        this.runGoldEarned = (this.runGoldEarned || 0) + amt;
        this.goldText.setText('Gold:'+this.gold); window.sfx.coinPickup();
        if(this.killText) this.killText.setText('Kills:'+this.totalKills);
    }
    addGems(a) { this.gems+=a; this.updateGemsText(); }
    updateGemsText() { this.gemsText.setText('Gems:'+this.gems); }
    updateHpText() {
        var hp = Math.max(0, this.castleHp); if(this.hpText) this.hpText.setText(hp+'/'+this.maxCastleHp);
        if (this.castleHpBar) { var p=hp/this.maxCastleHp; this.castleHpBar.scaleX=p;
            if(p>0.5)this.castleHpBar.setFillStyle(0x44cc44);else if(p>0.25)this.castleHpBar.setFillStyle(0xccaa33);else this.castleHpBar.setFillStyle(0xcc3333); }
    }
    damageCastle(d) {
        var actual = (this.castleShieldActive) ? Math.max(1, Math.floor(d * (1 - this.castleShieldReduction))) : d;
        this.castleHp -= actual; this.updateHpText();
        this.tweens.add({targets:this.castle,x:'+=4',duration:40,yoyo:true,repeat:2});
        if(this.vfx) this.vfx.castleImpact(CONFIG.CASTLE.x, CONFIG.CASTLE.y);
        window.sfx.castleHit();
        if (this.castleHp <= 0) {
            if (this.soulboundCharges > 0) {
                // Soulbound: absorb lethal damage
                this.soulboundCharges--;
                var nowT = this.time.now;
                var phoenixReady = nowT > (this.phoenixCooldownEnd || 0);
                // Phoenix Moment: раз в 3 мин восстанавливает 10% HP с кинематиком
                if (phoenixReady) {
                    this.phoenixCooldownEnd = nowT + 180000;
                    this.castleHp = Math.max(1, Math.floor(this.maxCastleHp * 0.10));
                    if (this.vfx) this.vfx.phoenixMoment(CONFIG.CASTLE.x, CONFIG.CASTLE.y);
                } else {
                    this.castleHp = 1;
                    if (this.vfx) this.vfx.flash(0xaa44ff, 0.5, 600);
                }
                this.updateHpText();
                this.showMessage('⛓️ Оковы Душ! (' + this.soulboundCharges + ' ост.)', '#cc88ff');
            } else {
                this.gameOver();
            }
        }
    }

    setupInput() {
        this.isShooting = false; this.lastPointer = {x:CONFIG.GAME_WIDTH/2,y:CONFIG.GAME_HEIGHT/2}; var self = this;
        this.input.on('pointerdown', function(p) { window.sfx.ensure(); if(p.y>CONFIG.GAME_HEIGHT-56) return; self.isShooting=true; self.lastPointer={x:p.x,y:p.y}; });
        this.input.on('pointerup', function() { self.isShooting=false; });
        this.input.on('pointermove', function(p) { self.updateCrosshair(p.x,p.y); self.lastPointer={x:p.x,y:p.y}; });
        var WEAPON_HOTKEYS = ['ONE','TWO','THREE','FOUR','FIVE'];
        for (var wki = 0; wki < Math.min((self.unlockedWeapons||[]).length, WEAPON_HOTKEYS.length); wki++) {
            (function(weaponType, key) {
                self.input.keyboard.on('keydown-' + key, function() { self.selectWeapon(weaponType); });
            })(self.unlockedWeapons[wki], WEAPON_HOTKEYS[wki]);
        }
        // Mage hotkeys: Mage1 = Q/W/E/R, Mage2 = A/S/D/F
        var MAGE_HOTKEYS = [['Q','W','E','R'], ['A','S','D','F']];
        for (var mhi = 0; mhi < self.activeMages.length && mhi < MAGE_HOTKEYS.length; mhi++) {
            (function(mageKey, keyRow) {
                for (var ki = 0; ki < keyRow.length; ki++) {
                    (function(mk, idx, k) {
                        self.input.keyboard.on('keydown-' + k, function() { self.useMageAbility(mk, idx); });
                    })(mageKey, ki, keyRow[ki]);
                }
            })(self.activeMages[mhi], MAGE_HOTKEYS[mhi]);
        }
        // Escape = toggle pause
        this.input.keyboard.on('keydown-ESC', function() {
            if (self.isPaused) self.hidePauseMenu(); else self.showPauseMenu();
        });
    }

    getMaxProjectiles() {
        var lvl = this.rogueLevel || 0;
        if (lvl < 20) return 2;
        if (lvl < 40) return 5;
        if (lvl < 60) return 8;
        return 12;
    }

    shoot(tx, ty) {
        var st = this.weaponStates[this.currentWeapon], ct = this.time.now;
        var rateDiv = 1;
        if (this.adrenalinePerk && this.castleHp < this.maxCastleHp * 0.30) rateDiv *= 2;
        if (this.lastStandActive) rateDiv *= 1.40;
        var effectiveRate = Math.floor(st.fireRate / rateDiv);
        if (ct - this.lastFireTime < effectiveRate) return; this.lastFireTime = ct;
        var extraFromAmmo = (this.ammoEffects && this.ammoEffects.multi) ? this.ammoEffects.multi : 0;
        var maxExtra = this.getMaxProjectiles() - 1;
        var tp = 1 + extraFromAmmo, sa = 5;
        var ba = Phaser.Math.Angle.Between(this.crossbowX,this.crossbowY,tx,ty);
        var bd = st.damage * this.damageBuff * (this.lastStandActive ? 1.20 : 1);
        var weapon = CONFIG.WEAPONS[this.currentWeapon];

        // CANNON — chain shot (Книппель): two cannonballs connected by a chain
        if (this.currentWeapon === 'CANNON' && st.chainShot) {
            var a1 = ba - Phaser.Math.DegToRad(5), a2 = ba + Phaser.Math.DegToRad(5);
            var p1 = new Projectile(this, this.crossbowX, this.crossbowY, this.crossbowX+Math.cos(a1)*800, this.crossbowY+Math.sin(a1)*800, Math.floor(bd*1.2), Math.floor(st.speed*0.85), 'CANNON', st);
            var p2 = new Projectile(this, this.crossbowX, this.crossbowY, this.crossbowX+Math.cos(a2)*800, this.crossbowY+Math.sin(a2)*800, Math.floor(bd*1.2), Math.floor(st.speed*0.85), 'CANNON', st);
            this.projectiles.push(p1, p2);
            if (!this.chainShotPairs) this.chainShotPairs = [];
            this.chainShotPairs.push({ p1:p1, p2:p2, gfx:this.add.graphics().setDepth(45), hitEnemies:new Set(), chainDmg:Math.floor(bd*0.5) });
        } else if (weapon.flameCone) {
            // Flame cone: multiple spread projectiles
            var flameCount = (weapon.flameSpread || 5) + (this.flameSpreadBonus || 0);
            var flameAngle = Phaser.Math.DegToRad(weapon.flameAngle || 15);
            for (var f = 0; f < flameCount; f++) {
                var offset = flameCount > 1 ? (f - (flameCount-1)/2) * flameAngle / (flameCount-1) * 2 : 0;
                var fAngle = ba + offset;
                this.projectiles.push(new Projectile(this, this.crossbowX,this.crossbowY, this.crossbowX+Math.cos(fAngle)*300,this.crossbowY+Math.sin(fAngle)*300, bd,st.speed,this.currentWeapon,st));
            }
        } else {
            // BOOMERANG triple perk: extra boomerangs at offset angles
            var extraBoomerang = (this.currentWeapon === 'BOOMERANG' && this.boomerangTriple) ? this.boomerangTriple : 0;
            // CROSSBOW barrage perk: extra arrows in a wide fan
            var extraCrossbow = (this.currentWeapon === 'CROSSBOW' && this.crossbowBarrage) ? this.crossbowBarrage : 0;
            var totalExtra = Math.min(maxExtra, extraFromAmmo + extraBoomerang + extraCrossbow);
            var tp2 = 1 + totalExtra;
            // Total fan capped; step shrinks as projectile count grows (prevents 90°+ spreads)
            var perStep = (extraCrossbow > 0) ? 7 : 4;
            var maxFan  = (extraCrossbow > 0) ? 28 : 18;
            var step = tp2 > 1 ? Math.min(perStep, maxFan / (tp2 - 1)) : 0;
            for (var i=0;i<tp2;i++) {
                var a = ba; if(tp2>1) { var sr=Phaser.Math.DegToRad(step), o=(i-(tp2-1)/2)*sr; a=ba+o; }
                this.projectiles.push(new Projectile(this, this.crossbowX,this.crossbowY, this.crossbowX+Math.cos(a)*800,this.crossbowY+Math.sin(a)*800, bd,st.speed,this.currentWeapon,st));
            }
        }

        var fl = this.add.rectangle(this.crossbowX+Math.cos(ba)*14, this.crossbowY+Math.sin(ba)*14, 4, 4, 0xffcc44);
        this.tweens.add({targets:fl,alpha:0,scale:3,duration:60,onComplete:function(){fl.destroy();}});
        window.sfx.shoot(this.currentWeapon);
        var rt = this.weaponSprite||this.weaponEmoji;
        if (rt) this.tweens.add({targets:rt,scale:0.88,duration:35,yoyo:true});
    }

    distToSegment(px, py, ax, ay, bx, by) {
        var dx = bx-ax, dy = by-ay, len2 = dx*dx+dy*dy;
        if (len2 === 0) return Math.hypot(px-ax, py-ay);
        var t = Math.max(0, Math.min(1, ((px-ax)*dx+(py-ay)*dy)/len2));
        return Math.hypot(px-(ax+t*dx), py-(ay+t*dy));
    }

    updateChainShots() {
        for (var ci = this.chainShotPairs.length-1; ci >= 0; ci--) {
            var pair = this.chainShotPairs[ci];
            var a1 = !pair.p1.isDead, a2 = !pair.p2.isDead;
            if (!a1 && !a2) { pair.gfx.destroy(); this.chainShotPairs.splice(ci, 1); continue; }
            var x1 = a1 ? pair.p1.x : pair.p2.x, y1 = a1 ? pair.p1.y : pair.p2.y;
            var x2 = a2 ? pair.p2.x : pair.p1.x, y2 = a2 ? pair.p2.y : pair.p1.y;
            // Draw chain — two segments with a midpoint offset for catenary look
            pair.gfx.clear();
            pair.gfx.lineStyle(3, 0xcc9944, 0.9);
            var mx = (x1+x2)*0.5 + (y2-y1)*0.08, my = (y1+y2)*0.5 + (x1-x2)*0.08;
            pair.gfx.beginPath(); pair.gfx.moveTo(x1,y1); pair.gfx.lineTo(mx,my); pair.gfx.lineTo(x2,y2); pair.gfx.strokePath();
            // Cannonball end-caps
            pair.gfx.fillStyle(0x884400, 1.0); pair.gfx.fillCircle(x1,y1,5); pair.gfx.fillCircle(x2,y2,5);
            // Chain deals damage to enemies close to the line
            if (a1 || a2) {
                for (var ei = 0; ei < this.enemies.length; ei++) {
                    var en = this.enemies[ei];
                    if (pair.hitEnemies.has(en)) continue;
                    if (this.distToSegment(en.x, en.y, x1, y1, x2, y2) < 20) {
                        pair.hitEnemies.add(en);
                        en.takeDamage(pair.chainDmg, false);
                    }
                }
            }
        }
    }

    useMageAbility(mageKey, abilityIdx) {
        var mgCfg = CONFIG.MAGES && CONFIG.MAGES[mageKey];
        if (!mgCfg) return;
        var ability = mgCfg.abilities[abilityIdx];
        if (!ability) return;
        var st = this.mageStates[mageKey];
        if (!st) return;
        var tester = !!(window.gameProgress && window.gameProgress.testerMode);
        // Check unlock status
        var upgInfo = ((this.mageUpgrades || {})[mageKey] || {})[abilityIdx] || { unlocked: abilityIdx === 0, level: 0 };
        if (!tester && !upgInfo.unlocked) { this.showMessage('Не открыто! Прокачай в меню.', '#aa4444'); return; }
        var upLvl = upgInfo.level || 0;
        this._mageUpgradeDmgMult = 1 + 0.15 * upLvl;
        var ct = this.time.now;
        var cooldown = tester ? 100 : Math.floor(ability.cooldown * this.magicCdMult * (1 - 0.10 * upLvl));
        if (!tester && ct < st.abilityCooldowns[abilityIdx]) return;
        var manaCost = tester ? 0 : (ability.manaCost || 0);
        if (!tester && this.mana < manaCost) { this.showMessage('Нет маны!', '#4477cc'); return; }
        this.mana -= manaCost;
        this.updateManaBar();
        st.abilityCooldowns[abilityIdx] = ct + cooldown;
        window.sfx.magic(mageKey);
        var key = ability.key;
        if      (key === 'SQUALL')        Magic.useSquall(this);
        else if (key === 'VORTEX')        Magic.useVortex(this);
        else if (key === 'AERO_HEAL')     this.healCastle(Math.floor(50 * this.magicDurationMult) + (this.healPowerBonus || 0));
        else if (key === 'LIGHTNING_ULT') Magic.useLightning(this);
        else if (key === 'FREEZE_RAY')    Magic.useFreezeRay(this);
        else if (key === 'RAIN')          Magic.useRain(this);
        else if (key === 'CRYO_HEAL')     Magic.useCryoHeal(this);
        else if (key === 'ICE_STORM')     Magic.useIceStorm(this);
        else if (key === 'QUAKE')         Magic.useQuake(this);
        else if (key === 'THORNS')        Magic.useThorns(this);
        else if (key === 'GEO_SHIELD')    Magic.useShield(this);
        else if (key === 'GOLEM_SUMMON')  Magic.useGolemSummon(this);
        else if (key === 'FIRE_RAIN')     Magic.useMeteor(this);
        else if (key === 'LAVACAST')      Magic.useLava(this);
        else if (key === 'LAVA_ARMOR')    Magic.useLavaArmor(this);
        else if (key === 'DRAGON_BREATH') Magic.useDragonBreath(this);
    }

    healCastle(amt) {
        this.castleHp = Math.min(this.maxCastleHp, this.castleHp+amt); this.updateHpText();
        var x=CONFIG.CASTLE.x, y=CONFIG.CASTLE.y;
        for (var i=0;i<5;i++) { var p=this.add.rectangle(x+(Math.random()-0.5)*30,y+(Math.random()-0.5)*40,2,2,0x44cc88);
            this.tweens.add({targets:p,y:p.y-20-Math.random()*15,alpha:0,duration:600,onComplete:function(){p.destroy();}}); }
        var t = this.add.text(x, y-40, '+'+amt, {fontSize:'9px',color:'#44cc88',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:2}).setOrigin(0.5);
        this.tweens.add({targets:t,y:t.y-20,alpha:0,duration:800,onComplete:function(){t.destroy();}});
    }

    startWave() {
        if (this.waveInProgress) return;
        this.currentWave++; this.waveInProgress = true; this.waitingForNextWave = false;
        this.waveGoldMult = 1; this.currentEvent = null;
        this.berserkerStacks = 0; // reset berserker fire rate bonus each wave
        // BERSERKER_AXE: +waveScalingDmg% weapon damage per 10 waves
        if (this.waveScalingDmgArt) {
            var absW = (this.currentLevel - 1) * 30 + this.currentWave;
            this.baseDamageBuff = this.baseDamageBuffPure * (1 + this.waveScalingDmgArt * Math.floor(absW / 10));
            if (this.damageBuff < this.baseDamageBuff) this.damageBuff = this.baseDamageBuff;
        }

        var levelName = this.levelConfig.name || ('Level ' + this.currentLevel);
        var waveSuffix = this.levelConfig.endless ? '∞' : this.maxWavesInLevel;
        this.waveText.setText(levelName + ' - Wave ' + this.currentWave + '/' + waveSuffix);
        this.showAdBonusButton(false);

        // Unlock next level when reaching wave 20
        if (this.currentWave === 20) {
            var prog = window.gameProgress || {};
            var nextLevel = this.currentLevel + 1;
            if (CONFIG.LEVELS[nextLevel] && (!prog.unlockedLevels || prog.unlockedLevels.indexOf(nextLevel) === -1)) {
                if (!prog.unlockedLevels) prog.unlockedLevels = [1];
                prog.unlockedLevels.push(nextLevel);
                window.gameProgress = prog;
                saveGameProgress();
                this.showMessage('🔓 Открыт уровень ' + nextLevel + '!', '#f0c866');
            }
        }
        // Check for events every 5 waves (starting wave 5)
        if (this.currentWave >= 5 && this.currentWave % 5 === 0) {
            this.checkForEvent();
        }

        this.showWaveAnnouncement(); this.spawnWave();
    }

    spawnWave() {
        var we = this.generateWaveEnemies(), sd = this.getSpawnDelay(), self = this, idx = 0;
        var useArena = CONFIG.ARENA_SPAWN && CONFIG.ARENA_SPAWN.enabled;
        var positions = useArena ? this.getArenaSpawnPositions(we.length) : null;
        this.pendingSpawnCount = we.length;
        if (we.length>0) { this.spawnEnemy(we[idx], positions ? positions[idx] : null); idx++; }
        if (we.length>1) { this.spawnTimer = this.time.addEvent({delay:sd,callback:function(){if(idx<we.length){self.spawnEnemy(we[idx],positions?positions[idx]:null);idx++;}if(idx>=we.length)self.waveInProgress=false;},repeat:we.length-2}); }
        else this.waveInProgress = false;
    }

    spawnEnemy(et, pos) {
        var m = this.getWaveMultiplier(), self = this;
        // Apply artifact: enemy starts with less HP
        if (this.enemyStartHpReduction > 0) m.hp *= Math.max(0.1, 1 - this.enemyStartHpReduction);
        // Apply event modifiers
        var ev = this.currentEvent ? CONFIG.EVENTS[this.currentEvent] : null;
        if (ev && ev.hpMult) m.hp *= ev.hpMult;
        if (ev && ev.speedMult) m.speed *= ev.speedMult;
        // Apply enemySlowAll perk
        if (this.enemySlowAllValue > 0) m.speed *= (1 - this.enemySlowAllValue);
        if (et==='BOSS'||et==='MEGA_BOSS'||et==='MEGA_GOLEM') { var c=CONFIG.WAVE_CONFIG; m.hp*=Math.pow(c.bossHpMultiplier,this.bossesKilled); m.damage*=Math.pow(c.bossDamageMultiplier,this.bossesKilled); }
        // Spike-волна: усиление HP всей волны
        if (this._currentSpikeMult && this._currentSpikeMult !== 1) m.hp *= this._currentSpikeMult;
        if (pos) {
            var cfg = CONFIG.ENEMIES[et], color = cfg ? cfg.color : 0x9900ff, size = cfg ? cfg.size : 48;
            this.showSpawnPortal(pos.x, pos.y, color, size, function() {
                if (self.pendingSpawnCount > 0) self.pendingSpawnCount--;
                var enemy = new Enemy(self, et, m, pos);
                var parts = [enemy.sprite, enemy.healthBar, enemy.healthBarBg];
                if (enemy.icon) parts.push(enemy.icon);
                if (enemy.eliteOverlay) parts.push(enemy.eliteOverlay);
                for (var i = 0; i < parts.length; i++) if (parts[i]) parts[i].setAlpha(0);
                self.tweens.add({ targets: parts.filter(Boolean), alpha: 1, duration: 200 });
                self.enemies.push(enemy);
            });
        } else {
            if (this.pendingSpawnCount > 0) this.pendingSpawnCount--;
            this.enemies.push(new Enemy(this, et, m));
        }
    }

    // Генерация позиций спавна с балансным паттерном
    getArenaSpawnPositions(count) {
        var z = CONFIG.ARENA_SPAWN, positions = [];
        var zoneW = z.maxX - z.minX, zoneH = z.maxY - z.minY;
        if (count <= 4) {
            // Случайные позиции с минимальным расстоянием
            for (var i = 0; i < count; i++) {
                var pos, ok, att = 0;
                do {
                    pos = { x: z.minX + Math.random()*zoneW, y: z.minY + Math.random()*zoneH };
                    ok = true;
                    for (var j = 0; j < positions.length; j++) {
                        var dx = positions[j].x - pos.x, dy = positions[j].y - pos.y;
                        if (dx*dx + dy*dy < z.minSpacing*z.minSpacing) { ok = false; break; }
                    }
                    att++;
                } while (!ok && att < 25);
                positions.push(pos);
            }
        } else {
            // Равномерное распределение по высоте со случайным X
            for (var i = 0; i < count; i++) {
                var t = count === 1 ? 0.5 : i / (count - 1);
                var x = z.minX + zoneW * (0.2 + Math.random() * 0.6);
                var y = z.minY + t * zoneH + (Math.random() - 0.5) * Math.min(40, zoneH / count * 0.6);
                positions.push({ x: x, y: Phaser.Math.Clamp(y, z.minY + 20, z.maxY - 20) });
            }
            // Перемешиваем чтобы враги не появлялись сверху вниз строго по порядку
            for (var i = positions.length - 1; i > 0; i--) {
                var j = Math.floor(Math.random() * (i + 1));
                var tmp = positions[i]; positions[i] = positions[j]; positions[j] = tmp;
            }
        }
        return positions;
    }

    // Визуальный эффект телепорт-портала
    showSpawnPortal(x, y, color, size, onSpawn) {
        var dur = CONFIG.ARENA_SPAWN.portalDuration, self = this, r = Math.max(size * 0.5, 24);
        // Тёмное ядро портала
        var center = this.add.circle(x, y, r, 0x000022, 0.7).setScale(0.05).setDepth(48);
        this.tweens.add({ targets: center, scale: 1, duration: dur*0.4, ease: 'Back.Out' });
        this.tweens.add({ targets: center, scale: 0.05, delay: dur*0.6, duration: dur*0.35, ease: 'Power2',
            onComplete: function() { center.destroy(); } });
        // Светящийся обод
        var ring = this.add.circle(x, y, r, 0, 0).setStrokeStyle(3, color, 1.0).setScale(0.05).setDepth(49);
        this.tweens.add({ targets: ring, scale: 1, duration: dur*0.4, ease: 'Back.Out' });
        this.tweens.add({ targets: ring, scale: 0.05, alpha: 0, delay: dur*0.6, duration: dur*0.35, ease: 'Power2',
            onComplete: function() { ring.destroy(); } });
        // 4 вращающиеся искры
        for (var i = 0; i < 4; i++) {
            var sa = (i / 4) * Math.PI * 2;
            (function(startAngle) {
                var proxy = { a: startAngle };
                var spark = self.add.rectangle(x + Math.cos(startAngle)*r, y + Math.sin(startAngle)*r, 4, 4, color, 0.85).setDepth(50);
                self.tweens.add({ targets: proxy, a: startAngle + Math.PI*2, duration: dur*0.75, ease: 'Linear',
                    onUpdate: function() { spark.x = x + Math.cos(proxy.a)*r; spark.y = y + Math.sin(proxy.a)*r; },
                    onComplete: function() { spark.destroy(); }
                });
            })(sa);
        }
        // Вспышка при появлении врага
        this.time.delayedCall(dur * 0.65, function() {
            var flash = self.add.circle(x, y, r, 0xffffff, 0.45).setDepth(51);
            self.tweens.add({ targets: flash, alpha: 0, scaleX: 2.5, scaleY: 2.5, duration: 180,
                onComplete: function() { flash.destroy(); } });
            onSpawn();
        });
    }

    // Возвращает {trash:[], medium:[], elite:[], heavy:[]} — разблокированные типы, сгруппированные по тиру
    _getUnlockedByTier() {
        var lc = this.levelConfig, w = this.currentWave;
        var buckets = { trash: [], medium: [], elite: [], heavy: [] };
        if (!lc.enemyUnlocks) return buckets;
        var thresholds = Object.keys(lc.enemyUnlocks).map(Number).sort(function(a,b){return a-b;});
        var unlocked = {};
        for (var ti = 0; ti < thresholds.length; ti++) {
            if (w < thresholds[ti]) break;
            var types = lc.enemyUnlocks[thresholds[ti]];
            for (var tj = 0; tj < types.length; tj++) unlocked[types[tj]] = true;
        }
        for (var type in unlocked) {
            var cfg = CONFIG.ENEMIES[type];
            if (!cfg) continue;
            var tier = cfg.tier || 'medium';
            if (!buckets[tier]) buckets[tier] = [];
            var weight = (lc.enemyWeights && lc.enemyWeights[type]) || 1;
            for (var wi = 0; wi < weight; wi++) buckets[tier].push(type);
        }
        return buckets;
    }

    // Взять случайного из тира (с фолбеком на соседний, если тир пуст)
    _pickFromTier(buckets, tier) {
        var fallbackOrder = {
            trash:  ['trash', 'medium', 'elite', 'heavy'],
            medium: ['medium', 'trash', 'elite', 'heavy'],
            elite:  ['elite', 'medium', 'heavy', 'trash'],
            heavy:  ['heavy', 'elite', 'medium', 'trash'],
        };
        var order = fallbackOrder[tier] || ['trash', 'medium', 'elite', 'heavy'];
        for (var i = 0; i < order.length; i++) {
            var b = buckets[order[i]];
            if (b && b.length > 0) return b[Math.floor(Math.random() * b.length)];
        }
        return 'GOBLIN';
    }

    generateWaveEnemies() {
        var c = CONFIG.WAVE_CONFIG, lc = this.levelConfig, w = this.currentWave;
        var absoluteWave = (this.currentLevel - 1) * 30 + w;

        // Шанс элиты
        var ec = 0;
        if (absoluteWave >= c.eliteStartWave) {
            ec = Math.min(0.65, c.eliteChanceBase + (absoluteWave - c.eliteStartWave) * c.eliteChancePerWave);
        }

        // Флаги спец-волн
        var isMegaBossWave = lc.megaBossInterval && w % lc.megaBossInterval === 0;
        var isBossWave = !isMegaBossWave && lc.bossInterval && w % lc.bossInterval === 0;
        var isSpikeWave = !isMegaBossWave && !isBossWave && c.spikeWaveInterval && w % c.spikeWaveInterval === 0 && w > 0;

        // Разблокированные тиры
        var buckets = this._getUnlockedByTier();
        var hasAny = (buckets.trash.length + buckets.medium.length + buckets.elite.length + buckets.heavy.length) > 0;
        if (!hasAny) return ['GOBLIN'];

        var e = [];
        // Сбрасываем spike-мульт по умолчанию (защита от утечки с предыдущей волны)
        this._currentSpikeMult = 1.0;

        // ═══ Босс / Мегабосс ═══
        if (isMegaBossWave && lc.megaBossPool && lc.megaBossPool.length > 0) {
            e.push(lc.megaBossPool[Math.floor(Math.random() * lc.megaBossPool.length)]);
            // Поддержка: trash-толпа
            var n = Math.min(14, Math.max(6, Math.floor(w / 6)));
            for (var i = 0; i < n; i++) e.push(this._pickFromTier(buckets, 'trash'));
        } else if (isBossWave && lc.bossPool && lc.bossPool.length > 0) {
            e.push(lc.bossPool[Math.floor(Math.random() * lc.bossPool.length)]);
            var n = Math.min(18, Math.max(6, Math.floor(w / 3)));
            // 75% trash + 25% medium
            for (var i = 0; i < n; i++) {
                e.push(this._pickFromTier(buckets, Math.random() < 0.75 ? 'trash' : 'medium'));
            }
        } else {
            // ═══ Обычная / Spike волна: тирная пирамида ═══
            var totalN = Math.floor(c.baseEnemyCount * Math.pow(c.enemyGrowthRate, Math.max(0, w - 1)));
            totalN = Math.min(c.maxEnemiesPerWave, Math.max(c.baseEnemyCount, totalN));
            // Soft cap для ранних волн
            if (w <= 2) totalN = Math.min(totalN, c.baseEnemyCount + 2);

            var r = c.tierRatios || { trash: 0.7, medium: 0.2, elite: 0.08, heavy: 0.02 };
            var trashN  = Math.round(totalN * r.trash);
            var mediumN = Math.round(totalN * r.medium);
            var eliteN  = Math.round(totalN * r.elite);
            var heavyN  = Math.max(0, totalN - trashN - mediumN - eliteN);

            // Spike: больше heavy + общий HP-мульт (применяется в spawnEnemy через currentSpikeMult)
            if (isSpikeWave) {
                heavyN += (c.spikeHeavyCount || 2);
                // Компенсируем — убираем столько же trash
                trashN = Math.max(2, trashN - (c.spikeHeavyCount || 2));
                this._currentSpikeMult = c.spikeHpMult || 1.35;
            }

            for (var i = 0; i < trashN;  i++) e.push(this._pickFromTier(buckets, 'trash'));
            for (var i = 0; i < mediumN; i++) e.push(this._pickFromTier(buckets, 'medium'));
            for (var i = 0; i < eliteN;  i++) e.push(this._pickFromTier(buckets, 'elite'));
            for (var i = 0; i < heavyN;  i++) e.push(this._pickFromTier(buckets, 'heavy'));

            // Перемешаем (кроме первых 3 — пусть волна начинается с trash)
            var tail = e.slice(3);
            for (var si = tail.length - 1; si > 0; si--) {
                var sj = Math.floor(Math.random() * (si + 1));
                var tmp = tail[si]; tail[si] = tail[sj]; tail[sj] = tmp;
            }
            e = e.slice(0, 3).concat(tail);
        }

        // Apply elite chance to non-boss enemies
        return e.map(function(t) {
            if (t === 'BOSS' || t === 'MEGA_BOSS' || t === 'MEGA_GOLEM') return t;
            if (ec > 0 && Math.random() < ec && CONFIG.ENEMIES[t + '_ELITE']) return t + '_ELITE';
            return t;
        });
    }

    getSpawnDelay() {
        var c = CONFIG.WAVE_CONFIG;
        // Экспоненциальное уменьшение (VS-style): spawnDelayBase * decay^wave
        var decay = c.spawnDelayDecay || 0.93;
        var d = c.spawnDelayBase * Math.pow(decay, Math.max(0, this.currentWave - 1));
        return Math.max(c.spawnDelayMin, Math.floor(d));
    }
    getWaveMultiplier() {
        var c = CONFIG.WAVE_CONFIG;
        var absoluteWave = (this.currentLevel - 1) * 30 + this.currentWave;
        return { hp: 1 + (absoluteWave - 1) * c.hpMultiplier, damage: 1 + (absoluteWave - 1) * c.damageMultiplier, speed: 1 + (absoluteWave - 1) * c.speedMultiplier };
    }

    showWaveAnnouncement() {
        var lc = this.levelConfig, wc = CONFIG.WAVE_CONFIG;
        var w = this.currentWave;
        var isMegaBossWave = lc.megaBossInterval && w % lc.megaBossInterval === 0;
        var isBossWave = !isMegaBossWave && lc.bossInterval && w % lc.bossInterval === 0;
        var isSpikeWave = !isMegaBossWave && !isBossWave && wc.spikeWaveInterval && w % wc.spikeWaveInterval === 0 && w > 0;
        var t, co, ib = false;
        if (isMegaBossWave) { t = '** МЕГА-БОСС **'; co = '#ff4444'; ib = true; window.sfx.bossAppear(); }
        else if (isBossWave) { t = '** BOSS WAVE **'; co = '#f0c866'; ib = true; window.sfx.bossAppear(); }
        else if (isSpikeWave) { t = '⚠ ЭЛИТНАЯ ВОЛНА ' + w + ' ⚠'; co = '#ff8844'; ib = true; window.sfx.waveStart(); }
        else { t = 'WAVE ' + w; co = '#d4c4a4'; window.sfx.waveStart(); }
        if (this.vfx) this.vfx.waveBanner(t, co, ib);
    }

    levelComplete() {
        this.waveInProgress = false;
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var reward = this.levelConfig.reward || { gems: 3, gold: 50 };

        // Save progress
        var prog = window.gameProgress || {};
        if (!prog.unlockedLevels) prog.unlockedLevels = [1];
        var nextLevel = this.currentLevel + 1;
        if (prog.unlockedLevels.indexOf(nextLevel) === -1 && CONFIG.LEVELS[nextLevel]) {
            prog.unlockedLevels.push(nextLevel);
        }
        prog.gems = (prog.gems || 0) + reward.gems + this.gems;
        prog.gold = (prog.gold || 0) + (this.runGoldEarned || 0);
        prog.megaBossKills = (prog.megaBossKills || 0) + (this.megaBossKilledInRun || 0);
        if (!prog.bestWavePerLevel) prog.bestWavePerLevel = {};
        if (!prog.bestWavePerLevel[this.currentLevel] || this.currentWave > prog.bestWavePerLevel[this.currentLevel]) {
            prog.bestWavePerLevel[this.currentLevel] = this.currentWave;
        }
        window.gameProgress = prog;
        saveGameProgress();

        // Victory screen
        var ov = this.add.rectangle(W/2,H/2,W,H,0x000000,0).setDepth(200);
        this.tweens.add({targets:ov,alpha:0.85,duration:600});

        var frame = this.add.graphics().setDepth(201).setAlpha(0);
        frame.fillStyle(0x1a2a1a, 0.95); frame.fillRect(W/2-160, H/2-100, 320, 200);
        frame.lineStyle(2, 0x6a9a3a); frame.strokeRect(W/2-160, H/2-100, 320, 200);
        this.tweens.add({targets:frame,alpha:1,delay:300,duration:300});

        var ti = this.add.text(W/2,H/2-70,'LEVEL COMPLETE!',{fontSize:'14px',color:'#88ee66',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:ti,alpha:1,delay:500,duration:300});

        var rewards = this.add.text(W/2,H/2-30,'+'+reward.gems+' Gems  +'+reward.gold+' Gold',{fontSize:'8px',color:'#f0c866',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:2}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:rewards,alpha:1,delay:700,duration:300});

        var st = this.add.text(W/2,H/2-5,'Kills:'+this.totalKills+'  Bosses:'+this.bossesKilled,{fontSize:'7px',color:'#aa9988',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:2}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:st,alpha:1,delay:800,duration:300});

        // Menu button
        var rbg = this.add.graphics().setDepth(201).setAlpha(0);
        rbg.fillStyle(0x2a4a1a, 0.8); rbg.fillRect(W/2-60, H/2+30, 120, 30);
        rbg.lineStyle(2, 0x6a9a3a, 0.7); rbg.strokeRect(W/2-60, H/2+30, 120, 30);
        this.tweens.add({targets:rbg,alpha:1,delay:1000,duration:300});

        var rb = this.add.rectangle(W/2,H/2+45,120,30,0x000000,0).setInteractive({useHandCursor:true}).setDepth(203).setAlpha(0);
        var rt = this.add.text(W/2,H/2+45,'MENU',{fontSize:'8px',color:'#aaee88',fontFamily:FONT}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:[rb,rt],alpha:1,delay:1000,duration:300});
        rb.on('pointerdown', function(){
            self.scene.start('MenuScene');
        });

        // Next level button
        if (CONFIG.LEVELS[nextLevel]) {
            var nbg = this.add.graphics().setDepth(201).setAlpha(0);
            nbg.fillStyle(0x1a2a3a, 0.8); nbg.fillRect(W/2-60, H/2+70, 120, 30);
            nbg.lineStyle(1, 0x4488cc, 0.6); nbg.strokeRect(W/2-60, H/2+70, 120, 30);
            this.tweens.add({targets:nbg,alpha:1,delay:1100,duration:300});
            var nb = this.add.rectangle(W/2,H/2+85,120,30,0x000000,0).setInteractive({useHandCursor:true}).setDepth(203).setAlpha(0);
            var nt = this.add.text(W/2,H/2+85,'NEXT LEVEL',{fontSize:'7px',color:'#88ccee',fontFamily:FONT}).setOrigin(0.5).setDepth(202).setAlpha(0);
            this.tweens.add({targets:[nb,nt],alpha:1,delay:1100,duration:300});
            nb.on('pointerdown', function(){
                self.scene.start('GameScene', {
                    level: nextLevel,
                    loadout: self.runLoadout
                });
            });
        }
    }

    update(time, delta) {
        if (this.isGameOver || this.isPaused) return;
        if (this.damageBuff>this.baseDamageBuff&&time>this.damageBuffEndTime){this.damageBuff=this.baseDamageBuff;this.buffText.setText('');}
        else if(this.damageBuff>this.baseDamageBuff){this.buffText.setText('x'+this.damageBuff+' DMG '+Math.ceil((this.damageBuffEndTime-time)/1000)+'s');}
        if (this.isShooting && this.lastPointer.y < CONFIG.GAME_HEIGHT-56) this.shoot(this.lastPointer.x, this.lastPointer.y);
        for (var i=this.enemies.length-1;i>=0;i--) { if(this.enemies[i]) this.enemies[i].update(time,delta); }
        for (var j=this.projectiles.length-1;j>=0;j--) { if(this.projectiles[j]) this.projectiles[j].update(); }
        // Deferred cleanup: remove dead objects after iteration to avoid splice-during-loop bugs
        this.enemies = this.enemies.filter(function(e) { return e && !e._removed; });
        this.projectiles = this.projectiles.filter(function(p) { return p && !p._removed; });
        // XP orbs — магнитный дроп опыта
        if (this.xpOrbs && this.xpOrbs.length > 0) this._updateXpOrbs(time, delta);
        // Chain shot pairs — draw chain and apply chain damage
        if (this.chainShotPairs && this.chainShotPairs.length > 0) { this.updateChainShots(); }
        // Toxic aura: passive damage to all enemies
        if (this.toxicAuraDmg > 0 && this.waveInProgress) {
            this._toxicTimer = (this._toxicTimer || 0) + delta;
            if (this._toxicTimer >= 1000) {
                this._toxicTimer -= 1000;
                for (var ti = 0; ti < this.enemies.length; ti++) {
                    if (this.enemies[ti] && !this.enemies[ti].isDead) this.enemies[ti].takeDamage(this.toxicAuraDmg, false);
                }
            }
        }
        // Orbit shards: spinning orbs around the castle
        if (this.orbitObjects && this.orbitObjects.length > 0) {
            this.orbitAngle += delta * 0.0022;
            this._updateOrbitShards(time);
        }
        // Chaos bolt: auto-fire at random enemy every 2 sec
        if (this.chaosBoltActive && this.enemies.length > 0) {
            this._chaosTimer = (this._chaosTimer || 0) + delta;
            if (this._chaosTimer >= 2000) {
                this._chaosTimer -= 2000;
                this._fireChaosShot();
            }
        }
        // Mage auto-attacks
        if (this.activeMages && this.activeMages.length > 0 && this.enemies.length > 0) {
            this._updateMageAutoAttacks(time, delta);
        }
        // Last Stand trigger/exit (hysteresis: enter <20%, exit >50%, 30s cooldown after exit)
        var hpPct = this.castleHp / this.maxCastleHp;
        if (!this.lastStandActive && hpPct < 0.20 && time > (this.lastStandCooldownEnd || 0) && !this.isGameOver) {
            this.lastStandActive = true;
            if (this.vfx) this.vfx.showLastStandVignette();
            this.showMessage('⚡ ПОСЛЕДНИЙ РУБЕЖ ⚡', '#ff3344');
            if (window.sfx && window.sfx.ensure) window.sfx.ensure();
        } else if (this.lastStandActive && hpPct > 0.50) {
            this.lastStandActive = false;
            this.lastStandCooldownEnd = time + 30000;
            if (this.vfx) this.vfx.hideLastStandVignette();
        }
        // Mana regen (×2 during Last Stand)
        if (this.mana < this.maxMana) {
            var regenMult = this.lastStandActive ? 2 : 1;
            this.mana = Math.min(this.maxMana, this.mana + this.manaRegenRate * regenMult * delta / 1000);
            this.updateManaBar();
        }
        // Mage button overlays: cooldown OR not enough mana
        for (var k=0;k<this.mageButtons.length;k++) {
            var b=this.mageButtons[k];
            var st2=this.mageStates[b.mageKey];
            if (!st2) continue;
            var mgCfg2=CONFIG.MAGES&&CONFIG.MAGES[b.mageKey], ab2=mgCfg2&&mgCfg2.abilities[b.abilityIdx];
            if (!ab2) continue;
            var onCd = time < st2.abilityCooldowns[b.abilityIdx];
            var noMana = this.mana < (ab2.manaCost || 0);
            b.cooldownOverlay.setVisible(onCd || noMana);
            if (b.cdBar) {
                if (onCd) {
                    var rem = Math.max(0, st2.abilityCooldowns[b.abilityIdx] - time);
                    var totalCd = Math.floor(ab2.cooldown * (this.magicCdMult || 1));
                    var progress = 1 - rem / totalCd;
                    b.cdBar.setDisplaySize(Math.round(b.btnW * progress), 4);
                    if (b.cdText) b.cdText.setText(Math.ceil(rem / 1000) + 's');
                } else {
                    b.cdBar.setDisplaySize(0, 4);
                    if (b.cdText) b.cdText.setText('');
                }
            }
        }
        if (this.vfx) { this.vfx.ambientParticle(); this.vfx.updateBossHpBar(); }
        // Boss reward picker: show when all enemies dead, no other picker active
        if (this.pendingBossReward && !this.roguePickerOpen && !this.waveInProgress && this.pendingSpawnCount <= 0 && this.enemies.length === 0) {
            var brt = this.pendingBossReward;
            this.pendingBossReward = null;
            this.roguePickerOpen = true;
            this.waitingForNextWave = true;
            this.showRoguePicker(brt);
        }
        if (this.enemies.length===0&&!this.waveInProgress&&!this.waitingForNextWave&&this.pendingSpawnCount<=0&&!this.roguePickerOpen) {
            this.waitingForNextWave=true;
            if (this.pendingRoguePicks > 0) {
                this.pendingRoguePicks--;
                this.roguePickerOpen = true;
                this.showRoguePicker();
            } else {
                var self=this; this.time.delayedCall(2500, function(){self.startWave();});
            }
        }
    }

    gameOver() {
        this.isGameOver=true; if(this.spawnTimer) this.spawnTimer.remove();
        if(this.vfx) this.vfx.destroyBossHpBar();
        var self=this, W=CONFIG.GAME_WIDTH, H=CONFIG.GAME_HEIGHT;
        window.sfx.gameOverSound();
        if(this.vfx){this.vfx.flash(0xff0000,0.3,400);this.vfx.shake(0.012,400);}
        var ov=this.add.rectangle(W/2,H/2,W,H,0x000000,0).setDepth(200);
        this.tweens.add({targets:ov,alpha:0.85,duration:600});

        var frame = this.add.graphics().setDepth(201).setAlpha(0);
        frame.fillStyle(0x2a1a0e, 0.95); frame.fillRect(W/2-160, H/2-100, 320, 200);
        frame.lineStyle(2, 0x6a4a2a); frame.strokeRect(W/2-160, H/2-100, 320, 200);
        frame.lineStyle(1, 0x8a6a42, 0.3); frame.strokeRect(W/2-158, H/2-98, 316, 196);
        frame.fillStyle(0x8a6a42, 0.6);
        frame.fillRect(W/2-160,H/2-100,6,6); frame.fillRect(W/2+154,H/2-100,6,6);
        frame.fillRect(W/2-160,H/2+94,6,6); frame.fillRect(W/2+154,H/2+94,6,6);
        this.tweens.add({targets:frame,alpha:1,delay:300,duration:300});

        var ti=this.add.text(W/2,H/2-70,'DEFEAT',{fontSize:'16px',color:'#ee4444',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:ti,alpha:1,delay:500,duration:300});

        var dline = this.add.graphics().setDepth(202).setAlpha(0);
        dline.fillStyle(0x6a4a2a, 0.5); dline.fillRect(W/2-80, H/2-50, 160, 2);
        this.tweens.add({targets:dline,alpha:1,delay:600,duration:200});

        var st=this.add.text(W/2,H/2-30,'Wave:'+this.currentWave+'  Bosses:'+this.bossesKilled+'  Kills:'+this.totalKills,{fontSize:'7px',color:'#aa9988',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:2}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:st,alpha:1,delay:700,duration:300});

        // Menu button
        var mbg = this.add.graphics().setDepth(201).setAlpha(0);
        mbg.fillStyle(0x2a4a1a, 0.8); mbg.fillRect(W/2-60, H/2+5, 120, 30);
        mbg.lineStyle(2, 0x6a9a3a, 0.7); mbg.strokeRect(W/2-60, H/2+5, 120, 30);
        this.tweens.add({targets:mbg,alpha:1,delay:900,duration:300});

        var rb=this.add.rectangle(W/2,H/2+20,120,30,0x000000,0).setInteractive({useHandCursor:true}).setDepth(203).setAlpha(0);
        var rt=this.add.text(W/2,H/2+20,'MENU',{fontSize:'8px',color:'#aaee88',fontFamily:FONT}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:[rb,rt],alpha:1,delay:900,duration:300});
        rb.on('pointerdown', function(){self.scene.start('MenuScene');});

        // Retry button
        var rbg2 = this.add.graphics().setDepth(201).setAlpha(0);
        rbg2.fillStyle(0x2a1a0e, 0.8); rbg2.fillRect(W/2-60, H/2+42, 120, 28);
        rbg2.lineStyle(1, 0x6a4a2a, 0.5); rbg2.strokeRect(W/2-60, H/2+42, 120, 28);
        this.tweens.add({targets:rbg2,alpha:1,delay:950,duration:300});
        var rb2=this.add.rectangle(W/2,H/2+56,120,28,0x000000,0).setInteractive({useHandCursor:true}).setDepth(203).setAlpha(0);
        var rt2=this.add.text(W/2,H/2+56,'RETRY',{fontSize:'7px',color:'#ee8866',fontFamily:FONT}).setOrigin(0.5).setDepth(202).setAlpha(0);
        this.tweens.add({targets:[rb2,rt2],alpha:1,delay:950,duration:300});
        rb2.on('pointerdown', function(){self.scene.restart();});

        if (!this.reviveUsed) {
            var vbg = this.add.graphics().setDepth(201).setAlpha(0);
            vbg.fillStyle(0x2a1a3a, 0.8); vbg.fillRect(W/2-80, H/2+78, 160, 28);
            vbg.lineStyle(1, 0x8844aa, 0.6); vbg.strokeRect(W/2-80, H/2+78, 160, 28);
            this.tweens.add({targets:vbg,alpha:1,delay:1100,duration:300});

            var vb=this.add.rectangle(W/2,H/2+92,160,28,0x000000,0).setInteractive({useHandCursor:true}).setDepth(203).setAlpha(0);
            var vt=this.add.text(W/2,H/2+92,'REVIVE (AD) 1/1',{fontSize:'7px',color:'#cc88ee',fontFamily:FONT}).setOrigin(0.5).setDepth(202).setAlpha(0);
            this.tweens.add({targets:[vb,vt],alpha:1,delay:1100,duration:300});
            vb.on('pointerdown', function(){
                showRewardedAd(function(){
                    self.reviveUsed=true; self.isGameOver=false; self.castleHp=Math.floor(self.maxCastleHp*0.5); self.updateHpText();
                    var rm=self.children.list.filter(function(c){return c.depth>=200;}); for(var r=0;r<rm.length;r++) if(rm[r]&&rm[r].scene) rm[r].destroy();
                    var tk=self.enemies.slice(0,5); for(var m=0;m<tk.length;m++){if(!tk[m].isDead) tk[m].takeDamage(9999,false);}
                    self.showMessage('Castle revived!','#cc88ee');
                }, function(){});
            });
        }

        // Save gold and megaBoss kills to persistent progress
        var prog = window.gameProgress || {};
        prog.gems = (prog.gems || 0) + Math.floor(this.gems / 2); // Keep half gems on death
        prog.gold = (prog.gold || 0) + (this.runGoldEarned || 0);
        prog.megaBossKills = (prog.megaBossKills || 0) + (this.megaBossKilledInRun || 0);
        if (!prog.bestWavePerLevel) prog.bestWavePerLevel = {};
        if (!prog.bestWavePerLevel[this.currentLevel] || this.currentWave > prog.bestWavePerLevel[this.currentLevel]) {
            prog.bestWavePerLevel[this.currentLevel] = this.currentWave;
        }
        window.gameProgress = prog;
        saveGameProgress();
    }

    saveRunRecord() {
        var prog = window.gameProgress || {};
        if (!prog.bestWavePerLevel) prog.bestWavePerLevel = {};
        if (this.currentWave > 0 && (!prog.bestWavePerLevel[this.currentLevel] || this.currentWave > prog.bestWavePerLevel[this.currentLevel])) {
            prog.bestWavePerLevel[this.currentLevel] = this.currentWave;
        }
        prog.gold = (prog.gold || 0) + (this.runGoldEarned || 0);
        this.runGoldEarned = 0; // prevent double-saving
        window.gameProgress = prog;
        saveGameProgress();
    }

    // ==============================================
    // MANA BAR
    // ==============================================
    updateManaBar() {
        if (!this.manaBarFill) return;
        var pct = Math.max(0, Math.min(1, this.mana / this.maxMana));
        this.manaBarFill.scaleX = Math.max(0.001, pct);
        if (this.manaValueText) this.manaValueText.setText(Math.floor(this.mana) + '/' + this.maxMana);
    }

    // ==============================================
    // XP BAR
    // ==============================================
    updateXpBar() {
        if (!this.xpBarFill) return;
        var pct = Math.max(0, Math.min(1, this.xp / this.xpToNextLevel));
        this.xpBarFill.scaleX = Math.max(0.001, pct);
        if (this.xpLevelText) this.xpLevelText.setText('Lv.' + this.rogueLevel);
    }

    gainXp(amount) {
        this.xp += amount;
        while (this.xp >= this.xpToNextLevel) {
            this.xp -= this.xpToNextLevel;
            this.rogueLevel++;
            var inc = (CONFIG.XP_CONFIG && CONFIG.XP_CONFIG.xpPerLevelIncrease) || 35;
            this.xpToNextLevel = Math.max(10, Math.floor(this.xpToNextLevel + inc));
            this.pendingRoguePicks++;
        }
        this.updateXpBar();
    }

    // ==============================================
    // ROGUELIKE PERK PICKER
    // ==============================================

    isPerkRelevant(p) {
        var t = p.type;
        // Min level gate for late-game perks
        if (p.minLevel && (this.rogueLevel || 0) < p.minLevel) return false;
        // Projectile cap: hide multi-shot perks when already at max for current level
        var maxExtra = this.getMaxProjectiles() - 1;
        var curExtra = (this.ammoEffects ? this.ammoEffects.multi : 0)
            + (this.boomerangTriple || 0) + (this.crossbowBarrage || 0);
        if ((t === 'ammoMulti' || t === 'boomerangTriple' || t === 'crossbowBarrage') && curExtra >= maxExtra) return false;
        // Weapon-specific perks — only show for the currently active weapon
        var cw = this.currentWeapon;
        if (t === 'plasmaExtraBounce' && cw !== 'PLASMA' && cw !== 'BALLISTA') return false;
        if (t === 'splashRadius'      && cw !== 'CANNON') return false;
        if (t === 'boomerangRange'    && cw !== 'BOOMERANG') return false;
        if (t === 'ballistaDamage'    && cw !== 'BALLISTA') return false;
        if (t === 'crossbowCrit'      && cw !== 'CROSSBOW') return false;
        if (t === 'flameSpread'       && cw !== 'FLAME_TOWER') return false;
        if (t === 'cannonPush'        && cw !== 'CANNON') return false;
        if (t === 'laserSpeed'        && cw !== 'LASER') return false;
        if (t === 'chainShot'         && cw !== 'CANNON') return false;
        if (t === 'boomerangTriple'   && cw !== 'BOOMERANG') return false;
        if (t === 'crossbowBarrage'   && cw !== 'CROSSBOW') return false;
        // Mage-specific perks — only if mage is in active loadout
        if (t === 'windPush'     && this.activeMages.indexOf('AEROMANCER') === -1) return false;
        if (t === 'freezeExtend' && this.activeMages.indexOf('CRYOMANCER') === -1) return false;
        if (t === 'healPower'    && this.activeMages.indexOf('AEROMANCER') === -1 && this.activeMages.indexOf('CRYOMANCER') === -1) return false;
        return true;
    }

    showRoguePicker(bossRewardType) {
        var self = this, W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var allPerks = CONFIG.ROGUE_PERKS;
        if (!allPerks || allPerks.length === 0) { self.roguePickerOpen = false; self.waitingForNextWave = false; return; }

        // Filter to loadout-relevant perks only
        var perks = allPerks.filter(function(p) { return self.isPerkRelevant(p); });
        if (perks.length === 0) perks = allPerks.slice();

        // Rarity config
        var RARITY_WEIGHTS  = { COMMON: 10, RARE: 5, EPIC: 2, LEGENDARY: 1 };
        var RARITY_BORDER   = { COMMON: 0x888888, RARE: 0x4488ff, EPIC: 0xaa44ff, LEGENDARY: 0xffaa00 };
        var RARITY_NAME_CLR = { COMMON: '#cccccc', RARE: '#88aaff', EPIC: '#cc88ff', LEGENDARY: '#ffcc44' };
        var RARITY_LABEL    = { COMMON: 'ОБЫЧНОЕ', RARE: 'РЕДКОЕ', EPIC: 'ЭПИЧЕСКОЕ', LEGENDARY: '★ ЛЕГЕНДАРНОЕ' };

        // Build weighted pool
        var pool = [];
        for (var pi = 0; pi < perks.length; pi++) {
            var pw = RARITY_WEIGHTS[perks[pi].rarity || 'COMMON'];
            for (var wi = 0; wi < pw; wi++) pool.push(perks[pi]);
        }

        var picks = [], usedIds = {}, attempts = 0;

        // Boss reward: guarantee high-rarity picks
        if (bossRewardType) {
            var highPool = perks.filter(function(p) { return p.rarity === 'EPIC' || p.rarity === 'LEGENDARY'; });
            if (highPool.length > 0) {
                var hCount = bossRewardType === 'mega' ? Math.min(3, highPool.length) : 1;
                var shuffH = highPool.slice().sort(function() { return Math.random() - 0.5; });
                for (var hi = 0; hi < hCount && picks.length < 3; hi++) {
                    picks.push(shuffH[hi]); usedIds[shuffH[hi].id] = true;
                }
            }
        }

        // Fill remaining 3 slots with weighted random
        while (picks.length < 3 && attempts < 400) {
            attempts++;
            if (pool.length === 0) break;
            var cand = pool[Math.floor(Math.random() * pool.length)];
            if (!usedIds[cand.id]) { picks.push(cand); usedIds[cand.id] = true; }
        }
        if (picks.length === 0) { self.roguePickerOpen = false; self.waitingForNextWave = false; return; }

        var elements = [];
        var ov = this.add.rectangle(W/2, H/2, W, H, 0x000000, 0.85).setDepth(300);
        elements.push(ov);

        // Title — different for boss reward vs normal
        var isBossReward = !!bossRewardType;
        var titleTxt = isBossReward
            ? (bossRewardType === 'mega' ? '🌟 МЕГА-БОСС ПОВЕРЖЕН — ЛЕГЕНДАРНАЯ НАГРАДА!' : '👑 БОСС ПОВЕРЖЕН — ОСОБАЯ НАГРАДА!')
            : ('⬆️ Уровень ' + this.rogueLevel + ' — выберите улучшение');
        var titleClr = isBossReward ? '#ffcc44' : '#f0c866';
        var title = this.add.text(W/2, H/2 - 115, titleTxt, {
            fontSize: '10px', color: titleClr, fontFamily: FONT, stroke: '#1a0e0a', strokeThickness: 3
        }).setOrigin(0.5).setDepth(301);
        elements.push(title);

        var cardW = 200, cardH = 120, gap = 16;
        var totalW = picks.length * cardW + (picks.length - 1) * gap;
        var startX = W / 2 - totalW / 2;
        var cardY = H / 2 - cardH / 2 + 5;

        for (var idx = 0; idx < picks.length; idx++) {
            (function(perk, cx) {
                var rarity = perk.rarity || 'COMMON';
                var borderClr = RARITY_BORDER[rarity];
                var nameClr   = RARITY_NAME_CLR[rarity];
                var bgFill = rarity === 'LEGENDARY' ? 0x1a1000 : (rarity === 'EPIC' ? 0x160d22 : (rarity === 'RARE' ? 0x0d1522 : 0x0d0d0d));

                var cardBg = self.add.graphics().setDepth(301);
                function drawCard(hover) {
                    cardBg.clear();
                    cardBg.fillStyle(hover ? (bgFill + 0x111111) : bgFill, 0.97);
                    cardBg.fillRect(cx, cardY, cardW, cardH);
                    cardBg.lineStyle(hover ? 3 : 2, borderClr, hover ? 1.0 : 0.85);
                    cardBg.strokeRect(cx, cardY, cardW, cardH);
                    if (rarity === 'LEGENDARY' || rarity === 'EPIC') {
                        cardBg.lineStyle(1, borderClr, 0.3);
                        cardBg.strokeRect(cx+3, cardY+3, cardW-6, cardH-6);
                    }
                }
                drawCard(false);
                elements.push(cardBg);

                // Rarity label
                var rarityLbl = self.add.text(cx + cardW/2, cardY + 9, RARITY_LABEL[rarity], {
                    fontSize: '5px', color: nameClr, fontFamily: FONT
                }).setOrigin(0.5).setDepth(302);
                elements.push(rarityLbl);

                var iconT = self.add.text(cx + cardW/2, cardY + 32, perk.icon, {fontSize:'26px'}).setOrigin(0.5).setDepth(302);
                elements.push(iconT);

                var nameT = self.add.text(cx + cardW/2, cardY + 62, perk.name, {
                    fontSize:'8px', color: nameClr, fontFamily:FONT, stroke:'#000000', strokeThickness:2,
                    wordWrap: { width: cardW - 12 }
                }).setOrigin(0.5).setDepth(302);
                elements.push(nameT);

                var descT = self.add.text(cx + cardW/2, cardY + 88, perk.desc, {
                    fontSize:'6px', color:'#b0a090', fontFamily:FONT, wordWrap:{width: cardW - 16}
                }).setOrigin(0.5).setDepth(302);
                elements.push(descT);

                var btn = self.add.rectangle(cx + cardW/2, cardY + cardH/2, cardW, cardH, 0x000000, 0)
                    .setInteractive({useHandCursor:true}).setDepth(303);
                elements.push(btn);
                btn.on('pointerover', function() { drawCard(true); });
                btn.on('pointerout',  function() { drawCard(false); });
                btn.on('pointerdown', function() {
                    for (var e=0; e<elements.length; e++) if (elements[e]) elements[e].destroy();
                    self.applyRoguePerk(perk);
                    self.roguePickerOpen = false;
                    self.waitingForNextWave = false;
                });
            })(picks[idx], startX + idx * (cardW + gap));
        }
    }

    applyRoguePerk(perk) {
        var type = perk.type, val = perk.value;
        var wk;
        switch(type) {
            case 'allDamage':
                for (wk in this.weaponStates) {
                    var d = this.weaponStates[wk].damage;
                    this.weaponStates[wk].damage = Math.max(d + 1, Math.round(d * (1 + val)));
                }
                break;
            case 'allFireRate':
                for (wk in this.weaponStates) this.weaponStates[wk].fireRate = Math.max(50, Math.floor(this.weaponStates[wk].fireRate * (1 - val)));
                break;
            case 'critAll':
                for (wk in this.weaponStates) this.weaponStates[wk].critChance = (this.weaponStates[wk].critChance || 0) + val;
                break;
            case 'manaMax':
                this.maxMana += val; this.mana = Math.min(this.mana + val, this.maxMana); this.updateManaBar();
                break;
            case 'manaRegen':
                this.manaRegenRate += val;
                break;
            case 'magicDamage':
                this.magicDamageMult = (this.magicDamageMult || 1) * (1 + val);
                break;
            case 'magicCooldown':
                this.magicCdMult = Math.max(0.2, (this.magicCdMult || 1) * (1 - val));
                break;
            case 'castleHp':
                this.maxCastleHp += val; this.castleHp += val; this.updateHpText();
                break;
            case 'castleHpNow':
                this.castleHp = Math.min(this.maxCastleHp, this.castleHp + val);
                this.updateHpText();
                break;
            case 'castleArmor':
                this.armorReduction = Math.min(0.7, (this.armorReduction || 0) + val);
                break;
            case 'pierceAll':
                for (wk in this.weaponStates) this.weaponStates[wk].bounces = (this.weaponStates[wk].bounces || 0) + val;
                break;
            case 'splashRadius':
                if (this.weaponStates.CANNON) this.weaponStates.CANNON.splashRadius = Math.floor(this.weaponStates.CANNON.splashRadius * (1 + val));
                this._cannonSplashStacks = (this._cannonSplashStacks || 0) + 1;
                break;
            case 'projRange':
                for (wk in this.weaponStates) this.weaponStates[wk].maxRange = Math.floor((this.weaponStates[wk].maxRange || 400) * (1 + val));
                break;
            case 'gold':
                this.addGold(val);
                break;
            case 'lifesteal':
                this.lifestealPercent = (this.lifestealPercent || 0) + val;
                break;
            case 'electricChain':
                this.extraElectricChain = (this.extraElectricChain || 0) + val;
                break;
            case 'windPush':
                this.windPushBonus = (this.windPushBonus || 0) + val;
                break;
            case 'freezeExtend':
                this.freezeExtendBonus = (this.freezeExtendBonus || 0) + val;
                break;
            case 'healPower':
                this.healPowerBonus = (this.healPowerBonus || 0) + val;
                break;
            case 'plasmaExtraBounce':
                if (this.weaponStates.PLASMA) this.weaponStates.PLASMA.bounces = (this.weaponStates.PLASMA.bounces || 0) + val;
                if (this.weaponStates.BALLISTA) this.weaponStates.BALLISTA.bounces = (this.weaponStates.BALLISTA.bounces || 0) + val;
                break;
            case 'boomerangRange':
                if (this.weaponStates.BOOMERANG) this.weaponStates.BOOMERANG.maxRange = (this.weaponStates.BOOMERANG.maxRange || 400) + val;
                break;
            case 'ballistaDamage':
                if (this.weaponStates.BALLISTA) this.weaponStates.BALLISTA.damage = Math.floor(this.weaponStates.BALLISTA.damage * (1 + val));
                break;
            case 'crossbowCrit':
                if (this.weaponStates.CROSSBOW) this.weaponStates.CROSSBOW.critChance = (this.weaponStates.CROSSBOW.critChance || 0) + val;
                break;
            case 'flameSpread':
                this.flameSpreadBonus = (this.flameSpreadBonus || 0) + val;
                break;
            case 'cannonPush':
                if (this.weaponStates.CANNON) this.weaponStates.CANNON.pushback = (this.weaponStates.CANNON.pushback || 0) + val;
                this._cannonPushStacks = (this._cannonPushStacks || 0) + 1;
                break;
            case 'laserSpeed':
                if (this.weaponStates.LASER) this.weaponStates.LASER.speed = Math.floor(this.weaponStates.LASER.speed * (1 + val));
                break;
            case 'chainShot':
                if (this.weaponStates.CANNON) this.weaponStates.CANNON.chainShot = true;
                break;
            case 'boomerangTriple':
                this.boomerangTriple = (this.boomerangTriple || 0) + val;
                break;
            case 'crossbowBarrage':
                this.crossbowBarrage = (this.crossbowBarrage || 0) + val;
                break;
            case 'knockbackAll':
                for (wk in this.weaponStates) this.weaponStates[wk].pushback = (this.weaponStates[wk].pushback || 0) + val;
                break;
            case 'projSpeed':
                for (wk in this.weaponStates) this.weaponStates[wk].speed = Math.floor((this.weaponStates[wk].speed || 400) * (1 + val));
                break;
            case 'manaOnKill':
                this.manaOnKillValue = (this.manaOnKillValue || 0) + val;
                break;
            case 'goldInterest':
                this.addGold(Math.floor(this.gold * val), true);
                break;
            case 'enemySlowAll':
                this.enemySlowAllValue = Math.min(0.6, (this.enemySlowAllValue || 0) + val);
                break;
            case 'ammoElectric':
                this.ammoEffects.electric = (this.ammoEffects.electric || 0) + val;
                break;
            case 'ammoFire':
                this.ammoEffects.fire = (this.ammoEffects.fire || 0) + val;
                break;
            case 'ammoIce':
                this.ammoEffects.ice = (this.ammoEffects.ice || 0) + val;
                break;
            case 'ammoMulti':
                this.ammoEffects.multi = (this.ammoEffects.multi || 0) + val;
                break;
            // Late-game perks
            case 'bountyKill':
                this.bountyKillGold = (this.bountyKillGold || 0) + val;
                break;
            case 'orbitShards':
                this._addOrbitShard(Math.round(val));
                break;
            case 'chaosBolt':
                this.chaosBoltActive = true;
                break;
            case 'deathNova':
                this.deathNovaPercent = (this.deathNovaPercent || 0) + val;
                break;
            case 'cursedRounds':
                this.cursedRoundsValue = (this.cursedRoundsValue || 0) + val;
                break;
            case 'berserker':
                this.berserkerBonus = (this.berserkerBonus || 0) + val;
                break;
            case 'adrenaline':
                this.adrenalinePerk = true;
                break;
            case 'voidPierce':
                this.voidPierce = true;
                break;
            case 'explosiveDeath':
                this.explosiveDeathValue = (this.explosiveDeathValue || 0) + val;
                break;
            case 'toxicAura':
                this.toxicAuraDmg = (this.toxicAuraDmg || 0) + val;
                break;
            case 'soulbound':
                this.soulboundCharges = (this.soulboundCharges || 0) + Math.round(val);
                break;
        }
        this.showMessage('✨ ' + perk.name + '!', '#cc88ee');
        window.sfx.purchase();
        // После каждого перка — проверка эволюций
        this._checkEvolutions();
    }

    // ═══════════ EVOLUTIONS ═══════════
    // Возвращает значение тракера по имени (для requires.stat)
    _getEvoStat(name) {
        switch (name) {
            case 'multishot':
                return (this.ammoEffects && this.ammoEffects.multi || 0) + (this.crossbowBarrage || 0);
            case 'ammoFire':
                return (this.ammoEffects && this.ammoEffects.fire) || 0;
            case 'ammoElectric':
                return (this.ammoEffects && this.ammoEffects.electric) || 0;
            case 'ammoIce':
                return (this.ammoEffects && this.ammoEffects.ice) || 0;
            case 'electricChain':
                return this.extraElectricChain || 0;
            case 'cannonUpgrades':
                // Сумма: стаки splashRadius + cannonPush
                return (this._cannonSplashStacks || 0) + (this._cannonPushStacks || 0);
            case 'pierceAll':
                // Приблизительно — по среднему bounces у оружий
                var t = 0, n = 0;
                for (var wk in this.weaponStates) { t += this.weaponStates[wk].bounces || 0; n++; }
                return n ? Math.floor(t/n) : 0;
            default:
                return 0;
        }
    }

    _hasArtifact(artKey) {
        var prog = window.gameProgress || {};
        var eq = prog.equippedArtifacts || [];
        return eq.indexOf(artKey) !== -1;
    }

    _checkEvolutions() {
        var evos = CONFIG.EVOLUTIONS;
        if (!evos) return;
        if (!this.evolutionsUnlocked) this.evolutionsUnlocked = {};
        for (var key in evos) {
            if (this.evolutionsUnlocked[key]) continue;
            var evo = evos[key];
            if (this._evoMeetsRequirements(evo)) {
                this.evolutionsUnlocked[key] = true;
                var withBonus = evo.artifactBonus && this._hasArtifact(evo.artifactBonus);
                this._triggerEvolution(evo, withBonus);
            }
        }
        this._updateEvoHint();
    }

    // Показывает в углу прогресс к ближайшей эволюции для текущего оружия
    _updateEvoHint() {
        var evos = CONFIG.EVOLUTIONS;
        if (!evos) return;
        // Удаляем старый хинт
        if (this._evoHintText) { this._evoHintText.destroy(); this._evoHintText = null; }
        if (this._evoHintBg)   { this._evoHintBg.destroy();   this._evoHintBg   = null; }

        // Ищем эволюцию: требуется текущее оружие, не разблокирована, хотя бы 1 требование выполнено
        var best = null, bestProgress = 0;
        for (var key in evos) {
            if (this.evolutionsUnlocked && this.evolutionsUnlocked[key]) continue;
            var evo = evos[key];
            var reqs = evo.requires || [];
            var wantsWeapon = null;
            for (var i = 0; i < reqs.length; i++) if (reqs[i].weapon) { wantsWeapon = reqs[i].weapon; break; }
            if (wantsWeapon && this.currentWeapon !== wantsWeapon) continue;
            // Считаем прогресс по stat-требованиям
            var done = 0, total = 0, detail = '';
            for (var j = 0; j < reqs.length; j++) {
                var r = reqs[j];
                if (r.stat) {
                    total++;
                    var cur = this._getEvoStat(r.stat);
                    var need = r.min || 1;
                    if (cur >= need) done++;
                    detail += ' ' + cur + '/' + need;
                }
            }
            if (total === 0) continue;
            var prog = done / total;
            // Артефакт, если есть — ещё индикатор
            var hasArt = evo.artifactBonus && this._hasArtifact(evo.artifactBonus);
            if (prog >= bestProgress) { best = { evo: evo, detail: detail, done: done, total: total, hasArt: hasArt }; bestProgress = prog; }
        }
        if (!best || bestProgress === 0) return;

        // Рендерим компактную плашку слева от XP-бара
        var W = CONFIG.GAME_WIDTH, y = CONFIG.GAME_HEIGHT - 72;
        var label = '⚡ ' + (best.evo.name || 'EVO') + ' ' + best.done + '/' + best.total + (best.hasArt ? ' ★' : '');
        this._evoHintBg = this.add.rectangle(W - 6, y, 120, 14, 0x1a0e0a, 0.75).setOrigin(1, 0.5).setDepth(95).setStrokeStyle(1, best.evo.color || 0xaa66ff, 0.8);
        this._evoHintText = this.add.text(W - 10, y, label, { fontSize: '8px', fontFamily: FONT, color: best.evo.bannerColor || '#cc88ff', stroke: '#000', strokeThickness: 1 }).setOrigin(1, 0.5).setDepth(96);
    }

    _evoMeetsRequirements(evo) {
        var reqs = evo.requires || [];
        for (var i = 0; i < reqs.length; i++) {
            var r = reqs[i];
            if (r.weapon && this.currentWeapon !== r.weapon) return false;
            if (r.stat && this._getEvoStat(r.stat) < (r.min || 1)) return false;
            if (r.artifact && !this._hasArtifact(r.artifact)) return false;
        }
        return true;
    }

    _triggerEvolution(evo, withArtifactBonus) {
        // Кинематик
        if (this.vfx && this.vfx.evolutionCinematic) {
            this.vfx.evolutionCinematic(evo.title, evo.desc, evo.color, evo.bannerColor);
        }
        // Звук
        if (window.sfx) {
            if (window.sfx.bossAppear) window.sfx.bossAppear();
            if (window.sfx.purchase) setTimeout(function(){ window.sfx.purchase(); }, 300);
        }
        // Применение эффектов
        this._applyEvolutionEffect(evo.apply, evo);
        if (withArtifactBonus && evo.applyArtifactBonus) {
            var self = this;
            this.time.delayedCall(600, function() {
                self._applyEvolutionEffect(evo.applyArtifactBonus, evo);
                self.showMessage('★ Артефакт ' + evo.artifactBonus + ' усиливает эволюцию!', '#ffcc44');
            });
        }
        // Сохраняем для статистики
        this.evolutionsTriggered = (this.evolutionsTriggered || 0) + 1;
    }

    _applyEvolutionEffect(eff, evo) {
        if (!eff) return;
        var wk = (evo.requires && evo.requires[0] && evo.requires[0].weapon) || this.currentWeapon;
        var ws = this.weaponStates && this.weaponStates[wk];

        // Урон оружия
        if (eff.damageMult && ws) {
            ws.damage = Math.max(ws.damage + 1, Math.floor(ws.damage * eff.damageMult));
        }
        // Крит
        if (eff.critChance && ws) {
            ws.critChance = (ws.critChance || 0) + eff.critChance;
        }
        // Цвет снарядов
        if (eff.projectileColor && ws) {
            ws.projectileColor = eff.projectileColor;
        }
        // Сплэш (для пушки)
        if (eff.splashRadiusMult && this.weaponStates.CANNON) {
            this.weaponStates.CANNON.splashRadius = Math.floor(this.weaponStates.CANNON.splashRadius * eff.splashRadiusMult);
        }
        // Рикошеты
        if (eff.bouncesBonus && ws) {
            ws.bounces = (ws.bounces || 0) + eff.bouncesBonus;
        }
        // Бесконечный pierce (флаг на оружие + глобал)
        if (eff.infinitePierce) {
            if (ws) ws.infinitePierce = true;
            this.voidPierce = true;
        }
        // Доп. снаряды (пронумерованный барраж)
        if (eff.extraProjectiles) {
            if (wk === 'CROSSBOW') this.crossbowBarrage = (this.crossbowBarrage || 0) + eff.extraProjectiles;
            else this.ammoEffects.multi = (this.ammoEffects.multi || 0) + eff.extraProjectiles;
        }
        // Электро — цепь
        if (eff.extraChainTargets) {
            this.extraElectricChain = (this.extraElectricChain || 0) + eff.extraChainTargets;
        }
        if (eff.chainDamageMult) {
            this.chainDamageEvoMult = (this.chainDamageEvoMult || 1) * eff.chainDamageMult;
        }
        // Горение при попадании (для метеора)
        if (eff.burnOnHit) {
            this.ammoEffects.fire = Math.max(this.ammoEffects.fire || 0, 3);
        }
    }
    // ═══════════ / EVOLUTIONS ═══════════

    // ==============================================
    // EVENT SYSTEM
    // ==============================================
    checkForEvent() {
        var events = CONFIG.EVENTS;
        if (!events) return;
        var roll = Math.random(), cumulative = 0;
        var keys = Object.keys(events);
        for (var i = 0; i < keys.length; i++) {
            cumulative += events[keys[i]].chance;
            if (roll < cumulative) { this.triggerEvent(keys[i]); return; }
        }
    }

    triggerEvent(eventKey) {
        var ev = CONFIG.EVENTS[eventKey];
        if (!ev) return;
        this.currentEvent = eventKey;
        this.showEventBanner(ev);
        var self = this;
        switch(eventKey) {
            case 'METEOR_STORM':
                this.time.delayedCall(600, function() { self.triggerMeteorStorm(); });
                break;
            case 'GOLDEN_CHEST':
                this.addGold(ev.gold || 150, true);
                break;
            case 'MANA_SURGE':
                this.mana = this.maxMana; this.updateManaBar();
                break;
            case 'BERSERK_HORDE':
                this.waveGoldMult = ev.goldMult || 1.8;
                break;
            case 'ANCIENT_SCROLL':
                this.pendingRoguePicks++;
                break;
            case 'DOUBLE_GOLD_WAVE':
                this.waveGoldMult = ev.goldMult || 2.0;
                break;
        }
    }

    showEventBanner(ev) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var bg = this.add.graphics().setDepth(160);
        bg.fillStyle(0x1a0a28, 0.92); bg.fillRect(W/2-200, H/2-35, 400, 70);
        bg.lineStyle(2, 0xcc66ff, 0.85); bg.strokeRect(W/2-200, H/2-35, 400, 70);
        bg.lineStyle(1, 0x8833aa, 0.4); bg.strokeRect(W/2-198, H/2-33, 396, 66);
        var title = this.add.text(W/2, H/2-14, ev.name, {fontSize:'12px',color:'#cc88ff',fontFamily:FONT,stroke:'#1a0e0a',strokeThickness:3}).setOrigin(0.5).setDepth(161);
        var desc = this.add.text(W/2, H/2+10, ev.desc, {fontSize:'7px',color:'#c8b8a0',fontFamily:FONT}).setOrigin(0.5).setDepth(161);
        var els = [bg, title, desc];
        this.tweens.add({targets:els, alpha:0, delay:2800, duration:700, onComplete:function(){for(var i=0;i<els.length;i++) els[i].destroy();}});
    }

    _addOrbitShard(count) {
        var totalExisting = this.orbitObjects.length;
        for (var i = 0; i < count; i++) {
            var totalAfter = totalExisting + i + 1;
            var baseAngle = ((totalExisting + i) / Math.max(1, totalAfter)) * Math.PI * 2;
            var g = this.add.graphics().setDepth(55);
            this.orbitObjects.push({ gfx: g, baseAngle: baseAngle, hitCooldowns: {} });
        }
        this.orbitShardsCount += count;
    }

    _updateOrbitShards(time) {
        var cx = CONFIG.CASTLE.x, cy = CONFIG.CASTLE.y;
        var orbitR = 75;
        var n = this.orbitObjects.length;
        for (var oi = 0; oi < n; oi++) {
            var orb = this.orbitObjects[oi];
            var a = orb.baseAngle + this.orbitAngle;
            var ox = cx + Math.cos(a) * orbitR;
            var oy = cy + Math.sin(a) * orbitR;
            orb.gfx.clear();
            orb.gfx.fillStyle(0x4488ff, 0.9); orb.gfx.fillCircle(ox, oy, 7);
            orb.gfx.lineStyle(2, 0x88ccff, 0.7); orb.gfx.strokeCircle(ox, oy, 9);
            // Damage trail dot
            orb.gfx.fillStyle(0x88ccff, 0.3);
            orb.gfx.fillCircle(cx + Math.cos(a - 0.15) * orbitR, cy + Math.sin(a - 0.15) * orbitR, 4);
            // Hit enemies within radius (use en.uid so cooldown is stable when array shifts)
            for (var ei = 0; ei < this.enemies.length; ei++) {
                var en = this.enemies[ei];
                if (!en || en.isDead) continue;
                var dx = en.x - ox, dy = en.y - oy;
                if (dx*dx + dy*dy < 18*18) {
                    var eid = en.uid;
                    if (!orb.hitCooldowns[eid] || time > orb.hitCooldowns[eid]) {
                        orb.hitCooldowns[eid] = time + 600;
                        var orbitDmg = Math.max(5, Math.floor(this.weaponStates[this.currentWeapon].damage * this.damageBuff * 0.35));
                        en.takeDamage(orbitDmg, false);
                    }
                }
            }
        }
    }

    _fireChaosShot() {
        var alive = [];
        for (var i = 0; i < this.enemies.length; i++) {
            if (this.enemies[i] && !this.enemies[i].isDead) alive.push(this.enemies[i]);
        }
        if (alive.length === 0) return;
        var target = alive[Math.floor(Math.random() * alive.length)];
        var tx = target.x, ty = target.y;
        var cx = this.crossbowX, cy = this.crossbowY;
        var st = this.weaponStates[this.currentWeapon];
        var dmg = Math.max(1, Math.floor(st.damage * this.damageBuff * 0.7));
        this.projectiles.push(new Projectile(this, cx, cy, tx, ty, dmg, st.speed, this.currentWeapon, st));
        // Small purple flash
        var a = Phaser.Math.Angle.Between(cx, cy, tx, ty);
        var fl = this.add.circle(cx + Math.cos(a) * 18, cy + Math.sin(a) * 18, 5, 0xaa44ff, 0.8).setDepth(50);
        this.tweens.add({ targets: fl, alpha: 0, scaleX: 2.5, scaleY: 2.5, duration: 180, onComplete: function() { fl.destroy(); } });
    }

    _updateMageAutoAttacks(time, delta) {
        var cx = CONFIG.CASTLE.x, cy = CONFIG.CASTLE.y;
        for (var mi = 0; mi < this.activeMages.length; mi++) {
            var mageKey = this.activeMages[mi];
            var mgCfg = CONFIG.MAGES && CONFIG.MAGES[mageKey];
            if (!mgCfg || !mgCfg.autoAttack) continue;
            var st = this.mageStates[mageKey];
            if (!st) continue;
            var aa = mgCfg.autoAttack;
            if (time - st.lastAutoTime < aa.rate) continue;
            // Find nearest alive non-boss-immune enemy within range (+ artifact bonus)
            var aaRange = aa.range + (this.mageAutoRangeBonus || 0);
            var target = null, minDist2 = aaRange * aaRange;
            for (var ei = 0; ei < this.enemies.length; ei++) {
                var en = this.enemies[ei];
                if (!en || en.isDead) continue;
                var dx = en.x - cx, dy = en.y - cy;
                var d2 = dx*dx + dy*dy;
                if (d2 < minDist2) { minDist2 = d2; target = en; }
            }
            if (!target) continue;
            st.lastAutoTime = time;
            this._fireMageAutoAttack(mageKey, mgCfg, target);
        }
    }

    _fireMageAutoAttack(mageKey, mgCfg, target) {
        var self = this, aa = mgCfg.autoAttack;
        var cx = CONFIG.CASTLE.x, cy = CONFIG.CASTLE.y;
        var tx = target.x, ty = target.y;
        // Create a small colored orb that flies to the target
        var dot = this.add.circle(cx, cy, 5, aa.color || 0xaaaaff, 0.9).setDepth(48);
        this.tweens.add({
            targets: dot, x: tx, y: ty, duration: 220, ease: 'Linear',
            onComplete: function() {
                dot.destroy();
                if (!target || target.isDead) return;
                var dmg = Math.floor((aa.damage || 8) * self.magicDamageMult);
                target.takeDamage(dmg, true);
                if (aa.pushback) target.pushBack(0, aa.pushback);
                if (aa.slowDuration && aa.slowPercent) target.applySlow(aa.slowDuration, 1 - aa.slowPercent);
                if (aa.burnTicks && aa.burnDamagePercent) target.applyBurn(aa.burnTicks, aa.burnDamagePercent);
                // Small impact flash
                var fl = self.add.circle(target.x, target.y, 8, aa.color || 0xaaaaff, 0.6).setDepth(55);
                self.tweens.add({targets: fl, alpha: 0, scale: 2, duration: 180, onComplete: function(){fl.destroy();}});
            }
        });
    }

    triggerMeteorStorm() {
        var self = this;
        for (var m = 0; m < 8; m++) {
            (function(delay) {
                self.time.delayedCall(delay, function() {
                    if (self.isGameOver) return;
                    var tx = 420 + Math.random() * 480, ty = 120 + Math.random() * 310;
                    var meteor = self.add.circle(tx - 80, 10, 7, 0xff6600, 0.9).setDepth(130);
                    self.tweens.add({targets:meteor, x:tx, y:ty, duration:700, ease:'Linear',
                        onComplete:function(){
                            meteor.destroy();
                            var flash = self.add.circle(tx, ty, 35, 0xff4400, 0.7).setDepth(130);
                            self.tweens.add({targets:flash, alpha:0, scaleX:3.5, scaleY:3.5, duration:350,
                                onComplete:function(){flash.destroy();}});
                            for (var j = self.enemies.length-1; j >= 0; j--) {
                                var e = self.enemies[j];
                                if (!e || e.isDead) continue;
                                var dx = e.x - tx, dy = e.y - ty;
                                if (dx*dx + dy*dy <= 55*55) e.takeDamage(180, false);
                            }
                        }
                    });
                });
            })(m * 350);
        }
    }

}
