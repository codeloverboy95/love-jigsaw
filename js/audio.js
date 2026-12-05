let audioCtx = null;
let soundMuted = false;
let specialAudioElement = null;

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(freq, duration, type = 'sine') {
    if (soundMuted) return;
    initAudio();
    try {
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
        gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start();
        osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
}

function playSpecialModeSound() {
    if (soundMuted) return;
    initAudio();

    const soundUrl = typeof SPECIAL_MODE_SOUND_URL === "string" ? SPECIAL_MODE_SOUND_URL.trim() : "";
    if (soundUrl) {
        try {
            if (!specialAudioElement || specialAudioElement.src !== new URL(soundUrl, window.location.href).href) {
                specialAudioElement = new Audio(soundUrl);
            }
            specialAudioElement.currentTime = 0;
            specialAudioElement.play().catch(() => {
                playSound(659.25, 0.14, 'triangle');
                setTimeout(() => playSound(880, 0.22, 'triangle'), 130);
            });
            return;
        } catch (e) {}
    }

    playSound(659.25, 0.14, 'triangle');
    setTimeout(() => playSound(880, 0.22, 'triangle'), 130);
}

function toggleSound() {
    soundMuted = !soundMuted;
    const soundIcon = document.getElementById('soundIcon');
    if (soundMuted) {
        if (specialAudioElement) {
            specialAudioElement.pause();
        }
        soundIcon.innerHTML = `<path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/>`;
    } else {
        soundIcon.innerHTML = `<path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/>`;
    }
}