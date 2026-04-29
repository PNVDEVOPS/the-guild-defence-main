/**
 * КОНФИГУРАЦИЯ ИГРЫ — THE GUILD DEFENCE v3.1
 * Все картинки опциональны — без них работает на эмодзи/фигурах
 */

const CONFIG = {
    GAME_WIDTH: 960,
    GAME_HEIGHT: 540,

    // ==============================================
    // СПРАЙТШИТЫ (анимированные PNG)
    // Папка: sprites/
    // fw/fh = размер кадра, frames = кол-во, fps = скорость
    // ==============================================
    SPRITES: {
        GOBLIN:       { file: 'sprites/goblin.png',    fw: 64,  fh: 64,  frames: 4, fps: 8 },
        ORC:          { file: 'sprites/Orc.png',       fw: 64,  fh: 64,  frames: 4, fps: 6 },
        TROLL:        { file: 'sprites/troll.png',     fw: 64,  fh: 64,  frames: 4, fps: 6 },
        TROLL_MEDIUM: { file: 'sprites/troll.png',     fw: 64,  fh: 64,  frames: 4, fps: 6 },
        TROLL_SMALL:  { file: 'sprites/troll.png',     fw: 64,  fh: 64,  frames: 4, fps: 6 },
        DASHER:       { file: 'sprites/Dasher.png',    fw: 64,  fh: 64,  frames: 4, fps: 10 },
        // No files yet — use emoji fallback: ZIGZAG, SHOOTER, HEALER, BOSS, MEGA_BOSS
    },

    // Кастомное окружение (обычные картинки, не спрайтшиты)
    ENV: {
        BACKGROUND: 'sprites/Background.png',       // фоллбэк (если у уровня нет своего)
        BACKGROUND_LEVELS: {
            1: 'sprites/bg_forest.png',              // Дикий Лес
            2: 'sprites/bg_ice.png',                 // Подземелья Смерти
            3: 'sprites/bg_lava.png',                // Врата Хаоса
        },
        CASTLE:     null, // 'sprites/castle.png' — добавь файл чтобы включить
    },

    // ==============================================
    // СПРАЙТЫ ОРУЖИЙ (на замке, поворачиваются к курсору)
    // Папка: sprites/  |  Размер: ~64x64, направление ВПРАВО
    // ==============================================
    WEAPON_SPRITES: {
        CROSSBOW:    'sprites/Weapon_crossbow.png',
        CANNON:      'sprites/Weapon_cannon.png',
        BOOMERANG:   null, // 'sprites/weapon_boomerang.png'
        PLASMA:      null,
        FLAME_TOWER: null,
        LASER:       null,
        BALLISTA:    null,
    },

    // ==============================================
    // СПРАЙТЫ СНАРЯДОВ (летят с поворотом)
    // Папка: sprites/  |  Размер: ~32x32, направление ВПРАВО
    // ==============================================
    PROJECTILE_SPRITES: {
        CROSSBOW:    'sprites/proj_crossbow.png',
        CANNON:      'sprites/proj_cannon.png',
        BOOMERANG:   'sprites/proj_boomerang.png',
        PLASMA:      null, // set path when sprite is ready
        FLAME_TOWER: null,
        LASER:       null,
        BALLISTA:    null,
    },

    // ==============================================
    // СПРАЙТЫ МАГИИ (иконки кнопок)
    // Папка: sprites/  |  Размер: 32x32
    // ==============================================
    MAGIC_SPRITES: {
        WIND:      null, // set path when sprite is ready
        FREEZE:    null,
        LIGHTNING: null,
        HEAL:      null,
        METEOR:    null,
        SHIELD:    null,
        LAVA:      null,
        TORNADO:   null,
    },

    // Статичные изображения мобов (фолбек, если нет спрайтшита)
    IMAGES: {
        GOBLIN:       null, // handled by SPRITES spritesheet
        ORC:          null, // handled by SPRITES spritesheet
        TROLL:        null, // handled by SPRITES spritesheet
        TROLL_MEDIUM: null,
        TROLL_SMALL:  null,
        DASHER:       null, // handled by SPRITES spritesheet
        BOSS:         'sprites/Demon.png',
        HEALER:       'sprites/Witch.png',
        NECROMANCER:  'sprites/Witch.png',
        SHOOTER:      null, // emoji fallback
        ZIGZAG:       null, // emoji fallback
        MEGA_BOSS:    null, // emoji fallback
    },

    BACKGROUND: {
        image: null, // background handled by ENV.BACKGROUND
        skyColor1: 0x87ceeb,
        skyColor2: 0x4682b4,
        groundColor: 0x8b4513,
        grassColor: 0x228b22
    },

    CASTLE: { x: 60, y: 280, maxHp: 100, size: 88 },

    // ==============================================
    // АРЕНА: СПАВН ВРАГОВ ТЕЛЕПОРТОМ
    // enabled: true  — враги телепортируются в зону арены
    // enabled: false — враги появляются справа (классика)
    // minX/maxX/minY/maxY — зона спавна внутри экрана
    // minSpacing — мин. расстояние между точками спавна
    // portalDuration — время анимации портала до появления врага (мс)
    // ==============================================
    ARENA_SPAWN: {
        enabled: true,
        minX: 640, maxX: 920,
        minY: 85,  maxY: 455,
        minSpacing: 62,
        portalDuration: 480,
    },

    START_GOLD: 100,
    START_GEMS: 4,

    // ==============================================
    // РЕКЛАМА (Yandex Games SDK)
    // ==============================================
    ADS: {
        interstitialIntervalMs: 300000, // 5 минут
        bossKillAd: true, // реклама за убийство босса
        maxReviveAds: 1,  // оживление за рекламу 1 раз
        maxGemAds: 3,     // гемы за рекламу 3 раза
        rewardedBonuses: {
            GOLD_BONUS: { desc: '💰 +150 золота',          type: 'gold', amount: 150 },
            GEM_BONUS:  { desc: '💎 +3 кристалла',         type: 'gems', amount: 3 },
            DAMAGE_X2:  { desc: '⚔️ x2 урон на 45 сек',    type: 'buff', duration: 45000, mult: 2 },
            FULL_HEAL:  { desc: '💚 Полное лечение замка',  type: 'heal' },
        }
    },

    // ==============================================
    // ОРУЖИЯ
    // ==============================================
    WEAPONS: {
        CROSSBOW: {
            name: 'Арбалет', baseDamage: 10, baseFireRate: 600, baseSpeed: 600,
            icon: '🏹', unlockWave: 0, gemCost: 0,
            upgrades: {
                damage: { level: 1, cost: 50, mult: 2, effect: 4 },
                fireRate: { level: 1, cost: 60, mult: 1.7, effect: -30 },
                crit: { level: 0, cost: 250, mult: 2.0, effect: 5, maxLevel: 5 }
            },
            ammoType: 'NORMAL'
        },
        CANNON: {
            name: 'Пушка', baseDamage: 50, baseFireRate: 1200, baseSpeed: 350,
            baseSplashRadius: 60, basePushback: 20, splash: true,
            icon: '💣', unlockWave: 10, gemCost: 35,
            upgrades: {
                damage: { level: 1, cost: 300, mult: 2, effect: 10 },
                fireRate: { level: 1, cost: 310, mult: 1.8, effect: -100 },
                radius: { level: 1, cost: 330, mult: 1.7, effect: 12 },
                pushback: { level: 1, cost: 300, mult: 1.8, effect: 15 },
                crit: { level: 0, cost: 400, mult: 2.5, effect: 5, maxLevel: 10 }
            },
            ammoType: 'NORMAL'
        },
        BOOMERANG: {
            name: 'Бумеранг', baseDamage: 18, baseFireRate: 900, baseSpeed: 500,
            baseMaxRange: 580, boomerang: true,
            icon: '🪃', unlockWave: 15, gemCost: 50,
            upgrades: {
                damage: { level: 1, cost: 200, mult: 2, effect: 5 },
                fireRate: { level: 1, cost: 220, mult: 1.7, effect: -60 },
                speed: { level: 1, cost: 180, mult: 1.6, effect: 50 },
                crit: { level: 0, cost: 350, mult: 2.2, effect: 5, maxLevel: 8 }
            },
            ammoType: 'NORMAL'
        },
        PLASMA: {
            name: 'Плазма', baseDamage: 18, baseFireRate: 550, baseSpeed: 600,
            baseBounces: 2, baseDamageGrowth: 0.4, pierce: true,
            icon: '🟣', unlockWave: 20, gemCost: 75,
            upgrades: {
                damage: { level: 1, cost: 450, mult: 2, effect: 4 },
                fireRate: { level: 1, cost: 420, mult: 1.6, effect: -40 },
                bounces: { level: 1, cost: 480, mult: 2.2, effect: 1, maxLevel: 6 },
                damageGrowth: { level: 1, cost: 440, mult: 2.0, effect: 0.1, maxLevel: 5 },
                crit: { level: 0, cost: 500, mult: 2.2, effect: 5, maxLevel: 10 }
            },
            ammoType: 'NORMAL'
        },
        FLAME_TOWER: {
            name: 'Огнемёт', baseDamage: 8, baseFireRate: 400, baseSpeed: 350,
            flameCone: true, flameSpread: 5, flameAngle: 15,
            icon: '🔥', unlockWave: 25, gemCost: 100,
            upgrades: {
                damage: { level: 1, cost: 500, mult: 2, effect: 3 },
                fireRate: { level: 1, cost: 480, mult: 1.6, effect: -25 },
                crit: { level: 0, cost: 600, mult: 2.0, effect: 5, maxLevel: 8 }
            },
            ammoType: 'FIRE'
        },
        LASER: {
            name: 'Лазер', baseDamage: 7, baseFireRate: 150, baseSpeed: 1400,
            pierce: true, icon: '🔴', unlockWave: 30, gemCost: 140,
            upgrades: {
                damage: { level: 1, cost: 900, mult: 2, effect: 2 },
                fireRate: { level: 1, cost: 700, mult: 1.8, effect: -8 },
                speed: { level: 1, cost: 800, mult: 1.7, effect: 100 },
                crit: { level: 0, cost: 1050, mult: 2.5, effect: 5, maxLevel: 10 }
            },
            ammoType: 'NORMAL'
        },
        BALLISTA: {
            name: 'Баллиста', baseDamage: 120, baseFireRate: 2500, baseSpeed: 800,
            pierce: true, baseBounces: 999,
            icon: '⚔️', unlockWave: 40, gemCost: 200,
            upgrades: {
                damage: { level: 1, cost: 1200, mult: 2.2, effect: 25 },
                fireRate: { level: 1, cost: 1100, mult: 1.8, effect: -200 },
                speed: { level: 1, cost: 1000, mult: 1.7, effect: 100 },
                crit: { level: 0, cost: 1500, mult: 2.5, effect: 5, maxLevel: 10 }
            },
            ammoType: 'NORMAL'
        }
    },

    AMMO_TYPES: {
        NORMAL: { name: 'Обычный', color: 0xffff00, effect: null },
        ELECTRIC: { name: 'Электрический', color: 0x00ffff, chainTargets: 3, chainDamagePercent: 0.3, icon: '⚡' },
        FIRE: { name: 'Огненный', color: 0xff6600, burnDuration: 4000, burnDamagePercent: 0.5, burnTicks: 4, icon: '🔥' },
        ICE: { name: 'Ледяной', color: 0x88ffff, slowPercent: 0.4, slowDuration: 2500, icon: '🧊' },
        MULTI: { name: 'Двойной', color: 0xff00ff, extraProjectiles: 1, spreadAngle: 8, icon: '✦' }
    },

    // ==============================================
    // ВРАГИ (MEGA_BOSS НЕРФНУТ)
    // ==============================================
    ENEMIES: {
        // ═══════════ TRASH TIER (1 shot, 70% волны) ═══════════
        IMP: {
            name: 'Бес', hp: 12, speed: 30, reward: 3, damage: 3,
            size: 24, color: 0xff6688, moveType: 'straight', icon: '😈',
            tier: 'trash'
        },
        GOBLIN: {
            name: 'Гоблин', hp: 20, speed: 25, reward: 4, damage: 4,
            size: 28, color: 0x00ff00, moveType: 'straight', icon: '👹',
            tier: 'trash'
        },
        SKELETON: {
            name: 'Скелет', hp: 22, speed: 28, reward: 5, damage: 5,
            size: 30, color: 0xcccccc, moveType: 'straight', icon: '💀',
            tier: 'trash'
        },
        GOBLIN_ELITE: {
            name: 'Элитный Гоблин', hp: 110, speed: 75, reward: 10, damage: 12,
            size: 55, color: 0x00dd00, moveType: 'straight', icon: '👹',
            isElite: true, projectileCount: 1, tier: 'elite'
        },
        SKELETON_ELITE: {
            name: 'Элитный Скелет', hp: 100, speed: 80, reward: 14, damage: 10,
            size: 44, color: 0xaaaaaa, moveType: 'straight', icon: '💀',
            isElite: true, projectileCount: 2, tier: 'elite'
        },

        // ═══════════ MEDIUM TIER (2-3 shots, 20%) ═══════════
        ZIGZAG: {
            name: 'Уклонист', hp: 55, speed: 24, reward: 8, damage: 9,
            size: 32, color: 0xff00ff, moveType: 'zigzag',
            zigzagAmplitude: 50, zigzagFrequency: 1.5, icon: '🦇',
            tier: 'medium'
        },
        ZIGZAG_ELITE: {
            name: 'Элитный Уклонист', hp: 140, speed: 70, reward: 26, damage: 14,
            size: 50, color: 0xdd00dd, moveType: 'zigzag',
            zigzagAmplitude: 80, zigzagFrequency: 3.0, icon: '🦇',
            isElite: true, projectileCount: 1, tier: 'elite'
        },
        DASHER: {
            name: 'Рывок', hp: 60, speed: 22, reward: 10, damage: 11,
            size: 34, color: 0xffaa00, moveType: 'dash',
            dashSpeed: 200, dashInterval: 2400, icon: '💨',
            tier: 'medium'
        },
        DASHER_ELITE: {
            name: 'Элитный Рывок', hp: 160, speed: 55, reward: 30, damage: 14,
            size: 54, color: 0xff8800, moveType: 'dash',
            dashSpeed: 300, dashInterval: 1800, icon: '💨',
            isElite: true, projectileCount: 2, tier: 'elite'
        },
        SHOOTER: {
            name: 'Стрелок', hp: 70, speed: 20, reward: 11, damage: 7,
            size: 36, color: 0xff4444, moveType: 'straight',
            canShoot: true, shootDamage: 8, shootRate: 1800, shootRange: 400, icon: '🏹',
            tier: 'medium'
        },
        SHOOTER_ELITE: {
            name: 'Элитный Стрелок', hp: 180, speed: 40, reward: 32, damage: 10,
            size: 56, color: 0xdd2222, moveType: 'straight',
            canShoot: true, shootDamage: 9, shootRate: 1400, shootRange: 500, icon: '🏹',
            isElite: true, projectileCount: 2, tier: 'elite'
        },

        // ═══════════ ELITE TIER (5-8 shots, 8%) ═══════════
        ORC: {
            name: 'Орк', hp: 180, speed: 14, reward: 18, damage: 14,
            size: 46, color: 0x00aa00, moveType: 'straight', icon: '🧌',
            tier: 'elite'
        },
        ORC_ELITE: {
            name: 'Элитный Орк', hp: 300, speed: 50, reward: 35, damage: 22,
            size: 68, color: 0x009900, moveType: 'straight', icon: '🧌',
            isElite: true, projectileCount: 2, tier: 'elite'
        },
        HEALER: {
            name: 'Шаман', hp: 120, speed: 14, reward: 15, damage: 5,
            size: 38, color: 0x00ff88, moveType: 'straight',
            canHeal: true, healAmount: 15, healRate: 2500, healRange: 150, icon: '🧿',
            tier: 'elite'
        },
        HEALER_ELITE: {
            name: 'Элитный Шаман', hp: 220, speed: 26, reward: 40, damage: 8,
            size: 58, color: 0x00dd66, moveType: 'straight',
            canHeal: true, healAmount: 25, healRate: 2200, healRange: 180, icon: '🧿',
            isElite: true, projectileCount: 1, tier: 'elite'
        },
        GOLEM: {
            name: 'Голем', hp: 260, speed: 16, reward: 22, damage: 30,
            size: 70, color: 0x888866, moveType: 'straight', icon: '🪨',
            immuneToSlow: true, immuneToFreeze: true,
            tier: 'elite'
        },
        GOLEM_ELITE: {
            name: 'Элитный Голем', hp: 420, speed: 20, reward: 50, damage: 38,
            size: 85, color: 0x666644, moveType: 'straight', icon: '🪨',
            isElite: true, projectileCount: 1, immuneToSlow: true, immuneToFreeze: true,
            tier: 'elite'
        },
        NECROMANCER: {
            name: 'Некромант', hp: 150, speed: 18, reward: 26, damage: 5,
            size: 50, color: 0x6600aa, moveType: 'straight', icon: '🧙',
            canResurrect: true, resurrectRate: 5000, resurrectRange: 200, resurrectCount: 1,
            tier: 'elite'
        },
        NECROMANCER_ELITE: {
            name: 'Элитный Некромант', hp: 260, speed: 20, reward: 40, damage: 8,
            size: 58, color: 0x5500aa, moveType: 'straight', icon: '🧙',
            isElite: true, projectileCount: 1,
            canResurrect: true, resurrectRate: 4000, resurrectRange: 220, resurrectCount: 1,
            tier: 'elite'
        },
        ASSASSIN: {
            name: 'Ассасин', hp: 90, speed: 38, reward: 16, damage: 18,
            size: 42, color: 0x333366, moveType: 'assassin', icon: '🗡️',
            stealthAtPercent: 0.6, revealAtPercent: 0.2, burstSpeedMult: 3,
            tier: 'elite'
        },
        ASSASSIN_ELITE: {
            name: 'Элитный Ассасин', hp: 200, speed: 56, reward: 36, damage: 22,
            size: 52, color: 0x222255, moveType: 'assassin', icon: '🗡️',
            isElite: true, projectileCount: 1,
            stealthAtPercent: 0.65, revealAtPercent: 0.2, burstSpeedMult: 3.5,
            tier: 'elite'
        },
        DRAGON_RIDER: {
            name: 'Наездник', hp: 200, speed: 30, reward: 28, damage: 10,
            size: 60, color: 0xcc4400, moveType: 'boss_fly', icon: '🐉',
            canShoot: true, shootDamage: 10, shootRate: 2500, shootRange: 600,
            flyZoneMinX: 300, flyZoneMaxX: 900,
            flyZoneMinY: 80, flyZoneMaxY: 420,
            flyChangeInterval: 1200,
            tier: 'elite'
        },

        // ═══════════ HEAVY TIER (10-15 shots, 2% / spike) ═══════════
        TROLL: {
            name: 'Тролль', hp: 450, speed: 12, reward: 30, damage: 28,
            size: 62, color: 0x006600, moveType: 'straight', icon: '👺',
            splitsInto: 'TROLL_MEDIUM', splitCount: 2,
            tier: 'heavy'
        },
        TROLL_MEDIUM: {
            name: 'Тролль-обломок', hp: 120, speed: 22, reward: 6, damage: 14,
            size: 52, color: 0x007700, moveType: 'straight', icon: '👺',
            splitsInto: 'TROLL_SMALL', splitCount: 2,
            tier: 'medium'
        },
        TROLL_SMALL: {
            name: 'Тролль-осколок', hp: 45, speed: 30, reward: 2, damage: 7,
            size: 36, color: 0x008800, moveType: 'straight', icon: '👺',
            tier: 'trash'
        },
        TROLL_ELITE: {
            name: 'Элитный Тролль', hp: 620, speed: 28, reward: 55, damage: 38,
            size: 90, color: 0x005500, moveType: 'straight', icon: '👺',
            isElite: true, projectileCount: 2, splitsInto: 'TROLL_MEDIUM', splitCount: 2,
            tier: 'heavy'
        },
        BRUTE: {
            name: 'Бугай', hp: 600, speed: 10, reward: 35, damage: 30,
            size: 70, color: 0x775533, moveType: 'straight', icon: '🪓',
            tier: 'heavy'
        },
        BOSS: {
            name: 'Дракон', hp: 800, speed: 28, reward: 200, damage: 12,
            size: 120, color: 0xff0000, moveType: 'boss_fly',
            isBoss: true, tier: 'boss', canShoot: true, shootDamage: 10, shootRate: 3000,
            flyZoneMinX: 200, flyZoneMaxX: 920,
            flyZoneMinY: 70, flyZoneMaxY: 430,
            flyChangeInterval: 1000,
            summons: true, summonType: 'GOBLIN', summonInterval: 7000, summonCount: 2,
            icon: '🐉'
        },
        MEGA_BOSS: {
            name: 'Древний Дракон',
            hp: 2500, speed: 35, reward: 500, damage: 22,
            size: 160, color: 0x660000, moveType: 'boss_fly',
            isBoss: true, tier: 'boss', canShoot: true,
            shootDamage: 14, shootRate: 2500,
            flyZoneMinX: 150, flyZoneMaxX: 930,
            flyZoneMinY: 60, flyZoneMaxY: 440,
            flyChangeInterval: 800,
            summons: true, summonType: 'ORC_ELITE', summonInterval: 8000, summonCount: 1,
            summonPool: ['GOBLIN_ELITE', 'ORC_ELITE', 'ZIGZAG_ELITE', 'SHOOTER_ELITE'],
            icon: '🐲'
        },
        MEGA_GOLEM: {
            name: 'Мега Голем',
            hp: 3000, speed: 15, reward: 600, damage: 40,
            size: 140, color: 0x554422, moveType: 'straight',
            isBoss: true, tier: 'boss', immuneToSlow: true, immuneToFreeze: true,
            groundPound: true, groundPoundDamage: 25, groundPoundInterval: 5000, groundPoundRadius: 180,
            icon: '🏔️'
        }
    },

    WAVE_CONFIG: {
        // Количество врагов
        baseEnemyCount: 10,
        enemyGrowthRate: 1.14,          // экспоненциальный рост: N(w) = base * rate^w
        maxEnemiesPerWave: 120,         // потолок, чтобы не убить перф
        enemiesPerWave: 4,              // legacy (используется редко)

        // Спавн
        spawnDelayBase: 1500,
        spawnDelayMin: 150,             // раньше 400 — теперь враги прут плотнее
        spawnDelayDecay: 0.93,          // экспо-уменьшение задержки
        spawnDelayReduction: 30,        // legacy

        // Сложность (замедленный рост HP — игрок чувствует, как становится сильнее)
        hpMultiplier: 0.08,
        damageMultiplier: 0.035,
        speedMultiplier: 0.009,

        // Боссы
        bossHpMultiplier: 1.5, bossDamageMultiplier: 1.05,

        // Элиты (раньше, чаще)
        eliteStartWave: 8,              // было 12
        eliteChanceBase: 0.08, eliteChancePerWave: 0.006,

        // ═══════════ СПАЙКИ (моменты паники каждые 5 волн) ═══════════
        spikeWaveInterval: 5,
        spikeHeavyCount: 2,             // доп. HEAVY врагов на spike-волне
        spikeHpMult: 1.35,              // +35% HP на всей волне

        // ═══════════ TIER PYRAMID (состав обычной волны) ═══════════
        tierRatios: {
            trash:  0.70,               // 70% мусорные — умирают в 1 выстрел
            medium: 0.20,
            elite:  0.08,
            heavy:  0.02,
        },
    },

    // ==============================================
    // МАНА (вместо кристаллов для магии)
    // ==============================================
    MANA: {
        max: 100,
        regenPerSec: 2,
    },

    MAGIC: {
        WIND:      { name: 'Ветер',        pushDistance: 80, targets: 6,  manaCost: 30, cooldown: 10000,  color: 0x88ccff, icon: '💨', hotkey: 'Q', gemCost: 0 },
        FREEZE:    { name: 'Заморозка',    duration: 3500,               manaCost: 45, cooldown: 30000,  color: 0x00ffff, icon: '❄️', hotkey: 'W', gemCost: 4 },
        LIGHTNING: { name: 'Молния',       damage: 120, targets: 6,       manaCost: 75, cooldown: 60000, color: 0xffff00, icon: '⚡', hotkey: 'E', gemCost: 8 },
        HEAL:      { name: 'Исцеление',    healAmount: 50,                manaCost: 75, cooldown: 30000, color: 0x00ff00, icon: '💚', hotkey: 'R', gemCost: 5 },
        METEOR:    { name: 'Метеорит',     damage: 80, meteorCount: 5, radius: 80, manaCost: 60, cooldown: 60000, color: 0xff4400, icon: '☄️', hotkey: 'T', gemCost: 8 },
        SHIELD:    { name: 'Щит замка',    duration: 5000, reduction: 0.6, manaCost: 60, cooldown: 20000, color: 0x4488ff, icon: '🛡️', hotkey: 'Y', gemCost: 6 },
        LAVA:      { name: 'Лавовая зона', damage: 15, duration: 5000, radius: 70, manaCost: 50, cooldown: 30000, color: 0xff6600, icon: '🌋', hotkey: 'U', gemCost: 10 },
        TORNADO:   { name: 'Торнадо',      damage: 20, pullForce: 80, duration: 3000, targets: 8, manaCost: 70, cooldown: 30000, color: 0xccaaff, icon: '🌪️', hotkey: 'I', gemCost: 7 },
    },

    // ==============================================
    // РОГАЛИК — ОПЫТ И ПЕРКИ
    // ==============================================
    XP_CONFIG: {
        xpToFirstLevel: 60,
        xpPerLevelIncrease: 35,
        perksPerPick: 3,
    },

    // ==============================================
    // XP ORBS (магнитный дроп опыта)
    // ==============================================
    XP_ORBS: {
        enabled: true,
        magnetRadius: 70,       // на таком расстоянии орб начинает лететь к замку
        pickupRadius: 28,       // на таком — забирается
        baseSpeed: 40,          // начальная скорость дрейфа (px/s)
        maxSpeed: 480,          // максимум при магните
        accel: 1400,            // ускорение к цели
        lifetime: 12000,        // макс. время жизни (до авто-сбора)
        values: {               // XP в зависимости от тира врага
            trash: 1, medium: 3, elite: 10, heavy: 15, boss: 50
        },
        colors: {
            trash:  0x44ddff,
            medium: 0x44ff88,
            elite:  0xaa66ff,
            heavy:  0xffaa44,
            boss:   0xff4466,
        }
    },

    // Rarity weights: COMMON=10, RARE=5, EPIC=2, LEGENDARY=1
    ROGUE_PERKS: [
        { id: 'ALL_DAMAGE',     rarity: 'COMMON',    name: 'Острые лезвия',      icon: '⚔️', desc: '+5% урон всех оружий',        type: 'allDamage',        value: 0.05 },
        { id: 'FIRE_RATE',      rarity: 'COMMON',    name: 'Быстрые руки',        icon: '💨', desc: '+5% скорострельность всех',   type: 'allFireRate',       value: 0.05 },
        { id: 'CRIT_ALL',       rarity: 'COMMON',    name: 'Меткий взгляд',       icon: '🎯', desc: '+2% шанс крита',               type: 'critAll',           value: 2 },
        { id: 'MANA_MAX',       rarity: 'COMMON',    name: 'Резервуар маны',       icon: '💧', desc: '+10 макс. мана',               type: 'manaMax',           value: 10 },
        { id: 'MANA_REGEN',     rarity: 'COMMON',    name: 'Медитация',            icon: '🔮', desc: '+1 рег. маны/сек',             type: 'manaRegen',         value: 1 },
        { id: 'MAGIC_POWER',    rarity: 'RARE',      name: 'Аркан Силы',           icon: '✨', desc: '+10% урон магии',              type: 'magicDamage',       value: 0.10 },
        { id: 'MAGIC_CD',       rarity: 'RARE',      name: 'Быстрые заклинания',  icon: '⏱️', desc: '-5% кулдаун магии',           type: 'magicCooldown',     value: 0.5 },
        { id: 'CASTLE_HP',      rarity: 'COMMON',    name: 'Укрепление стен',      icon: '🏰', desc: '+20 HP замка',                type: 'castleHp',          value: 20 },
        { id: 'CASTLE_SHARD',   rarity: 'RARE',      name: 'Осколок Замка',        icon: '🏰', desc: '+10 HP замка сразу',          type: 'castleHpNow',       value: 10 },
        { id: 'CASTLE_ARMOR',   rarity: 'EPIC',      name: 'Гранитная броня',      icon: '🛡️', desc: '-2% урон по замку',          type: 'castleArmor',       value: 0.2 },
        { id: 'PIERCE_SHOT',    rarity: 'RARE',      name: 'Пробойный выстрел',    icon: '🔵', desc: '+1 пробивание всех снарядов',   type: 'pierceAll',         value: 1 },
        { id: 'LONG_RANGE',     rarity: 'COMMON',    name: 'Дальнобойность',        icon: '↗️', desc: '+40% дальность снарядов',       type: 'projRange',         value: 0.4 },
        { id: 'GOLD_RUSH',      rarity: 'COMMON',    name: 'Золотая лихорадка',    icon: '👑', desc: '+50 золота',                 type: 'gold',              value: 50 },
        { id: 'LIFESTEAL',      rarity: 'EPIC',      name: 'Кровопийца',           icon: '🧛', desc: '+1% кражи жизней',             type: 'lifesteal',         value: 0.01 },
        { id: 'ELECTRIC_CHAIN', rarity: 'EPIC',      name: 'Проводник',            icon: '⚡', desc: '+1 цель цепной молнии',        type: 'electricChain',     value: 1 },
        { id: 'WIND_PUSH',      rarity: 'COMMON',    name: 'Буря',                icon: '🌪️', desc: 'Ветер отбрасывает на 80 дальше', type: 'windPush',          value: 80 },
        { id: 'FREEZE_EXTEND',  rarity: 'COMMON',    name: 'Вечная Зима',         icon: '🧊', desc: 'Заморозка длится на 2 сек дольше',type: 'freezeExtend',     value: 2000 },
        { id: 'HEAL_POWER',     rarity: 'RARE',      name: 'Великий Лекарь',     icon: '💖', desc: 'Исцеление замка +20 HP',          type: 'healPower',         value: 20 },
        { id: 'HEAVY_HIT',      rarity: 'RARE',      name: 'Тяжёлый удар',         icon: '⚔️', desc: '+5% урон всех оружий',         type: 'allDamage',         value: 0.05 },
        { id: 'MARKSMAN',       rarity: 'RARE',      name: 'Меткий стрелок',       icon: '🎯', desc: '+2% шанс крита',                type: 'critAll',           value: 2 },
        { id: 'FORCEFUL_BLOW',  rarity: 'COMMON',    name: 'Мощный удар',          icon: '💫', desc: '+10 отбрасывание всех снарядов',type: 'knockbackAll',      value: 10 },
        { id: 'SWIFT_STRIKE',   rarity: 'COMMON',    name: 'Молниеносный удар',    icon: '⚡', desc: '+10% скорость снарядов',        type: 'projSpeed',         value: 0.10 },
        // Weapon-specific perks (filtered by loadout)
        { id: 'PLASMA_BOUNCE',  rarity: 'RARE',      name: 'Рикошет',              icon: '🟣', desc: 'Плазма/Баллиста: +2 отскока',   type: 'plasmaExtraBounce', value: 2 },
        { id: 'CANNON_SPLASH',  rarity: 'RARE',      name: 'Большой взрыв',        icon: '💥', desc: 'Пушка: +15% радиус взрыва',     type: 'splashRadius',      value: 0.15 },
        { id: 'BOOMERANG_RANGE',rarity: 'RARE',      name: 'Дальний бумеранг',     icon: '🪃', desc: 'Бумеранг: +100 дальность',      type: 'boomerangRange',    value: 100 },
        { id: 'BALLISTA_DMG',   rarity: 'RARE',      name: 'Сила Баллисты',        icon: '🏹', desc: 'Баллиста: +15% урон',           type: 'ballistaDamage',    value: 0.15 },
        { id: 'CROSSBOW_CRIT',  rarity: 'RARE',      name: 'Снайпер',              icon: '🎯', desc: 'Арбалет: +5% крит',            type: 'crossbowCrit',      value: 5 },
        { id: 'FLAME_SPREAD',   rarity: 'RARE',      name: 'Адское Пламя',         icon: '🔥', desc: 'Огнемёт: +1 снаряда',           type: 'flameSpread',       value: 1 },
        { id: 'CANNON_PUSH',    rarity: 'RARE',      name: 'Разрушитель',          icon: '💥', desc: 'Пушка: +15 отбрасывание',       type: 'cannonPush',        value: 15 },
        { id: 'LASER_SPEED',    rarity: 'RARE',      name: 'Световой Луч',         icon: '🔴', desc: 'Лазер: +5% скорость',          type: 'laserSpeed',        value: 0.5 },
        // Legendary & Epic weapon-specific
        { id: 'CHAIN_SHOT',     rarity: 'LEGENDARY', name: 'Книппель',             icon: '⛓️', desc: 'Пушка: два ядра на цепи вместо одного', type: 'chainShot', value: 1 },
        { id: 'BOOMERANG_TRIPLE',rarity:'EPIC',       name: 'Тройной бросок',       icon: '🪃', desc: 'Бумеранг: 3 снаряда за один бросок', type: 'boomerangTriple', value: 2 },
        { id: 'CROSSBOW_BARRAGE',rarity:'EPIC',       name: 'Шквал стрел',          icon: '🏹', desc: 'Арбалет: +3 стрелы веером за выстрел', type: 'crossbowBarrage', value: 3 },
        // Universal projectile multipliers
        { id: 'MULTISHOT',      rarity: 'RARE',      name: 'Мультивыстрел',        icon: '✦',  desc: '+3 доп. снаряда за выстрел',    type: 'ammoMulti',         value: 3 },
        { id: 'BARRAGE',        rarity: 'EPIC',      name: 'Шквальный огонь',      icon: '🌟', desc: '+6 доп. снарядов за выстрел',   type: 'ammoMulti',         value: 6 },
        { id: 'MANA_ON_KILL',   rarity: 'COMMON',    name: 'Пожиратель Душ',      icon: '👻', desc: '+3 маны за каждого убитого врага',type: 'manaOnKill',       value: 3 },
        { id: 'GOLD_INTEREST',  rarity: 'EPIC',      name: 'Ростовщик',           icon: '🏦', desc: '+1% от накопленного золота сразу',type: 'goldInterest',     value: 0.01 },
        { id: 'ENEMY_SLOW_ALL', rarity: 'LEGENDARY', name: 'Тяжёлые Путы',       icon: '⛓️', desc: 'Все враги изначально замедлены на 5%', type: 'enemySlowAll', value: 0.05 },
        // Снаряды-перки (стакаются) — высокий вес для частого появления
        { id: 'AMMO_ELECTRIC', rarity: 'COMMON',    name: 'Электроснаряд',     icon: '⚡', desc: '+1 цель цепи, +10% урон цепи',           type: 'ammoElectric', value: 1 },
        { id: 'AMMO_FIRE',     rarity: 'COMMON',    name: 'Огненный снаряд',   icon: '🔥', desc: '+1 тик горения, +10% урон огня',         type: 'ammoFire',     value: 1 },
        { id: 'AMMO_ICE',      rarity: 'COMMON',    name: 'Ледяной снаряд',    icon: '🧊', desc: '+10% замедление, +0.5с длительн.',       type: 'ammoIce',      value: 1 },
        { id: 'AMMO_MULTI',    rarity: 'COMMON',    name: 'Сдвоенный выстрел', icon: '✦',  desc: '+1 доп. снаряд за выстрел',              type: 'ammoMulti',    value: 1 },
        // =====================
        // ЛЕЙТ-ГЕЙМ ПЕРКИ (требуют rogueLevel)
        // =====================
        { id: 'BOUNTY_HUNTER',  rarity: 'EPIC',      name: 'Охотник за головами', icon: '💰', desc: 'Каждый убитый враг даёт +2 золота сверху',             type: 'bountyKill',     value: 2,    minLevel: 8 },
        { id: 'ORBIT_SHARDS',   rarity: 'EPIC',      name: 'Орбитальные осколки', icon: '🔮', desc: '3 снаряда вращаются вокруг замка и бьют врагов',        type: 'orbitShards',    value: 3,    minLevel: 5 },
        { id: 'CHAOS_BOLT',     rarity: 'RARE',      name: 'Хаотичный Залп',      icon: '🌀', desc: 'Каждые 2 сек случайный снаряд летит в случайного врага', type: 'chaosBolt',      value: 1,    minLevel: 8 },
        { id: 'DEATH_NOVA',      rarity: 'LEGENDARY', name: 'Взрыв Агонии',      icon: '💀', desc: 'Смерть врага наносит 25% его макс. HP соседям (р.90)', type: 'deathNova',      value: 0.25, minLevel: 12 },
        { id: 'CURSED_ROUNDS',   rarity: 'LEGENDARY', name: 'Проклятые Пули',    icon: '☠️', desc: '+4% тек. HP врага как доп. урон каждым снарядом',      type: 'cursedRounds',   value: 0.04, minLevel: 15 },
        { id: 'BERSERKER',       rarity: 'EPIC',      name: 'Берсерк',           icon: '🪓', desc: 'Каждый убитый враг: +0.5% скорострельности до конца волны', type: 'berserker', value: 0.005, minLevel: 12 },
        { id: 'ADRENALINE',      rarity: 'LEGENDARY', name: 'Адреналин',         icon: '❤️‍🔥', desc: 'При HP замка <30%: скорострельность x2',               type: 'adrenaline',     value: 1,    minLevel: 20 },
        { id: 'VOID_PIERCE',     rarity: 'LEGENDARY', name: 'Разрыв Пустоты',    icon: '🌀', desc: 'Все снаряды пробивают бесконечно врагов',               type: 'voidPierce',     value: 1,    minLevel: 25 },
        { id: 'EXPLOSIVE_DEATH', rarity: 'EPIC',      name: 'Цепная Гибель',     icon: '💥', desc: 'Убийство: 40% урона снаряда в радиусе 70 к соседям',   type: 'explosiveDeath', value: 0.4,  minLevel: 10 },
        { id: 'TOXIC_AURA',      rarity: 'EPIC',      name: 'Ядовитая Аура',     icon: '☣️', desc: 'Все враги получают 2 ур./сек пока на экране',           type: 'toxicAura',      value: 2,    minLevel: 15 },
        { id: 'SOULBOUND',       rarity: 'LEGENDARY', name: 'Оковы Душ',         icon: '⛓️', desc: 'Первые 3 смерти замка в этом забеге: поглощены (1 HP)', type: 'soulbound',      value: 3,    minLevel: 30 },
    ],

    // ==============================================
    // СНАРЯДЫ-ПЕРКИ (стакаются, применяются ко всем оружиям)
    // ==============================================
    AMMO_PERKS: {
        ELECTRIC: { chainTargetsPerStack: 1, chainDamagePerStack: 0.10 },
        FIRE:     { burnTicksPerStack: 1, burnDamagePerStack: 0.10 },
        ICE:      { slowPercentPerStack: 0.10, slowDurationPerStack: 500 },
        MULTI:    { extraProjectilesPerStack: 1 }
    },

    // ==============================================
    // ЭВОЛЮЦИИ — синергии оружия + перков + артефактов
    // Триггерятся автоматически после набора условий.
    // `requires`: массив условий, проверяется функцией в _checkEvolutions.
    //   { weapon: 'X' }       — активное оружие == X
    //   { stat: 'Y', min: N } — стат/счётчик >= N (см. _getEvoStat)
    //   { artifact: 'Z' }     — артефакт экипирован (опционально — бонус)
    // ==============================================
    EVOLUTIONS: {
        STORMBRINGER: {
            name: 'STORMBRINGER',
            title: '⚡ STORMBRINGER',
            desc: 'Арбалет разрывает реальность: веер из 7 стрел пробивает всё',
            color: 0xaa66ff,
            bannerColor: '#cc88ff',
            requires: [
                { weapon: 'CROSSBOW' },
                { stat: 'multishot', min: 5 },   // ammoMulti + crossbowBarrage
            ],
            artifactBonus: 'VOID_SHARD',         // если экипирован — ДОП бонус
            apply: {
                damageMult: 2.0,
                extraProjectiles: 3,
                infinitePierce: true,
                projectileColor: 0xaa66ff,
            },
            applyArtifactBonus: {
                extraProjectiles: 2,     // +2 ещё сверху
                critChance: 15,          // +15% крит
            }
        },
        METEOR_RAIN: {
            name: 'METEOR_RAIN',
            title: '☄️ METEOR RAIN',
            desc: 'Каждый выстрел пушки — метеорит с ожогами',
            color: 0xff6600,
            bannerColor: '#ff8844',
            requires: [
                { weapon: 'CANNON' },
                { stat: 'cannonUpgrades', min: 3 }, // splashRadius + cannonPush стаки
                { stat: 'ammoFire', min: 2 },
            ],
            artifactBonus: 'FIRE_AMULET',
            apply: {
                damageMult: 1.8,
                splashRadiusMult: 1.6,
                burnOnHit: true,
                projectileColor: 0xff4400,
            },
            applyArtifactBonus: {
                damageMult: 1.3,          // итого ×2.34
                splashRadiusMult: 1.2,    // итого ×1.92
            }
        },
        TESLA_COIL: {
            name: 'TESLA_COIL',
            title: '⚡ TESLA COIL',
            desc: 'Плазма создаёт молниевую ауру вокруг каждого выстрела',
            color: 0x44ddff,
            bannerColor: '#66ddff',
            requires: [
                { weapon: 'PLASMA' },
                { stat: 'electricChain', min: 3 },
                { stat: 'ammoElectric', min: 2 },
            ],
            artifactBonus: 'THUNDER_ORB',
            apply: {
                damageMult: 1.5,
                extraChainTargets: 4,
                chainDamageMult: 2.0,
                bouncesBonus: 3,
                projectileColor: 0x44ddff,
            },
            applyArtifactBonus: {
                extraChainTargets: 2,
                damageMult: 1.2,
            }
        }
    },

    // ==============================================
    // МАГИ — 4 стихии, каждый со своими способностями
    // unlockCost: 0 = доступен сразу, иначе цена в кристаллах
    // autoAttack: пассивная атака при приближении врага
    // abilities[0-2]: активные способности (Q/W/E для мага 1, A/S/D для мага 2)
    // abilities[3]: ульта (R / F)
    // ==============================================
    MAGES: {
        AEROMANCER: {
            name: 'Аэромант', icon: '🌪️', color: 0x88ccff, portrait: '🌬️',
            desc: 'Мастер воздуха и молний. Отталкивает врагов, вызывает вихри.',
            unlockCost: 0,
            autoAttack: { damage: 8, range: 280, rate: 1400, color: 0xaaddff, pushback: 18 },
            abilities: [
                { key: 'SQUALL',       name: 'Шквал воздуха',  icon: '💨', manaCost: 25, cooldown: 8000,
                  unlockCost: 0,   upgradeCostBase: 200, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Воздушный поток по линии к курсору — урон и отбрасывание' },
                { key: 'VORTEX',       name: 'Вихревой шторм', icon: '🌀', manaCost: 50, cooldown: 20000,
                  unlockCost: 300, upgradeCostBase: 250, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: '3 вихря зигзагом по полю — урон и отбрасывание' },
                { key: 'AERO_HEAL',    name: 'Исцеление',      icon: '💚', manaCost: 60, cooldown: 25000,
                  unlockCost: 500, upgradeCostBase: 350, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Разовое восстановление замка (+50 HP)' },
                { key: 'LIGHTNING_ULT',name: 'Разряды молний', icon: '⚡', manaCost: 90, cooldown: 60000,
                  unlockCost: 900, upgradeCostBase: 600, upgradeCostMult: 2.0, maxUpgrade: 3,
                  isUlt: true, desc: 'Молнии поражают всех врагов на карте' },
            ]
        },
        CRYOMANCER: {
            name: 'Криомант', icon: '❄️', color: 0x00ccff, portrait: '🧊',
            desc: 'Повелитель льда. Замедляет и замораживает.',
            unlockCost: 20,
            autoAttack: { damage: 12, range: 260, rate: 1600, color: 0x88eeff, slowDuration: 800, slowPercent: 0.20 },
            abilities: [
                { key: 'FREEZE_RAY',  name: 'Заморозка',      icon: '❄️',  manaCost: 40, cooldown: 15000,
                  unlockCost: 0,   upgradeCostBase: 200, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Замораживает врагов по линии к курсору' },
                { key: 'RAIN',        name: 'Дождь',           icon: '🌧️', manaCost: 45, cooldown: 20000,
                  unlockCost: 300, upgradeCostBase: 250, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Холодный дождь замедляет всех и наносит урон' },
                { key: 'CRYO_HEAL',   name: 'Исцеление',      icon: '💚', manaCost: 60, cooldown: 25000,
                  unlockCost: 500, upgradeCostBase: 350, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Постепенное лечение замка (10 HP / сек × 5 сек)' },
                { key: 'ICE_STORM',   name: 'Ледяной Шторм',  icon: '🌨️', manaCost: 90, cooldown: 60000,
                  unlockCost: 900, upgradeCostBase: 600, upgradeCostMult: 2.0, maxUpgrade: 3,
                  isUlt: true, desc: 'Ледяные осколки падают по всей карте — замораживают и ранят' },
            ]
        },
        GEOMANCER: {
            name: 'Геомант', icon: '🪨', color: 0xaa8855, portrait: '⛏️',
            desc: 'Командует землёй. Каменные снаряды, высокий урон.',
            unlockCost: 30,
            autoAttack: { damage: 20, range: 240, rate: 2000, color: 0xcc9944 },
            abilities: [
                { key: 'QUAKE',       name: 'Разлом',          icon: '💥', manaCost: 40, cooldown: 12000,
                  unlockCost: 0,   upgradeCostBase: 200, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Землетрясение по линии к курсору — замедление и урон' },
                { key: 'THORNS',      name: 'Колючая лоза',    icon: '🌿', manaCost: 45, cooldown: 18000,
                  unlockCost: 300, upgradeCostBase: 250, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Лоза в области курсора — замедляет и наносит DoT урон' },
                { key: 'GEO_SHIELD',  name: 'Защитный купол',  icon: '🛡️', manaCost: 60, cooldown: 20000,
                  unlockCost: 500, upgradeCostBase: 350, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Замок получает -60% урона на 5 секунд' },
                { key: 'GOLEM_SUMMON',name: 'Каменный Голем',  icon: '🗿', manaCost: 90, cooldown: 70000,
                  unlockCost: 900, upgradeCostBase: 600, upgradeCostMult: 2.0, maxUpgrade: 3,
                  isUlt: true, desc: '2 голема на поле атакуют ближайших врагов 15 секунд' },
            ]
        },
        PYROMANCER: {
            name: 'Пиромант', icon: '🔥', color: 0xff6600, portrait: '🔥',
            desc: 'Повелитель огня. Поджигает, выжигает поле боя.',
            unlockCost: 40,
            autoAttack: { damage: 10, range: 270, rate: 1300, color: 0xff8800, burnTicks: 2, burnDamagePercent: 0.30 },
            abilities: [
                { key: 'FIRE_RAIN',    name: 'Огненный дождь', icon: '☄️', manaCost: 50, cooldown: 20000,
                  unlockCost: 0,   upgradeCostBase: 200, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Метеоры падают по всей области — большой урон' },
                { key: 'LAVACAST',     name: 'Лавакаст',       icon: '🌋', manaCost: 40, cooldown: 18000,
                  unlockCost: 300, upgradeCostBase: 250, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Лавовая зона у курсора — замедляет и поджигает' },
                { key: 'LAVA_ARMOR',   name: 'Лавовая броня',  icon: '🛡️', manaCost: 70, cooldown: 30000,
                  unlockCost: 500, upgradeCostBase: 350, upgradeCostMult: 1.8, maxUpgrade: 3,
                  desc: 'Щит -60% урона + лечение 8 HP/сек пока активен' },
                { key: 'DRAGON_BREATH',name: 'Дыхание Дракона',icon: '🐉', manaCost: 90, cooldown: 70000,
                  unlockCost: 900, upgradeCostBase: 600, upgradeCostMult: 2.0, maxUpgrade: 3,
                  isUlt: true, desc: 'Огненная волна сметает и поджигает всех врагов на карте' },
            ]
        },
    },

    // ==============================================
    // ЭКИПИРОВКА ПЕРЕД ЗАБЕГОМ
    // ==============================================
    LOADOUT: { defaultWeaponSlots: 1, defaultMageSlots: 2, maxMageSlots: 4 },

    // ==============================================
    // УРОВНИ — бесконечные волны в стиле рогалика
    // enemyUnlocks — враги появляются начиная с указанной волны
    // enemyWeights — вес каждого типа врага при случайном выборе
    // bossInterval — босс каждые N волн
    // megaBossInterval — мега-босс каждые N волн
    // ==============================================
    LEVELS: {
        1: {
            name: 'Дикий Лес', icon: '🌲', endless: true,
            desc: 'Гоблины, орки, первые монстры',
            enemyUnlocks: {
                1:  ['IMP', 'GOBLIN'],          // trash: толпа с первой волны
                3:  ['ZIGZAG'],                  // medium: подлётный манёвр
                5:  ['SHOOTER', 'DASHER'],       // medium: больше разнообразия
                7:  ['ORC'],                     // elite: первая жирная цель
                10: ['TROLL'],                   // heavy: мини-босс на boss-волне
                14: ['HEALER'],                  // elite: поддержка
                18: ['BRUTE'],                   // heavy: поздний тяж
            },
            enemyWeights: { IMP:12, GOBLIN:10, ZIGZAG:6, SHOOTER:5, DASHER:5, ORC:6, TROLL:4, HEALER:3, BRUTE:3 },
            bossPool: ['BOSS'],
            megaBossPool: ['MEGA_BOSS'],
            bossInterval: 10, megaBossInterval: 30,
        },
        2: {
            name: 'Подземелья Смерти', icon: '💀', endless: true,
            desc: 'Нежить, големы и тени',
            enemyUnlocks: {
                1:  ['SKELETON', 'IMP'],         // trash
                3:  ['ZIGZAG', 'DASHER'],        // medium
                6:  ['GOLEM'],                   // elite
                9:  ['ASSASSIN'],                // elite
                12: ['HEALER'],                  // elite
                15: ['NECROMANCER'],             // elite
                18: ['DRAGON_RIDER', 'BRUTE'],   // elite + heavy
            },
            enemyWeights: { SKELETON:12, IMP:10, ZIGZAG:7, DASHER:7, GOLEM:5, ASSASSIN:5, HEALER:4, NECROMANCER:4, DRAGON_RIDER:3, BRUTE:3 },
            bossPool: ['BOSS','MEGA_GOLEM'],
            megaBossPool: ['MEGA_BOSS','MEGA_GOLEM'],
            bossInterval: 8, megaBossInterval: 25,
        },
        3: {
            name: 'Врата Хаоса', icon: '🌋', endless: true,
            desc: 'Все враги. Хаос. Удачи.',
            enemyUnlocks: {
                1:  ['IMP', 'GOBLIN', 'SKELETON'],
                3:  ['ZIGZAG', 'DASHER'],
                5:  ['SHOOTER', 'ASSASSIN'],
                7:  ['ORC', 'GOLEM'],
                10: ['TROLL', 'BRUTE'],
                12: ['HEALER', 'NECROMANCER', 'DRAGON_RIDER'],
            },
            enemyWeights: { IMP:8, GOBLIN:8, SKELETON:8, ZIGZAG:6, DASHER:6, SHOOTER:5, ASSASSIN:5, ORC:5, GOLEM:5, TROLL:4, BRUTE:4, HEALER:4, NECROMANCER:4, DRAGON_RIDER:3 },
            bossPool: ['BOSS','MEGA_GOLEM','MEGA_BOSS'],
            megaBossPool: ['MEGA_BOSS','MEGA_GOLEM'],
            bossInterval: 7, megaBossInterval: 20,
        }
    },

    // ==============================================
    // СОБЫТИЯ (редкие, каждые 5 волн — шанс)
    // ==============================================
    EVENTS: {
        METEOR_STORM: {
            name: '☄️ Метеоритный Дождь',
            desc: 'Метеориты падают на врагов!',
            chance: 0.10, type: 'positive',
        },
        GOLDEN_CHEST: {
            name: '🪙 Золотой Сундук',
            desc: '+150 золота',
            chance: 0.10, type: 'positive', gold: 150,
        },
        BERSERK_HORDE: {
            name: '😡 Ярость Орды',
            desc: 'Враги быстрее (+30%) и живучее (+50%), но дают x1.8 золота',
            chance: 0.10, type: 'challenge',
            hpMult: 1.5, speedMult: 1.3, goldMult: 1.8,
        },
        MANA_SURGE: {
            name: '💙 Всплеск Маны',
            desc: 'Мана восстановлена до максимума!',
            chance: 0.10, type: 'positive',
        },
        ANCIENT_SCROLL: {
            name: '📜 Древний Свиток',
            desc: 'Дополнительный выбор перка!',
            chance: 0.08, type: 'positive',
        },
        DOUBLE_GOLD_WAVE: {
            name: '💰 Золотая Волна',
            desc: 'Враги этой волны дают x2 золота',
            chance: 0.12, type: 'positive', goldMult: 2.0,
        },
    },

    // ==============================================
    // ТАЛАНТЫ (перманентные улучшения за гемы)
    // ==============================================
    TALENTS: {
        ATTACK: {
            damage:   { name: '+Урон',       icon: '⚔️', maxLevel: 5, costPerLevel: [150,300,500,800,1200], effectPerLevel: 0.05 },
            fireRate: { name: '+Скорость',   icon: '🏹', maxLevel: 5, costPerLevel: [150,300,500,800,1200], effectPerLevel: 0.05 },
            crit:     { name: '+Крит',       icon: '💥', maxLevel: 5, costPerLevel: [250,500,900,1400,2000], effectPerLevel: 0.02 }
        },
        DEFENSE: {
            maxHp:  { name: '+HP Замка',   icon: '🏰', maxLevel: 5, costPerLevel: [200,400,700,1100,1600], effectPerLevel: 0.1 },
            armor:  { name: 'Броня',       icon: '🛡️', maxLevel: 5, costPerLevel: [350,700,1200,1800,2500], effectPerLevel: 0.05 },
            soulShield: { name: 'Оберег',  icon: '⛓️', maxLevel: 3, costPerLevel: [500,900,1500], effectPerLevel: 1 }
        },
        MAGIC: {
            cooldown:    { name: '-Кулдаун',    icon: '⏱️', maxLevel: 5, costPerLevel: [200,400,700,1100,1600], effectPerLevel: 0.05 },
            magicDamage: { name: '+Маг.урон',   icon: '✨', maxLevel: 5, costPerLevel: [300,600,1000,1500,2200], effectPerLevel: 0.1 },
            duration:    { name: '+Длительн.',  icon: '⌛', maxLevel: 5, costPerLevel: [300,600,1000,1500,2200], effectPerLevel: 0.1 }
        }
    },

    // ==============================================
    // АРТЕФАКТЫ (покупаются за гемы, экипируется 3)
    // ==============================================
    ARTIFACTS: {
        FIRE_AMULET:    { name: 'Огненный Амулет',   icon: '🔥', desc: 'Стартовые огненные патроны',      cost: 5,  effect: { startAmmo: 'FIRE' } },
        SHIELD_GUARD:   { name: 'Щит Стража',         icon: '🛡️', desc: '+20% HP замка',                  cost: 4,  effect: { castleHpMult: 1.2 } },
        SPEED_RING:     { name: 'Кольцо Скорости',    icon: '💍', desc: '+15% скорострельность',          cost: 5,  effect: { fireRateMult: 0.85 } },
        MANA_CRYSTAL:   { name: 'Кристалл Маны',      icon: '💎', desc: '-20% кулдаун магии',             cost: 6,  effect: { magicCdMult: 0.8 } },
        GOLD_CROWN:     { name: 'Золотая Корона',      icon: '👑', desc: '+30% золота',                   cost: 5,  effect: { goldMult: 1.3 } },
        VAMPIRE_FANG:   { name: 'Клык Вампира',        icon: '🧛', desc: '2% кражи жизней',              cost: 7,  effect: { lifesteal: 0.02 } },
        IRON_BULWARK:   { name: 'Железный Бастион',   icon: '⚙️', desc: '-15% урон по замку',            cost: 6,  effect: { damageReductArt: 0.15 } },
        SOUL_GEM:       { name: 'Камень Душ',          icon: '🔮', desc: '+3 маны в сек',                 cost: 5,  effect: { manaRegenArt: 3 } },
        PLAGUE_RUNE:    { name: 'Руна Чумы',           icon: '☣️', desc: 'Все враги стартуют с -10% HP', cost: 8,  effect: { enemyStartHpPct: 0.10 } },
        VOID_SHARD:     { name: 'Осколок Пустоты',     icon: '🌀', desc: '+2 пробивания всех снарядов',  cost: 7,  effect: { bonusPierce: 2 } },
        THUNDER_ORB:    { name: 'Громовой Шар',        icon: '⚡', desc: 'Орбитальные осколки электрические', cost: 9, effect: { orbitElectric: true } },
        ANCIENT_TOME:   { name: 'Фолиант Архимага',   icon: '📖', desc: '+25% урон магии',               cost: 8,  effect: { magicDamageMult: 1.25 } },
        BERSERKER_AXE:  { name: 'Топор Берсерка',      icon: '🪓', desc: '+10% урон за каждые 10 волн',  cost: 7,  effect: { waveScalingDmg: 0.10 } },
        SHADOW_CLOAK:   { name: 'Тень Плаща',          icon: '🗡️', desc: '+8% шанс крита',              cost: 6,  effect: { critBonus: 8 } },
        MAGE_FOCUS:     { name: 'Фокус Мага',           icon: '🔯', desc: '+40 дальность авто-атаки магов', cost: 6,  effect: { mageAutoRange: 40 } },
        FROZEN_HEART:   { name: 'Ледяное Сердце',      icon: '🧊', desc: '+20% длительность заморозки',  cost: 5,  effect: { freezeDurMult: 1.2 } }
    },
    MAX_EQUIPPED_ARTIFACTS: 3
};
