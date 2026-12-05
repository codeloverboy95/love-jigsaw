const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d', { alpha: true });
const bgParticleCanvas = document.getElementById('bgParticleCanvas');
const bgCtx = bgParticleCanvas.getContext('2d', { alpha: true });

let bgParticles = [];
let loveParticles = [];
let isFxLoopRunning = false;
let isBgLoopRunning = false;

function resizeFxCanvas() {
    const gridEl = document.getElementById('puzzleGrid');
    if (!gridEl) return;
    const rect = gridEl.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    fxCanvas.width = Math.round(rect.width * dpr);
    fxCanvas.height = Math.round(rect.height * dpr);
    fxCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function drawHeartShape(ctx, x, y, size, color, opacity) {
    ctx.save();
    ctx.globalAlpha = opacity;
    ctx.fillStyle = color;
    ctx.beginPath();
    const topCurveHeight = size * 0.3;
    ctx.moveTo(x, y + topCurveHeight);
    ctx.bezierCurveTo(x, y, x - size / 2, y, x - size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x - size / 2, y + (size + topCurveHeight) / 2, x, y + size, x, y + size);
    ctx.bezierCurveTo(x, y + size, x + size / 2, y + (size + topCurveHeight) / 2, x + size / 2, y + topCurveHeight);
    ctx.bezierCurveTo(x + size / 2, y, x, y, x, y + topCurveHeight);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
}

function triggerLoveParticles(tileIndex) {
    playSound(880, 0.12, 'sine');

    const gridEl = document.getElementById('puzzleGrid');
    const width = gridEl ? gridEl.clientWidth : fxCanvas.width;
    const height = gridEl ? gridEl.clientHeight : fxCanvas.height;

    const col = tileIndex % GRID_SIZE;
    const row = Math.floor(tileIndex / GRID_SIZE);
    const cellW = width / GRID_SIZE;
    const cellH = height / GRID_SIZE;

    const centerX = col * cellW + cellW / 2;
    const centerY = row * cellH + cellH / 2;

    for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3.5 + 1.8;
        loveParticles.push({
            x: centerX,
            y: centerY,
            size: Math.random() * 10 + 7,
            speedX: Math.cos(angle) * speed,
            speedY: Math.sin(angle) * speed - 0.8,
            opacity: 1,
            color: Math.random() > 0.3 ? '#f43f5e' : '#ff85a1'
        });
    }

    if (!isFxLoopRunning) {
        isFxLoopRunning = true;
        requestAnimationFrame(animateLoveParticles);
    }
}

function animateLoveParticles() {
    const gridEl = document.getElementById('puzzleGrid');
    const clearW = gridEl ? gridEl.clientWidth : fxCanvas.width;
    const clearH = gridEl ? gridEl.clientHeight : fxCanvas.height;

    fxCtx.clearRect(0, 0, clearW, clearH);

    if (loveParticles.length === 0) {
        isFxLoopRunning = false;
        return;
    }

    for (let i = loveParticles.length - 1; i >= 0; i--) {
        const p = loveParticles[i];
        p.x += p.speedX;
        p.y += p.speedY;
        p.opacity -= 0.032;

        if (p.opacity <= 0) {
            loveParticles.splice(i, 1);
            continue;
        }

        drawHeartShape(fxCtx, p.x, p.y, p.size, p.color, p.opacity);
    }

    requestAnimationFrame(animateLoveParticles);
}

function initBgParticles() {
    bgParticleCanvas.width = window.innerWidth;
    bgParticleCanvas.height = window.innerHeight;
    bgParticles = [];
    const count = Math.min(Math.floor(window.innerWidth / 24), 22);

    for (let i = 0; i < count; i++) {
        bgParticles.push({
            x: Math.random() * bgParticleCanvas.width,
            y: Math.random() * bgParticleCanvas.height,
            size: Math.random() * 7 + 4,
            speedY: Math.random() * 0.5 + 0.2,
            speedX: (Math.random() - 0.5) * 0.3,
            opacity: Math.random() * 0.4 + 0.2,
            color: Math.random() > 0.5 ? '#f43f5e' : '#fda4af'
        });
    }
}

function startBgParticleLoop() {
    if (isBgLoopRunning) return;
    isBgLoopRunning = true;
    requestAnimationFrame(animateBgParticles);
}

function animateBgParticles() {
    if (document.hidden) {
        isBgLoopRunning = false;
        return;
    }

    bgCtx.clearRect(0, 0, bgParticleCanvas.width, bgParticleCanvas.height);
    for (let i = 0; i < bgParticles.length; i++) {
        const p = bgParticles[i];
        p.y -= p.speedY;
        p.x += p.speedX;
        if (p.y < -20) {
            p.y = bgParticleCanvas.height + 20;
            p.x = Math.random() * bgParticleCanvas.width;
        }
        drawHeartShape(bgCtx, p.x, p.y, p.size, p.color, p.opacity);
    }
    requestAnimationFrame(animateBgParticles);
}

document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
        startBgParticleLoop();
    }
});