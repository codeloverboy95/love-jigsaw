const jigsawBoardEl = document.getElementById('jigsawBoard');
const pieceTrayEl = document.getElementById('pieceTray');
const winModal = document.getElementById('win-modal');
const quoteEl = document.getElementById('quote-text');

let pieces = []; // { id, row, col, placed, edges: {top, right, bottom, left}, canvas }
let selectedPieceId = null;
let isWon = false;
let currentLevelIndex = 0;
let maxUnlockedLevel = 0;
let loadedImageCanvas = null;
let isPeeking = false;

function getUnlockStorageKey(passwordKey) {
    return passwordKey ? `${STORAGE_UNLOCK_KEY}_${passwordKey}` : STORAGE_UNLOCK_KEY;
}

function setActivePasswordProgress(passwordKey) {
    const storageKey = getUnlockStorageKey(passwordKey);
    maxUnlockedLevel = parseInt(localStorage.getItem(storageKey), 10) || 0;
    currentLevelIndex = 0;
    updateLevelButtonsUI();
}

function getLevelImageSrc(levelIndex) {
    const levelData = LEVELS[levelIndex];
    const profile = activePasswordKey && PASSWORD_PROFILES ? PASSWORD_PROFILES[activePasswordKey] : null;
    const baseFolder = (profile && profile.folder ? profile.folder : "images").replace(/\/+$/, "");
    const fileName = levelData && levelData.fileName ? levelData.fileName : `puzzle${levelIndex + 1}.jpg`;
    return encodeURI(`${baseFolder}/${fileName}`);
}

function updateLevelButtonsUI() {
    const buttons = document.querySelectorAll('.level-btn');
    buttons.forEach((btn, idx) => {
        btn.classList.remove('level-locked', 'level-active');

        if (idx > maxUnlockedLevel) {
            btn.classList.add('level-locked');
            btn.innerHTML = `${BENGALI_DIGITS[idx]} 🔒`;
        } else {
            btn.innerHTML = BENGALI_DIGITS[idx];
            if (idx === currentLevelIndex) {
                btn.classList.add('level-active');
            }
        }
    });
}

function selectLevel(index) {
    if (!isAuthenticated) return;

    if (index > maxUnlockedLevel) {
        playSound(220, 0.15, 'sawtooth');
        const buttons = document.querySelectorAll('.level-btn');
        const targetBtn = buttons[index];
        if (targetBtn) {
            targetBtn.classList.remove('animate-shake');
            void targetBtn.offsetWidth;
            targetBtn.classList.add('animate-shake');
        }
        return;
    }

    playSound(493.88, 0.1);
    loadLevel(index);
}

function nextLevel() {
    const nextIdx = currentLevelIndex + 1;
    if (nextIdx < LEVELS.length && nextIdx <= maxUnlockedLevel) {
        selectLevel(nextIdx);
    } else {
        selectLevel(0);
    }
}

function loadLevel(index) {
    currentLevelIndex = index;
    isWon = false;
    selectedPieceId = null;
    winModal.classList.remove('scale-up');
    winModal.classList.add('scale-down');
    updateLevelButtonsUI();

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = getLevelImageSrc(currentLevelIndex);

    img.onload = () => {
        prepareImageCanvas(img);
        initJigsawPuzzle();
    };

    img.onerror = () => {
        const fallbackCanvas = document.createElement('canvas');
        fallbackCanvas.width = 900;
        fallbackCanvas.height = 900;
        const fCtx = fallbackCanvas.getContext('2d');

        const grad = fCtx.createRadialGradient(450, 450, 60, 450, 450, 520);
        grad.addColorStop(0, '#be123c');
        grad.addColorStop(0.6, '#881337');
        grad.addColorStop(1, '#3b071e');
        fCtx.fillStyle = grad;
        fCtx.fillRect(0, 0, 900, 900);

        fCtx.strokeStyle = 'rgba(254, 205, 211, 0.35)';
        fCtx.lineWidth = 12;
        fCtx.strokeRect(30, 30, 840, 840);

        drawHeartShape(fCtx, 450, 260, 280, 'rgba(255, 255, 255, 0.08)', 1);

        fCtx.fillStyle = '#fecdd3';
        fCtx.font = 'bold 44px sans-serif';
        fCtx.textAlign = 'center';
        fCtx.fillText(`✨ ${LEVELS[currentLevelIndex].title} ✨`, 450, 320);

        drawHeartShape(fCtx, 450, 410, 110, '#f43f5e', 1);

        fCtx.fillStyle = '#ffffff';
        fCtx.font = 'bold 36px sans-serif';
        wrapText(fCtx, LEVELS[currentLevelIndex].captions[5], 450, 600, 720, 50);

        const fallbackImg = new Image();
        fallbackImg.src = fallbackCanvas.toDataURL();
        fallbackImg.onload = () => {
            prepareImageCanvas(fallbackImg);
            initJigsawPuzzle();
        };
    };
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = text.split(' ');
    let line = '';
    let currentY = y;

    for (let n = 0; n < words.length; n++) {
        let testLine = line + words[n] + ' ';
        let metrics = ctx.measureText(testLine);
        if (metrics.width > maxWidth && n > 0) {
            ctx.fillText(line, x, currentY);
            line = words[n] + ' ';
            currentY += lineHeight;
        } else {
            line = testLine;
        }
    }
    ctx.fillText(line, x, currentY);
}

