/**
 * VFX v5.0 — Fantasy Pixel Style
 * Минимум частиц, пиксельные эффекты
 *
 * === КАК СДЕЛАТЬ СВОИ VFX ===
 * 
 * 1. СПРАЙТШИТЫ ЭФФЕКТОВ:
 *    Положи PNG-спрайтшиты в папку sprites/vfx/
 *    Например: sprites/vfx/explosion.png (4 кадра 32x32)
 *    
 *    В config.js добавь:
 *    VFX_SPRITES: {
 *        EXPLOSION: { file: 'sprites/vfx/explosion.png', fw: 32, fh: 32, frames: 4, fps: 12 },
 *        HIT:       { file: 'sprites/vfx/hit.png',       fw: 16, fh: 16, frames: 3, fps: 16 },
 *        DEATH:     { file: 'sprites/vfx/death.png',     fw: 32, fh: 32, frames: 6, fps: 10 },
 *        SMOKE:     { file: 'sprites/vfx/smoke.png',     fw: 16, fh: 16, frames: 4, fps: 8 },
 *    }
 *    
 *    Загрузка в GameScene.preload():
 *    if (CONFIG.VFX_SPRITES) {
 *        for (var k in CONFIG.VFX_SPRITES) {
 *            var v = CONFIG.VFX_SPRITES[k];
 *            this.load.spritesheet('vfx_'+k, v.file, {frameWidth:v.fw, frameHeight:v.fh});
 *        }
 *    }
 *    
 *    Создание анимаций в createAnimations():
 *    if (CONFIG.VFX_SPRITES) {
 *        for (var k in CONFIG.VFX_SPRITES) {
 *            var v = CONFIG.VFX_SPRITES[k];
 *            if (this.textures.exists('vfx_'+k)) {
 *                this.anims.create({
 *                    key: 'vfxanim_'+k,
 *                    frames: this.anims.generateFrameNumbers('vfx_'+k, {start:0, end:v.frames-1}),
 *                    frameRate: v.fps,
 *                    repeat: 0  // одно проигрывание, потом удаляется
 *                });
 *            }
 *        }
 *    }
 *    
 *    Использование в VFX:
 *    playVfxSprite(x, y, key, size) — проигрывает анимацию и удаляет
 *
 * 2. СТАТИЧНЫЕ PNG ЭФФЕКТОВ (просто картинка с fade-out):
 *    VFX_IMAGES: {
 *        GOLD_COIN: 'sprites/vfx/coin.png',
 *        CRIT_STAR: 'sprites/vfx/star.png',
 *    }
 *    
 * 3. ИНСТРУМЕНТЫ ДЛЯ СОЗДАНИЯ:
 *    - Aseprite (лучший для pixel art анимаций)
 *    - Piskel (бесплатный, в браузере: piskelapp.com)
 *    - LibreSprite (бесплатный аналог Aseprite)
 *    
 *    Экспортируй как горизонтальный спрайтшит (все кадры в один ряд)
 *    Размеры кадра: 16x16, 32x32 или 64x64 для пиксельного стиля
 */
class VFX {
    constructor(scene) {
        this.scene = scene;
        this.shaking = false;
        this.bossRef = null;
        this.bossHpBg = null;
        this.bossHpBar = null;
        this.bossHpName = null;
    }

    // Проиграть VFX спрайт (если загружен), иначе фолбек
    playVfxSprite(x, y, key, size) {
        var animKey = 'vfxanim_' + key;
        if (this.scene.anims.exists(animKey)) {
            var spr = this.scene.add.sprite(x, y, 'vfx_' + key).setDisplaySize(size, size).setDepth(60);
            spr.play(animKey);
            spr.on('animationcomplete', function() { spr.destroy(); });
            return true;
        }
        return false;
    }

    shake(intensity, duration) {
        if (this.shaking) return;
        this.shaking = true;
        this.scene.cameras.main.shake(duration||120, intensity||0.004);
        var self = this;
        this.scene.time.delayedCall(duration||120, function(){self.shaking = false;});
    }

