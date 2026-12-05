const jigsawBoardEl = document.getElementById('jigsawBoard');
const pieceTrayEl = document.getElementById('pieceTray');
const winModal = document.getElementById('win-modal');
const quoteEl = document.getElementById('quote-text');

let pieces = []; // { id, row, col, placed, edges, trayUrl, placedUrl }
let activeBlobUrls = [];
let selectedPieceId = null;
let isWon = false;
let currentLevelIndex = 0;
let maxUnlockedLevel = 0;
let loadedImageCanvas = null;
let bwBaseBoardCanvas = null;
let fullColorBoardUrl = '';
let isPeeking = false;

function registerBlobUrl(url) {
    if (url && url.startsWith('blob:')) {
        activeBlobUrls.push(url);
    }
    return url;
}

function cleanupBlobUrls() {
    while (activeBlobUrls.length > 0) {
        const url = activeBlobUrls.pop();
        try { URL.revokeObjectURL(url); } catch (e) {}
    }
}

function canvasToOptimizedUrl(canvas) {
    return new Promise((resolve) => {
        if (canvas.toBlob) {
            canvas.toBlob((blob) => {
                if (blob) {
                    resolve(registerBlobUrl(URL.createObjectURL(blob)));
                } else {
                    resolve(canvas.toDataURL('image/png'));
                }
            }, 'image/png');
        } else {
            resolve(canvas.toDataURL('image/png'));
        }
    });
}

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

    img.onload = async () => {
        await prepareImageCanvas(img);
        await initJigsawPuzzle();
    };

    img.onerror = () => {
        const fallbackCanvas = document.createElement('canvas');
        fallbackCanvas.width = 750;
        fallbackCanvas.height = 750;
        const fCtx = fallbackCanvas.getContext('2d');

        const grad = fCtx.createRadialGradient(375, 375, 50, 375, 375, 430);
        grad.addColorStop(0, '#be123c');
        grad.addColorStop(0.6, '#881337');
        grad.addColorStop(1, '#3b071e');
        fCtx.fillStyle = grad;
        fCtx.fillRect(0, 0, 750, 750);

        fCtx.strokeStyle = 'rgba(254, 205, 211, 0.35)';
        fCtx.lineWidth = 10;
        fCtx.strokeRect(25, 25, 700, 700);

        drawHeartShape(fCtx, 375, 215, 230, 'rgba(255, 255, 255, 0.08)', 1);

        fCtx.fillStyle = '#fecdd3';
        fCtx.font = 'bold 36px sans-serif';
        fCtx.textAlign = 'center';
        fCtx.fillText(`✨ ${LEVELS[currentLevelIndex].title} ✨`, 375, 265);

        drawHeartShape(fCtx, 375, 340, 92, '#f43f5e', 1);

        fCtx.fillStyle = '#ffffff';
        fCtx.font = 'bold 30px sans-serif';
        wrapText(fCtx, LEVELS[currentLevelIndex].captions[5], 375, 500, 600, 42);

        const fallbackImg = new Image();
        fallbackImg.src = fallbackCanvas.toDataURL();
        fallbackImg.onload = async () => {
            await prepareImageCanvas(fallbackImg);
            await initJigsawPuzzle();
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

async function prepareImageCanvas(image) {
    cleanupBlobUrls();

    // 750x750 is ultra-crisp on retina phones while 30% lighter in RAM than 900x900
    const size = 750;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { alpha: false });
    ctx.drawImage(image, 0, 0, size, size);
    loadedImageCanvas = canvas;

    fullColorBoardUrl = await canvasToOptimizedUrl(canvas);

    // Pre-render the base B&W faded image once per level
    const bwCanvas = document.createElement('canvas');
    bwCanvas.width = size;
    bwCanvas.height = size;
    const bwCtx = bwCanvas.getContext('2d', { alpha: false });
    bwCtx.save();
    bwCtx.filter = 'grayscale(100%) contrast(90%) brightness(48%)';
    bwCtx.drawImage(loadedImageCanvas, 0, 0, size, size);
    bwCtx.restore();
    bwCtx.fillStyle = 'rgba(20, 2, 12, 0.32)';
    bwCtx.fillRect(0, 0, size, size);
    bwBaseBoardCanvas = bwCanvas;
}

function createJigsawPath(ctx, x, y, size, edges) {
    const tabSize = size * 0.22;
    ctx.beginPath();
    ctx.moveTo(x, y);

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

async function generatePieceUrls(row, col, edges) {
    const baseSize = 250; // 750 / 3
    const pad = 62.5;
    const totalSize = baseSize + pad * 2;

    const placedCanvas = document.createElement('canvas');
    placedCanvas.width = totalSize;
    placedCanvas.height = totalSize;
    const pCtx = placedCanvas.getContext('2d');

    pCtx.save();
    createJigsawPath(pCtx, pad, pad, baseSize, edges);
    pCtx.clip();
    pCtx.drawImage(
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
    pCtx.restore();

    const trayCanvas = document.createElement('canvas');
    trayCanvas.width = totalSize;
    trayCanvas.height = totalSize;
    const tCtx = trayCanvas.getContext('2d');
    tCtx.drawImage(placedCanvas, 0, 0);

    tCtx.save();
    createJigsawPath(tCtx, pad, pad, baseSize, edges);
    tCtx.lineWidth = 3.5;
    tCtx.strokeStyle = 'rgba(255, 228, 230, 0.85)';
    tCtx.stroke();
    tCtx.restore();

    const [trayUrl, placedUrl] = await Promise.all([
        canvasToOptimizedUrl(trayCanvas),
        canvasToOptimizedUrl(placedCanvas)
    ]);

    return { trayUrl, placedUrl };
}

function drawBoardOverlayCanvas(pieceList) {
    const size = 750;
    const baseSize = size / GRID_SIZE;
    const pad = baseSize * 0.25;

    const boardCanvas = document.createElement('canvas');
    boardCanvas.width = size;
    boardCanvas.height = size;
    const ctx = boardCanvas.getContext('2d', { alpha: false });

    // Fast copy of pre-rendered B&W base image (no heavy CSS filter recomputation)
    ctx.drawImage(bwBaseBoardCanvas, 0, 0);

    ctx.lineWidth = 3;
    ctx.setLineDash([8, 5]);
    ctx.strokeStyle = 'rgba(253, 164, 175, 0.58)';
    ctx.fillStyle = 'rgba(255, 228, 230, 0.05)';

    for (let i = 0; i < pieceList.length; i++) {
        const piece = pieceList[i];
        if (piece.placed) continue;

        const originX = piece.col * baseSize - pad;
        const originY = piece.row * baseSize - pad;

        createJigsawPath(ctx, originX + pad, originY + pad, baseSize, piece.edges);
        ctx.fill();
        ctx.stroke();
    }

    return boardCanvas;
}

async function initJigsawPuzzle() {
    pieces = [];
    const hEdges = [];
    const vEdges = [];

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

    const pieceTasks = [];
    for (let r = 0; r < GRID_SIZE; r++) {
        for (let c = 0; c < GRID_SIZE; c++) {
            const id = r * GRID_SIZE + c;
            const edges = {
                top: r === 0 ? 0 : -hEdges[r - 1][c],
                bottom: r === GRID_SIZE - 1 ? 0 : hEdges[r][c],
                left: c === 0 ? 0 : -vEdges[r][c - 1],
                right: c === GRID_SIZE - 1 ? 0 : vEdges[r][c]
            };

            pieceTasks.push(
                generatePieceUrls(r, c, edges).then(({ trayUrl, placedUrl }) => ({
                    id,
                    row: r,
                    col: c,
                    placed: false,
                    edges,
                    trayUrl,
                    placedUrl
                }))
            );
        }
    }

    const generated = await Promise.all(pieceTasks);
    const orderedForBoard = [...generated];
    pieces = [...generated].sort(() => Math.random() - 0.5);
    pieces._boardReference = orderedForBoard;

    resizeFxCanvas();
    renderBoardAndTray();
    updateProgressCaption();
}

function renderBoardAndTray() {
    const boardRef = pieces._boardReference || pieces;
    const allPlaced = pieces.length > 0 && pieces.every((p) => p.placed);

    const boardFrag = document.createDocumentFragment();
    const trayFrag = document.createDocumentFragment();

    // 1. Board Background
    if (allPlaced || isPeeking) {
        const bgImg = document.createElement('img');
        bgImg.src = fullColorBoardUrl;
        bgImg.className = 'w-full h-full object-cover pointer-events-none';
        boardFrag.appendChild(bgImg);
    } else {
        const overlayCanvas = drawBoardOverlayCanvas(boardRef);
        overlayCanvas.className = 'w-full h-full object-cover pointer-events-none block';
        boardFrag.appendChild(overlayCanvas);
    }

    // 2. Interactive Grid Slots
    const slotGrid = document.createElement('div');
    slotGrid.className = 'absolute inset-0 grid grid-cols-3 grid-rows-3 z-10 p-1 gap-1';
    for (let idx = 0; idx < TOTAL_TILES; idx++) {
        const slot = document.createElement('div');
        slot.dataset.slotIndex = idx;
        slot.className = `jigsaw-slot-hit w-full h-full flex items-center justify-center ${
            selectedPieceId !== null ? 'jigsaw-slot-hint cursor-pointer' : ''
        }`;
        slot.onclick = () => onSlotClick(idx);
        slotGrid.appendChild(slot);
    }
    boardFrag.appendChild(slotGrid);

    // 3. Placed Pieces & Tray Pieces
    const cellPct = 100 / GRID_SIZE;
    const padPct = cellPct * 0.25;
    const totalPiecePct = cellPct + padPct * 2;

    for (let i = 0; i < pieces.length; i++) {
        const piece = pieces[i];
        if (piece.placed) {
            const placedImg = document.createElement('img');
            placedImg.src = piece.placedUrl;
            placedImg.className = 'jigsaw-placed-piece z-20';
            placedImg.style.width = `${totalPiecePct}%`;
            placedImg.style.height = `${totalPiecePct}%`;
            placedImg.style.left = `${piece.col * cellPct - padPct}%`;
            placedImg.style.top = `${piece.row * cellPct - padPct}%`;
            boardFrag.appendChild(placedImg);
        } else {
            const item = document.createElement('div');
            item.className = `tray-piece ${selectedPieceId === piece.id ? 'tray-piece-selected' : ''}`;

            const thumb = document.createElement('img');
            thumb.src = piece.trayUrl;
            thumb.className = 'w-full h-full object-contain pointer-events-none';
            item.appendChild(thumb);

            setupPieceInteraction(item, piece);
            trayFrag.appendChild(item);
        }
    }

    jigsawBoardEl.replaceChildren(boardFrag);
    pieceTrayEl.replaceChildren(trayFrag);
}

function setupPieceInteraction(element, piece) {
    let isDragging = false;
    let ghostEl = null;
    let startX = 0;
    let startY = 0;
    let latestX = 0;
    let latestY = 0;
    let rafPending = false;

    const updateGhostPosition = () => {
        rafPending = false;
        if (ghostEl) {
            ghostEl.style.transform = `translate3d(${latestX}px, ${latestY}px, 0) translate(-50%, -50%) scale3d(1.08, 1.08, 1)`;
        }
    };

    element.addEventListener('pointerdown', (e) => {
        if (isWon || !isAuthenticated) return;
        startX = e.clientX;
        startY = e.clientY;
        element.setPointerCapture(e.pointerId);

        const onPointerMove = (moveEvent) => {
            const dx = moveEvent.clientX - startX;
            const dy = moveEvent.clientY - startY;

            if (!isDragging && Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) {
                isDragging = true;
                selectedPieceId = piece.id;

                ghostEl = document.createElement('img');
                ghostEl.src = piece.trayUrl;
                ghostEl.className = 'dragging-ghost';
                const boardRect = jigsawBoardEl.getBoundingClientRect();
                const piecePx = (boardRect.width / GRID_SIZE) * 1.5;
                ghostEl.style.width = `${piecePx}px`;
                ghostEl.style.height = `${piecePx}px`;
                document.body.appendChild(ghostEl);
            }

            if (isDragging && ghostEl) {
                latestX = moveEvent.clientX;
                latestY = moveEvent.clientY;
                if (!rafPending) {
                    rafPending = true;
                    requestAnimationFrame(updateGhostPosition);
                }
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
                const movedDist = Math.hypot(upEvent.clientX - startX, upEvent.clientY - startY);
                if (movedDist < 10) {
                    if (selectedPieceId === piece.id) {
                        selectedPieceId = null;
                        playSound(330, 0.08);
                    } else {
                        selectedPieceId = piece.id;
                        playSound(440, 0.08);
                    }
                    renderBoardAndTray();
                }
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
    const snapThreshold = cellW * 0.68;

    if (distance <= snapThreshold) {
        placePieceCorrectly(piece);
    } else {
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

pieceTrayEl.addEventListener('wheel', (e) => {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        pieceTrayEl.scrollLeft += e.deltaY;
        e.preventDefault();
    }
}, { passive: false });

window.addEventListener('resize', () => {
    bgParticleCanvas.width = window.innerWidth;
    bgParticleCanvas.height = window.innerHeight;
    resizeFxCanvas();
}, { passive: true });

window.onload = () => {
    initBgParticles();
    startBgParticleLoop();
    updateLevelButtonsUI();
    passwordInput.focus();
};