function prepareImageCanvas(image) {
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 900;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, 900, 900);
    loadedImageCanvas = canvas;
}

// Draw authentic interlocking jigsaw path
function createJigsawPath(ctx, x, y, size, edges) {
    const tabSize = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);

    // Top edge
    if (edges.top === 0) {
        ctx.lineTo(x + size, y);
    } else {
        const dir = edges.top;
        ctx.lineTo(x + size * 0.35, y);
        ctx.bezierCurveTo(
            x + size * 0.35, y - tabSize * dir,
            x + size * 0.65, y - tabSize * dir,
            x + size * 0.65, y
        );
        ctx.lineTo(x + size, y);
    }

    // Right edge
    if (edges.right === 0) {
        ctx.lineTo(x + size, y + size);
    } else {
        const dir = edges.right;
        ctx.lineTo(x + size, y + size * 0.35);
        ctx.bezierCurveTo(
            x + size + tabSize * dir, y + size * 0.35,
            x + size + tabSize * dir, y + size * 0.65,
            x + size, y + size * 0.65
        );
        ctx.lineTo(x + size, y + size);
    }

    // Bottom edge
    if (edges.bottom === 0) {
        ctx.lineTo(x, y + size);
    } else {
        const dir = edges.bottom;
        ctx.lineTo(x + size * 0.65, y + size);
        ctx.bezierCurveTo(
            x + size * 0.65, y + size + tabSize * dir,
            x + size * 0.35, y + size + tabSize * dir,
            x + size * 0.35, y + size
        );
        ctx.lineTo(x, y + size);
    }

    // Left edge
    if (edges.left === 0) {
        ctx.lineTo(x, y);
    } else {
        const dir = edges.left;
        ctx.lineTo(x, y + size * 0.65);
        ctx.bezierCurveTo(
            x - tabSize * dir, y + size * 0.65,
            x - tabSize * dir, y + size * 0.35,
            x, y + size * 0.35
        );
        ctx.lineTo(x, y);
    }

    ctx.closePath();
}

function generatePieceCanvas(row, col, edges) {
    const baseSize = 300; // 900 / 3
    const pad = 75;       // Extra space for tabs
    const totalSize = baseSize + pad * 2;

    const pCanvas = document.createElement('canvas');
    pCanvas.width = totalSize;
    pCanvas.height = totalSize;
    const ctx = pCanvas.getContext('2d');

    ctx.save();
    createJigsawPath(ctx, pad, pad, baseSize, edges);
    ctx.clip();

    // Draw image offset by piece coordinates
    ctx.drawImage(
        loadedImageCanvas,
        col * baseSize - pad,
        row * baseSize - pad,
        totalSize,
        totalSize,
        0,
        0,
        totalSize,
        totalSize
    );
    ctx.restore();

    // Glowing romantic border outline around jigsaw piece
    ctx.save();
    createJigsawPath(ctx, pad, pad, baseSize, edges);
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(255, 228, 230, 0.75)';
    ctx.stroke();
    ctx.restore();

    return pCanvas;
}

function initJigsawPuzzle() {
    pieces = [];
    const hEdges = []; // horizontal dividers
    const vEdges = []; // vertical dividers

    for (let r = 0; r < GRID_SIZE - 1; r++) {
        hEdges[r] = [];
        for (let c = 0; c < GRID_SIZE; c++) {
            hEdges[r][c] = Math.random() > 0.5 ? 1 : -1;
        }
    }

    for (let r = 0; r < GRID_SIZE; r++) {
        vEdges[r] = [];
        for (let c = 0; c < GRID_SIZE - 1; c++) {
            vEdges[r][c] = Math.random() > 0.5 ? 1 : -1;
        }
    }

    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const id = r * GRID_SIZE + c;
            const edges = {
                top: r === 0 ? 0 : -hEdges[r - 1][c],
                bottom: r === GRID_SIZE - 1 ? 0 : hEdges[r][c],
                left: c === 0 ? 0 : -vEdges[r][c - 1],
                right: c === GRID_SIZE - 1 ? 0 : vEdges[r][c]
            };

            pieces.push({
                id,
                row: r,
                col: c,
                placed: false,
                edges,
                canvas: generatePieceCanvas(r, c, edges)
            });
        }
    }

    // Shuffle tray order
    const shuffled = [...pieces].sort(() => Math.random() - 0.5);
    pieces = shuffled;

    resizeFxCanvas();
    renderBoardAndTray();
    updateProgressCaption();
}

