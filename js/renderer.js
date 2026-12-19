(function (global) {
    'use strict';

    const FONT_STACK = "'Noto Sans Sinhala', 'Nirmala UI', 'Iskoola Pota', system-ui, -apple-system, sans-serif";
    const OUTLINE = '#2d1924';

    // === Tunable Girl Hair Sway Constants ===
    const GIRL_HAIR_SWAY_AMP = 5.5;
    const GIRL_HAIR_SWAY_SPEED = 4.2;

    // === Tunable Ambient Background Wildlife / Life Constants ===
    const AMBIENT_MIN_GAP_SECONDS = 6;
    const AMBIENT_MAX_GAP_SECONDS = 18;
    const AMBIENT_MAX_ACTIVE = 2;
    const AMBIENT_RARE_CHANCE = 0.12;

    const AMBIENT_POOLS = {
        home: {
            regular: ['parrots', 'butterflies', 'crow', 'cat', 'puppy', 'buntingSway'],
            rare: 'gecko'
        },
        city: {
            regular: ['tuktuk', 'car', 'pigeons', 'airplane', 'windowLights', 'pastelClouds'],
            rare: 'helicopter'
        },
        night: {
            regular: ['fireflies', 'owl', 'bats', 'shootingStar', 'moths', 'cozyWindow'],
            rare: 'comet'
        },
        forest: {
            regular: ['woodlandBirds', 'butterflies', 'fallingLeaves', 'dragonflies', 'parrots', 'squirrel'],
            rare: 'peacock'
        },
        beach: {
            regular: ['dolphins', 'seagulls', 'crab', 'sailboat', 'waveFoam', 'palmSway'],
            rare: 'whale'
        }
    };

    function AmbientShuffleBag(items) {
        this.source = items.slice();
        this.bag = [];
        this.lastItem = null;
    }
    AmbientShuffleBag.prototype.refill = function () {
        this.bag = this.source.slice();
        for (let i = this.bag.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = this.bag[i];
            this.bag[i] = this.bag[j];
            this.bag[j] = tmp;
        }
        // Avoid immediate back-to-back repeat across reshuffle
        if (this.lastItem !== null && this.bag.length > 1 && this.bag[0] === this.lastItem) {
            const swapIdx = 1 + Math.floor(Math.random() * (this.bag.length - 1));
            const tmp = this.bag[0];
            this.bag[0] = this.bag[swapIdx];
            this.bag[swapIdx] = tmp;
        }
    };
    AmbientShuffleBag.prototype.next = function () {
        if (this.bag.length === 0) this.refill();
        const item = this.bag.shift();
        this.lastItem = item;
        return item;
    };

    const ambientState = {
        theme: 'home',
        bags: {},
        active: [],
        spawnTimer: 3.5
    };

    function getAmbientBag(theme) {
        const key = AMBIENT_POOLS[theme] ? theme : 'home';
        if (!ambientState.bags[key]) {
            ambientState.bags[key] = new AmbientShuffleBag(AMBIENT_POOLS[key].regular);
        }
        return ambientState.bags[key];
    }

    function createAmbientEvent(theme, type) {
        const dir = Math.random() < 0.5 ? 1 : -1;
        const durationMap = {
            parrots: 8.5, butterflies: 10, crow: 7.5, cat: 10.5, puppy: 8.5, buntingSway: 7.0, gecko: 6.5,
            tuktuk: 9.0, car: 8.0, pigeons: 8.0, airplane: 11.5, windowLights: 7.0, pastelClouds: 12.0, helicopter: 9.5,
            fireflies: 9.0, owl: 8.5, bats: 7.5, shootingStar: 2.2, moths: 7.5, cozyWindow: 7.0, comet: 3.6,
            woodlandBirds: 8.0, fallingLeaves: 9.5, dragonflies: 7.5, squirrel: 8.5, peacock: 9.0,
            dolphins: 7.2, seagulls: 9.5, crab: 9.5, sailboat: 13.0, waveFoam: 7.0, palmSway: 7.0, whale: 6.5
        };
        return {
            theme: theme,
            type: type,
            dir: dir,
            age: 0,
            duration: durationMap[type] || 8.0,
            seed: Math.random() * 100,
            laneY: Math.random()
        };
    }

    function updateAmbientLife(dt, theme) {
        const activeTheme = AMBIENT_POOLS[theme] ? theme : 'home';
        if (ambientState.theme !== activeTheme) {
            ambientState.theme = activeTheme;
            ambientState.active = [];
            ambientState.spawnTimer = 2.5 + Math.random() * 3.0;
        }

        for (let i = ambientState.active.length - 1; i >= 0; i--) {
            const ev = ambientState.active[i];
            ev.age += dt;
            if (ev.age >= ev.duration) {
                ambientState.active.splice(i, 1);
            }
        }

        ambientState.spawnTimer -= dt;
        if (ambientState.spawnTimer <= 0) {
            if (ambientState.active.length < AMBIENT_MAX_ACTIVE) {
                const pool = AMBIENT_POOLS[activeTheme];
                const isRare = Math.random() < AMBIENT_RARE_CHANCE;
                const chosenType = isRare ? pool.rare : getAmbientBag(activeTheme).next();
                // Avoid stacking two identical events simultaneously
                const duplicate = ambientState.active.some(function (a) { return a.type === chosenType; });
                if (!duplicate) {
                    ambientState.active.push(createAmbientEvent(activeTheme, chosenType));
                }
            }
            ambientState.spawnTimer = AMBIENT_MIN_GAP_SECONDS + Math.random() * (AMBIENT_MAX_GAP_SECONDS - AMBIENT_MIN_GAP_SECONDS);
        }
    }

    function drawMiniBird(ctx, x, y, size, flap, color) {
        ctx.strokeStyle = color;
        ctx.lineWidth = Math.max(1.6, size * 0.28);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(x - size, y + flap * 3);
        ctx.quadraticCurveTo(x - size * 0.4, y - size * 0.45 + flap, x, y);
        ctx.quadraticCurveTo(x + size * 0.4, y - size * 0.45 + flap, x + size, y + flap * 3);
        ctx.stroke();
    }

    function drawParrot(ctx, x, y, dir, flap, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(dir * scale, scale);
        ctx.fillStyle = '#16a34a';
        ctx.beginPath();
        ctx.ellipse(0, 0, 10, 4.2, 0, 0, Math.PI * 2);
        ctx.fill();
        // Long tail
        ctx.beginPath();
        ctx.moveTo(-9, 1); ctx.lineTo(-22, 4); ctx.lineTo(-10, -2); ctx.closePath();
        ctx.fill();
        // Wing flapping
        ctx.fillStyle = '#22c55e';
        ctx.beginPath();
        ctx.moveTo(-3, 0);
        ctx.lineTo(2, -11 * flap);
        ctx.lineTo(7, -1);
        ctx.closePath();
        ctx.fill();
        // Red beak
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.moveTo(9, -1); ctx.lineTo(14, 1); ctx.lineTo(9, 3); ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawButterfly(ctx, x, y, wing, colorA, colorB) {
        ctx.save();
        ctx.translate(x, y);
        const w = 3 + Math.abs(wing) * 5;
        ctx.fillStyle = colorA;
        ctx.beginPath();
        ctx.ellipse(-w * 0.7, -2, w, 4, -0.35, 0, Math.PI * 2);
        ctx.ellipse(w * 0.7, -2, w, 4, 0.35, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = colorB;
        ctx.beginPath();
        ctx.ellipse(-w * 0.5, 3, w * 0.7, 3, 0.3, 0, Math.PI * 2);
        ctx.ellipse(w * 0.5, 3, w * 0.7, 3, -0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawAmbientEvent(ctx, width, ev, time) {
        const p = Math.max(0, Math.min(1, ev.age / ev.duration));
        const fade = Math.min(1, p * 6, (1 - p) * 6);
        const xDir = ev.dir;
        const travelX = xDir > 0 ? (-60 + (width + 120) * p) : (width + 60 - (width + 120) * p);

        ctx.save();
        ctx.globalAlpha = Math.max(0, Math.min(0.88, fade * 0.78));

        switch (ev.type) {
            // === HOME ===
            case 'parrots': {
                const baseY = 48 + ev.laneY * 52;
                for (let i = 0; i < 3; i++) {
                    const px = travelX - xDir * i * 32;
                    const py = baseY + Math.sin(time * 4 + i * 1.4) * 8 + (i % 2) * 14;
                    const flap = Math.sin(time * 11 + i * 1.1);
                    drawParrot(ctx, px, py, xDir, flap, 0.85 - i * 0.08);
                }
                break;
            }
            case 'butterflies': {
                const colors = ev.theme === 'forest'
                    ? [['#38bdf8', '#0284c7'], ['#fde047', '#f59e0b'], ['#60a5fa', '#2563eb']]
                    : [['#fb7185', '#fde047'], ['#a78bfa', '#f472b6'], ['#34d399', '#fbbf24']];
                for (let i = 0; i < 3; i++) {
                    const bx = 90 + ((ev.seed * 7 + i * 280 + ev.age * (32 + i * 8) * xDir) % (width - 140) + (width - 140)) % (width - 140);
                    const by = 116 + Math.sin(time * 2.4 + i * 2.1 + ev.seed) * 28 + (i - 1) * 16;
                    const wing = Math.sin(time * 12 + i * 1.8);
                    drawButterfly(ctx, bx, by, wing, colors[i][0], colors[i][1]);
                }
                break;
            }
            case 'crow': {
                const cy = p < 0.35 ? 68 + p * 230 : (p < 0.72 ? 148 - Math.abs(Math.sin(time * 9)) * 7 : 148 - (p - 0.72) * 320);
                ctx.save();
                ctx.translate(travelX, cy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#1e293b';
                ctx.beginPath(); ctx.ellipse(0, 0, 10, 5.5, -0.15, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(9, -4, 4.5, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-8, 1); ctx.lineTo(-16, 4); ctx.lineTo(-9, -2); ctx.fill();
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.moveTo(13, -5); ctx.lineTo(18, -3); ctx.lineTo(13, -2); ctx.fill();
                if (p < 0.35 || p > 0.72) {
                    const fl = Math.sin(time * 12) * 7;
                    ctx.strokeStyle = '#1e293b'; ctx.lineWidth = 3;
                    ctx.beginPath(); ctx.moveTo(-2, -2); ctx.lineTo(2, -10 + fl); ctx.stroke();
                }
                ctx.restore();
                break;
            }
            case 'cat': {
                const cy = 204;
                const step = Math.sin(time * 8) * 2.5;
                ctx.save();
                ctx.translate(travelX, cy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.ellipse(0, 0, 13, 6.5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(11, -6, 6, 0, Math.PI * 2); ctx.fill();
                // Ears
                ctx.beginPath(); ctx.moveTo(8, -11); ctx.lineTo(9.5, -16); ctx.lineTo(12, -11); ctx.fill();
                ctx.beginPath(); ctx.moveTo(12, -11); ctx.lineTo(14.5, -16); ctx.lineTo(16, -10); ctx.fill();
                // Tail waving
                ctx.strokeStyle = '#475569'; ctx.lineWidth = 3; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(-12, -1); ctx.quadraticCurveTo(-19, -12, -15 + Math.sin(time * 5) * 4, -18); ctx.stroke();
                // Tiny legs
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(-6, 5); ctx.lineTo(-6 + step, 13);
                ctx.moveTo(6, 5); ctx.lineTo(6 - step, 13);
                ctx.stroke();
                ctx.restore();
                break;
            }
            case 'puppy': {
                const px = ev.laneY < 0.5 ? 110 : width - 125;
                const py = 202;
                const wag = Math.sin(time * 16) * 5;
                const hop = Math.abs(Math.sin(time * 5)) * 2.5;
                ctx.save();
                ctx.translate(px, py - hop);
                ctx.scale(ev.laneY < 0.5 ? 1 : -1, 1);
                ctx.fillStyle = '#a16207';
                ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(11, -7, 6.5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#78350f';
                ctx.beginPath(); ctx.ellipse(7, -6, 3, 5.5, 0.3, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#a16207'; ctx.lineWidth = 3; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(-11, -2); ctx.lineTo(-17, -11 + wag); ctx.stroke();
                ctx.lineWidth = 2.8;
                ctx.beginPath();
                ctx.moveTo(-7, 5); ctx.lineTo(-7, 13);
                ctx.moveTo(6, 5); ctx.lineTo(6, 13);
                ctx.stroke();
                ctx.restore();
                break;
            }
            case 'buntingSway': {
                const cols = ['#ef4444', '#facc15', '#22c55e', '#38bdf8', '#fb923c'];
                const sway = Math.sin(time * 4.5) * 6;
                ctx.strokeStyle = 'rgba(120, 53, 15, 0.45)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(0, 18);
                ctx.quadraticCurveTo(width / 2, 46 + sway * 0.6, width, 18);
                ctx.stroke();
                for (let i = 1; i < 16; i++) {
                    const t = i / 16;
                    const fx = width * t;
                    const fy = (1 - t) * (1 - t) * 18 + 2 * (1 - t) * t * (46 + sway * 0.6) + t * t * 18;
                    ctx.fillStyle = cols[i % cols.length];
                    ctx.beginPath();
                    ctx.moveTo(fx - 7, fy);
                    ctx.lineTo(fx + 7, fy);
                    ctx.lineTo(fx + sway * 0.9, fy + 18);
                    ctx.closePath();
                    ctx.fill();
                }
                break;
            }
            case 'gecko': {
                // Rare: playful Sri Lankan wall gecko darting along upper back wall
                const gx = 160 + (width - 320) * (xDir > 0 ? p : 1 - p);
                const gy = 168 + Math.sin(p * 18) * 3;
                ctx.save();
                ctx.translate(gx, gy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = 'rgba(194, 155, 114, 0.85)';
                ctx.beginPath(); ctx.ellipse(0, 0, 10, 3.6, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(10, -0.5, 3.6, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = 'rgba(194, 155, 114, 0.85)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(-9, 0); ctx.quadraticCurveTo(-18, Math.sin(time * 16) * 5, -24, 1); ctx.stroke();
                ctx.lineWidth = 1.6;
                const leg = Math.sin(time * 22) * 3;
                ctx.beginPath();
                ctx.moveTo(5, -2); ctx.lineTo(7 + leg, -7);
                ctx.moveTo(5, 2); ctx.lineTo(7 - leg, 7);
                ctx.moveTo(-5, -2); ctx.lineTo(-7 - leg, -7);
                ctx.moveTo(-5, 2); ctx.lineTo(-7 + leg, 7);
                ctx.stroke();
                ctx.restore();
                break;
            }

            // === CITY ===
            case 'tuktuk': {
                const ty = 201;
                ctx.save();
                ctx.translate(travelX, ty);
                ctx.scale(xDir, 1);
                // Green/red Sri Lankan three-wheeler silhouette
                ctx.fillStyle = '#15803d';
                roundRectPath(ctx, -18, -12, 34, 18, 6);
                ctx.fill();
                ctx.fillStyle = '#fde047';
                ctx.fillRect(-16, -2, 30, 5);
                // Canopy roof
                ctx.fillStyle = '#b91c1c';
                ctx.beginPath();
                ctx.moveTo(-16, -12); ctx.lineTo(-10, -21); ctx.lineTo(12, -21); ctx.lineTo(16, -12);
                ctx.closePath(); ctx.fill();
                // Windshield
                ctx.fillStyle = '#bae6fd';
                ctx.fillRect(4, -18, 8, 7);
                // Wheels
                ctx.fillStyle = '#1e293b';
                ctx.beginPath(); ctx.arc(-10, 8, 4.8, 0, Math.PI * 2); ctx.arc(10, 8, 4.8, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                break;
            }
            case 'car': {
                const cy = 202;
                ctx.save();
                ctx.translate(travelX, cy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#3b82f6';
                roundRectPath(ctx, -24, -10, 48, 15, 5);
                ctx.fill();
                ctx.fillStyle = '#60a5fa';
                roundRectPath(ctx, -14, -19, 26, 11, 4);
                ctx.fill();
                ctx.fillStyle = '#e0f2fe';
                ctx.fillRect(-10, -16, 18, 6);
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.arc(-13, 6, 4.5, 0, Math.PI * 2); ctx.arc(13, 6, 4.5, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                break;
            }
            case 'pigeons': {
                const baseY = 58 + ev.laneY * 44;
                for (let i = 0; i < 4; i++) {
                    const px = travelX - xDir * i * 22;
                    const py = baseY + Math.sin(time * 5 + i) * 6 + (i % 2) * 11;
                    drawMiniBird(ctx, px, py, 7, Math.sin(time * 13 + i * 1.4), '#475569');
                }
                break;
            }
            case 'airplane': {
                const ay = 34 + ev.laneY * 22;
                ctx.save();
                // Faint white trail
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.52)';
                ctx.lineWidth = 2.2;
                ctx.beginPath();
                ctx.moveTo(travelX - xDir * 110, ay);
                ctx.lineTo(travelX - xDir * 12, ay);
                ctx.stroke();
                ctx.translate(travelX, ay);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#f8fafc';
                ctx.beginPath(); ctx.ellipse(0, 0, 12, 3, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-2, 0); ctx.lineTo(-7, -7); ctx.lineTo(2, 0); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-10, 0); ctx.lineTo(-14, -5); ctx.lineTo(-7, 0); ctx.fill();
                ctx.restore();
                break;
            }
            case 'windowLights': {
                const spots = [[142, 132], [160, 150], [348, 122], [384, 140], [568, 118], [586, 154], [792, 134]];
                for (let i = 0; i < spots.length; i++) {
                    const on = Math.sin(time * 2.1 + i * 1.9 + ev.seed) > 0;
                    ctx.fillStyle = on ? '#fef08a' : '#334155';
                    ctx.fillRect(spots[i][0], spots[i][1], 9, 10);
                }
                break;
            }
            case 'pastelClouds': {
                const cy = 46 + ev.laneY * 32;
                ctx.fillStyle = 'rgba(255, 241, 242, 0.55)';
                ctx.beginPath();
                ctx.arc(travelX, cy, 20, 0, Math.PI * 2);
                ctx.arc(travelX + 26, cy - 8, 26, 0, Math.PI * 2);
                ctx.arc(travelX + 54, cy, 19, 0, Math.PI * 2);
                ctx.fill();
                break;
            }
            case 'helicopter': {
                // Rare city surprise
                const hy = 58 + Math.sin(time * 3.5) * 4;
                ctx.save();
                ctx.translate(travelX, hy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#0f172a';
                ctx.fillRect(-26, -2, 18, 3.5); // tail boom
                ctx.fillStyle = '#ef4444';
                roundRectPath(ctx, -10, -8, 24, 13, 6);
                ctx.fill();
                ctx.fillStyle = '#bae6fd';
                ctx.beginPath(); ctx.arc(7, -2, 5.5, -Math.PI * 0.5, Math.PI * 0.5); ctx.fill();
                // Spinning rotor
                const rw = 16 + Math.sin(time * 42) * 14;
                ctx.strokeStyle = '#334155'; ctx.lineWidth = 2.4;
                ctx.beginPath(); ctx.moveTo(-rw, -13); ctx.lineTo(rw, -13); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -8); ctx.stroke();
                ctx.restore();
                break;
            }

            // === NIGHT ===
            case 'fireflies': {
                for (let i = 0; i < 6; i++) {
                    const fx = 110 + ((i * 155 + ev.seed * 4) % (width - 200)) + Math.sin(time * 1.4 + i) * 20;
                    const fy = 138 + Math.cos(time * 1.8 + i * 1.3) * 24;
                    const glow = 0.4 + Math.sin(time * 5 + i * 2) * 0.35;
                    ctx.fillStyle = 'rgba(253, 224, 71, ' + (glow * 0.32).toFixed(2) + ')';
                    ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
                    ctx.fillStyle = 'rgba(254, 249, 195, ' + glow.toFixed(2) + ')';
                    ctx.beginPath(); ctx.arc(fx, fy, 2.5, 0, Math.PI * 2); ctx.fill();
                }
                break;
            }
            case 'owl': {
                const oy = 62 + Math.sin(time * 2.2) * 10;
                ctx.save();
                ctx.translate(travelX, oy);
                ctx.scale(xDir, 1);
                const fl = Math.sin(time * 5.2) * 6;
                ctx.fillStyle = '#475569';
                ctx.beginPath(); ctx.ellipse(0, 0, 12, 7, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-22, -10 + fl); ctx.lineTo(-6, 4); ctx.fill();
                ctx.beginPath(); ctx.moveTo(4, -2); ctx.lineTo(22, -10 + fl); ctx.lineTo(6, 4); ctx.fill();
                ctx.fillStyle = '#fef08a';
                ctx.beginPath(); ctx.arc(7, -2, 1.6, 0, Math.PI * 2); ctx.fill();
                ctx.restore();
                break;
            }
            case 'bats': {
                const baseY = 52 + ev.laneY * 42;
                for (let i = 0; i < 3; i++) {
                    const bx = travelX - xDir * i * 26;
                    const by = baseY + Math.sin(time * 6 + i * 1.9) * 10 + (i % 2) * 10;
                    drawMiniBird(ctx, bx, by, 9, Math.sin(time * 16 + i * 1.5), '#0f172a');
                }
                break;
            }
            case 'shootingStar': {
                const sx = (xDir > 0 ? 180 : width - 180) + xDir * p * 380;
                const sy = 16 + p * 86;
                ctx.strokeStyle = 'rgba(254, 249, 195, 0.85)';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(sx - xDir * 68, sy - 16);
                ctx.lineTo(sx, sy);
                ctx.stroke();
                ctx.fillStyle = '#fef9c3';
                ctx.beginPath(); ctx.arc(sx, sy, 3.2, 0, Math.PI * 2); ctx.fill();
                break;
            }
            case 'moths': {
                const lampX = ((Math.floor(ev.seed) % 4) * 220) + 120;
                for (let i = 0; i < 4; i++) {
                    const ang = time * 4 + i * 1.6;
                    const mx = lampX + Math.cos(ang) * (12 + (i % 2) * 6);
                    const my = 156 + Math.sin(ang * 1.2) * 9;
                    ctx.fillStyle = 'rgba(254, 240, 138, 0.72)';
                    ctx.beginPath(); ctx.arc(mx, my, 2, 0, Math.PI * 2); ctx.fill();
                }
                break;
            }
            case 'cozyWindow': {
                const wx = 610;
                const wy = 184;
                const warm = 0.55 + Math.sin(time * 4.2) * 0.25;
                ctx.fillStyle = '#1e293b';
                ctx.fillRect(wx - 16, wy - 12, 46, 34);
                ctx.fillStyle = 'rgba(251, 191, 36, ' + warm.toFixed(2) + ')';
                ctx.fillRect(wx - 6, wy - 2, 12, 12);
                ctx.fillRect(wx + 12, wy - 2, 10, 12);
                break;
            }
            case 'comet': {
                // Rare bright long-tailed comet across night sky
                const cx = (xDir > 0 ? 60 : width - 60) + xDir * p * (width - 120);
                const cy = 22 + p * 74;
                ctx.strokeStyle = 'rgba(186, 230, 253, 0.52)';
                ctx.lineWidth = 6;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(cx - xDir * 145, cy - 16);
                ctx.lineTo(cx, cy);
                ctx.stroke();
                ctx.strokeStyle = 'rgba(254, 249, 195, 0.9)';
                ctx.lineWidth = 2.6;
                ctx.beginPath();
                ctx.moveTo(cx - xDir * 95, cy - 10);
                ctx.lineTo(cx, cy);
                ctx.stroke();
                ctx.fillStyle = '#ffffff';
                ctx.beginPath(); ctx.arc(cx, cy, 5, 0, Math.PI * 2); ctx.fill();
                break;
            }

            // === FOREST ===
            case 'woodlandBirds': {
                const baseY = 74 + ev.laneY * 38;
                for (let i = 0; i < 3; i++) {
                    const bx = travelX - xDir * i * 26;
                    const by = baseY + Math.sin(time * 5.2 + i) * 7;
                    drawMiniBird(ctx, bx, by, 7.5, Math.sin(time * 12 + i), '#065f46');
                }
                break;
            }
            case 'fallingLeaves': {
                const cols = ['#84cc16', '#facc15', '#22c55e', '#d97706'];
                for (let i = 0; i < 6; i++) {
                    const lx = ((ev.seed * 11 + i * 165 + ev.age * 28 * xDir) % width + width) % width;
                    const ly = ((ev.age * (26 + (i % 3) * 7) + i * 38) % 210);
                    ctx.save();
                    ctx.translate(lx, ly);
                    ctx.rotate(time * 2.5 + i);
                    ctx.fillStyle = cols[i % cols.length];
                    ctx.beginPath(); ctx.ellipse(0, 0, 5.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.restore();
                }
                break;
            }
            case 'dragonflies': {
                for (let i = 0; i < 2; i++) {
                    const dx = travelX - xDir * i * 58 + Math.sin(time * 7 + i) * 14;
                    const dy = 132 + i * 24 + Math.cos(time * 9 + i) * 6;
                    ctx.strokeStyle = '#0ea5e9';
                    ctx.lineWidth = 2.6;
                    ctx.beginPath(); ctx.moveTo(dx - 8, dy); ctx.lineTo(dx + 8, dy); ctx.stroke();
                    ctx.strokeStyle = 'rgba(224, 242, 254, 0.85)';
                    ctx.lineWidth = 1.6;
                    ctx.beginPath(); ctx.moveTo(dx, dy - 6); ctx.lineTo(dx, dy + 6); ctx.stroke();
                }
                break;
            }
            case 'squirrel': {
                const sx = 120 + (width - 240) * (xDir > 0 ? p : 1 - p);
                const sy = 198 - Math.abs(Math.sin(p * 16)) * 16;
                ctx.save();
                ctx.translate(sx, sy);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#78350f';
                ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(7, -4, 4, 0, Math.PI * 2); ctx.fill();
                // Fluffy tail
                ctx.strokeStyle = '#92400e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
                ctx.beginPath(); ctx.moveTo(-6, 0); ctx.quadraticCurveTo(-15, -10, -9, -15); ctx.stroke();
                ctx.restore();
                break;
            }
            case 'peacock': {
                // Rare majestic peacock opening/fanning its shimmering tail
                const px = 480;
                const py = 204;
                const fan = Math.min(1, Math.sin(p * Math.PI) * 1.6);
                ctx.save();
                ctx.translate(px, py);
                // Tail feathers fan
                const rays = 9;
                for (let i = 0; i < rays; i++) {
                    const ang = -Math.PI + (i / (rays - 1)) * Math.PI;
                    const len = 16 + fan * 30;
                    const fx = Math.cos(ang) * len;
                    const fy = -8 + Math.sin(ang) * len * 0.85;
                    ctx.strokeStyle = '#0d9488';
                    ctx.lineWidth = 4;
                    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(fx, fy); ctx.stroke();
                    if (fan > 0.25) {
                        ctx.fillStyle = '#fde047';
                        ctx.beginPath(); ctx.arc(fx, fy, 4.2, 0, Math.PI * 2); ctx.fill();
                        ctx.fillStyle = '#1d4ed8';
                        ctx.beginPath(); ctx.arc(fx, fy, 2.2, 0, Math.PI * 2); ctx.fill();
                    }
                }
                // Body & crest
                ctx.fillStyle = '#0284c7';
                ctx.beginPath(); ctx.ellipse(0, 0, 9, 12, 0, 0, Math.PI * 2); ctx.fill();
                ctx.beginPath(); ctx.arc(0, -15, 5, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = '#fbbf24';
                ctx.beginPath(); ctx.moveTo(4, -15); ctx.lineTo(9, -14); ctx.lineTo(4, -13); ctx.fill();
                ctx.restore();
                break;
            }

            // === BEACH ===
            case 'dolphins': {
                for (let i = 0; i < 2; i++) {
                    const dp = Math.max(0, Math.min(1, (p - i * 0.16) / 0.72));
                    if (dp <= 0 || dp >= 1) continue;
                    const dx = (xDir > 0 ? 180 : width - 180) + xDir * dp * 380;
                    const arc = Math.sin(dp * Math.PI);
                    const dy = 186 - arc * 42;
                    ctx.save();
                    ctx.translate(dx, dy);
                    ctx.scale(xDir, 1);
                    ctx.rotate((0.5 - dp) * -0.9);
                    ctx.fillStyle = '#0369a1';
                    ctx.beginPath(); ctx.ellipse(0, 0, 16, 6, 0, 0, Math.PI * 2); ctx.fill();
                    ctx.beginPath(); ctx.moveTo(-2, -4); ctx.lineTo(-7, -11); ctx.lineTo(3, -4); ctx.fill();
                    ctx.beginPath(); ctx.moveTo(-14, 0); ctx.lineTo(-22, -6); ctx.lineTo(-22, 6); ctx.closePath(); ctx.fill();
                    ctx.restore();
                    // White splash arc when entering/exiting water
                    if (dp < 0.18 || dp > 0.82) {
                        ctx.strokeStyle = 'rgba(255,255,255,0.85)';
                        ctx.lineWidth = 2.4;
                        ctx.beginPath(); ctx.arc(dx, 186, 12, Math.PI, Math.PI * 2); ctx.stroke();
                    }
                }
                break;
            }
            case 'seagulls': {
                const baseY = 48 + ev.laneY * 36;
                for (let i = 0; i < 3; i++) {
                    const gx = travelX - xDir * i * 38;
                    const gy = baseY + Math.sin(time * 3 + i * 1.4) * 8 + (i % 2) * 14;
                    drawMiniBird(ctx, gx, gy, 10, Math.sin(time * 7 + i), '#f8fafc');
                }
                break;
            }
            case 'crab': {
                const cy = 216;
                const sc = Math.sin(time * 22) * 2;
                ctx.save();
                ctx.translate(travelX, cy);
                ctx.fillStyle = '#ef4444';
                ctx.beginPath(); ctx.ellipse(0, 0, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
                ctx.strokeStyle = '#dc2626'; ctx.lineWidth = 1.8;
                ctx.beginPath();
                ctx.moveTo(-6, -2); ctx.lineTo(-11, -7 + sc * 0.4);
                ctx.moveTo(6, -2); ctx.lineTo(11, -7 - sc * 0.4);
                ctx.moveTo(-6, 3); ctx.lineTo(-10, 6 + sc);
                ctx.moveTo(6, 3); ctx.lineTo(10, 6 - sc);
                ctx.stroke();
                ctx.restore();
                break;
            }
            case 'sailboat': {
                const sy = 152;
                ctx.save();
                ctx.translate(travelX, sy + Math.sin(time * 2.5) * 1.5);
                ctx.scale(xDir, 1);
                ctx.fillStyle = '#7c2d12';
                ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(16, 0); ctx.lineTo(11, 6); ctx.lineTo(-11, 6); ctx.closePath(); ctx.fill();
                ctx.fillStyle = '#fffdf7';
                ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -24); ctx.lineTo(14, -3); ctx.closePath(); ctx.fill();
                ctx.restore();
                break;
            }
            case 'waveFoam': {
                const shift = Math.sin(time * 2.2) * 6;
                ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
                ctx.lineWidth = 3.5;
                ctx.beginPath();
                for (let x = 0; x <= width; x += 24) {
                    const wy = 196 + shift + Math.sin(x * 0.03 + time * 2.4) * 3;
                    if (x === 0) ctx.moveTo(x, wy); else ctx.lineTo(x, wy);
                }
                ctx.stroke();
                break;
            }
            case 'palmSway': {
                const sway = Math.sin(time * 3.8) * 10;
                ctx.strokeStyle = 'rgba(22, 101, 52, 0.55)';
                ctx.lineWidth = 5;
                ctx.lineCap = 'round';
                ctx.beginPath();
                ctx.moveTo(70, 90); ctx.quadraticCurveTo(96 + sway * 0.5, 76, 120 + sway, 98);
                ctx.moveTo(width - 76, 94); ctx.quadraticCurveTo(width - 102 + sway * 0.5, 78, width - 128 + sway, 102);
                ctx.stroke();
                break;
            }
            case 'whale': {
                // Rare giant majestic whale breaching high out of ocean with big splash!
                const wx = width * 0.52;
                const arc = Math.sin(p * Math.PI);
                const wy = 198 - arc * 96;
                ctx.save();
                ctx.translate(wx, wy);
                ctx.rotate((0.5 - p) * -0.95);
                ctx.fillStyle = '#0f172a';
                ctx.beginPath(); ctx.ellipse(0, 0, 48, 20, 0, 0, Math.PI * 2); ctx.fill();
                // Belly grooves
                ctx.fillStyle = '#cbd5e1';
                ctx.beginPath(); ctx.ellipse(6, 9, 34, 8, 0, 0, Math.PI); ctx.fill();
                // Giant tail fluke
                ctx.fillStyle = '#0f172a';
                ctx.beginPath();
                ctx.moveTo(-42, 0); ctx.lineTo(-68, -22); ctx.lineTo(-60, 0); ctx.lineTo(-68, 20); ctx.closePath();
                ctx.fill();
                // Pectoral fin
                ctx.beginPath(); ctx.moveTo(8, 12); ctx.lineTo(-8, 28); ctx.lineTo(18, 16); ctx.fill();
                ctx.restore();
                // Big white water splash
                if (p < 0.25 || p > 0.72) {
                    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
                    for (let i = -3; i <= 3; i++) {
                        const sr = 6 + (3 - Math.abs(i)) * 3;
                        ctx.beginPath();
                        ctx.arc(wx + i * 16, 192 - (3 - Math.abs(i)) * 8 * (1 - arc * 0.3), sr, 0, Math.PI * 2);
                        ctx.fill();
                    }
                }
                break;
            }
        }
        ctx.restore();
    }

    function drawAmbientLife(ctx, width, height, theme, time) {
        for (let i = 0; i < ambientState.active.length; i++) {
            drawAmbientEvent(ctx, width, ambientState.active[i], time);
        }
    }

    function roundRectPath(ctx, x, y, w, h, r) {
        const radius = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.arcTo(x + w, y, x + w, y + h, radius);
        ctx.arcTo(x + w, y + h, x, y + h, radius);
        ctx.arcTo(x, y + h, x, y, radius);
        ctx.arcTo(x, y, x + w, y, radius);
        ctx.closePath();
    }

    function wrapSinhalaText(ctx, text, maxWidth) {
        if (ctx.measureText(text).width <= maxWidth) {
            return [text];
        }
        const words = text.split(' ');
        if (words.length <= 1) {
            return [text];
        }
        const lines = [];
        let current = words[0];
        for (let i = 1; i < words.length; i++) {
            const candidate = current + ' ' + words[i];
            if (ctx.measureText(candidate).width <= maxWidth) {
                current = candidate;
            } else {
                lines.push(current);
                current = words[i];
            }
        }
        lines.push(current);
        return lines.slice(0, 2);
    }

    function drawContactShadow(ctx, x, y, rx, ry, alpha) {
        ctx.save();
        ctx.fillStyle = 'rgba(59, 29, 42, ' + (alpha || 0.24) + ')';
        ctx.beginPath();
        ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawPalmTree(ctx, x, groundY, scale, alpha) {
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(x, groundY);
        ctx.scale(scale, scale);

        ctx.strokeStyle = '#6c4f3d';
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(14, -60, 6, -124);
        ctx.stroke();

        const frondAngles = [-2.6, -2.0, -1.35, -0.7, -0.15, 0.35];
        ctx.strokeStyle = '#2d6a4f';
        ctx.lineWidth = 7;
        for (let i = 0; i < frondAngles.length; i++) {
            const a = frondAngles[i];
            const ex = 6 + Math.cos(a) * 52;
            const ey = -124 + Math.sin(a) * 32;
            ctx.beginPath();
            ctx.moveTo(6, -124);
            ctx.quadraticCurveTo(6 + Math.cos(a) * 28, -138 + Math.sin(a) * 14, ex, ey + 14);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawBunting(ctx, width, scrollOffset) {
        const span = 160;
        const offset = ((scrollOffset * 0.28) % span + span) % span;
        const colors = ['#ffd166', '#ef476f', '#06d6a0', '#ff9f1c', '#118ab2'];

        ctx.save();
        ctx.strokeStyle = '#6b2737';
        ctx.lineWidth = 2.5;
        for (let x = -span; x < width + span; x += span) {
            const sx = x - offset;
            ctx.beginPath();
            ctx.moveTo(sx, 22);
            ctx.quadraticCurveTo(sx + span / 2, 52, sx + span, 22);
            ctx.stroke();

            for (let i = 0; i < 5; i++) {
                const t = (i + 0.5) / 5;
                const fx = sx + span * t;
                const fy = (1 - t) * (1 - t) * 22 + 2 * (1 - t) * t * 52 + t * t * 22;
                ctx.fillStyle = colors[(Math.floor((x / span) * 5) + i + 50) % colors.length];
                ctx.beginPath();
                ctx.moveTo(fx - 10, fy);
                ctx.lineTo(fx + 10, fy + 1);
                ctx.lineTo(fx, fy + 22);
                ctx.closePath();
                ctx.fill();
            }
        }
        ctx.restore();
    }

    // =========================================================
    // OFFSCREEN STATIC BACKGROUND CACHE (Intel HD 4000 friendly)
    // =========================================================
    const THEME_LANE_PALETTES = {
        home: {
            lanes: ['#fdf0db', '#f7e0be', '#fdf0db'],
            activeHighlight: 'rgba(245, 158, 11, 0.13)',
            seam: 'rgba(139, 94, 52, 0.12)',
            divider: 'rgba(180, 83, 9, 0.32)',
            border: '#8b1e3f',
            trim: '#ffd166',
            topShadow: 'rgba(92, 45, 22, 0.22)'
        },
        city: {
            lanes: ['#e9eef5', '#dde5f0', '#e9eef5'],
            activeHighlight: 'rgba(59, 130, 246, 0.13)',
            seam: 'rgba(51, 65, 85, 0.12)',
            divider: 'rgba(71, 85, 105, 0.36)',
            border: '#334155',
            trim: '#fbbf24',
            topShadow: 'rgba(15, 23, 42, 0.24)'
        },
        night: {
            lanes: ['#d8e0ef', '#ccd5e8', '#d8e0ef'],
            activeHighlight: 'rgba(99, 102, 241, 0.14)',
            seam: 'rgba(30, 41, 59, 0.14)',
            divider: 'rgba(49, 46, 129, 0.34)',
            border: '#1e1b4b',
            trim: '#fde047',
            topShadow: 'rgba(15, 23, 42, 0.34)'
        },
        forest: {
            lanes: ['#efe9d5', '#e4dcc2', '#efe9d5'],
            activeHighlight: 'rgba(16, 185, 129, 0.14)',
            seam: 'rgba(92, 64, 51, 0.13)',
            divider: 'rgba(77, 124, 15, 0.35)',
            border: '#3f6212',
            trim: '#a16207',
            topShadow: 'rgba(20, 83, 45, 0.28)'
        },
        beach: {
            lanes: ['#fcf1d4', '#f6e4bc', '#fcf1d4'],
            activeHighlight: 'rgba(14, 165, 233, 0.12)',
            seam: 'rgba(161, 98, 7, 0.12)',
            divider: 'rgba(2, 132, 199, 0.3)',
            border: '#0c4a6e',
            trim: '#f59e0b',
            topShadow: 'rgba(3, 105, 161, 0.2)'
        }
    };

    const NIGHT_STARS = [
        [45, 26, 1.8], [115, 58, 1.3], [190, 22, 2.0], [260, 74, 1.4], [332, 34, 1.6],
        [415, 62, 1.2], [488, 28, 2.1], [565, 80, 1.4], [640, 24, 1.7], [712, 52, 1.3],
        [790, 32, 2.0], [858, 66, 1.4], [918, 26, 1.8], [150, 96, 1.2], [375, 102, 1.3],
        [528, 94, 1.2], [685, 98, 1.4], [824, 104, 1.3]
    ];

    const FIREFLIES = [
        [90, 168, 0.2], [230, 146, 1.1], [370, 184, 2.0], [510, 152, 2.9],
        [660, 178, 3.8], [790, 142, 4.7], [900, 174, 5.5]
    ];

    let staticBgCache = {
        canvas: null,
        key: ''
    };

    function createOffscreenCanvas(width, height) {
        const c = document.createElement('canvas');
        c.width = width;
        c.height = height;
        return c;
    }

    function renderStaticThemeBase(ctx, width, height, theme, stageTint) {
        if (theme === 'city') {
            // Pastel dusk skyline
            const sky = ctx.createLinearGradient(0, 0, 0, 224);
            sky.addColorStop(0, '#a5b4fc');
            sky.addColorStop(0.55, '#fbcfe8');
            sky.addColorStop(1, '#fef3c7');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, 224);

            // Soft setting sun
            ctx.fillStyle = 'rgba(255, 251, 235, 0.6)';
            ctx.beginPath();
            ctx.arc(width * 0.78, 96, 44, 0, Math.PI * 2);
            ctx.fill();

            // Distant pastel towers
            const farBuildings = [
                [10, 108, 62], [82, 86, 74], [170, 120, 56], [240, 74, 80], [335, 104, 68],
                [420, 82, 72], [510, 114, 64], [590, 68, 86], [690, 100, 70], [776, 84, 78], [870, 110, 82]
            ];
            ctx.fillStyle = '#94a3b8';
            for (let i = 0; i < farBuildings.length; i++) {
                const b = farBuildings[i];
                ctx.fillRect(b[0], b[1], b[2], 224 - b[1]);
            }

            // Closer apartments with warm lit windows
            const nearBuildings = [
                [24, 128, 72, '#64748b'], [120, 106, 84, '#475569'], [228, 134, 68, '#64748b'],
                [322, 98, 92, '#475569'], [440, 122, 78, '#64748b'], [546, 94, 88, '#475569'],
                [664, 126, 76, '#64748b'], [764, 108, 90, '#475569'], [874, 130, 80, '#64748b']
            ];
            for (let i = 0; i < nearBuildings.length; i++) {
                const nb = nearBuildings[i];
                ctx.fillStyle = nb[3];
                ctx.fillRect(nb[0], nb[1], nb[2], 224 - nb[1]);
                // Roof ledge
                ctx.fillStyle = '#cbd5e1';
                ctx.fillRect(nb[0] - 2, nb[1], nb[2] + 4, 4);
                // Windows
                for (let wy = nb[1] + 12; wy < 206; wy += 18) {
                    for (let wx = nb[0] + 10; wx < nb[0] + nb[2] - 14; wx += 18) {
                        const lit = ((wx * 7 + wy * 3 + i) % 5) !== 0;
                        ctx.fillStyle = lit ? '#fef08a' : '#334155';
                        ctx.fillRect(wx, wy, 9, 10);
                    }
                }
            }
            // Sidewalk curb
            ctx.fillStyle = '#cbd5e1';
            ctx.fillRect(0, 212, width, 12);
            ctx.fillStyle = '#94a3b8';
            ctx.fillRect(0, 220, width, 4);
            return;
        }

        if (theme === 'night') {
            // Deep indigo sky
            const sky = ctx.createLinearGradient(0, 0, 0, 224);
            sky.addColorStop(0, '#0f172a');
            sky.addColorStop(0.6, '#1e1b4b');
            sky.addColorStop(1, '#312e81');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, 224);

            // Crescent moon (no shadowBlur!)
            ctx.fillStyle = 'rgba(254, 240, 138, 0.16)';
            ctx.beginPath();
            ctx.arc(178, 72, 46, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef9c3';
            ctx.beginPath();
            ctx.arc(178, 72, 28, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#191d42';
            ctx.beginPath();
            ctx.arc(190, 64, 24, 0, Math.PI * 2);
            ctx.fill();

            // Distant rolling silhouette ridge
            ctx.fillStyle = '#1e293b';
            ctx.beginPath();
            ctx.moveTo(0, 224);
            ctx.quadraticCurveTo(180, 148, 380, 186);
            ctx.quadraticCurveTo(610, 132, 820, 180);
            ctx.quadraticCurveTo(910, 160, width, 188);
            ctx.lineTo(width, 224);
            ctx.closePath();
            ctx.fill();

            // Veranda/hedge foreground silhouettes
            ctx.fillStyle = '#0f172a';
            for (let hx = 20; hx < width + 60; hx += 86) {
                ctx.beginPath();
                ctx.arc(hx, 220, 34, Math.PI, Math.PI * 2);
                ctx.fill();
            }
            ctx.fillStyle = '#475569';
            ctx.fillRect(0, 218, width, 6);
            return;
        }

        if (theme === 'forest') {
            // Misty soft sunlit forest sky
            const sky = ctx.createLinearGradient(0, 0, 0, 224);
            sky.addColorStop(0, '#bae6fd');
            sky.addColorStop(0.55, '#d9f99d');
            sky.addColorStop(1, '#fef9c3');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, 224);

            // Soft diagonal sunlight shafts
            ctx.fillStyle = 'rgba(255, 255, 230, 0.22)';
            const shafts = [[120, 70], [420, 90], [720, 68]];
            for (let i = 0; i < shafts.length; i++) {
                const sx = shafts[i][0];
                const sw = shafts[i][1];
                ctx.beginPath();
                ctx.moveTo(sx, 0);
                ctx.lineTo(sx + sw, 0);
                ctx.lineTo(sx + sw + 95, 224);
                ctx.lineTo(sx + 60, 224);
                ctx.closePath();
                ctx.fill();
            }

            // Layered misty green hills
            ctx.fillStyle = '#4d7c0f';
            ctx.globalAlpha = 0.45;
            ctx.beginPath();
            ctx.moveTo(0, 224);
            ctx.quadraticCurveTo(220, 118, 490, 178);
            ctx.quadraticCurveTo(730, 112, width, 168);
            ctx.lineTo(width, 224);
            ctx.closePath();
            ctx.fill();
            ctx.globalAlpha = 1;

            ctx.fillStyle = '#166534';
            ctx.beginPath();
            ctx.moveTo(0, 224);
            ctx.quadraticCurveTo(150, 148, 340, 192);
            ctx.quadraticCurveTo(580, 138, 790, 186);
            ctx.quadraticCurveTo(900, 156, width, 182);
            ctx.lineTo(width, 224);
            ctx.closePath();
            ctx.fill();

            // Leafy trees along horizon
            const trees = [46, 134, 240, 355, 472, 588, 696, 808, 908];
            for (let i = 0; i < trees.length; i++) {
                const tx = trees[i];
                const th = 72 + (i % 3) * 18;
                ctx.fillStyle = '#5c4033';
                ctx.fillRect(tx - 6, 220 - th * 0.55, 12, th * 0.55);
                ctx.fillStyle = i % 2 === 0 ? '#15803d' : '#166534';
                ctx.beginPath();
                ctx.arc(tx, 220 - th * 0.65, 28, 0, Math.PI * 2);
                ctx.arc(tx - 18, 220 - th * 0.48, 20, 0, Math.PI * 2);
                ctx.arc(tx + 18, 220 - th * 0.48, 20, 0, Math.PI * 2);
                ctx.fill();
            }

            // Wooden path border
            ctx.fillStyle = '#78350f';
            ctx.fillRect(0, 214, width, 10);
            ctx.fillStyle = '#a16207';
            ctx.fillRect(0, 214, width, 3);
            return;
        }

        if (theme === 'beach') {
            // Warm sunny coastal sky
            const sky = ctx.createLinearGradient(0, 0, 0, 156);
            sky.addColorStop(0, '#7dd3fc');
            sky.addColorStop(0.6, '#bae6fd');
            sky.addColorStop(1, '#fef3c7');
            ctx.fillStyle = sky;
            ctx.fillRect(0, 0, width, 156);

            // Warm sun
            ctx.fillStyle = 'rgba(254, 240, 138, 0.4)';
            ctx.beginPath();
            ctx.arc(width * 0.72, 68, 46, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fef08a';
            ctx.beginPath();
            ctx.arc(width * 0.72, 68, 28, 0, Math.PI * 2);
            ctx.fill();

            // Turquoise ocean horizon
            const ocean = ctx.createLinearGradient(0, 150, 0, 224);
            ocean.addColorStop(0, '#0284c7');
            ocean.addColorStop(0.55, '#06b6d4');
            ocean.addColorStop(1, '#67e8f9');
            ctx.fillStyle = ocean;
            ctx.fillRect(0, 150, width, 74);

            // Distant island silhouette
            ctx.fillStyle = '#0d9488';
            ctx.beginPath();
            ctx.moveTo(90, 152);
            ctx.quadraticCurveTo(185, 118, 290, 152);
            ctx.closePath();
            ctx.fill();

            // Palm silhouettes on shore
            drawPalmTree(ctx, 64, 214, 0.92, 0.85);
            drawPalmTree(ctx, width - 82, 216, 0.88, 0.85);

            // Sandy shoreline edge
            ctx.fillStyle = '#fde68a';
            ctx.fillRect(0, 214, width, 10);
            return;
        }

        // Default: "home" — original warm festive Sri Lankan veranda
        const sky = ctx.createLinearGradient(0, 0, 0, 220);
        sky.addColorStop(0, '#ffd89b');
        sky.addColorStop(0.65, stageTint || '#ffedd5');
        sky.addColorStop(1, '#fff8eb');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, width, 220);

        ctx.fillStyle = 'rgba(255, 199, 95, 0.35)';
        ctx.beginPath();
        ctx.arc(width * 0.22, 92, 56, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 244, 214, 0.72)';
        ctx.beginPath();
        ctx.arc(width * 0.22, 92, 34, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#fde6c4';
        ctx.fillRect(0, 152, width, 68);
        ctx.fillStyle = '#c85a32';
        ctx.fillRect(0, 146, width, 8);
    }

    function ensureStaticBgCache(width, height, theme, stageTint) {
        const key = theme + '|' + width + '|' + height + '|' + (stageTint || '');
        if (staticBgCache.canvas && staticBgCache.key === key) {
            return staticBgCache.canvas;
        }
        const offscreen = staticBgCache.canvas || createOffscreenCanvas(width, 224);
        if (offscreen.width !== width || offscreen.height !== 224) {
            offscreen.width = width;
            offscreen.height = 224;
        }
        const octx = offscreen.getContext('2d');
        octx.clearRect(0, 0, offscreen.width, offscreen.height);
        renderStaticThemeBase(octx, width, 224, theme, stageTint);
        staticBgCache.canvas = offscreen;
        staticBgCache.key = key;
        return offscreen;
    }

    function drawLightClouds(ctx, width, scrollOffset, alpha) {
        const cloudLoop = width + 260;
        ctx.fillStyle = 'rgba(255, 255, 255, ' + alpha + ')';
        for (let i = 0; i < 4; i++) {
            const cx = (((i * 290 - scrollOffset * 0.08) % cloudLoop) + cloudLoop) % cloudLoop - 130;
            const cy = 50 + (i % 2) * 24;
            ctx.beginPath();
            ctx.arc(cx, cy, 18, 0, Math.PI * 2);
            ctx.arc(cx + 22, cy - 7, 23, 0, Math.PI * 2);
            ctx.arc(cx + 45, cy, 17, 0, Math.PI * 2);
            ctx.fill();
        }
    }

    function drawStreetlamps(ctx, width, scrollOffset, bulbColor) {
        const span = 220;
        const offset = ((scrollOffset * 0.35) % span + span) % span;
        ctx.save();
        for (let x = -span; x < width + span; x += span) {
            const lx = x - offset;
            ctx.fillStyle = '#334155';
            ctx.fillRect(lx, 152, 5, 68);
            ctx.fillRect(lx - 6, 150, 17, 4);
            // Soft outer halo (cheap circle, zero shadowBlur)
            ctx.fillStyle = 'rgba(254, 240, 138, 0.24)';
            ctx.beginPath();
            ctx.arc(lx + 2.5, 156, 18, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = bulbColor || '#fef08a';
            ctx.beginPath();
            ctx.arc(lx + 2.5, 156, 5.5, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    }

    function drawBackground(ctx, width, height, scrollOffset, stageTint, theme, time) {
        const activeTheme = THEME_LANE_PALETTES[theme] ? theme : 'home';
        const cached = ensureStaticBgCache(width, height, activeTheme, stageTint);
        ctx.drawImage(cached, 0, 0, width, 224);

        const t = time || 0;

        if (activeTheme === 'city') {
            drawLightClouds(ctx, width, scrollOffset, 0.48);
            drawStreetlamps(ctx, width, scrollOffset, '#fef08a');
            return;
        }

        if (activeTheme === 'night') {
            // Lightweight twinkling stars
            for (let i = 0; i < NIGHT_STARS.length; i++) {
                const s = NIGHT_STARS[i];
                const twinkle = 0.45 + Math.sin(t * 2.2 + i * 1.3) * 0.35;
                ctx.fillStyle = 'rgba(254, 249, 195, ' + twinkle.toFixed(2) + ')';
                ctx.beginPath();
                ctx.arc(s[0], s[1], s[2], 0, Math.PI * 2);
                ctx.fill();
            }
            drawStreetlamps(ctx, width, scrollOffset, '#fde047');
            // Subtle glowing fireflies
            for (let i = 0; i < FIREFLIES.length; i++) {
                const f = FIREFLIES[i];
                const fx = f[0] + Math.sin(t * 0.9 + f[2]) * 14;
                const fy = f[1] + Math.cos(t * 1.2 + f[2]) * 8;
                ctx.fillStyle = 'rgba(253, 224, 71, 0.72)';
                ctx.beginPath();
                ctx.arc(fx, fy, 2.3, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }

        if (activeTheme === 'forest') {
            // Lightweight golden fireflies floating through foliage
            for (let i = 0; i < FIREFLIES.length; i++) {
                const f = FIREFLIES[i];
                const fx = f[0] + Math.sin(t * 1.1 + f[2]) * 16;
                const fy = f[1] + Math.cos(t * 1.4 + f[2]) * 9;
                ctx.fillStyle = 'rgba(254, 240, 138, 0.8)';
                ctx.beginPath();
                ctx.arc(fx, fy, 2.6, 0, Math.PI * 2);
                ctx.fill();
            }
            return;
        }

        if (activeTheme === 'beach') {
            drawLightClouds(ctx, width, scrollOffset, 0.65);
            // Gentle animated wave foam strip
            ctx.save();
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            const waveShift = t * 1.8;
            for (let x = 0; x <= width; x += 24) {
                const wy = 207 + Math.sin(x * 0.025 + waveShift) * 3.5;
                if (x === 0) ctx.moveTo(x, wy);
                else ctx.lineTo(x, wy);
            }
            ctx.stroke();
            ctx.restore();
            return;
        }

        // Default: "home" — clouds, scrolling palms, veranda arches & bunting
        drawLightClouds(ctx, width, scrollOffset, 0.65);

        const palmLoop = 1080;
        const palms = [80, 290, 520, 760, 960];
        for (let i = 0; i < palms.length; i++) {
            const px = (((palms[i] - scrollOffset * 0.14) % palmLoop) + palmLoop) % palmLoop - 60;
            drawPalmTree(ctx, px, 220, 0.78 + (i % 2) * 0.16, 0.32);
        }

        const archSpan = 160;
        const archOffset = ((scrollOffset * 0.25) % archSpan + archSpan) % archSpan;
        for (let x = -archSpan; x < width + archSpan; x += archSpan) {
            const ax = x - archOffset;
            ctx.fillStyle = '#f3d0a0';
            roundRectPath(ctx, ax + 48, 162, 64, 52, 28);
            ctx.fill();
            ctx.fillStyle = '#e7b57d';
            ctx.fillRect(ax + 78, 162, 4, 52);
            ctx.fillStyle = '#fff5e4';
            ctx.fillRect(ax, 154, 18, 66);
            ctx.fillStyle = '#b45309';
            ctx.fillRect(ax - 2, 154, 22, 6);
        }

        drawBunting(ctx, width, scrollOffset);
    }

    function drawLanes(ctx, width, height, lanes, laneHeight, scrollOffset, activeLane, theme) {
        const pal = THEME_LANE_PALETTES[theme] || THEME_LANE_PALETTES.home;
        const floorTop = lanes[0] - laneHeight / 2;
        const floorHeight = laneHeight * lanes.length;

        ctx.fillStyle = pal.lanes[1];
        ctx.fillRect(0, floorTop, width, height - floorTop);

        for (let i = 0; i < lanes.length; i++) {
            const ly = lanes[i] - laneHeight / 2;
            ctx.fillStyle = pal.lanes[i % pal.lanes.length];
            ctx.fillRect(0, ly, width, laneHeight);

            if (i === activeLane) {
                ctx.fillStyle = pal.activeHighlight;
                ctx.fillRect(0, ly, width, laneHeight);
            }

            const tileW = 90;
            const tOffset = ((scrollOffset * 0.85) % tileW + tileW) % tileW;
            ctx.strokeStyle = pal.seam;
            ctx.lineWidth = 2;
            for (let tx = -tileW; tx < width + tileW; tx += tileW) {
                ctx.beginPath();
                ctx.moveTo(tx - tOffset, ly);
                ctx.lineTo(tx - tOffset, ly + laneHeight);
                ctx.stroke();
            }

            if (i > 0) {
                ctx.strokeStyle = pal.divider;
                ctx.setLineDash([12, 12]);
                ctx.lineWidth = 2.5;
                ctx.beginPath();
                ctx.moveTo(0, ly);
                ctx.lineTo(width, ly);
                ctx.stroke();
                ctx.setLineDash([]);
            }
        }

        ctx.fillStyle = pal.border;
        ctx.fillRect(0, floorTop + floorHeight, width, height - (floorTop + floorHeight));
        ctx.fillStyle = pal.trim;
        ctx.fillRect(0, floorTop + floorHeight, width, 6);

        ctx.fillStyle = pal.topShadow;
        ctx.fillRect(0, floorTop, width, 5);
    }

    function drawSweatDrop(ctx, x, y, scale) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale || 1, scale || 1);
        ctx.fillStyle = '#38bdf8';
        ctx.strokeStyle = '#0369a1';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(0, -6);
        ctx.quadraticCurveTo(5, 1, 4, 4);
        ctx.arc(0, 4, 4, 0, Math.PI, false);
        ctx.quadraticCurveTo(-5, 1, 0, -6);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = 'rgba(255,255,255,0.8)';
        ctx.beginPath();
        ctx.arc(-1.2, 2.5, 1.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function drawTeacupSaucer(ctx, x, y) {
        ctx.save();
        ctx.translate(x, y);
        // Saucer
        ctx.fillStyle = '#fffdf7';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(0, 4, 11, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Cup
        ctx.fillStyle = '#fff8eb';
        roundRectPath(ctx, -6, -6, 12, 10, 3);
        ctx.fill();
        ctx.stroke();
        // Gold rim
        ctx.fillStyle = '#d97706';
        ctx.fillRect(-5, -5, 10, 2);
        // Handle
        ctx.beginPath();
        ctx.arc(-6.5, -1, 3, Math.PI * 0.5, Math.PI * 1.5);
        ctx.stroke();
        // Tiny steam curl
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-2, -9);
        ctx.quadraticCurveTo(-4, -13, -1, -16);
        ctx.moveTo(2, -9);
        ctx.quadraticCurveTo(4, -13, 2, -16);
        ctx.stroke();
        ctx.restore();
    }

    // =========================================================
    // DETAILED SPEAKERS (right side, tailored to each mode)
    // =========================================================
    function drawAuntieDetailed(ctx, throwState, time) {
        // throwState: null | 'bad' | 'good'
        const isBad = throwState === 'bad';
        const isGood = throwState === 'good';
        const leanX = isBad ? -5 : (isGood ? -2 : 0);
        const bob = throwState ? -3 : Math.sin(time * 2.8) * 1.5;
        ctx.translate(leanX, bob);

        // Back arm holding teacup & saucer
        ctx.save();
        ctx.strokeStyle = '#c88b52';
        ctx.lineWidth = 7;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(10, -4);
        ctx.lineTo(isGood ? -2 : 18, isGood ? 2 : 7);
        ctx.stroke();
        // Gold bangles
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(14, 1); ctx.lineTo(19, 6);
        ctx.stroke();
        if (!isBad) {
            drawTeacupSaucer(ctx, 20, 4);
        }
        ctx.restore();

        // Saree skirt / lower drape with pleats
        ctx.fillStyle = '#881337';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-18, 6);
        ctx.lineTo(18, 6);
        ctx.lineTo(22, 32);
        ctx.lineTo(-22, 32);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Pleats shading
        ctx.strokeStyle = 'rgba(255, 209, 102, 0.32)';
        ctx.lineWidth = 1.6;
        for (let px = -12; px <= 8; px += 6) {
            ctx.beginPath();
            ctx.moveTo(px, 8);
            ctx.lineTo(px - 2, 30);
            ctx.stroke();
        }
        // Gold saree bottom hem
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-20, 26, 40, 4);

        // Fitted maroon blouse torso
        ctx.fillStyle = '#9f1239';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -16, -12, 32, 22, 9);
        ctx.fill();
        ctx.stroke();

        // Osariya diagonal drape (pota) + rich gold border
        ctx.fillStyle = '#be123c';
        ctx.beginPath();
        ctx.moveTo(-17, -11);
        ctx.lineTo(-5, -13);
        ctx.lineTo(19, 25);
        ctx.lineTo(6, 28);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#ffd166';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(-14, -10);
        ctx.lineTo(16, 27);
        ctx.stroke();
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-11, -11);
        ctx.lineTo(19, 25);
        ctx.stroke();

        // Gold necklace
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(-2, -11, 7.5, 0.1, Math.PI * 0.9);
        ctx.stroke();

        // Hair bun (konde) + hairpin + jasmine (pichcha) flowers
        ctx.fillStyle = '#251722';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(17, -23, 10.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        // Hairpin
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(14, -33);
        ctx.lineTo(24, -16);
        ctx.stroke();
        // Jasmine cluster
        ctx.fillStyle = '#fffdf7';
        const flowers = [[11, -29], [14, -24], [10, -21]];
        for (let i = 0; i < flowers.length; i++) {
            ctx.beginPath();
            ctx.arc(flowers[i][0], flowers[i][1], 3.1, 0, Math.PI * 2);
            ctx.fill();
        }

        // Neck & head
        ctx.fillStyle = '#c88b52';
        ctx.fillRect(-5, -18, 9, 8);
        ctx.beginPath();
        ctx.arc(-1, -25, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Soft cheek highlight
        ctx.fillStyle = 'rgba(255, 224, 189, 0.35)';
        ctx.beginPath();
        ctx.arc(-7, -20, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Hair cap
        ctx.fillStyle = '#251722';
        ctx.beginPath();
        ctx.arc(0, -28, 16.5, Math.PI * 0.96, Math.PI * 2.12);
        ctx.fill();
        // Subtle silver streak
        ctx.strokeStyle = 'rgba(229, 231, 235, 0.65)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(2, -29, 13, Math.PI * 1.25, Math.PI * 1.7);
        ctx.stroke();

        // Gold earring
        ctx.fillStyle = '#fbbf24';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(10, -20, 2.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Bindi / pottu
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(-6.5, -31.5, 1.7, 0, Math.PI * 2);
        ctx.fill();

        // Spectacles resting on nose
        ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.strokeStyle = '#3b1d2a';
        ctx.lineWidth = 2;
        roundRectPath(ctx, -16, -28, 9.5, 7, 3);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, -5, -28, 8.5, 7, 3);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3.5, -25); ctx.lineTo(12, -24);
        ctx.stroke();

        // Pupils
        ctx.fillStyle = '#180d14';
        ctx.beginPath();
        ctx.arc(-12, -24.5, 1.9, 0, Math.PI * 2);
        ctx.arc(-1.5, -24.5, 1.8, 0, Math.PI * 2);
        ctx.fill();

        // Expressive brows & mouth
        ctx.strokeStyle = '#251722';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isBad) {
            // Quizzical stern glare
            ctx.moveTo(-15, -32); ctx.lineTo(-7, -30);
            ctx.moveTo(-4, -30.5); ctx.lineTo(3, -32.5);
        } else if (isGood) {
            ctx.moveTo(-15, -31); ctx.quadraticCurveTo(-11, -34, -7, -31.5);
            ctx.moveTo(-4, -31.5); ctx.quadraticCurveTo(0, -34, 3, -31.5);
        } else {
            ctx.moveTo(-15, -31); ctx.lineTo(-7, -31);
            ctx.moveTo(-4, -31); ctx.lineTo(3, -31);
        }
        ctx.stroke();

        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isBad) {
            ctx.moveTo(-10, -16);
            ctx.quadraticCurveTo(-6, -18, -3, -15.5);
        } else {
            ctx.arc(-7, -18.5, isGood ? 5 : 4, 0.15, Math.PI * 0.85);
        }
        ctx.stroke();

        // Front arm: wagging pointing finger on bad launch, warm open gesture on good/idle
        const wag = isBad ? Math.sin(time * 22) * 4 : 0;
        ctx.strokeStyle = '#c88b52';
        ctx.lineWidth = 6.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-12, -4);
        ctx.lineTo(isBad ? -31 : -25, isBad ? -10 + wag : (isGood ? -2 : 4));
        ctx.stroke();
        // Bangles on wrist
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(-21, isBad ? -8 + wag * 0.6 : 0);
        ctx.lineTo(-19, isBad ? -4 + wag * 0.6 : 4);
        ctx.stroke();
        // Sleeve
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(-11, -5);
        ctx.lineTo(-17, -4);
        ctx.stroke();
        // Wagging finger tip
        if (isBad) {
            ctx.strokeStyle = '#c88b52';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.moveTo(-31, -10 + wag);
            ctx.lineTo(-39, -15 + wag);
            ctx.stroke();
        }
    }

    function drawCoupleDetailed(ctx, throwState, time) {
        const isBad = throwState === 'bad';
        const isGood = throwState === 'good';
        const bob = throwState ? -3 : Math.sin(time * 3.4) * 1.8;
        ctx.translate(isBad ? -4 : 0, bob);

        // Legs / trousers
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        roundRectPath(ctx, -12, 12, 10, 20, 4);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, 2, 12, 10, 20, 4);
        ctx.fill(); ctx.stroke();
        // Shoes
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.ellipse(-8, 31, 7, 3.8, 0, 0, Math.PI * 2);
        ctx.ellipse(6, 31, 7, 3.8, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Stylish cream top under pastel rose jacket
        ctx.fillStyle = '#fff1f2';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -15, -12, 30, 28, 9);
        ctx.fill(); ctx.stroke();

        // Open rose-pink jacket sides
        ctx.fillStyle = '#db2777';
        roundRectPath(ctx, -16, -12, 12, 27, 6);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, 4, -12, 12, 27, 6);
        ctx.fill(); ctx.stroke();
        // Jacket highlight
        ctx.fillStyle = 'rgba(255,255,255,0.22)';
        ctx.fillRect(-13, -8, 3, 18);

        // Layered wavy hair back
        ctx.fillStyle = '#2a1826';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(5, -20, 18, 22, -0.1, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Head & neck
        ctx.fillStyle = '#d49a6a';
        ctx.fillRect(-4, -18, 8, 8);
        ctx.beginPath();
        ctx.arc(-1, -25, 15.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Front wavy fringe + shine
        ctx.fillStyle = '#2a1826';
        ctx.beginPath();
        ctx.arc(0, -29, 16, Math.PI * 0.96, Math.PI * 2.08);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-14, -29);
        ctx.quadraticCurveTo(-5, -37, 8, -28);
        ctx.quadraticCurveTo(-2, -31, -14, -29);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.35)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(2, -33, 9, Math.PI * 1.15, Math.PI * 1.65);
        ctx.stroke();

        // Tiny gold hoop earring
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(10, -20, 2.8, 0, Math.PI * 2);
        ctx.stroke();

        // Rosy cheeks
        ctx.fillStyle = 'rgba(244, 63, 94, 0.38)';
        ctx.beginPath();
        ctx.arc(-10, -20, 3.8, 0, Math.PI * 2);
        ctx.arc(4, -20, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Expressive eyes & brows
        ctx.fillStyle = '#180d14';
        ctx.beginPath();
        ctx.arc(-8, -24.5, 2.2, 0, Math.PI * 2);
        ctx.arc(-1, -24.5, 2.1, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(-8.7, -25.2, 0.8, 0, Math.PI * 2);
        ctx.arc(-1.7, -25.2, 0.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#2a1826';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        if (isBad) {
            // One raised eyebrow pout
            ctx.moveTo(-12, -30); ctx.lineTo(-5, -28.5);
            ctx.moveTo(-3, -31.5); ctx.quadraticCurveTo(0, -34, 3, -30.5);
        } else {
            ctx.moveTo(-12, -30); ctx.quadraticCurveTo(-8.5, -32.5, -5, -30);
            ctx.moveTo(-3, -30); ctx.quadraticCurveTo(0, -32.5, 3, -30);
        }
        ctx.stroke();

        // Mouth: pout vs warm smile
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isBad) {
            ctx.arc(-5.5, -15, 4, Math.PI * 1.15, Math.PI * 1.85);
        } else {
            ctx.arc(-5.5, -18.5, isGood ? 5 : 4, 0.15, Math.PI * 0.85);
        }
        ctx.stroke();

        // Back arm: hands-on-hip on bad, relaxed on good
        ctx.strokeStyle = '#d49a6a';
        ctx.lineWidth = 6.2;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isBad) {
            ctx.moveTo(13, -5);
            ctx.lineTo(22, 4);
            ctx.lineTo(13, 12);
        } else {
            ctx.moveTo(12, -5);
            ctx.lineTo(19, 8);
        }
        ctx.stroke();

        // Front arm holding glowing smartphone
        ctx.strokeStyle = '#d49a6a';
        ctx.lineWidth = 6.2;
        ctx.beginPath();
        ctx.moveTo(-12, -5);
        ctx.lineTo(-26, isGood ? -4 : 0);
        ctx.stroke();
        // Wristwatch
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-23, isGood ? -5 : -1, 4, 5);
        // Phone
        ctx.save();
        ctx.translate(-30, isGood ? -7 : -3);
        ctx.rotate(-0.2);
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, -4.5, -8, 9, 16, 2);
        ctx.fill();
        ctx.fillStyle = isBad ? '#fb7185' : '#38bdf8';
        ctx.fillRect(-3, -6, 6, 12);
        ctx.restore();

        // Floating heart sparkle on good/idle
        if (!isBad) {
            ctx.font = (isGood ? '16px ' : '13px ') + FONT_STACK;
            ctx.textAlign = 'center';
            ctx.fillText('💕', 20, -34 + Math.sin(time * 4.5) * 3);
        }
    }

    function drawFriendDetailed(ctx, throwState, time) {
        const isBad = throwState === 'bad';
        const isGood = throwState === 'good';
        const bob = throwState ? -3.5 : Math.sin(time * 3.8) * 2;
        ctx.translate(isBad ? -5 : 0, bob);

        // Relaxed dark joggers/jeans
        ctx.fillStyle = '#1e293b';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        roundRectPath(ctx, -13, 12, 11, 20, 4);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, 2, 12, 11, 20, 4);
        ctx.fill(); ctx.stroke();

        // Sneakers
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.ellipse(-9, 31, 8, 4, 0, 0, Math.PI * 2);
        ctx.ellipse(6, 31, 8, 4, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // White graphic tee under open overshirt
        ctx.fillStyle = '#f8fafc';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -16, -12, 32, 27, 8);
        ctx.fill(); ctx.stroke();
        // Tiny graphic emblem
        ctx.fillStyle = '#0284c7';
        ctx.beginPath();
        ctx.moveTo(-2, -3); ctx.lineTo(4, -3); ctx.lineTo(-1, 5); ctx.lineTo(-5, 1); ctx.closePath();
        ctx.fill();

        // Open blue-teal overshirt panels
        ctx.fillStyle = '#0284c7';
        roundRectPath(ctx, -17, -12, 11, 26, 5);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, 6, -12, 11, 26, 5);
        ctx.fill(); ctx.stroke();

        // Neck & head
        ctx.fillStyle = '#c68642';
        ctx.fillRect(-4, -18, 8, 8);
        ctx.beginPath();
        ctx.arc(-1, -25, 15.5, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Messy hair + backwards cap
        ctx.fillStyle = '#1f1612';
        ctx.beginPath();
        ctx.arc(0, -29, 15.5, Math.PI * 0.9, Math.PI * 2.05);
        ctx.fill();
        // Backwards cap dome
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, -30, 15.5, Math.PI, Math.PI * 2, false);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Cap brim facing right (backwards)
        ctx.fillStyle = '#d97706';
        roundRectPath(ctx, 8, -32, 14, 5, 2.5);
        ctx.fill(); ctx.stroke();

        // Sleek sunglasses
        ctx.fillStyle = '#0f172a';
        roundRectPath(ctx, -15, -28.5, 11, 7.5, 2.5);
        ctx.fill();
        roundRectPath(ctx, -2, -28.5, 10.5, 7.5, 2.5);
        ctx.fill();
        ctx.fillRect(-4, -26, 2.5, 2);
        // Gloss highlight on shades
        ctx.strokeStyle = 'rgba(255,255,255,0.55)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-12, -26.5); ctx.lineTo(-9, -23.5);
        ctx.moveTo(1, -26.5); ctx.lineTo(4, -23.5);
        ctx.stroke();

        // Smirk (bad) vs big laughing grin (good)
        ctx.strokeStyle = '#451a03';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        if (isBad) {
            ctx.moveTo(-10, -16);
            ctx.quadraticCurveTo(-5, -14.5, -1, -18.5);
        } else if (isGood) {
            ctx.fillStyle = '#fff';
            ctx.arc(-6, -17.5, 5.5, 0, Math.PI, false);
            ctx.fill(); ctx.stroke();
        } else {
            ctx.arc(-6, -18.5, 4.5, 0.15, Math.PI * 0.85);
            ctx.stroke();
        }

        // Front arm: teasing point (bad) or thumbs-up (good)
        ctx.strokeStyle = '#c68642';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-13, -4);
        ctx.lineTo(isBad ? -31 : -26, isGood ? -10 : (isBad ? -6 : 2));
        ctx.stroke();
        // Dark wristband
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-23, isGood ? -11 : -4, 4, 6);

        if (isGood) {
            // Thumbs-up!
            ctx.fillStyle = '#c68642';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.arc(-28, -11, 4.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(-29, -15);
            ctx.lineTo(-29, -22);
            ctx.lineWidth = 3.5;
            ctx.strokeStyle = '#c68642';
            ctx.stroke();
        } else if (isBad) {
            ctx.strokeStyle = '#c68642';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-31, -6);
            ctx.lineTo(-38, -8);
            ctx.stroke();
        }
    }

    function drawSpeaker(ctx, x, y, speakerType, throwKind, time) {
        ctx.save();
        ctx.translate(x, y);
        drawContactShadow(ctx, 0, 32, 24, 8, 0.22);

        if (speakerType === 'couple') {
            drawCoupleDetailed(ctx, throwKind, time);
        } else if (speakerType === 'friend') {
            drawFriendDetailed(ctx, throwKind, time);
        } else {
            drawAuntieDetailed(ctx, throwKind, time);
        }

        ctx.restore();
    }

    // =========================================================
    // ORIGINAL BIG-CAPE SUPERHERO ("සුපිරි වීරයා")
    // Custom lightning emblem (no copyrighted names or logos)
    // =========================================================
    function drawFlowingCape(ctx, time, tilt, isDucking, isHappy, isHit, isFlying) {
        const speedMult = isFlying ? 1.55 : 1.0;
        const ampMult = isFlying ? 1.25 : 1.0;
        const wave1 = Math.sin(time * 7.5 * speedMult) * 6 * ampMult;
        const wave2 = Math.cos(time * 5.8 * speedMult + 0.8) * 7 * ampMult;
        const whipY = tilt * (isFlying ? 92 : 72); // Whips smoothly during lane switches/banking

        ctx.save();
        // Crisp rich crimson fill (zero per-frame gradient allocation for Android Chrome smoothness)
        ctx.fillStyle = '#c81e1e';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;

        if (isDucking) {
            // Dramatic cape wrap over shoulders/back while peeking at smartphone
            ctx.beginPath();
            ctx.moveTo(-4, -18);
            ctx.quadraticCurveTo(-30, -20 + wave1 * 0.3, -44, -2 + wave2 * 0.35);
            ctx.quadraticCurveTo(-36, 22, -10, 26);
            ctx.lineTo(14, 18);
            ctx.quadraticCurveTo(4, -4, -4, -18);
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Gold trim along outer edge
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-4, -17);
            ctx.quadraticCurveTo(-29, -18 + wave1 * 0.3, -42, -1 + wave2 * 0.35);
            ctx.quadraticCurveTo(-34, 20, -10, 24);
            ctx.stroke();
        } else {
            // Sweeping multi-point animated flowing cape
            const flare = isHappy ? -10 : (isHit ? 8 : 0);
            ctx.beginPath();
            ctx.moveTo(-10, -13);
            ctx.bezierCurveTo(
                -30, -20 + wave1 * 0.4 + whipY * 0.3 + flare,
                -52, -12 + wave2 * 0.8 + whipY * 0.6 + flare,
                -64, 4 + wave1 + whipY
            );
            ctx.quadraticCurveTo(
                -56, 17 + wave2 * 0.5 + whipY * 0.4,
                -46, 25 + wave1 * 0.6 + whipY * 0.5
            );
            ctx.quadraticCurveTo(
                -28, 22 + wave2 * 0.4,
                -10, 14
            );
            ctx.closePath();
            ctx.fill();
            ctx.stroke();

            // Soft fabric fold shadow
            ctx.strokeStyle = 'rgba(69, 10, 10, 0.35)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(-14, -4);
            ctx.quadraticCurveTo(-36, 2 + wave1 * 0.4, -55, 8 + wave2 * 0.5 + whipY * 0.6);
            ctx.stroke();

            // Bright gold cape trim
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-63, 4 + wave1 + whipY);
            ctx.quadraticCurveTo(
                -55, 16 + wave2 * 0.5 + whipY * 0.4,
                -45, 24 + wave1 * 0.6 + whipY * 0.5
            );
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawLightningBadge(ctx, cx, cy, scale) {
        ctx.save();
        ctx.translate(cx, cy);
        ctx.scale(scale || 1, scale || 1);
        // Rounded circle/diamond crest (original — zero DC "S" shape)
        ctx.fillStyle = '#0f172a';
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2.1;
        ctx.beginPath();
        ctx.arc(0, 0, 7.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Glowing golden lightning bolt
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.moveTo(1.2, -5.2);
        ctx.lineTo(-3.4, 0.6);
        ctx.lineTo(0.2, 0.6);
        ctx.lineTo(-1.4, 5.4);
        ctx.lineTo(3.8, -0.8);
        ctx.lineTo(0.3, -0.8);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function drawCapeHeroBody(ctx, player, time, state) {
        const isHit = state.isHit;
        const isHappy = state.isHappy;
        const isDanger = state.isDanger;
        const blink = state.blink;

        // Subtle heroic aura sparkle
        if (Math.abs(player.tilt || 0) > 0.03 || isHappy) {
            ctx.save();
            ctx.fillStyle = 'rgba(251, 191, 36, 0.18)';
            ctx.beginPath();
            ctx.arc(0, -4, 38, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        // Thin translucent white wind/speed lines trailing behind while flying
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.42)';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        for (let wi = 0; wi < 3; wi++) {
            const slide = ((time * 95 + wi * 24) % 44);
            const wy = -16 + wi * 15;
            const wx = -28 - slide * 0.6;
            ctx.beginPath();
            ctx.moveTo(wx, wy);
            ctx.lineTo(wx - 22 - (wi % 2) * 8, wy);
            ctx.stroke();
        }
        ctx.restore();

        // Flowing cape drawn behind body (faster billows while airborne)
        drawFlowingCape(ctx, time, player.tilt || 0, player.isDucking, isHappy, isHit, true);

        if (player.isDucking) {
            // Subtle protective emerald arc
            ctx.save();
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
            ctx.fillStyle = 'rgba(16, 185, 129, 0.12)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(4, 12, 42, Math.PI * 1.05, Math.PI * 1.95, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(4, 12, 40, 29, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Kneeling hero suit legs + crimson boots
            ctx.fillStyle = '#1e3a8a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            roundRectPath(ctx, -18, 12, 18, 13, 6);
            ctx.fill(); ctx.stroke();
            roundRectPath(ctx, -5, 9, 21, 11, 5);
            ctx.fill(); ctx.stroke();
            // Crimson boots
            ctx.fillStyle = '#dc2626';
            roundRectPath(ctx, -20, 22, 13, 8, 4);
            ctx.fill(); ctx.stroke();
            roundRectPath(ctx, 5, 18, 12, 12, 4);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(5, 19, 12, 2.5);

            // Crouched torso with gold belt & lightning badge
            ctx.save();
            ctx.translate(-1, 2);
            ctx.rotate(0.24);
            ctx.fillStyle = '#1d4ed8';
            roundRectPath(ctx, -15, -14, 30, 26, 9);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = 'rgba(147, 197, 253, 0.22)';
            ctx.fillRect(-11, -11, 7, 16);
            // Gold belt
            ctx.fillStyle = '#fbbf24';
            ctx.fillRect(-14, 6, 28, 4.5);
            drawLightningBadge(ctx, 4, -4, 0.92);
            ctx.restore();

            // Hero head peeking at glowing smartphone
            ctx.save();
            ctx.translate(10, -10);
            ctx.rotate(0.18);
            ctx.fillStyle = '#d49a6a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Soft blue-white phone glow onto face (zero per-frame radial gradient)
            ctx.fillStyle = 'rgba(125, 211, 252, 0.26)';
            ctx.beginPath();
            ctx.arc(10, 2, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.28)';
            ctx.beginPath();
            ctx.arc(13, 2, 8, 0, Math.PI * 2);
            ctx.fill();

            // Styled dark hair + wind-swept curl
            ctx.fillStyle = '#17111a';
            ctx.beginPath();
            ctx.arc(-2, -4, 16, Math.PI * 0.9, Math.PI * 2.04);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(8, -17);
            ctx.quadraticCurveTo(18, -16, 13, -6);
            ctx.quadraticCurveTo(11, -13, 6, -13);
            ctx.closePath();
            ctx.fill();

            // Eyes peeking at phone
            ctx.fillStyle = '#1f1018';
            ctx.beginPath();
            ctx.arc(5, 2, 2.1, 0, Math.PI * 2);
            ctx.arc(11, 2, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#5c1d2e';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(5, 8); ctx.lineTo(10, 7);
            ctx.stroke();
            ctx.restore();

            // Glowing smartphone + thumb tap
            const tap = Math.sin(time * 24) * 1.6;
            ctx.save();
            ctx.translate(30, 1);
            ctx.rotate(-0.28);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.32)';
            roundRectPath(ctx, -9, -14, 18, 28, 5);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 1.6;
            roundRectPath(ctx, -6, -11, 12, 22, 3);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            roundRectPath(ctx, -4, -8.5, 8, 16, 1.5);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-3, -6, 6, 3);
            ctx.fillRect(-3, -1, 4, 2);
            ctx.fillRect(-3, 3, 5, 2);
            ctx.restore();

            // Crimson cuff arm reaching phone
            ctx.strokeStyle = '#1e3a8a';
            ctx.lineWidth = 6.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(10, 1);
            ctx.lineTo(24, 4 + tap * 0.5);
            ctx.stroke();
            ctx.fillStyle = '#dc2626';
            ctx.fillRect(19, 1 + tap * 0.5, 5, 5);

            ctx.font = '700 12px ' + FONT_STACK;
            ctx.fillStyle = '#047857';
            ctx.textAlign = 'center';
            ctx.fillText(player.duckLabelHero || 'වීරයා Phone බලනවා! 📱', 6, -34);
            return;
        }

        // Upright Hero Pose (Flying / Hovering forward-leaning posture!)
        const flutter = Math.sin(time * 8.2) * 3.5;

        // Legs angled back heroically in flight (royal blue suit) + crimson boots
        ctx.save();
        ctx.rotate(-0.28);
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 9.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-6, 10); ctx.lineTo(-14, 24 + flutter * 0.4);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(3, 10); ctx.lineTo(-5, 26 - flutter * 0.4);
        ctx.stroke();

        // Crimson boots with gold cuff trim
        ctx.fillStyle = '#dc2626';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.9;
        roundRectPath(ctx, -20, 20 + flutter * 0.4, 13, 9.5, 4);
        ctx.fill(); ctx.stroke();
        roundRectPath(ctx, -11, 22 - flutter * 0.4, 13, 9.5, 4);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-19, 20.5 + flutter * 0.4, 11, 2.4);
        ctx.fillRect(-10, 22.5 - flutter * 0.4, 11, 2.4);
        ctx.restore();

        // Back arm
        ctx.strokeStyle = '#1e3a8a';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isHappy) {
            ctx.moveTo(-11, -9); ctx.lineTo(-24, -27);
        } else {
            ctx.moveTo(-11, -7); ctx.lineTo(-21, 5 + flutter * 0.3);
        }
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(isHappy ? -24 : -21, isHappy ? -27 : 5 + flutter * 0.3, 4.2, 0, Math.PI * 2);
        ctx.fill();

        // Heroic torso with clean shading, gold belt & custom lightning crest
        ctx.fillStyle = '#1d4ed8';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -16, -14, 32, 28, 9);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(147, 197, 253, 0.2)';
        ctx.fillRect(-13, -11, 8, 16);

        // Subtle chest seam highlight
        ctx.strokeStyle = 'rgba(191, 219, 254, 0.38)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(-10, -8); ctx.lineTo(-2, -1);
        ctx.moveTo(11, -8); ctx.lineTo(3, -1);
        ctx.stroke();

        // Gold cape clasps at shoulders
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-11, -11, 3.2, 0, Math.PI * 2);
        ctx.arc(10, -11, 3.2, 0, Math.PI * 2);
        ctx.fill();

        // Gold belt + center buckle
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(-15, 7, 30, 5);
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#92400e';
        ctx.lineWidth = 1.2;
        roundRectPath(ctx, -4, 6.2, 9, 6.5, 2);
        ctx.fill(); ctx.stroke();

        // Original lightning bolt emblem on chest
        drawLightningBadge(ctx, 2, -3, 1.0);

        // Neck & head
        ctx.fillStyle = '#d49a6a';
        ctx.fillRect(-4, -19, 8, 8);
        ctx.beginPath();
        ctx.arc(0, -27, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Styled dark hair + heroic wind-swept curl
        ctx.fillStyle = '#17111a';
        ctx.beginPath();
        ctx.arc(-1, -31, 16.5, Math.PI * 0.88, Math.PI * 2.08);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-15, -31);
        ctx.quadraticCurveTo(-7, -43, 6, -37);
        ctx.quadraticCurveTo(14, -40, 16, -31);
        ctx.closePath();
        ctx.fill();
        // Hero curl
        ctx.beginPath();
        ctx.moveTo(8, -36);
        ctx.quadraticCurveTo(19, -35, 14, -24);
        ctx.quadraticCurveTo(12, -31, 7, -31);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = 'rgba(226, 232, 240, 0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(-2, -35, 10, Math.PI * 1.15, Math.PI * 1.7);
        ctx.stroke();

        // Eyes & brows
        ctx.strokeStyle = '#1f1018';
        ctx.fillStyle = '#1f1018';
        ctx.lineWidth = 2;
        if (isHit) {
            ctx.beginPath();
            ctx.moveTo(0, -30); ctx.lineTo(5, -27.5); ctx.lineTo(0, -25);
            ctx.moveTo(13, -30); ctx.lineTo(8, -27.5); ctx.lineTo(13, -25);
            ctx.stroke();
        } else if (isHappy) {
            ctx.beginPath();
            ctx.arc(3.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(10.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
        } else if (blink) {
            ctx.beginPath();
            ctx.moveTo(1, -27.5); ctx.lineTo(6, -27.5);
            ctx.moveTo(8, -27.5); ctx.lineTo(13, -27.5);
            ctx.stroke();
        } else {
            ctx.beginPath();
            ctx.arc(4, -27.5, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.arc(11, -27.5, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(4.8, -28.3, 0.85, 0, Math.PI * 2);
            ctx.arc(11.8, -28.3, 0.85, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.strokeStyle = '#17111a';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        if (isDanger) {
            ctx.moveTo(1, -32.5); ctx.lineTo(6, -34.2);
            ctx.moveTo(8, -34.2); ctx.lineTo(13, -32.5);
        } else {
            ctx.moveTo(1, -32.5); ctx.lineTo(6.5, -31.8);
            ctx.moveTo(8, -31.8); ctx.lineTo(13.5, -32.8);
        }
        ctx.stroke();

        // Determined hero smile
        ctx.strokeStyle = '#5c1d2e';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isHit) {
            ctx.ellipse(7, -19.5, 4, 3, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#7f1d1d';
            ctx.fill(); ctx.stroke();
        } else if (isHappy) {
            ctx.fillStyle = '#fff';
            ctx.arc(7, -21, 5.2, 0.1, Math.PI * 0.9);
            ctx.fill(); ctx.stroke();
        } else {
            ctx.moveTo(3.5, -20);
            ctx.quadraticCurveTo(8, -17.5, 12, -21);
            ctx.stroke();
        }

        // Front arm + crimson wrist cuff (heroic flight reach forward!)
        ctx.strokeStyle = '#1d4ed8';
        ctx.lineWidth = 6.5;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isHappy) {
            ctx.moveTo(12, -9); ctx.lineTo(25, -28);
        } else {
            ctx.moveTo(12, -7); ctx.lineTo(27, -2 - flutter * 0.25);
        }
        ctx.stroke();
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(isHappy ? 25 : 27, isHappy ? -28 : -2 - flutter * 0.25, 4.4, 0, Math.PI * 2);
        ctx.fill();

        if (isDanger) {
            drawSweatDrop(ctx, -15, -36 + Math.sin(time * 10) * 1.5, 0.9);
        }

        // Triumphant golden burst & sparkles on good catch!
        if (isHappy) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 16px ' + FONT_STACK;
            ctx.textAlign = 'center';
            ctx.fillText('⚡', -24, -40);
            ctx.fillText('✨', 26, -42);
        }
    }

    // =========================================================
    // NORMAL GIRL CHARACTER ("සාමාන්‍ය ගැහැණු")
    // Flowing layered wind-swaying hair & side-swept ponytail
    // =========================================================
    function drawGirlHairBack(ctx, time, tilt, isDucking, isHappy, isHit) {
        const extraSpeed = Math.abs(tilt || 0) > 0.04 ? 2.4 : 1.0;
        const amp = GIRL_HAIR_SWAY_AMP * (isHit ? 1.5 : (isHappy ? 1.3 : 1.0));
        const sway1 = Math.sin(time * GIRL_HAIR_SWAY_SPEED * extraSpeed) * amp;
        const sway2 = Math.cos(time * GIRL_HAIR_SWAY_SPEED * 0.85 * extraSpeed + 0.7) * (amp * 0.8);
        const whipY = (tilt || 0) * 60;

        ctx.save();
        ctx.fillStyle = '#27161a';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.0;

        if (isDucking) {
            // Hair drapes forward gracefully while peeking at smartphone
            ctx.beginPath();
            ctx.moveTo(4, -22);
            ctx.bezierCurveTo(-18, -22 + sway1 * 0.25, -28, -2 + sway2 * 0.3, -24, 12 + sway1 * 0.35);
            ctx.quadraticCurveTo(-8, 16, 4, 8);
            ctx.quadraticCurveTo(10, -8, 4, -22);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Soft ponytail tip draping slightly forward near shoulder
            ctx.beginPath();
            ctx.moveTo(12, -16);
            ctx.quadraticCurveTo(22, -6 + sway2 * 0.25, 24, 8 + sway1 * 0.25);
            ctx.quadraticCurveTo(16, 8, 10, -4);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
        } else {
            // Flowing back layered hair trailing gently in the breeze
            ctx.beginPath();
            ctx.moveTo(-2, -38);
            ctx.bezierCurveTo(
                -22, -36 + sway1 * 0.3 + whipY * 0.25,
                -30 + sway2 * 0.6, -12 + sway1 * 0.45 + whipY * 0.5,
                -28 + sway1, 10 + whipY * 0.55
            );
            ctx.quadraticCurveTo(
                -17 + sway2 * 0.5, 16 + sway1 * 0.3,
                -9 + sway2 * 0.3, 6
            );
            ctx.quadraticCurveTo(-4, -10, -2, -38);
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Side-swept breezy ponytail ribbon tail
            ctx.beginPath();
            ctx.moveTo(-12, -26);
            ctx.bezierCurveTo(
                -28, -24 + sway2 * 0.5 + whipY * 0.35,
                -38 + sway1 * 0.85, -14 + sway1 * 0.6 + whipY * 0.55,
                -35 + sway2, -1 + whipY * 0.5
            );
            ctx.quadraticCurveTo(
                -26 + sway1 * 0.5, 3 + sway2 * 0.3,
                -16, -10
            );
            ctx.closePath();
            ctx.fill(); ctx.stroke();

            // Soft highlight strand across hair
            ctx.strokeStyle = 'rgba(255, 228, 230, 0.28)';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.moveTo(-12, -27);
            ctx.quadraticCurveTo(-24 + sway2 * 0.4, -18 + sway1 * 0.3, -29 + sway1 * 0.6, -8 + whipY * 0.35);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawGirlBody(ctx, player, time, state) {
        const isHit = state.isHit;
        const isHappy = state.isHappy;
        const isDanger = state.isDanger;
        const blink = state.blink;

        // Flowing wind-swaying hair behind body
        drawGirlHairBack(ctx, time, player.tilt || 0, player.isDucking, isHappy, isHit);

        if (player.isDucking) {
            // Subtle protective emerald arc
            ctx.save();
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
            ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.arc(4, 12, 42, Math.PI * 1.05, Math.PI * 1.95, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(4, 12, 40, 29, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Bent denim trousers
            ctx.fillStyle = '#334155';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            roundRectPath(ctx, -18, 13, 18, 14, 6);
            ctx.fill(); ctx.stroke();
            roundRectPath(ctx, -6, 9, 22, 11, 5);
            ctx.fill(); ctx.stroke();
            roundRectPath(ctx, 6, 16, 10, 14, 4);
            ctx.fill(); ctx.stroke();

            // Sneakers
            ctx.fillStyle = '#fff1f2';
            ctx.beginPath();
            ctx.ellipse(-15, 29, 8.5, 4.5, 0, 0, Math.PI * 2);
            ctx.ellipse(12, 30, 8.5, 4.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#f43f5e';
            ctx.fillRect(8, 28, 7, 2);

            // Crouched coral top with cream trim
            ctx.save();
            ctx.translate(-2, 4);
            ctx.rotate(0.26);
            ctx.fillStyle = '#e11d48';
            roundRectPath(ctx, -15, -15, 30, 26, 9);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#fef3c7';
            ctx.fillRect(-10, -14, 20, 4);
            ctx.restore();

            // Head peeking at glowing smartphone
            ctx.save();
            ctx.translate(10, -8);
            ctx.rotate(0.2);
            ctx.fillStyle = '#d49a6a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Phone glow onto face (zero per-frame gradient)
            ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
            ctx.beginPath();
            ctx.arc(10, 2, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
            ctx.beginPath();
            ctx.arc(13, 2, 8, 0, Math.PI * 2);
            ctx.fill();

            // Hair fringe & cute yellow hairpin
            ctx.fillStyle = '#241519';
            ctx.beginPath();
            ctx.arc(-2, -4, 16, Math.PI * 0.9, Math.PI * 2.04);
            ctx.fill();
            ctx.fillStyle = '#fde047';
            roundRectPath(ctx, -8, -14, 8, 3.6, 1.8);
            ctx.fill();

            // Cheeky eyes
            ctx.fillStyle = '#1f1018';
            ctx.beginPath();
            ctx.arc(5, 2, 2, 0, Math.PI * 2);
            ctx.arc(11, 2, 1.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#9f1239';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(5, 8); ctx.lineTo(10, 7.2);
            ctx.stroke();
            ctx.restore();

            // Glowing smartphone & thumb tap
            const tap = Math.sin(time * 24) * 1.6;
            ctx.save();
            ctx.translate(29, 2);
            ctx.rotate(-0.28);
            ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
            roundRectPath(ctx, -9, -14, 18, 28, 5);
            ctx.fill();
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 1.6;
            roundRectPath(ctx, -6, -11, 12, 22, 3);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e0f2fe';
            roundRectPath(ctx, -4, -8.5, 8, 16, 1.5);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-3, -6, 6, 3);
            ctx.fillRect(-3, -1, 4, 2);
            ctx.fillRect(-3, 3, 5, 2);
            ctx.restore();

            ctx.strokeStyle = '#d49a6a';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(10, 2);
            ctx.lineTo(24, 5 + tap * 0.5);
            ctx.stroke();

            drawSweatDrop(ctx, -6, -24 + Math.sin(time * 8) * 1.5, 0.9);

            ctx.font = '700 12px ' + FONT_STACK;
            ctx.fillStyle = '#047857';
            ctx.textAlign = 'center';
            ctx.fillText(player.duckLabelGirl || 'Phone බලනවා 📱', 6, -34);
            return;
        }

        // Upright / Idle / Happy / Hit / Danger pose
        const swing = isHappy ? 3 : Math.sin(time * 9.5) * 9;

        // Denim jeans legs
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 9;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(-5, 11); ctx.lineTo(-5 - swing, 28);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(5, 11); ctx.lineTo(5 + swing, 28);
        ctx.stroke();

        // Crisp pastel sneakers
        ctx.fillStyle = '#fff1f2';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(-4 - swing + 2, 30, 8, 4.3, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.ellipse(6 + swing + 2, 30, 8, 4.3, 0, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#f43f5e';
        ctx.fillRect(-8 - swing, 28.5, 6, 2);
        ctx.fillRect(2 + swing, 28.5, 6, 2);

        // Back arm
        ctx.strokeStyle = '#d49a6a';
        ctx.lineWidth = 5.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isHappy) {
            ctx.moveTo(-10, -9); ctx.lineTo(-23, -26);
        } else {
            ctx.moveTo(-10, -7); ctx.lineTo(-17 + swing * 0.4, 7);
        }
        ctx.stroke();

        // Stylish modern coral-pink top with subtle cream trim & waist curve
        ctx.fillStyle = '#e11d48';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 2.2;
        roundRectPath(ctx, -14, -13, 28, 26, 9);
        ctx.fill(); ctx.stroke();
        // Cream collar & hem detail
        ctx.fillStyle = '#fef3c7';
        roundRectPath(ctx, -8, -13, 16, 4.5, 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.fillRect(-10, -9, 4, 18);
        // Cute belt tie
        ctx.fillStyle = '#fbbf24';
        ctx.fillRect(-13, 8, 26, 3.2);

        // Neck & head
        ctx.fillStyle = '#d49a6a';
        ctx.fillRect(-4, -19, 8, 8);
        ctx.beginPath();
        ctx.arc(0, -27, 15.8, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();

        // Layered hair top + yellow hairpin + ponytail tie
        ctx.fillStyle = '#241519';
        ctx.beginPath();
        ctx.arc(-1, -31, 16.2, Math.PI * 0.9, Math.PI * 2.1);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(-14, -30);
        ctx.quadraticCurveTo(-5, -42, 8, -33);
        ctx.quadraticCurveTo(-1, -35, -14, -30);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.32)';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        ctx.arc(-1, -34, 9.5, Math.PI * 1.15, Math.PI * 1.7);
        ctx.stroke();

        // Hair tie scrunchie
        ctx.fillStyle = '#fbbf24';
        ctx.beginPath();
        ctx.arc(-13, -27, 3.6, 0, Math.PI * 2);
        ctx.fill();
        // Cute hairpin
        ctx.fillStyle = '#fde047';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = 1;
        roundRectPath(ctx, -6, -37, 8, 3.4, 1.7);
        ctx.fill(); ctx.stroke();

        // Tiny gold earring
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.arc(-10.5, -21, 2.4, 0, Math.PI * 2);
        ctx.stroke();

        // Soft cheek blush
        ctx.fillStyle = isHappy ? 'rgba(244, 63, 94, 0.38)' : 'rgba(244, 63, 94, 0.22)';
        ctx.beginPath();
        ctx.arc(-4, -22, 3.2, 0, Math.PI * 2);
        ctx.arc(10, -22, 3.0, 0, Math.PI * 2);
        ctx.fill();

        // Expressive blinking eyes
        ctx.strokeStyle = '#1f1018';
        ctx.fillStyle = '#1f1018';
        ctx.lineWidth = 2;
        if (isHit) {
            ctx.beginPath();
            ctx.moveTo(0, -30); ctx.lineTo(5, -27.5); ctx.lineTo(0, -25);
            ctx.moveTo(13, -30); ctx.lineTo(8, -27.5); ctx.lineTo(13, -25);
            ctx.stroke();
        } else if (isHappy) {
            ctx.beginPath();
            ctx.arc(3.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(10.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
            ctx.stroke();
        } else if (blink) {
            ctx.beginPath();
            ctx.moveTo(1, -27.5); ctx.lineTo(6, -27.5);
            ctx.moveTo(8, -27.5); ctx.lineTo(13, -27.5);
            ctx.stroke();
        } else {
            const glanceY = isDanger ? -1 : 0;
            ctx.beginPath();
            ctx.arc(4, -27.5 + glanceY, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.arc(11, -27.5 + glanceY, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(4.8, -28.3 + glanceY, 0.85, 0, Math.PI * 2);
            ctx.arc(11.8, -28.3 + glanceY, 0.85, 0, Math.PI * 2);
            ctx.fill();
        }

        // Gentle eyebrows
        ctx.strokeStyle = '#241519';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        if (isDanger) {
            ctx.moveTo(1, -32.5); ctx.lineTo(6, -34.5);
            ctx.moveTo(8, -34.5); ctx.lineTo(13, -32.5);
        } else {
            ctx.moveTo(1.5, -32.5); ctx.quadraticCurveTo(3.8, -34, 6, -32.5);
            ctx.moveTo(8.5, -32.5); ctx.quadraticCurveTo(10.8, -34, 13, -32.5);
        }
        ctx.stroke();

        // Warm smile
        ctx.strokeStyle = '#9f1239';
        ctx.lineWidth = 1.9;
        ctx.beginPath();
        if (isHit) {
            ctx.ellipse(7, -19.5, 3.8, 2.8, 0, 0, Math.PI * 2);
            ctx.fillStyle = '#7f1d1d';
            ctx.fill(); ctx.stroke();
        } else if (isDanger) {
            ctx.moveTo(4, -19.5);
            ctx.quadraticCurveTo(7.5, -22, 11, -19.5);
            ctx.stroke();
        } else if (isHappy) {
            ctx.fillStyle = '#fff';
            ctx.arc(7, -21, 5, 0.1, Math.PI * 0.9);
            ctx.fill(); ctx.stroke();
        } else {
            ctx.arc(7, -20.5, 4.1, 0.12, Math.PI * 0.88);
            ctx.stroke();
        }

        // Front arm + tiny bangle
        ctx.strokeStyle = '#d49a6a';
        ctx.lineWidth = 5.8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        if (isHappy) {
            ctx.moveTo(11, -9); ctx.lineTo(24, -26);
        } else {
            ctx.moveTo(11, -7); ctx.lineTo(21 - swing * 0.25, 4);
        }
        ctx.stroke();
        ctx.strokeStyle = '#e11d48';
        ctx.lineWidth = 8.5;
        ctx.beginPath();
        ctx.moveTo(9, -8); ctx.lineTo(14.5, -5);
        ctx.stroke();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        if (isHappy) {
            ctx.moveTo(18, -22); ctx.lineTo(23, -19);
        } else {
            ctx.moveTo(16 - swing * 0.2, 0); ctx.lineTo(20 - swing * 0.2, 4);
        }
        ctx.stroke();

        if (isDanger) {
            drawSweatDrop(ctx, -15, -36 + Math.sin(time * 10) * 1.5, 0.9);
        }

        if (isHappy) {
            ctx.fillStyle = '#fbbf24';
            ctx.font = 'bold 14px ' + FONT_STACK;
            ctx.textAlign = 'center';
            ctx.fillText('✨', -22, -38);
            ctx.fillText('✨', 24, -40);
        }
    }

    // =========================================================
    // DETAILED PLAYER CHARACTER (left side)
    // =========================================================
    function drawPlayer(ctx, player, time) {
        ctx.save();
        ctx.translate(player.x, player.y);

        // Soft invulnerability pulse
        if (player.invulnerableTimer > 0) {
            ctx.globalAlpha = 0.56 + Math.sin(time * 14) * 0.24;
        }

        // Cooldown arc cleanly around feet while recharging
        if (player.duckCooldown > 0 && !player.isDucking) {
            const frac = Math.max(0, Math.min(1, 1 - player.duckCooldown / player.duckCooldownDuration));
            ctx.strokeStyle = 'rgba(180, 83, 9, 0.25)';
            ctx.lineWidth = 4;
            ctx.beginPath();
            ctx.arc(0, 32, 34, 0, Math.PI * 2);
            ctx.stroke();
            ctx.strokeStyle = '#f59e0b';
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.arc(0, 32, 34, -Math.PI / 2, -Math.PI / 2 + frac * Math.PI * 2);
            ctx.stroke();
        }

        // Active Airplane Mode 1-hit shield ring on player
        if (player.hasShield) {
            ctx.save();
            const pulse = 0.72 + Math.sin(time * 5.2) * 0.2;
            ctx.strokeStyle = 'rgba(6, 182, 212, ' + pulse.toFixed(2) + ')';
            ctx.fillStyle = 'rgba(34, 211, 238, 0.14)';
            ctx.lineWidth = 3.2;
            ctx.beginPath();
            ctx.arc(0, -2, 42, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Tiny shield badge at top-right of ring
            ctx.font = '16px ' + FONT_STACK;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('🛡️', 30, -30);
            ctx.restore();
        }

        const isCapeHero = player.avatar === 'capeHero';
        const heroHover = isCapeHero ? ((player.isDucking ? 12 : 18) + Math.sin(time * 4.4) * 3.8) : 0;

        if (isCapeHero) {
            // Smaller, softer oval contact shadow on the lane floor while hero flies above
            const shadowScale = Math.max(0.65, 1 - heroHover * 0.012);
            drawContactShadow(ctx, 0, 32, 19 * shadowScale, 5.8 * shadowScale, 0.16);
        } else {
            drawContactShadow(ctx, 0, 32, player.isDucking ? 31 : 23, 8, 0.25);
        }

        // Squash & stretch / tilt from lane switches, hit knockback, or happy bounce
        const isHit = player.hitTimer > 0;
        const isHappy = player.happyTimer > 0;
        const isDanger = player.inDanger && !player.isDucking && !isHit;
        const blink = !player.isDucking && !isHit && !isHappy && (time % 3.6) > 3.45;

        const breath = player.isDucking ? 0 : Math.sin(time * 5) * 1.6;
        const happyBounce = isHappy ? Math.abs(Math.sin(time * 18)) * 9 : 0;
        const idleBounce = (player.isDucking || isCapeHero) ? 0 : Math.abs(Math.sin(time * 9.5)) * 2.5;
        ctx.translate(isHit ? -8 : 0, -heroHover - idleBounce - happyBounce + breath * 0.5);

        const flightLean = (isCapeHero && !player.isDucking && !isHit) ? 0.11 : 0;
        const tilt = isHit ? -0.22 : (flightLean + (player.tilt || 0) * (isCapeHero ? 1.3 : 1));
        ctx.rotate(tilt);

        const sx = player.squashX || 1;
        const sy = player.squashY || 1;
        ctx.scale(sx, sy);

        if (player.avatar === 'capeHero') {
            drawCapeHeroBody(ctx, player, time, {
                isHit: isHit,
                isHappy: isHappy,
                isDanger: isDanger,
                blink: blink
            });
            ctx.restore();
            return;
        }

        if (player.avatar === 'girl') {
            drawGirlBody(ctx, player, time, {
                isHit: isHit,
                isHappy: isHappy,
                isDanger: isDanger,
                blink: blink
            });
            ctx.restore();
            return;
        }

        if (player.isDucking) {
            // Subtle protective emerald arc
            ctx.save();
            ctx.strokeStyle = 'rgba(16, 185, 129, 0.65)';
            ctx.fillStyle = 'rgba(16, 185, 129, 0.14)';
            ctx.lineWidth = 2.5;
            ctx.beginPath();
            ctx.arc(4, 12, 42, Math.PI * 1.05, Math.PI * 1.95, false);
            ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(4, 12, 40, 29, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();

            // Realistic crouch: knees bent forward
            ctx.fillStyle = '#1e3a5f';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            // Back leg bent
            roundRectPath(ctx, -18, 13, 18, 14, 6);
            ctx.fill(); ctx.stroke();
            // Front thigh + calf
            roundRectPath(ctx, -6, 9, 22, 11, 5);
            ctx.fill(); ctx.stroke();
            roundRectPath(ctx, 6, 16, 10, 14, 4);
            ctx.fill(); ctx.stroke();

            // Sneakers
            ctx.fillStyle = '#f8fafc';
            ctx.beginPath();
            ctx.ellipse(-15, 29, 8.5, 4.5, 0, 0, Math.PI * 2);
            ctx.ellipse(12, 30, 8.5, 4.5, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#e11d48';
            ctx.fillRect(8, 28, 7, 2);

            // Hunched torso (collared teal tee + fold line)
            ctx.save();
            ctx.translate(-2, 4);
            ctx.rotate(0.28);
            ctx.fillStyle = '#0f766e';
            roundRectPath(ctx, -16, -15, 32, 26, 9);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#ffd166';
            ctx.fillRect(-10, -14, 20, 4);
            ctx.strokeStyle = 'rgba(255,255,255,0.22)';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(-6, -4); ctx.lineTo(6, 2);
            ctx.stroke();
            ctx.restore();

            // Head bent toward glowing phone
            ctx.save();
            ctx.translate(10, -8);
            ctx.rotate(0.22);
            ctx.fillStyle = '#d49a6a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Soft blue-white screen glow onto face (zero per-frame gradient)
            ctx.fillStyle = 'rgba(125, 211, 252, 0.24)';
            ctx.beginPath();
            ctx.arc(10, 2, 14, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(186, 230, 253, 0.26)';
            ctx.beginPath();
            ctx.arc(13, 2, 8, 0, Math.PI * 2);
            ctx.fill();

            // Layered hair + warm highlight
            ctx.fillStyle = '#1f1612';
            ctx.beginPath();
            ctx.arc(-2, -4, 16, Math.PI * 0.9, Math.PI * 2.02);
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 237, 213, 0.25)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-3, -7, 10, Math.PI * 1.15, Math.PI * 1.7);
            ctx.stroke();

            // Cheeky focused eyes looking down at phone
            ctx.fillStyle = '#1f1018';
            ctx.beginPath();
            ctx.arc(5, 2, 2, 0, Math.PI * 2);
            ctx.arc(11, 2, 1.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = '#1f1612';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(2, -2); ctx.lineTo(8, -1);
            ctx.moveTo(9, -1.5); ctx.lineTo(13.5, -2.5);
            ctx.stroke();
            // Focused little smirk
            ctx.strokeStyle = '#5c1d2e';
            ctx.lineWidth = 1.6;
            ctx.beginPath();
            ctx.moveTo(5, 8); ctx.lineTo(10, 7.2);
            ctx.stroke();
            ctx.restore();

            // Detailed smartphone & animated thumb-tap
            const tap = Math.sin(time * 24) * 1.6;
            ctx.save();
            ctx.translate(29, 2);
            ctx.rotate(-0.28);
            // Glow aura
            ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
            roundRectPath(ctx, -9, -14, 18, 28, 5);
            ctx.fill();
            // Body
            ctx.fillStyle = '#0f172a';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 1.6;
            roundRectPath(ctx, -6, -11, 12, 22, 3);
            ctx.fill(); ctx.stroke();
            // Bright screen
            ctx.fillStyle = '#e0f2fe';
            roundRectPath(ctx, -4, -8.5, 8, 16, 1.5);
            ctx.fill();
            ctx.fillStyle = '#38bdf8';
            ctx.fillRect(-3, -6, 6, 3);
            ctx.fillRect(-3, -1, 4, 2);
            ctx.fillRect(-3, 3, 5, 2);
            ctx.restore();

            // Arm + tapping thumb
            ctx.strokeStyle = '#d49a6a';
            ctx.lineWidth = 6;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(10, 2);
            ctx.lineTo(24, 5 + tap * 0.5);
            ctx.stroke();

            // Sweat drop pretending to be super busy
            drawSweatDrop(ctx, -6, -24 + Math.sin(time * 8) * 1.5, 0.9);

            // Mini status label
            ctx.font = '700 12px ' + FONT_STACK;
            ctx.fillStyle = '#047857';
            ctx.textAlign = 'center';
            ctx.fillText(player.duckLabelNormal || 'Phone බලනවා 📱', 6, -34);
        } else {
            // Upright / Idle / Happy / Hit / Danger pose
            const swing = isHappy ? 3 : Math.sin(time * 9.5) * 9;

            // Legs (jeans)
            ctx.strokeStyle = '#1e3a5f';
            ctx.lineWidth = 9.5;
            ctx.lineCap = 'round';
            ctx.beginPath();
            ctx.moveTo(-5, 11); ctx.lineTo(-5 - swing, 28);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(5, 11); ctx.lineTo(5 + swing, 28);
            ctx.stroke();

            // Sneaker outlines & trim
            ctx.fillStyle = '#f8fafc';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            ctx.ellipse(-4 - swing + 2, 30, 8, 4.3, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.beginPath();
            ctx.ellipse(6 + swing + 2, 30, 8, 4.3, 0, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();
            ctx.fillStyle = '#0f766e';
            ctx.fillRect(-8 - swing, 28.5, 6, 2);
            ctx.fillRect(2 + swing, 28.5, 6, 2);

            // Back arm
            ctx.strokeStyle = '#d49a6a';
            ctx.lineWidth = 6.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (isHappy) {
                ctx.moveTo(-11, -9); ctx.lineTo(-24, -26);
            } else {
                ctx.moveTo(-11, -7); ctx.lineTo(-18 + swing * 0.4, 7);
            }
            ctx.stroke();

            // Collared teal tee torso
            ctx.fillStyle = '#0f766e';
            ctx.strokeStyle = OUTLINE;
            ctx.lineWidth = 2.2;
            roundRectPath(ctx, -15, -13, 30, 27, 9);
            ctx.fill(); ctx.stroke();
            // Shirt highlight & fold
            ctx.fillStyle = 'rgba(255,255,255,0.16)';
            ctx.fillRect(-11, -10, 5, 20);
            // Yellow collar
            ctx.fillStyle = '#ffd166';
            roundRectPath(ctx, -9, -13, 18, 5, 2);
            ctx.fill();

            // Neck & head
            ctx.fillStyle = '#d49a6a';
            ctx.fillRect(-4, -19, 8, 8);
            ctx.beginPath();
            ctx.arc(0, -27, 16, 0, Math.PI * 2);
            ctx.fill(); ctx.stroke();

            // Layered hair + warm highlight
            ctx.fillStyle = '#1f1612';
            ctx.beginPath();
            ctx.arc(-1, -31, 16.5, Math.PI * 0.9, Math.PI * 2.08);
            ctx.fill();
            ctx.beginPath();
            ctx.moveTo(-15, -31);
            ctx.quadraticCurveTo(-8, -42, 4, -36);
            ctx.quadraticCurveTo(11, -39, 15, -31);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = 'rgba(255, 237, 213, 0.25)';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(-2, -35, 10, Math.PI * 1.15, Math.PI * 1.7);
            ctx.stroke();

            // Soft cheek blush when happy
            if (isHappy) {
                ctx.fillStyle = 'rgba(244, 63, 94, 0.3)';
                ctx.beginPath();
                ctx.arc(-4, -22, 3.5, 0, Math.PI * 2);
                ctx.arc(10, -22, 3.5, 0, Math.PI * 2);
                ctx.fill();
            }

            // Eyes reacting to state
            ctx.strokeStyle = '#1f1018';
            ctx.fillStyle = '#1f1018';
            ctx.lineWidth = 2;
            if (isHit) {
                // Wincing > <
                ctx.beginPath();
                ctx.moveTo(0, -30); ctx.lineTo(5, -27.5); ctx.lineTo(0, -25);
                ctx.moveTo(13, -30); ctx.lineTo(8, -27.5); ctx.lineTo(13, -25);
                ctx.stroke();
            } else if (isHappy) {
                // Joyful ^ ^
                ctx.beginPath();
                ctx.arc(3.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(10.5, -27, 3, Math.PI * 1.1, Math.PI * 1.9);
                ctx.stroke();
            } else if (blink) {
                ctx.beginPath();
                ctx.moveTo(1, -27.5); ctx.lineTo(6, -27.5);
                ctx.moveTo(8, -27.5); ctx.lineTo(13, -27.5);
                ctx.stroke();
            } else {
                const glanceY = isDanger ? -1 : 0;
                ctx.beginPath();
                ctx.arc(4, -27.5 + glanceY, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
                ctx.arc(11, -27.5 + glanceY, isDanger ? 2.6 : 2.3, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(4.8, -28.3 + glanceY, 0.85, 0, Math.PI * 2);
                ctx.arc(11.8, -28.3 + glanceY, 0.85, 0, Math.PI * 2);
                ctx.fill();
            }

            // Eyebrows
            ctx.strokeStyle = '#1f1612';
            ctx.lineWidth = 1.8;
            ctx.beginPath();
            if (isDanger) {
                ctx.moveTo(1, -32.5); ctx.lineTo(6, -34.5);
                ctx.moveTo(8, -34.5); ctx.lineTo(13, -32.5);
            } else if (isHappy) {
                ctx.moveTo(1, -33.5); ctx.lineTo(6, -34.5);
                ctx.moveTo(8, -34.5); ctx.lineTo(13, -33.5);
            } else {
                ctx.moveTo(1.5, -32.5); ctx.lineTo(6, -32.5);
                ctx.moveTo(8.5, -32.5); ctx.lineTo(13, -32.5);
            }
            ctx.stroke();

            // Mouth
            ctx.strokeStyle = '#5c1d2e';
            ctx.lineWidth = 2;
            ctx.beginPath();
            if (isHit) {
                ctx.ellipse(7, -19.5, 4, 3, 0, 0, Math.PI * 2);
                ctx.fillStyle = '#7f1d1d';
                ctx.fill();
                ctx.stroke();
            } else if (isDanger) {
                ctx.moveTo(4, -19.5);
                ctx.quadraticCurveTo(7.5, -22, 11, -19.5);
                ctx.stroke();
            } else if (isHappy) {
                ctx.fillStyle = '#fff';
                ctx.arc(7, -21, 5.2, 0.1, Math.PI * 0.9);
                ctx.fill(); ctx.stroke();
            } else {
                ctx.arc(7, -20.5, 4.2, 0.1, Math.PI * 0.9);
                ctx.stroke();
            }

            // Front arm + wristwatch
            ctx.strokeStyle = '#d49a6a';
            ctx.lineWidth = 6.2;
            ctx.lineCap = 'round';
            ctx.beginPath();
            if (isHappy) {
                ctx.moveTo(12, -9); ctx.lineTo(25, -26);
            } else {
                ctx.moveTo(12, -7); ctx.lineTo(22 - swing * 0.25, 4);
            }
            ctx.stroke();
            // Tee sleeve
            ctx.strokeStyle = '#0f766e';
            ctx.lineWidth = 9;
            ctx.beginPath();
            ctx.moveTo(10, -8); ctx.lineTo(16, -5);
            ctx.stroke();
            // Wristwatch
            ctx.fillStyle = '#0f172a';
            if (isHappy) {
                ctx.fillRect(19, -22, 5, 4);
            } else {
                ctx.fillRect(16 - swing * 0.2, -1, 4.5, 5.5);
                ctx.fillStyle = '#38bdf8';
                ctx.fillRect(17 - swing * 0.2, 0.5, 2.5, 2.5);
            }

            // Danger sweat drop
            if (isDanger) {
                drawSweatDrop(ctx, -15, -36 + Math.sin(time * 10) * 1.5, 0.9);
            }

            // Warm golden sparkles when happy!
            if (isHappy) {
                ctx.fillStyle = '#fbbf24';
                ctx.font = 'bold 14px ' + FONT_STACK;
                ctx.textAlign = 'center';
                ctx.fillText('✨', -22, -38);
                ctx.fillText('✨', 24, -40);
            }
        }

        ctx.restore();
    }

    function drawSpeechBubble(ctx, q, showSpeakerTag, time) {
        const isGood = q.kind === 'good';
        const t = time || 0;
        const phase = (t * 0.65 + (q.id || 0) * 0.17) % 1;
        const pulse = 0.5 + 0.5 * Math.sin(t * 5.2 + (q.id || 0));

        ctx.save();
        if (typeof q.fadeAlpha === 'number') {
            ctx.globalAlpha = Math.max(0, Math.min(1, q.fadeAlpha));
        }
        ctx.font = '700 16px ' + FONT_STACK;
        // Cache wrapped lines & measured bubble box once per text (avoids 60fps Sinhala shaping overhead)
        if (q._cachedText !== q.text) {
            const maxTextW = 240;
            const measuredLines = wrapSinhalaText(ctx, q.text, maxTextW);
            let widestLine = 0;
            for (let i = 0; i < measuredLines.length; i++) {
                const w = ctx.measureText(measuredLines[i]).width;
                if (w > widestLine) widestLine = w;
            }
            q._cachedText = q.text;
            q._cachedLines = measuredLines;
            q._cachedBw = Math.max(150, Math.min(300, widestLine + 30 + 32));
            q._cachedBh = measuredLines.length > 1 ? 58 : 44;
        }
        const lines = q._cachedLines;
        const iconPad = 30;
        const bw = q._cachedBw;
        const bh = q._cachedBh;
        const bx = q.x - bw / 2;
        const by = q.y - bh / 2;

        // Subtle animated outer ring pulse (zero shadowBlur / filter for smooth Android Chrome)
        if (isGood) {
            const outerAlpha = (0.16 + pulse * 0.16).toFixed(2);
            ctx.fillStyle = 'rgba(16, 185, 129, ' + outerAlpha + ')';
            roundRectPath(ctx, bx - 5.5, by - 5.5, bw + 11, bh + 11, 21);
            ctx.fill();
            ctx.fillStyle = '#fefce8';
            roundRectPath(ctx, bx - 2, by - 2, bw + 4, bh + 4, 18);
            ctx.fill();
        } else {
            const badAlpha = (0.11 + pulse * 0.14).toFixed(2);
            ctx.fillStyle = 'rgba(239, 68, 68, ' + badAlpha + ')';
            roundRectPath(ctx, bx - 4, by - 4, bw + 8, bh + 8, 19);
            ctx.fill();
            ctx.fillStyle = 'rgba(127, 29, 29, 0.16)';
            roundRectPath(ctx, bx + 2.5, by + 3.5, bw, bh, 16);
            ctx.fill();
        }

        // Smooth phase-shifted same-color gradient border
        const gx0 = bx - bw * (0.4 + phase * 0.6);
        const gx1 = bx + bw * (1.4 - phase * 0.6);
        const borderGrad = ctx.createLinearGradient(gx0, by, gx1, by + bh);
        if (isGood) {
            borderGrad.addColorStop(0, '#047857');
            borderGrad.addColorStop(0.28, '#10b981');
            borderGrad.addColorStop(0.5, '#86efac');
            borderGrad.addColorStop(0.75, '#10b981');
            borderGrad.addColorStop(1, '#047857');
        } else {
            borderGrad.addColorStop(0, '#991b1b');
            borderGrad.addColorStop(0.28, '#ef4444');
            borderGrad.addColorStop(0.5, '#fb7185');
            borderGrad.addColorStop(0.75, '#ef4444');
            borderGrad.addColorStop(1, '#991b1b');
        }

        ctx.fillStyle = isGood ? '#ecfdf5' : '#fff1f2';
        ctx.strokeStyle = borderGrad;
        ctx.lineWidth = 3.8;
        roundRectPath(ctx, bx, by, bw, bh, 16);
        ctx.fill();
        ctx.stroke();

        if (isGood) {
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.68)';
            ctx.lineWidth = 1.4;
            roundRectPath(ctx, bx + 3.5, by + 3.5, bw - 7, bh - 7, 13);
            ctx.stroke();
        }

        // Tail toward right (speaker side) using same shimmering border gradient
        ctx.fillStyle = isGood ? '#ecfdf5' : '#fff1f2';
        ctx.beginPath();
        ctx.moveTo(bx + bw - 22, by + bh - 2);
        ctx.lineTo(bx + bw - 6, by + bh + 9);
        ctx.lineTo(bx + bw - 10, by + bh - 2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = borderGrad;
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(bx + bw - 22, by + bh - 1);
        ctx.lineTo(bx + bw - 6, by + bh + 9);
        ctx.lineTo(bx + bw - 10, by + bh - 1);
        ctx.stroke();

        // Mark badge (good = star, bad = warning !)
        const markX = bx + 20;
        const markY = by + bh / 2;
        ctx.fillStyle = isGood ? '#059669' : '#dc2626';
        ctx.beginPath();
        ctx.arc(markX, markY, 11.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = isGood ? '#fde047' : '#ffffff';
        ctx.font = '800 14px ' + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(isGood ? '★' : '!', markX, markY + 0.5);

        // Text lines
        ctx.fillStyle = isGood ? '#064e3b' : '#7f1d1d';
        ctx.font = '700 16px ' + FONT_STACK;
        const textCenterX = bx + iconPad + (bw - iconPad - 6) / 2;
        const availableTextW = bw - iconPad - 18;
        if (lines.length === 1) {
            ctx.fillText(lines[0], textCenterX, by + bh / 2 + 1, availableTextW);
        } else {
            ctx.fillText(lines[0], textCenterX, by + bh / 2 - 9, availableTextW);
            ctx.fillText(lines[1], textCenterX, by + bh / 2 + 11, availableTextW);
        }

        // Source speaker pill badge in "all" mode
        if (showSpeakerTag) {
            const tagText = q.speakerIcon + ' ' + q.speakerLabel;
            ctx.font = '700 11px ' + FONT_STACK;
            const tw = Math.max(66, ctx.measureText(tagText).width + 14);
            const tx = bx + 10;
            const ty = by - 14;
            const tagColors = {
                auntie: '#9d174d',
                couple: '#be185d',
                friend: '#1d4ed8'
            };
            ctx.fillStyle = tagColors[q.source] || '#475569';
            roundRectPath(ctx, tx, ty, tw, 18, 9);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.fillText(tagText, tx + tw / 2, ty + 9.5);
        }

        ctx.restore();
    }

    function drawFloatingTexts(ctx, popups) {
        for (let i = 0; i < popups.length; i++) {
            const p = popups[i];
            const alpha = Math.max(0, Math.min(1, p.timer / p.maxTimer));
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.font = '800 21px ' + FONT_STACK;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.lineWidth = 5;
            ctx.strokeStyle = '#fffdf7';
            ctx.strokeText(p.text, p.x, p.y);
            ctx.fillStyle = p.color;
            ctx.fillText(p.text, p.x, p.y);
            ctx.restore();
        }
    }

    function drawParticles(ctx, particles) {
        for (let i = 0; i < particles.length; i++) {
            const pt = particles[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0, pt.timer / pt.maxTimer);
            ctx.fillStyle = pt.color;
            ctx.beginPath();
            ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    // Reusable full-body character preview renderer (HiDPI, unclipped cape & hair)
    function renderCharacterPreview(canvas, avatarId, animTime, isLocked) {
        if (!canvas || !canvas.getContext) return;
        const rectW = canvas.clientWidth || parseInt(canvas.getAttribute('width'), 10) || 110;
        const rectH = canvas.clientHeight || parseInt(canvas.getAttribute('height'), 10) || 96;
        const dpr = Math.min(global.devicePixelRatio || 1, 2);
        const targetW = Math.max(1, Math.round(rectW * dpr));
        const targetH = Math.max(1, Math.round(rectH * dpr));
        if (canvas.width !== targetW || canvas.height !== targetH) {
            canvas.width = targetW;
            canvas.height = targetH;
        }

        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, rectW, rectH);

        // Compute scale so full head-to-shoes + flying cape + hover shadow fit with zero clipping
        const scale = avatarId === 'capeHero' ? Math.min(rectW / 132, rectH / 118) : Math.min(rectW / 108, rectH / 92);
        const centerX = avatarId === 'capeHero' ? rectW * 0.6 : (avatarId === 'girl' ? rectW * 0.55 : rectW * 0.5);
        const baseY = avatarId === 'capeHero' ? rectH * 0.67 : rectH * 0.6;

        ctx.save();
        if (isLocked) {
            ctx.globalAlpha = 0.42;
        }
        ctx.translate(centerX, baseY);
        ctx.scale(scale, scale);

        const fakePlayer = {
            x: 0,
            y: 0,
            avatar: avatarId,
            isDucking: false,
            duckCooldown: 0,
            duckCooldownDuration: 3.5,
            invulnerableTimer: 0,
            hitTimer: 0,
            happyTimer: 0,
            inDanger: false,
            tilt: 0,
            squashX: 1,
            squashY: 1
        };
        drawPlayer(ctx, fakePlayer, animTime || 0);
        ctx.restore();

        if (isLocked) {
            ctx.save();
            ctx.fillStyle = 'rgba(30, 41, 59, 0.22)';
            roundRectPath(ctx, 2, 2, rectW - 4, rectH - 4, 10);
            ctx.fill();
            ctx.restore();
        }
    }

    // Matching Canvas 2D vector I.$.I monogram crest (220x96 geometry, ready for 1080x1080 Share Score Card)
    function drawISILogo(ctx, x, y, width) {
        const w = width || 220;
        const scale = w / 220;
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(scale, scale);

        const bgGrad = ctx.createLinearGradient(0, 0, 0, 96);
        bgGrad.addColorStop(0, '#241e18');
        bgGrad.addColorStop(1, '#0e0b09');

        const goldGrad = ctx.createLinearGradient(0, 0, 220, 96);
        goldGrad.addColorStop(0, '#fff2b2');
        goldGrad.addColorStop(0.35, '#f3c65f');
        goldGrad.addColorStop(0.68, '#c9932e');
        goldGrad.addColorStop(1, '#fbe08a');

        // Obsidian rounded crest + gold border
        roundRectPath(ctx, 4, 4, 212, 88, 20);
        ctx.fillStyle = bgGrad;
        ctx.fill();
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 2.6;
        ctx.stroke();

        // Subtle inner hairline border
        ctx.save();
        ctx.globalAlpha = 0.30;
        roundRectPath(ctx, 11, 11, 198, 74, 14);
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = goldGrad;

        // Top & bottom center micro diamonds
        ctx.beginPath();
        ctx.moveTo(110, 7); ctx.lineTo(114, 11); ctx.lineTo(110, 15); ctx.lineTo(106, 11); ctx.closePath();
        ctx.moveTo(110, 81); ctx.lineTo(114, 85); ctx.lineTo(110, 89); ctx.lineTo(106, 85); ctx.closePath();
        ctx.fill();

        // Left serifed I pillar (centered at x=52)
        ctx.beginPath();
        ctx.moveTo(40, 26); ctx.lineTo(64, 26); ctx.lineTo(64, 31); ctx.lineTo(55.5, 31);
        ctx.lineTo(55.5, 65); ctx.lineTo(64, 65); ctx.lineTo(64, 70); ctx.lineTo(40, 70);
        ctx.lineTo(40, 65); ctx.lineTo(48.5, 65); ctx.lineTo(48.5, 31); ctx.lineTo(40, 31);
        ctx.closePath();
        ctx.fill();

        // Right serifed I pillar (centered at x=168)
        ctx.beginPath();
        ctx.moveTo(156, 26); ctx.lineTo(180, 26); ctx.lineTo(180, 31); ctx.lineTo(171.5, 31);
        ctx.lineTo(171.5, 65); ctx.lineTo(180, 65); ctx.lineTo(180, 70); ctx.lineTo(156, 70);
        ctx.lineTo(156, 65); ctx.lineTo(164.5, 65); ctx.lineTo(164.5, 31); ctx.lineTo(156, 31);
        ctx.closePath();
        ctx.fill();

        // Baseline diamond dots (77,66) & (143,66)
        ctx.beginPath();
        ctx.moveTo(77, 61); ctx.lineTo(82, 66); ctx.lineTo(77, 71); ctx.lineTo(72, 66); ctx.closePath();
        ctx.moveTo(143, 61); ctx.lineTo(148, 66); ctx.lineTo(143, 71); ctx.lineTo(138, 66); ctx.closePath();
        ctx.fill();

        // Interwoven center $ monogram
        roundRectPath(ctx, 107.5, 19, 5, 58, 2.5);
        ctx.fill();

        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(124, 35);
        ctx.bezierCurveTo(124, 24, 96, 24, 96, 36);
        ctx.bezierCurveTo(96, 46, 124, 50, 124, 60);
        ctx.bezierCurveTo(124, 72, 96, 72, 96, 61);
        ctx.strokeStyle = '#18130f';
        ctx.lineWidth = 11;
        ctx.stroke();
        ctx.strokeStyle = goldGrad;
        ctx.lineWidth = 6.5;
        ctx.stroke();

        ctx.restore();
    }

    function drawPowerupBubble(ctx, q, time) {
        const kind = q.powerupKind; // 'heal' | 'shield' | 'battery'
        const t = time || 0;
        const bob = Math.sin(t * 5.5 + (q.id || 0)) * 4;
        const pulse = 0.5 + 0.5 * Math.sin(t * 6.0 + (q.id || 0));
        const shift = (t * 0.8 + (q.id || 0) * 0.21) % 1;
        const x = q.x;
        const y = q.y + bob;

        const palettes = {
            heal: {
                ring: '#f43f5e',
                haloRGB: '244, 63, 94',
                bg: '#fff1f2',
                icon: '🍵',
                tag: '+1 ❤️',
                rainbow: true,
                stops: ['#ef4444', '#f59e0b', '#facc15', '#22c55e', '#06b6d4', '#6366f1', '#ec4899', '#ef4444'],
                sparkle: '#fde047'
            },
            shield: {
                ring: '#06b6d4',
                haloRGB: '34, 211, 238',
                bg: '#ecfeff',
                icon: '🛡️',
                tag: '1-HIT',
                rainbow: false,
                stops: ['#0284c7', '#06b6d4', '#5eead4', '#06b6d4', '#0284c7'],
                sparkle: '#67e8f9'
            },
            battery: {
                ring: '#eab308',
                haloRGB: '250, 204, 21',
                bg: '#fefce8',
                icon: '⚡',
                tag: '100%',
                rainbow: false,
                stops: ['#d97706', '#eab308', '#fef08a', '#eab308', '#d97706'],
                sparkle: '#fde047'
            }
        };
        const pal = palettes[kind] || palettes.battery;

        ctx.save();
        if (typeof q.fadeAlpha === 'number') {
            ctx.globalAlpha = Math.max(0, Math.min(1, q.fadeAlpha));
        }

        // Cache pill width once per label
        ctx.font = '800 14px ' + FONT_STACK;
        const labelText = q.label || pal.tag;
        if (q._cachedLabel !== labelText) {
            q._cachedLabel = labelText;
            q._cachedPw = Math.max(122, Math.min(200, ctx.measureText(labelText).width + 60));
        }
        const bw = q._cachedPw;
        const bh = 44;
        const bx = x - bw / 2;
        const by = y - bh / 2;

        // Soft pulsing outer halo (plain rounded rect + circle — zero shadowBlur)
        ctx.fillStyle = 'rgba(' + pal.haloRGB + ', ' + (0.14 + pulse * 0.14).toFixed(2) + ')';
        roundRectPath(ctx, bx - 5, by - 5, bw + 10, bh + 10, 26);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(bx + 22, y, 27 + pulse * 3, 0, Math.PI * 2);
        ctx.fill();

        // Phase-shifted animated border gradient (rainbow for +1 Heart, same-color shimmer for others)
        const gx0 = bx - bw * (0.45 + shift * 0.6);
        const gx1 = bx + bw * (1.45 - shift * 0.6);
        const borderGrad = ctx.createLinearGradient(gx0, by, gx1, by + bh);
        const stopCount = pal.stops.length;
        for (let i = 0; i < stopCount; i++) {
            borderGrad.addColorStop(i / (stopCount - 1), pal.stops[i]);
        }

        ctx.fillStyle = pal.bg;
        ctx.strokeStyle = borderGrad;
        ctx.lineWidth = pal.rainbow ? 4.2 : 3.8;
        roundRectPath(ctx, bx, by, bw, bh, 22);
        ctx.fill();
        ctx.stroke();

        // Orb icon circle
        ctx.fillStyle = pal.ring;
        ctx.beginPath();
        ctx.arc(bx + 22, y, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.font = '18px ' + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pal.icon, bx + 22, y + 1);

        // Label text (crisp dark ink on all themes including Beach & Night)
        ctx.fillStyle = '#1e293b';
        ctx.font = '800 14px ' + FONT_STACK;
        ctx.fillText(labelText, bx + 42 + (bw - 50) / 2, y + 1, bw - 54);

        // 2 tiny lightweight animated sparkle dots (zero blur)
        const spAlpha = 0.55 + 0.45 * Math.sin(t * 9 + (q.id || 0));
        ctx.fillStyle = pal.sparkle;
        ctx.globalAlpha = spAlpha * (typeof q.fadeAlpha === 'number' ? q.fadeAlpha : 1);
        ctx.beginPath();
        ctx.arc(bx + bw - 6, by + 2 + Math.sin(t * 7) * 1.5, 3.1, 0, Math.PI * 2);
        ctx.arc(bx + 8, by + bh - 2 - Math.cos(t * 6.5) * 1.5, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }

    function generateShareScoreCard(data) {
        const size = 1080;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');

        // Rich warm luxury background
        const bg = ctx.createLinearGradient(0, 0, size, size);
        bg.addColorStop(0, '#ff9a3c');
        bg.addColorStop(0.55, '#be185d');
        bg.addColorStop(1, '#4c0519');
        ctx.fillStyle = bg;
        ctx.fillRect(0, 0, size, size);

        // Soft decorative circles
        ctx.fillStyle = 'rgba(255, 224, 102, 0.16)';
        ctx.beginPath(); ctx.arc(930, 110, 220, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(100, 960, 260, 0, Math.PI * 2); ctx.fill();

        // Inner obsidian card
        roundRectPath(ctx, 64, 64, size - 128, size - 128, 44);
        ctx.fillStyle = 'rgba(28, 18, 22, 0.9)';
        ctx.fill();
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 6;
        ctx.stroke();

        // Subtle inner hairline
        roundRectPath(ctx, 84, 84, size - 168, size - 168, 32);
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.32)';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Header title & subtitle
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fef3c7';
        ctx.font = '900 66px ' + FONT_STACK;
        ctx.fillText(data.header || 'බේරියන්! • DodgeBro!', size / 2, 165);

        ctx.fillStyle = '#fdba74';
        ctx.font = '700 30px ' + FONT_STACK;
        ctx.fillText((data.subtitle || 'ප්‍රශ්න වලින් බේරෙන්න') + '  •  ' + (data.modeLabel || ''), size / 2, 232);

        // Full-body character showcase in the middle
        ctx.fillStyle = 'rgba(255, 248, 235, 0.08)';
        ctx.beginPath();
        ctx.arc(size / 2, 415, 138, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(251, 191, 36, 0.45)';
        ctx.lineWidth = 3;
        ctx.stroke();

        ctx.save();
        ctx.translate(size / 2 + (data.avatar === 'capeHero' ? 24 : (data.avatar === 'girl' ? 12 : 0)), data.avatar === 'capeHero' ? 452 : 430);
        ctx.scale(data.avatar === 'capeHero' ? 2.25 : 2.55, data.avatar === 'capeHero' ? 2.25 : 2.55);
        drawPlayer(ctx, {
            x: 0,
            y: 0,
            avatar: data.avatar || 'default',
            isDucking: false,
            duckCooldown: 0,
            duckCooldownDuration: 10,
            invulnerableTimer: 0,
            hitTimer: 0,
            happyTimer: 0,
            inDanger: false,
            hasShield: Boolean(data.hasShield),
            tilt: 0,
            squashX: 1,
            squashY: 1
        }, 0.8);
        ctx.restore();

        // Score cards row
        const cards = [
            { label: data.runLabel || 'Score', value: data.scoreText || '0', accent: '#34d399' },
            { label: data.bestLabel || 'Best', value: data.bestText || '0', accent: '#fbbf24' },
            { label: data.totalLabel || 'Total Score', value: data.totalText || '0', accent: '#38bdf8' }
        ];
        const cardW = 276;
        const cardGap = 24;
        const startX = (size - (cardW * 3 + cardGap * 2)) / 2;
        for (let i = 0; i < cards.length; i++) {
            const cx = startX + i * (cardW + cardGap);
            roundRectPath(ctx, cx, 595, cardW, 148, 22);
            ctx.fillStyle = 'rgba(255, 248, 235, 0.09)';
            ctx.fill();
            ctx.strokeStyle = cards[i].accent;
            ctx.lineWidth = 3.5;
            ctx.stroke();

            ctx.fillStyle = '#e2e8f0';
            ctx.font = '700 24px ' + FONT_STACK;
            ctx.fillText(cards[i].label, cx + cardW / 2, 640);

            ctx.fillStyle = cards[i].accent;
            ctx.font = '900 44px ' + FONT_STACK;
            ctx.fillText(cards[i].value, cx + cardW / 2, 696, cardW - 24);
        }

        // Challenge CTA
        ctx.fillStyle = '#fef08a';
        ctx.font = '800 30px ' + FONT_STACK;
        ctx.fillText(data.cta || 'Think you can beat my score? 🔥', size / 2, 804);

        // Reuse the exact luxury I.$.I vector monogram crest watermark!
        drawISILogo(ctx, (size - 240) / 2, 854, 240);

        return canvas;
    }

    function drawGiftBox(ctx, q, time) {
        const bounce = Math.abs(Math.sin((time || 0) * 5.2)) * 10;
        const wobble = Math.sin((time || 0) * 6.4) * 0.08;
        const x = q.x;
        const y = q.y - bounce;

        ctx.save();
        drawContactShadow(ctx, x, q.y + 30, 28, 7, 0.24);

        // Soft luminous golden halo (plain circles — zero shadowBlur)
        ctx.fillStyle = 'rgba(250, 204, 21, 0.24)';
        ctx.beginPath(); ctx.arc(x, y, 48, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(254, 240, 138, 0.34)';
        ctx.beginPath(); ctx.arc(x, y, 36, 0, Math.PI * 2); ctx.fill();

        ctx.translate(x, y);
        ctx.rotate(wobble);

        // Box base
        ctx.fillStyle = '#f59e0b';
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 3;
        roundRectPath(ctx, -24, -14, 48, 40, 6);
        ctx.fill(); ctx.stroke();

        // Box lid
        ctx.fillStyle = '#fbbf24';
        roundRectPath(ctx, -28, -24, 56, 14, 5);
        ctx.fill(); ctx.stroke();

        // Crimson vertical & horizontal ribbon
        ctx.fillStyle = '#dc2626';
        ctx.fillRect(-5.5, -24, 11, 50);
        ctx.fillRect(-24, 2, 48, 8);

        // Ribbon bow
        ctx.fillStyle = '#ef4444';
        ctx.strokeStyle = '#7f1d1d';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.ellipse(-10, -29, 10, 6, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(10, -29, 10, 6, 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath(); ctx.arc(0, -26, 4.5, 0, Math.PI * 2); ctx.fill();

        // Sparkles around box
        ctx.font = '16px ' + FONT_STACK;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('✨', -34, -22 + Math.sin(time * 8) * 3);
        ctx.fillText('✨', 34, -18 - Math.sin(time * 7) * 3);
        ctx.restore();

        // Tag pill below/above gift
        ctx.save();
        ctx.font = '800 13px ' + FONT_STACK;
        const label = q.label || 'තෑග්ග!';
        const tw = Math.max(66, ctx.measureText(label).width + 18);
        ctx.fillStyle = '#991b1b';
        ctx.strokeStyle = '#fde047';
        ctx.lineWidth = 2;
        roundRectPath(ctx, x - tw / 2, y - 62, tw, 24, 12);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fef08a';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, x, y - 49.5);
        ctx.restore();
    }

    function drawClappingArmsOverlay(ctx, x, y, time, phase) {
        const clap = Math.abs(Math.sin(time * 9.5 + phase));
        const handDist = 5 + clap * 14;
        ctx.save();
        ctx.translate(x, y);
        // Cute animated clapping hands + spark ticks in front of smiling speaker
        ctx.fillStyle = '#d49a6a';
        ctx.strokeStyle = OUTLINE;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(-20 - handDist * 0.4, -2, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.arc(-20 + handDist * 0.4, -2, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        if (clap < 0.25) {
            ctx.strokeStyle = '#fbbf24';
            ctx.lineWidth = 2.2;
            ctx.beginPath();
            ctx.moveTo(-20, -13); ctx.lineTo(-20, -19);
            ctx.moveTo(-28, -9); ctx.lineTo(-33, -13);
            ctx.moveTo(-12, -9); ctx.lineTo(-7, -13);
            ctx.stroke();
        }
        ctx.restore();
    }

    function drawEndingScene(ctx, width, height, lanes, laneHeight, player, theme, scrollOffset, time, particles, endingTime) {
        drawBackground(ctx, width, height, scrollOffset, '#fef3c7', theme, time);
        drawAmbientLife(ctx, width, height, theme, time);
        drawLanes(ctx, width, height, lanes, laneHeight, scrollOffset, 1, theme);

        // Smooth semicircle entrance over ~0.9s
        const tIn = Math.min(1, endingTime / 0.9);
        const ease = 1 - Math.pow(1 - tIn, 3);

        const targetPlayerX = width * 0.34;
        const targetPlayerY = lanes[1] + 22;
        const heroDraw = {
            x: player.x + (targetPlayerX - player.x) * ease,
            y: player.y + (targetPlayerY - player.y) * ease,
            avatar: player.avatar,
            isDucking: false,
            duckCooldown: 0,
            duckCooldownDuration: 10,
            invulnerableTimer: 0,
            hitTimer: 0,
            happyTimer: 1.0,
            inDanger: false,
            hasShield: false,
            tilt: 0,
            squashX: 1.04,
            squashY: 1.04
        };
        drawPlayer(ctx, heroDraw, time);

        // Friendly semicircle of all 3 speakers smiling warmly & clapping continuously
        const targets = [
            { type: 'auntie', x: width * 0.62, y: lanes[0] + 56, phase: 0.0 },
            { type: 'couple', x: width * 0.72, y: lanes[1] + 18, phase: 1.1 },
            { type: 'friend', x: width * 0.62, y: lanes[2] - 20, phase: 2.2 }
        ];
        for (let i = 0; i < targets.length; i++) {
            const sp = targets[i];
            const sx = 895 + (sp.x - 895) * ease;
            const sy = lanes[i] + (sp.y - lanes[i]) * ease - Math.abs(Math.sin(time * 4.5 + sp.phase)) * 6;
            drawSpeaker(ctx, sx, sy, sp.type, 'good', time + sp.phase);
            drawClappingArmsOverlay(ctx, sx, sy, time, sp.phase);
        }

        // Lightweight flat-shape spinning confetti
        for (let i = 0; i < particles.length; i++) {
            const pt = particles[i];
            ctx.save();
            ctx.globalAlpha = Math.max(0.2, Math.min(1, pt.timer / pt.maxTimer));
            ctx.translate(pt.x, pt.y);
            ctx.rotate((pt.rot || 0) + time * (pt.spin || 3));
            ctx.fillStyle = pt.color;
            if (pt.shape === 'rect') {
                ctx.fillRect(-pt.size, -pt.size * 0.55, pt.size * 2, pt.size * 1.1);
            } else {
                ctx.beginPath();
                ctx.arc(0, 0, pt.size * 0.7, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.restore();
        }
    }

    global.NandaRenderer = {
        AMBIENT_MIN_GAP_SECONDS: AMBIENT_MIN_GAP_SECONDS,
        AMBIENT_MAX_GAP_SECONDS: AMBIENT_MAX_GAP_SECONDS,
        AMBIENT_MAX_ACTIVE: AMBIENT_MAX_ACTIVE,
        AMBIENT_RARE_CHANCE: AMBIENT_RARE_CHANCE,
        AMBIENT_POOLS: AMBIENT_POOLS,
        updateAmbientLife: updateAmbientLife,
        drawAmbientLife: drawAmbientLife,
        drawBackground: drawBackground,
        drawLanes: drawLanes,
        drawSpeaker: drawSpeaker,
        drawSpeechBubble: drawSpeechBubble,
        drawPowerupBubble: drawPowerupBubble,
        drawGiftBox: drawGiftBox,
        drawEndingScene: drawEndingScene,
        drawPlayer: drawPlayer,
        renderCharacterPreview: renderCharacterPreview,
        drawISILogo: drawISILogo,
        generateShareScoreCard: generateShareScoreCard,
        drawFloatingTexts: drawFloatingTexts,
        drawConfetti: drawParticles
    };
})(window);
