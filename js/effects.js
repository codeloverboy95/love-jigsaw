const fxCanvas = document.getElementById('fxCanvas');
const fxCtx = fxCanvas.getContext('2d', { alpha: true });
const bgParticleCanvas = document.getElementById('bgParticleCanvas');
const bgCtx = bgParticleCanvas.getContext('2d', { alpha: true });

let bgParticles = [];
let loveParticles = [];

function resizeFxCanvas() {
    const gridEl = document.getElementById('puzzleGrid');
    if (!gridEl) return;
    const rect = gridEl.getBoundingClientRect();
    fxCanvas.width = rect.width;
    fxCanvas.height = rect.height;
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

    const col = tileIndex % GRID_SIZE;
    const row = Math.floor(tileIndex / GRID_SIZE);
    const cellW = fxCanvas.width / GRID_SIZE;
    const cellH = fxCanvas.height / GRID_SIZE;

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
}

function animateLoveParticles() {
    if (loveParticles.length > 0) {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);

        for (let i = loveParticles.length - 1; i >= 0; i--) {
            const p = loveParticles[i];
            p.x += p.speedX;
            p.y += p.speedY;
            p.opacity -= 0.03;

            if (p.opacity <= 0) {
                loveParticles.splice(i, 1);
                continue;
            }

            drawHeartShape(fxCtx, p.x, p.y, p.size, p.color, p.opacity);
        }
    } else {
        fxCtx.clearRect(0, 0, fxCanvas.width, fxCanvas.height);
    }

    requestAnimationFrame(animateLoveParticles);
}

function initBgParticles() {
    bgParticleCanvas.width = window.innerWidth;
    bgParticleCanvas.height = window.innerHeight;
    bgParticles = [];
    const count = Math.min(Math.floor(window.innerWidth / 22), 25);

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

function animateBgParticles() {
    bgCtx.clearRect(0, 0, bgParticleCanvas.width, bgParticleCanvas.height);
    bgParticles.forEach(p => {
        p.y -= p.speedY;
        p.x += p.speedX;
        if (p.y < -20) {
            p.y = bgParticleCanvas.height + 20;
            p.x = Math.random() * bgParticleCanvas.width;
        }
        drawHeartShape(bgCtx, p.x, p.y, p.size, p.color, p.opacity);
    });
    requestAnimationFrame(animateBgParticles);
}