function renderBoardAndTray() {
    jigsawBoardEl.innerHTML = '';
    pieceTrayEl.innerHTML = '';

    // 1. Faint background silhouette hint
    const bgHint = document.createElement('img');
    bgHint.src = loadedImageCanvas.toDataURL();
    bgHint.className = `absolute inset-0 w-full h-full object-cover pointer-events-none transition-opacity duration-300 ${
        isPeeking ? 'opacity-95' : 'opacity-15 grayscale'
    }`;
    jigsawBoardEl.appendChild(bgHint);

    // 2. Grid target slots (for Tap-to-place & visual alignment)
    const slotGrid = document.createElement('div');
    slotGrid.className = 'absolute inset-0 grid grid-cols-3 grid-rows-3 z-10';
    for (let idx = 0; idx < TOTAL_TILES; idx++) {
        const slot = document.createElement('div');
        slot.dataset.slotIndex = idx;
        slot.className = `jigsaw-slot w-full h-full flex items-center justify-center ${
            selectedPieceId !== null ? 'jigsaw-slot-hint cursor-pointer' : ''
        }`;
        slot.onclick = () => onSlotClick(idx);
        slotGrid.appendChild(slot);
    }
    jigsawBoardEl.appendChild(slotGrid);

    // 3. Render Placed Pieces on the Board
    // Cell size is 33.3333%, padding around piece is 75/300 = 25% of cell = 8.3333% of board
    const cellPct = 100 / GRID_SIZE;
    const padPct = cellPct * 0.25;
    const totalPiecePct = cellPct + padPct * 2;

    pieces.forEach((piece) => {
        if (piece.placed) {
            const placedImg = document.createElement('img');
            placedImg.src = piece.canvas.toDataURL();
            placedImg.className = 'jigsaw-placed-piece z-20';
            placedImg.style.width = `${totalPiecePct}%`;
            placedImg.style.height = `${totalPiecePct}%`;
            placedImg.style.left = `${piece.col * cellPct - padPct}%`;
            placedImg.style.top = `${piece.row * cellPct - padPct}%`;
            jigsawBoardEl.appendChild(placedImg);
        } else {
            // Render unplaced pieces in bottom tray
            const item = document.createElement('div');
            item.className = `tray-piece ${selectedPieceId === piece.id ? 'tray-piece-selected' : ''}`;

            const thumb = document.createElement('img');
            thumb.src = piece.canvas.toDataURL();
            thumb.className = 'w-full h-full object-contain pointer-events-none';
            item.appendChild(thumb);

            setupPieceInteraction(item, piece);
            pieceTrayEl.appendChild(item);
        }
    });
}

function setupPieceInteraction(element, piece) {
    let isDragging = false;
    let ghostEl = null;
    let startX = 0;
    let startY = 0;

    element.addEventListener('pointerdown', (e) => {
        if (isWon || !isAuthenticated) return;
        startX = e.clientX;
        startY = e.clientY;
        element.setPointerCapture(e.pointerId);

        const onPointerMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;

            if (!isDragging && Math.hypot(dx, dy) > 8) {
                isDragging = true;
                selectedPieceId = piece.id;

                ghostEl = document.createElement('img');
                ghostEl.src = piece.canvas.toDataURL();
                ghostEl.className = 'dragging-ghost';
                const boardRect = jigsawBoardEl.getBoundingClientRect();
                const piecePx = (boardRect.width / GRID_SIZE) * 1.5;
                ghostEl.style.width = `${piecePx}px`;
                ghostEl.style.height = `${piecePx}px`;
                document.body.appendChild(ghostEl);
            }

            if (isDragging && ghostEl) {
                ghostEl.style.left = `${moveEvent.clientX}px`;
                ghostEl.style.top = `${moveEvent.clientY}px`;
            }
        };

        const onPointerUp = (upEvent) => {
            element.removeEventListener('pointermove', onPointerMove);
            element.removeEventListener('pointerup', onPointerUp);

            if (ghostEl) {
                ghostEl.remove();
                ghostEl = null;
            }

            if (isDragging) {
                isDragging = false;
                selectedPieceId = null;
                checkDropOnBoard(piece, upEvent.clientX, upEvent.clientY);
            } else {
                // Treated as a tap/click to select
                if (selectedPieceId === piece.id) {
                    selectedPieceId = null;
                    playSound(330, 0.08);
                } else {
                    selectedPieceId = piece.id;
                    playSound(440, 0.08);
                }
                renderBoardAndTray();
            }
        };

        element.addEventListener('pointermove', onPointerMove);
        element.addEventListener('pointerup', onPointerUp);
    });
}