    flash(color, alpha, duration) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var r = this.scene.add.rectangle(W/2,H/2,W,H,color||0xffffff,alpha||0.2).setDepth(500);
        this.scene.tweens.add({targets:r,alpha:0,duration:duration||150,onComplete:function(){r.destroy();}});
    }

    // ─── СМЕРТЬ ВРАГА (простая) ───
    enemyDeath(x, y, color, size, isBoss) {
        // Попытка кастомного VFX
        if (isBoss && this.playVfxSprite(x, y, 'BOSS_DEATH', size*2)) return;
        if (!isBoss && this.playVfxSprite(x, y, 'DEATH', size*1.5)) return;

        var scene = this.scene;
        var count = isBoss ? 8 : 4;
        // Пиксельные квадратики вместо кругов
        for (var i = 0; i < count; i++) {
            var angle = (Math.PI*2/count)*i;
            var dist = (isBoss?40:20) + Math.random()*20;
            var sz = 2 + Math.floor(Math.random()*3);
            var p = scene.add.rectangle(x,y,sz,sz,color).setDepth(60);
            (function(pt,a,d){scene.tweens.add({targets:pt,x:x+Math.cos(a)*d,y:y+Math.sin(a)*d,alpha:0,duration:300+Math.random()*200,onComplete:function(){pt.destroy();}});})(p,angle,dist);
        }
        if (isBoss) { this.shake(0.012, 300); this.flash(0xff0000, 0.15, 200); this.hitStop(120); }
    }

    hitSpark(x, y, color) {
        if (this.playVfxSprite(x, y, 'HIT', 16)) return;
        // 2 квадратика-искры
        for (var i = 0; i < 2; i++) {
            var a = Math.random()*Math.PI*2;
            var p = this.scene.add.rectangle(x,y,2,2,color||0xffffff).setDepth(55);
            (function(pt,an){pt.scene.tweens.add({targets:pt,x:x+Math.cos(an)*12,y:y+Math.sin(an)*12,alpha:0,duration:150,onComplete:function(){pt.destroy();}});})(p,a);
        }
    }

    explosion(x, y, radius, color) {
        if (this.playVfxSprite(x, y, 'EXPLOSION', radius*2)) { this.shake(0.006, 150); return; }
        var scene = this.scene;
        // Простой круг-волна
        var wave = scene.add.circle(x,y,8,color||0xff6600,0.5).setDepth(58);
        scene.tweens.add({targets:wave,scaleX:radius/8,scaleY:radius/8,alpha:0,duration:300,onComplete:function(){wave.destroy();}});
        // 6 искр
        for (var i = 0; i < 6; i++) {
            var a = (Math.PI*2/6)*i;
            var pt = scene.add.rectangle(x,y,3,3,0xffaa44).setDepth(57);
            (function(p,an){scene.tweens.add({targets:p,x:x+Math.cos(an)*radius*0.7,y:y+Math.sin(an)*radius*0.7,alpha:0,duration:250,onComplete:function(){p.destroy();}});})(pt,a);
        }
        this.shake(0.006, 150);
    }

    // ─── ЮНЫЕ ЧИСЛА УРОНА (juicy damage numbers) ───
    damageNumber(x, y, damage, isCrit, tier) {
        // tier: 'normal' | 'big' | 'crit' | 'boss'
        var scene = this.scene;
        var txt, size, color, stroke;
        if (isCrit) {
            size = 13; color = '#ffdd22'; stroke = '#663300';
            txt = Math.floor(damage) + '!';
        } else if (tier === 'big') {
            size = 11; color = '#ff8844'; stroke = '#331100';
            txt = Math.floor(damage) + '';
        } else {
            size = 8; color = '#ffffff'; stroke = '#1a0e0a';
            txt = Math.floor(damage) + '';
        }
        var ox = (Math.random() - 0.5) * 10;
        var dt = scene.add.text(x + ox, y - 8, txt, {
            fontSize: size + 'px', fontFamily: FONT, color: color,
            stroke: stroke, strokeThickness: isCrit ? 3 : 2,
            fontStyle: isCrit ? 'bold' : 'normal'
        }).setOrigin(0.5).setDepth(68).setScale(isCrit ? 0.3 : 0.6);
        // Pop-in
        scene.tweens.add({
            targets: dt, scale: isCrit ? 1.35 : 1.0, duration: 110,
            ease: 'Back.easeOut'
        });
        // Float up + fade
        scene.tweens.add({
            targets: dt, y: dt.y - (isCrit ? 30 : 22),
            alpha: 0, duration: isCrit ? 700 : 500, delay: 60,
            onComplete: function(){ dt.destroy(); }
        });
    }

    // ─── LAST STAND VIGNETTE (red pulsing edges while HP critical) ───
    showLastStandVignette() {
        if (this._lsVignette) return;
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var scene = this.scene;
        // 4 полосы по краям (верх/низ/лево/право) — красный градиент
        var g = scene.add.graphics().setDepth(499).setScrollFactor(0);
        var thick = 60;
        g.fillStyle(0xaa0000, 0.45);
        g.fillRect(0, 0, W, thick);           // top
        g.fillRect(0, H - thick, W, thick);   // bottom
        g.fillRect(0, 0, thick, H);           // left
        g.fillRect(W - thick, 0, thick, H);   // right
        g.alpha = 0.0;
        this._lsVignette = g;
        // Пульсация
        this._lsPulse = scene.tweens.add({
            targets: g, alpha: { from: 0.35, to: 0.85 },
            duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut'
        });
    }
    hideLastStandVignette() {
        if (!this._lsVignette) return;
        var g = this._lsVignette, t = this._lsPulse;
        if (t) t.stop();
        this.scene.tweens.add({ targets: g, alpha: 0, duration: 300,
            onComplete: function(){ g.destroy(); } });
        this._lsVignette = null; this._lsPulse = null;
    }

    // ─── PHOENIX MOMENT (soulbound lethal absorb) ───
    phoenixMoment(x, y) {
        var scene = this.scene;
        // Белая вспышка + хит-стоп для драмы
        this.flash(0xffffff, 0.9, 420);
        this.shake(0.012, 350);
        this.hitStop(400);
        // Расширяющееся кольцо "воскрешения"
        var ring = scene.add.circle(x, y, 10, 0xffddaa, 0).setDepth(501);
        ring.setStrokeStyle(4, 0xffee66, 1);
        scene.tweens.add({ targets: ring, scale: 14, alpha: 0, duration: 700,
            ease: 'Cubic.easeOut', onComplete: function(){ ring.destroy(); } });
        // Перья феникса — восходящие частицы
        for (var i = 0; i < 14; i++) {
            var a = (Math.PI * 2 / 14) * i + Math.random() * 0.3;
            var d = 30 + Math.random() * 50;
            var p = scene.add.rectangle(x, y, 4, 4, i % 2 ? 0xffee66 : 0xff8844).setDepth(502);
            (function(pt, ang, dist){
                scene.tweens.add({ targets: pt,
                    x: x + Math.cos(ang) * dist,
                    y: y + Math.sin(ang) * dist - 40,
                    alpha: 0, scale: 0.3, duration: 800 + Math.random() * 300,
                    ease: 'Cubic.easeOut',
                    onComplete: function(){ pt.destroy(); }
                });
            })(p, a, d);
        }
        // Баннер
        var W = CONFIG.GAME_WIDTH;
        var banner = scene.add.text(W/2, 120, '🔥 PHOENIX 🔥', {
            fontSize: '22px', fontFamily: FONT, color: '#ffee66',
            stroke: '#661100', strokeThickness: 4, fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(503).setScale(0.3);
        scene.tweens.add({ targets: banner, scale: 1.2, duration: 250, ease: 'Back.easeOut' });
        scene.tweens.add({ targets: banner, alpha: 0, y: 90, delay: 800, duration: 500,
            onComplete: function(){ banner.destroy(); } });
    }

    // ─── HIT STOP (frame freeze для весомости) ───
    hitStop(duration) {
        if (this._hitStopActive) return;
        this._hitStopActive = true;
        var scene = this.scene;
        var prev = scene.time.timeScale || 1;
        scene.time.timeScale = 0.02;
        if (scene.tweens) scene.tweens.timeScale = 0.02;
        if (scene.physics && scene.physics.world) scene.physics.world.timeScale = 50;
        var self = this;
        // Real-time callback — use window.setTimeout so it ignores timeScale
        window.setTimeout(function(){
            scene.time.timeScale = prev;
            if (scene.tweens) scene.tweens.timeScale = 1;
            if (scene.physics && scene.physics.world) scene.physics.world.timeScale = 1;
            self._hitStopActive = false;
        }, duration || 40);
    }

    // ─── XP ORB SPAWN (визуал; логику магнита ведёт GameScene) ───
    xpOrbBirth(x, y, color) {
        var c = color || 0x44ddff;
        var scene = this.scene;
        // Всплеск при рождении
        var flash = scene.add.circle(x, y, 6, 0xffffff, 0.8).setDepth(40);
        scene.tweens.add({targets: flash, scale: 2.5, alpha: 0, duration: 180,
            onComplete: function(){ flash.destroy(); }});
    }

    xpOrbPickup(x, y, color) {
        var c = color || 0x44ddff;
        var scene = this.scene;
        var ring = scene.add.circle(x, y, 4, c, 0.7).setDepth(75);
        scene.tweens.add({targets: ring, scale: 3, alpha: 0, duration: 220,
            onComplete: function(){ ring.destroy(); }});
    }

    goldPopup(x, y, amount) {
        var t = this.scene.add.text(x,y,'+'+amount,{
            fontSize:'8px', fontFamily:FONT, color:'#f0c866',
            stroke:'#3a1e0a', strokeThickness:2
        }).setOrigin(0.5).setDepth(70);
        this.scene.tweens.add({targets:t,y:y-25,alpha:0,duration:800,onComplete:function(){t.destroy();}});
    }

    spawnPoof(x, y, color) {
        var c = this.scene.add.rectangle(x,y,4,4,color||0x8844aa).setDepth(45);
        this.scene.tweens.add({targets:c,scale:4,alpha:0,duration:250,onComplete:function(){c.destroy();}});
    }

    castleImpact(x, y) {
        this.shake(0.008, 150);
        this.flash(0xff0000, 0.12, 120);
        // 4 каменных осколка
        for (var i = 0; i < 4; i++) {
            var p = this.scene.add.rectangle(x+(Math.random()-0.5)*30,y+(Math.random()-0.5)*30,
                2+Math.random()*2,2+Math.random()*2,0x888888).setDepth(55);
            this.scene.tweens.add({targets:p,y:p.y-15-Math.random()*10,alpha:0,duration:400,onComplete:function(){p.destroy();}});
        }
    }

    electricChain(x1, y1, x2, y2) {
        var g = this.scene.add.graphics().setDepth(55);
        g.lineStyle(2, 0x44ddff, 0.8);
        g.beginPath(); g.moveTo(x1,y1);
        var steps = 4;
        for (var i = 1; i < steps; i++) {
            var t = i/steps;
            g.lineTo(x1+(x2-x1)*t+(Math.random()-0.5)*16, y1+(y2-y1)*t+(Math.random()-0.5)*16);
        }
        g.lineTo(x2,y2); g.strokePath();
        this.scene.tweens.add({targets:g,alpha:0,duration:180,onComplete:function(){g.destroy();}});
    }

    fireParticles(x, y) {
        var p = this.scene.add.rectangle(x+(Math.random()-0.5)*6,y,2,2,0xff6600).setDepth(55);
        this.scene.tweens.add({targets:p,y:p.y-10,alpha:0,duration:200,onComplete:function(){p.destroy();}});
    }
    iceParticles(x, y) {
        var p = this.scene.add.rectangle(x+(Math.random()-0.5)*6,y,2,2,0x88ddff).setDepth(55);
        this.scene.tweens.add({targets:p,y:p.y+6,alpha:0,duration:300,onComplete:function(){p.destroy();}});
    }

    createShadow(x, y, size) {
        return this.scene.add.ellipse(x,y+size/2+2,size*0.6,size*0.2,0x000000,0.15).setDepth(3);
    }

    // Атмосфера — очень редко, только пылинки
    ambientParticle() {
        if (Math.random() > 0.015) return;
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT;
        var dust = this.scene.add.rectangle(W+3,60+Math.random()*(H-140),1,1,0xd4a862,0.2).setDepth(1);
        this.scene.tweens.add({targets:dust,x:-3,y:dust.y+(Math.random()-0.5)*30,duration:10000,onComplete:function(){dust.destroy();}});
    }

    // ─── EVOLUTION CINEMATIC (freeze-frame + плашка + лучи) ───
    evolutionCinematic(title, desc, color, bannerColor) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, cx = W/2, cy = H/2, scene = this.scene;
        color = color || 0xaa66ff;
        bannerColor = bannerColor || '#cc88ff';

        // 1. Большая белая вспышка
        this.flash(0xffffff, 0.85, 350);
        this.shake(0.018, 400);
        this.hitStop(500);

        // 2. Затемнение фона
        var overlay = scene.add.rectangle(cx, cy, W, H, 0x000000, 0.55).setDepth(400);
        scene.tweens.add({targets: overlay, alpha: 0, duration: 2400, delay: 800,
            onComplete: function(){ overlay.destroy(); }});

        // 3. Радиальные лучи света из центра
        var rays = [];
        for (var i = 0; i < 12; i++) {
            var ang = (Math.PI * 2 / 12) * i;
            var ray = scene.add.rectangle(cx, cy, 4, 0, color, 0.8).setDepth(401);
            ray.rotation = ang;
            rays.push(ray);
            (function(r, a) {
                scene.tweens.add({
                    targets: r,
                    height: Math.max(W, H) * 1.5,
                    alpha: 0,
                    duration: 900,
                    delay: 150,
                    ease: 'Cubic.easeOut',
                    onUpdate: function() {
                        r.x = cx + Math.cos(a) * r.height/2;
                        r.y = cy + Math.sin(a) * r.height/2;
                    },
                    onComplete: function(){ r.destroy(); }
                });
            })(ray, ang);
        }

        // 4. Центральная вспышка
        var core = scene.add.circle(cx, cy, 8, 0xffffff, 1.0).setDepth(403);
        scene.tweens.add({targets: core, scale: 20, alpha: 0, duration: 700, ease: 'Cubic.easeOut',
            onComplete: function(){ core.destroy(); }});

        // 5. Плашка с названием
        var bar = scene.add.rectangle(cx, cy, W*0.95, 56, 0x0a0505, 0.92)
            .setStrokeStyle(3, color, 1).setDepth(404).setScale(0, 1).setAlpha(0);
        var titleT = scene.add.text(cx, cy - 10, title, {
            fontSize: '22px', fontFamily: FONT, color: bannerColor,
            stroke: '#000000', strokeThickness: 4, fontStyle: 'bold'
        }).setOrigin(0.5).setDepth(405).setAlpha(0);
        var descT = scene.add.text(cx, cy + 16, desc, {
            fontSize: '9px', fontFamily: FONT, color: '#ffddaa',
            stroke: '#1a0e0a', strokeThickness: 2
        }).setOrigin(0.5).setDepth(405).setAlpha(0);
        var evoLabel = scene.add.text(cx, cy - 32, '★ EVOLUTION ★', {
            fontSize: '8px', fontFamily: FONT, color: '#ffff88',
            stroke: '#000000', strokeThickness: 2
        }).setOrigin(0.5).setDepth(405).setAlpha(0);

        scene.tweens.add({targets: bar, scaleX: 1, alpha: 1, duration: 280, delay: 350, ease: 'Back.easeOut'});
        scene.tweens.add({targets: [titleT, descT, evoLabel], alpha: 1, duration: 300, delay: 500});
        scene.tweens.add({targets: [bar, titleT, descT, evoLabel],
            alpha: 0, duration: 500, delay: 2400,
            onComplete: function(){ bar.destroy(); titleT.destroy(); descT.destroy(); evoLabel.destroy(); }});
    }

    // ─── БАННЕР ВОЛНЫ ───
    waveBanner(text, color, isBoss) {
        var W = CONFIG.GAME_WIDTH, H = CONFIG.GAME_HEIGHT, cx = W/2, cy = H/2, scene = this.scene;
        if (isBoss) this.shake(0.005, 300);

        // Тёмная полоса с пиксельной рамкой
        var bar = scene.add.rectangle(cx,cy,W,isBoss?50:40,0x1a0e0a,0.9).setDepth(150);
        var borderT = scene.add.rectangle(cx,cy-(isBoss?25:20),W,2,0x6a4a2a).setDepth(151);
        var borderB = scene.add.rectangle(cx,cy+(isBoss?25:20),W,2,0x6a4a2a).setDepth(151);
        bar.scaleX = 0;
        scene.tweens.add({targets:bar,scaleX:1,duration:150,ease:'Stepped',easeParams:[6]});
        scene.tweens.add({targets:[borderT,borderB],scaleX:1,delay:50,duration:100});

        var ann = scene.add.text(cx,cy,text,{
            fontSize:isBoss?'14px':'11px', fontFamily:FONT, color:color,
            stroke:'#1a0e0a', strokeThickness:3
        }).setOrigin(0.5).setDepth(152).setAlpha(0);
        scene.tweens.add({targets:ann,alpha:1,duration:200,delay:100});
        scene.tweens.add({targets:[bar,borderT,borderB,ann],alpha:0,delay:1800,duration:300,onComplete:function(){bar.destroy();borderT.destroy();borderB.destroy();ann.destroy();}});
    }

    // ─── БОСС HP ───
    createBossHpBar(boss) {
        var W = CONFIG.GAME_WIDTH;
        this.destroyBossHpBar();
        this.bossHpBg = this.scene.add.rectangle(W/2,60,220,10,0x1a0e0a,0.9).setStrokeStyle(2,0x6a4a2a).setDepth(92);
        this.bossHpBar = this.scene.add.rectangle(W/2,60,216,6,0xcc3333).setDepth(93);
        this.bossHpName = this.scene.add.text(W/2,72,boss.config.name||'BOSS',{fontSize:'7px',fontFamily:FONT,color:'#cc6644',stroke:'#1a0e0a',strokeThickness:2}).setOrigin(0.5).setDepth(93);
        this.bossRef = boss;
    }
    updateBossHpBar() {
        if (!this.bossRef || this.bossRef.isDead) { this.destroyBossHpBar(); return; }
        var p = Math.max(0, this.bossRef.hp/this.bossRef.maxHp);
        this.bossHpBar.scaleX = p;
        if(p>0.5)this.bossHpBar.setFillStyle(0xcc3333);else if(p>0.25)this.bossHpBar.setFillStyle(0xcc8833);else this.bossHpBar.setFillStyle(0xcccc33);
    }
    destroyBossHpBar() {
        if(this.bossHpBg){this.bossHpBg.destroy();this.bossHpBar.destroy();this.bossHpName.destroy();this.bossHpBg=null;this.bossHpBar=null;this.bossHpName=null;this.bossRef=null;}
    }
}
