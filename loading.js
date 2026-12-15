// Infinite Forge: Blacksmith Hammering & Molten Ingot Title Reveal Loading Screen
(function () {
    'use strict';

    const screen = document.getElementById('game-loading-screen');
    if (!screen) return;

    const canvas = document.getElementById('loading-canvas');
    const barFill = document.getElementById('gls-bar-fill');
    const barFrame = document.getElementById('gls-bar-frame');
    const pctEl = document.getElementById('gls-pct');
    const statusEl = document.getElementById('gls-status');
    const titleBox = document.getElementById('gls-title-box');

    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const STRIKES = [0.34, 0.74, 1.14, 1.56]; // 4 hammer blows (seconds)
    const TITLE_END = 2.68; // ~2.68s + 0.35s fade = ~3.0s

    const loadImg = (src) => {
        const i = new Image();
        i.src = src;
        return i;
    };
    const ok = (i) => i.complete && i.naturalWidth > 0;
    const smithImg = loadImg('pixel/smith.png');
    const anvilImg = loadImg('pixel/anvil.png');
    const weaponsImg = loadImg('pixel/weapons.png');

    const HEAT = ['#2a0f16', '#57161c', '#8e2420', '#c93a1f', '#ef6424', '#ff9536', '#ffc55c', '#ffe9a6', '#fff8e0'];
    const sparks = [];
    const embers = [];

    let W = 0, H = 0, S = 2;
    let g = canvas ? canvas.getContext('2d') : null;

    function resize() {
        if (!canvas || !g) return;
        const dpr = window.devicePixelRatio || 1;
        const want = window.innerWidth <= 820 ? 1.4 : 2;
        S = Math.max(1, Math.round(want * dpr)) / dpr;
        W = canvas.width = Math.ceil(window.innerWidth / S);
        H = canvas.height = Math.ceil(window.innerHeight / S);
    }

    function spawnSparks(x, y, count, speed) {
        if (calm) return;
        for (let i = 0; i < count; i++) {
            const a = -Math.PI + Math.random() * Math.PI * 1.15 - 0.1;
            const v = (0.25 + Math.random() * 0.85) * speed;
            sparks.push({
                x, y,
                vx: Math.cos(a) * v,
                vy: Math.sin(a) * v - 30,
                t: 0,
                l: 0.35 + Math.random() * 0.55,
                c: HEAT[4 + ((Math.random() * 5) | 0)]
            });
        }
    }

    let done = false;
    let strikeIdx = 0;
    let hitAge = 9;
    let shake = 0;
    let flash = 0;
    let displayPct = 0;
    let titleTriggered = false;
    let startTime = performance.now();
    let lastTime = startTime;

    function finish() {
        if (done) return;
        done = true;
        window.__forgeLoadingDone = true;
        screen.classList.add('is-leaving');
        setTimeout(() => {
            if (screen.parentNode) screen.parentNode.removeChild(screen);
            window.dispatchEvent(new CustomEvent('game-loading-done'));
        }, 380);
    }

    screen.addEventListener('click', finish);
    window.addEventListener('keydown', function onKey(e) {
        if (done) {
            window.removeEventListener('keydown', onKey);
            return;
        }
        if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter') {
            finish();
        }
    });

    resize();
    window.addEventListener('resize', () => { if (!done) resize(); });

    function frame(now) {
        if (done) return;
        requestAnimationFrame(frame);

        const dt = Math.min(0.05, (now - lastTime) / 1000);
        lastTime = now;
        const elapsed = (now - startTime) / 1000;

        hitAge += dt;
        shake = Math.max(0, shake - dt * 3.8);
        flash = Math.max(0, flash - dt * 2.8);

        const cx = Math.floor(W / 2);
        const fy = Math.floor(H * 0.48);

        // Trigger hammer strikes cleanly
        while (strikeIdx < STRIKES.length && elapsed >= STRIKES[strikeIdx]) {
            strikeIdx++;
            hitAge = 0;
            const isFinal = strikeIdx === STRIKES.length;
            shake = isFinal ? 1.1 : 0.45;
            flash = isFinal ? 0.9 : 0.28;
            displayPct = Math.min(100, strikeIdx * 25);
            spawnSparks(cx + 26, fy - 42, isFinal ? 56 : 24, isFinal ? 210 : 140);

            if (barFrame) {
                barFrame.classList.add('hit');
                setTimeout(() => barFrame && barFrame.classList.remove('hit'), 160);
            }

            if (isFinal && !titleTriggered) {
                titleTriggered = true;
                if (titleBox) titleBox.classList.add('reveal');
            }
        }

        const pct = Math.min(100, displayPct);
        if (barFill) barFill.style.width = `${pct}%`;
        if (pctEl) pctEl.textContent = `${pct}%`;
        if (statusEl) {
            if (pct === 0) statusEl.textContent = '화덕에 불을 지피는 중...';
            else if (pct < 50) statusEl.textContent = '달궈진 쇳덩이 두드리는 중...';
            else if (pct < 100) statusEl.textContent = '전설의 칼날 벼리는 중...';
            else statusEl.textContent = '단조 준비 완료!';
        }

        // Ambient embers
        if (!calm && Math.random() < dt * 16) {
            embers.push({
                x: cx + (Math.random() - 0.5) * 140,
                y: fy + 16,
                vx: (Math.random() - 0.5) * 18,
                vy: -25 - Math.random() * 35,
                t: 0,
                l: 1.0 + Math.random() * 1.4,
                c: HEAT[3 + ((Math.random() * 4) | 0)]
            });
        }

        if (g && W > 0 && H > 0) {
            g.imageSmoothingEnabled = false;
            const sx = calm ? 0 : Math.round((Math.random() - 0.5) * 6 * shake);
            const sy = calm ? 0 : Math.round((Math.random() - 0.5) * 4 * shake);
            g.setTransform(1, 0, 0, 1, sx, sy);

            // Forge dark background & subtle warm furnace glow
            g.fillStyle = '#150b18';
            g.fillRect(-8, -8, W + 16, H + 16);

            const glowR = 90 + (pct / 100) * 55;
            const glowGrad = g.createRadialGradient(cx, fy - 40, 8, cx, fy - 40, glowR);
            glowGrad.addColorStop(0, 'rgba(255, 122, 46, 0.35)');
            glowGrad.addColorStop(0.5, 'rgba(142, 36, 32, 0.16)');
            glowGrad.addColorStop(1, 'rgba(21, 11, 24, 0)');
            g.fillStyle = glowGrad;
            g.fillRect(0, 0, W, H);

            // Forge stone floor line
            g.fillStyle = '#26141c';
            g.fillRect(0, fy, W, H - fy);
            g.fillStyle = '#4b2730';
            g.fillRect(0, fy, W, 2);

            // Anvil
            if (ok(anvilImg)) {
                g.drawImage(anvilImg, cx - 2, fy - 58 + (hitAge < 0.08 ? 1 : 0));
            }

            // Heated ingot on anvil (lengthens and heats up with pct)
            const heatLv = Math.min(7, 2 + Math.floor(pct / 16));
            const ingotW = 14 + (pct / 100) * 26;
            const ix = Math.floor(cx + 34 - ingotW / 2);
            const iy = fy - 46;
            g.fillStyle = HEAT[1];
            g.fillRect(ix - 1, iy - 1, Math.floor(ingotW) + 2, 7);
            g.fillStyle = HEAT[heatLv];
            g.fillRect(ix, iy, Math.floor(ingotW), 5);
            g.fillStyle = HEAT[Math.min(8, heatLv + 1)];
            g.fillRect(ix, iy, Math.floor(ingotW), 2);

            // Blacksmith pose: windup right before next strike, hit on strike, celebrate on final!
            let pose = ((elapsed * 2) | 0) % 2;
            if (titleTriggered && hitAge > 0.18) {
                pose = 5;
            } else if (hitAge < 0.11) {
                pose = 4;
            } else if (hitAge < 0.2) {
                pose = 3;
            } else if (strikeIdx < STRIKES.length && STRIKES[strikeIdx] - elapsed < 0.16) {
                pose = 2;
            }

            if (ok(smithImg)) {
                g.drawImage(smithImg, pose * 128, 0, 128, 128, cx - 98, fy - 116, 128, 128);
            }

            // Rising legendary sword preview after 100%
            if (titleTriggered && ok(weaponsImg)) {
                const lift = Math.min(1, hitAge / 0.28);
                const wy = fy - 80 - Math.round(lift * 28) + Math.round(Math.sin(elapsed * 5) * 1.5);
                g.drawImage(weaponsImg, 7 * 64, 3 * 64, 64, 64, cx + 2, wy, 64, 64);
            }

            // Update embers
            for (let i = embers.length - 1; i >= 0; i--) {
                const p = embers[i];
                p.t += dt;
                if (p.t >= p.l) { embers.splice(i, 1); continue; }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                g.globalAlpha = 1 - p.t / p.l;
                g.fillStyle = p.c;
                g.fillRect(p.x | 0, p.y | 0, 1, 1);
            }

            // Update sparks
            for (let i = sparks.length - 1; i >= 0; i--) {
                const p = sparks[i];
                p.t += dt;
                if (p.t >= p.l) { sparks.splice(i, 1); continue; }
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.vy += 260 * dt;
                if (p.y > fy + 8 && p.vy > 0) { p.y = fy + 8; p.vy *= -0.35; }
                g.globalAlpha = 1 - p.t / p.l;
                g.fillStyle = p.c;
                g.fillRect(p.x | 0, p.y | 0, 2, 1);
            }
            g.globalAlpha = 1;

            g.setTransform(1, 0, 0, 1, 0, 0);
            if (flash > 0 && !calm) {
                g.globalAlpha = flash * 0.42;
                g.fillStyle = '#fff2d0';
                g.fillRect(0, 0, W, H);
                g.globalAlpha = 1;
            }
        }

        if (elapsed >= TITLE_END) {
            finish();
        }
    }

    requestAnimationFrame(frame);
})();