function checkDropOnBoard(piece, clientX, clientY) {
    const rect = jigsawBoardEl.getBoundingClientRect();
    const cellW = rect.width / GRID_SIZE;
    const cellH = rect.height / GRID_SIZE;

    const targetCenterX = rect.left + (piece.col + 0.5) * cellW;
    const targetCenterY = rect.top + (piece.row + 0.5) * cellH;

    const distance = Math.hypot(clientX - targetCenterX, clientY - targetCenterY);
    const snapThreshold = cellW * 0.65;

    if (distance <= snapThreshold) {
        placePieceCorrectly(piece);
    } else {
        // Check if dropped inside board on wrong slot
        if (
            clientX >= rect.left &&
            clientX <= rect.right &&
            clientY >= rect.top &&
            clientY <= rect.bottom
        ) {
            playSound(240, 0.14, 'sawtooth');
            jigsawBoardEl.classList.remove('animate-shake');
            void jigsawBoardEl.offsetWidth;
            jigsawBoardEl.classList.add('animate-shake');
        }
        renderBoardAndTray();
    }
}

function onSlotClick(slotIndex) {
    if (isWon || !isAuthenticated || selectedPieceId === null) return;

    const piece = pieces.find((p) => p.id === selectedPieceId);
    if (!piece) return;

    if (piece.id === slotIndex) {
        selectedPieceId = null;
        placePieceCorrectly(piece);
    } else {
        playSound(240, 0.14, 'sawtooth');
        jigsawBoardEl.classList.remove('animate-shake');
        void jigsawBoardEl.offsetWidth;
        jigsawBoardEl.classList.add('animate-shake');
    }
}

function placePieceCorrectly(piece) {
    piece.placed = true;
    selectedPieceId = null;

    renderBoardAndTray();
    triggerLoveParticles(piece.id);
    updateProgressCaption();
    checkWin();
}

function updateProgressCaption() {
    const placedCount = pieces.filter((p) => p.placed).length;
    const currentLevelData = LEVELS[currentLevelIndex];
    const totalCaptions = currentLevelData.captions.length;

    let captionIndex = Math.floor((placedCount / TOTAL_TILES) * (totalCaptions - 1));
    captionIndex = Math.min(Math.max(captionIndex, 0), totalCaptions - 1);

    quoteEl.innerText = currentLevelData.captions[captionIndex];
}

function checkWin() {
    const allPlaced = pieces.every((p) => p.placed);
    if (allPlaced) {
        isWon = true;
        quoteEl.innerText = LEVELS[currentLevelIndex].captions[5];

        if (currentLevelIndex + 1 > maxUnlockedLevel && currentLevelIndex + 1 < LEVELS.length) {
            maxUnlockedLevel = currentLevelIndex + 1;
            localStorage.setItem(getUnlockStorageKey(activePasswordKey), maxUnlockedLevel.toString());
            updateLevelButtonsUI();
        }

        const levelNumber = currentLevelIndex + 1;
        const levelTitle = LEVELS[currentLevelIndex]?.title || `লেভেল ${levelNumber}`;
        const unlockedCount = Math.min(maxUnlockedLevel + 1, LEVELS.length);

        if (typeof sendLevelCompleteNotification === 'function') {
            sendLevelCompleteNotification(levelNumber, levelTitle, unlockedCount);
        }

        const winBtnText = winModal.querySelector('span');
        if (currentLevelIndex === LEVELS.length - 1) {
            winBtnText.innerText = 'আবার প্রথম থেকে খেলো 💖';
        } else {
            winBtnText.innerText = 'পরের ছবি আনলক হয়েছে 💖';
        }

        playSound(523.25, 0.15);
        setTimeout(() => playSound(659.25, 0.15), 150);
        setTimeout(() => playSound(783.99, 0.25), 300);

        setTimeout(() => {
            winModal.classList.remove('scale-down');
            winModal.classList.add('scale-up');
        }, 300);
    }
}

function previewOriginal() {
    if (isWon || !isAuthenticated || isPeeking) return;
    playSound(392, 0.1);
    isPeeking = true;
    renderBoardAndTray();

    setTimeout(() => {
        isPeeking = false;
        renderBoardAndTray();
    }, 1200);
}

window.addEventListener('resize', () => {
    bgParticleCanvas.width = window.innerWidth;
    bgParticleCanvas.height = window.innerHeight;
    resizeFxCanvas();
});

window.onload = () => {
    initBgParticles();
    requestAnimationFrame(animateBgParticles);
    requestAnimationFrame(animateLoveParticles);
    updateLevelButtonsUI();
    passwordInput.focus();
};