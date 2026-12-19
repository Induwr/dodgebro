(function (global) {
    'use strict';

    // === Default Audio Levels (tweak here anytime) ===
    const DEFAULT_MUSIC_VOLUME = 0.7;
    const DEFAULT_SFX_VOLUME = 0.85;
    const DEFAULT_MUSIC_TRACK = 'tea'; // 'tea' | 'forest' | 'night' | 'off'

    // === Nature Ambience Mix Levels (routed through musicGain) ===
    const FOREST_BIRD_VOLUME = 0.11;
    const FOREST_BREEZE_VOLUME = 0.05;
    const NIGHT_CRICKET_VOLUME = 0.07;
    const NIGHT_OWL_VOLUME = 0.14;

    // Stronger effective loudness boost (~+4 to +6 dB, protected by clean compressor limiter)
    const MUSIC_BUS_BOOST = 2.4;
    const SFX_BUS_BOOST = 2.5;

    const MUTE_KEY = 'nandaQuestionsMutedV1';

    function safeGetMuted() {
        try {
            return global.localStorage.getItem(MUTE_KEY) === '1';
        } catch (err) {
            return false;
        }
    }

    function safeSetMuted(val) {
        try {
            global.localStorage.setItem(MUTE_KEY, val ? '1' : '0');
        } catch (err) {
            // Ignore storage errors (e.g., restricted file:// contexts)
        }
    }

    function clamp01(v, fallback) {
        const n = Number(v);
        if (!Number.isFinite(n)) return fallback;
        return Math.max(0, Math.min(1, n));
    }

    class SoundEngine {
        constructor(initialSettings) {
            const s = initialSettings || {};
            this.muted = safeGetMuted(); // master mute toggle (top Sound button)
            this.musicMuted = false;
            this.sfxMuted = false;
            this.musicVolume = clamp01(s.musicVolume, DEFAULT_MUSIC_VOLUME);
            this.sfxVolume = clamp01(s.sfxVolume, DEFAULT_SFX_VOLUME);
            this.musicTrack = this.normalizeTrack(s.musicTrack);
            this.tabHidden = false;

            this.ctx = null;
            this.masterGain = null;
            this.musicGain = null;
            this.sfxGain = null;

            this.musicTimer = null;
            this.musicStep = 0;
            this.musicGeneration = 0;
            this.musicRunning = false;

            // Tracked ambient timers & continuous nodes for leak-free cleanup
            this.ambientTimers = [];
            this.ambientNodes = [];
            this.noiseBuffer = null;

            // Credits soft-music state
            this.creditsMode = false;
            this.creditsPrevTrack = null;
            this.creditsMuted = false;

            // Ending fanfare timers (cleanly stopped when leaving Ending)
            this.endingTimers = [];
        }

        normalizeTrack(track) {
            if (track === 'tea' || track === 'forest' || track === 'night' || track === 'off') {
                return track;
            }
            return DEFAULT_MUSIC_TRACK;
        }

        ensureContext() {
            if (this.ctx) return true;
            try {
                const AudioCtx = global.AudioContext || global.webkitAudioContext;
                if (!AudioCtx) return false;
                this.ctx = new AudioCtx();

                this.masterGain = this.ctx.createGain();
                this.musicGain = this.ctx.createGain();
                this.sfxGain = this.ctx.createGain();

                // Gentle mid-range warmth EQ (500Hz–2.5kHz) so calm music cuts clearly on phone speakers
                let musicOut = this.musicGain;
                if (typeof this.ctx.createBiquadFilter === 'function') {
                    this.musicWarmEQ = this.ctx.createBiquadFilter();
                    this.musicWarmEQ.type = 'peaking';
                    this.musicWarmEQ.frequency.setValueAtTime(1200, this.ctx.currentTime);
                    this.musicWarmEQ.Q.setValueAtTime(0.85, this.ctx.currentTime);
                    this.musicWarmEQ.gain.setValueAtTime(3.8, this.ctx.currentTime);
                    this.musicGain.connect(this.musicWarmEQ);
                    musicOut = this.musicWarmEQ;
                } else {
                    this.musicWarmEQ = null;
                }

                // Clean dynamics compressor limiter prevents crackle/clipping while boosting loudness
                if (typeof this.ctx.createDynamicsCompressor === 'function') {
                    this.compressor = this.ctx.createDynamicsCompressor();
                    this.compressor.threshold.setValueAtTime(-12, this.ctx.currentTime);
                    this.compressor.knee.setValueAtTime(10, this.ctx.currentTime);
                    this.compressor.ratio.setValueAtTime(8, this.ctx.currentTime);
                    this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
                    this.compressor.release.setValueAtTime(0.14, this.ctx.currentTime);
                    musicOut.connect(this.compressor);
                    this.sfxGain.connect(this.compressor);
                    this.compressor.connect(this.masterGain);
                } else {
                    this.compressor = null;
                    musicOut.connect(this.masterGain);
                    this.sfxGain.connect(this.masterGain);
                }
                this.masterGain.connect(this.ctx.destination);

                this.applyGains(true);
                return true;
            } catch (err) {
                this.ctx = null;
                return false;
            }
        }

        applyGains(immediate) {
            if (!this.ctx || !this.masterGain || !this.musicGain || !this.sfxGain) return;
            const now = this.ctx.currentTime;
            const targetMaster = (this.muted || this.tabHidden) ? 0.0001 : 1.0;
            const effectiveOff = this.creditsMode
                ? (this.creditsMuted || this.musicMuted)
                : (this.musicMuted || this.musicTrack === 'off');
            const volScale = this.creditsMode ? 0.88 : 1.0;
            const curvedMusic = Math.pow(Math.max(0, this.musicVolume), 0.85) * MUSIC_BUS_BOOST * volScale;
            const curvedSfx = Math.pow(Math.max(0, this.sfxVolume), 0.8) * SFX_BUS_BOOST;
            const targetMusic = effectiveOff ? 0.0001 : Math.max(0.0001, curvedMusic);
            const targetSfx = this.sfxMuted ? 0.0001 : Math.max(0.0001, curvedSfx);

            if (immediate) {
                this.masterGain.gain.setValueAtTime(targetMaster, now);
                this.musicGain.gain.setValueAtTime(targetMusic, now);
                this.sfxGain.gain.setValueAtTime(targetSfx, now);
            } else {
                this.masterGain.gain.setTargetAtTime(targetMaster, now, 0.04);
                this.musicGain.gain.setTargetAtTime(targetMusic, now, 0.05);
                this.sfxGain.gain.setTargetAtTime(targetSfx, now, 0.04);
            }
        }

        unlock() {
            if (!this.ensureContext()) return;
            if (this.ctx.state === 'suspended') {
                const self = this;
                this.ctx.resume().then(function () {
                    self.applyGains(false);
                    self.syncMusicPlayback();
                }).catch(function () {});
            } else {
                this.applyGains(false);
                this.syncMusicPlayback();
            }
        }

        toggleMute() {
            this.muted = !this.muted;
            safeSetMuted(this.muted);
            if (!this.muted) {
                this.unlock();
                this.playLane();
            } else {
                this.applyGains(false);
                this.stopMusicLoop();
            }
            return this.muted;
        }

        setMusicVolume(vol) {
            this.musicVolume = clamp01(vol, DEFAULT_MUSIC_VOLUME);
            if (this.musicVolume > 0 && this.musicMuted) {
                this.musicMuted = false;
            }
            this.applyGains(false);
            this.syncMusicPlayback();
        }

        setSfxVolume(vol) {
            this.sfxVolume = clamp01(vol, DEFAULT_SFX_VOLUME);
            if (this.sfxVolume > 0 && this.sfxMuted) {
                this.sfxMuted = false;
            }
            this.applyGains(false);
        }

        toggleMusicMute() {
            this.musicMuted = !this.musicMuted;
            this.applyGains(false);
            this.syncMusicPlayback();
            return this.musicMuted;
        }

        toggleSfxMute() {
            this.sfxMuted = !this.sfxMuted;
            this.applyGains(false);
            if (!this.sfxMuted && !this.muted) {
                this.unlock();
                this.playLane();
            }
            return this.sfxMuted;
        }

        setMusicTrack(track) {
            const next = this.normalizeTrack(track);
            const changed = next !== this.musicTrack;
            this.musicTrack = next;
            this.applyGains(false);
            if (changed) {
                this.stopMusicLoop();
                this.musicStep = 0;
            }
            this.syncMusicPlayback();
        }

        setTabHidden(hidden) {
            this.tabHidden = Boolean(hidden);
            this.applyGains(false);
            if (this.tabHidden) {
                this.stopMusicLoop();
            } else {
                if (!this.muted) {
                    this.unlock();
                } else {
                    this.syncMusicPlayback();
                }
            }
        }

        enterCreditsMusic() {
            if (this.creditsMode) return;
            this.creditsMode = true;
            this.creditsPrevTrack = this.musicTrack;
            this.creditsMuted = this.musicMuted || this.musicTrack === 'off';
            // Respect master mute, musicMute, and musicVolume === 0 strictly
            if (!this.muted && !this.musicMuted && this.musicVolume > 0.001) {
                this.creditsMuted = false;
                if (this.musicTrack === 'off') {
                    this.musicTrack = 'tea';
                }
                this.unlock();
            }
            this.applyGains(false);
            this.syncMusicPlayback();
        }

        toggleCreditsMusic() {
            this.creditsMuted = !this.creditsMuted;
            if (!this.creditsMuted && !this.muted && this.musicVolume > 0.001) {
                if (this.musicTrack === 'off') {
                    this.musicTrack = 'tea';
                }
                this.unlock();
            }
            this.applyGains(false);
            this.syncMusicPlayback();
            return !this.creditsMuted;
        }

        exitCreditsMusic() {
            if (!this.creditsMode) return;
            this.creditsMode = false;
            this.creditsMuted = false;
            const prev = this.creditsPrevTrack;
            this.creditsPrevTrack = null;
            if (prev !== null && prev !== this.musicTrack) {
                this.musicTrack = prev;
                this.stopMusicLoop();
                this.musicStep = 0;
            }
            this.applyGains(false);
            this.syncMusicPlayback();
        }

        syncMusicPlayback() {
            const trackAllowed = this.creditsMode ? !this.creditsMuted : (!this.musicMuted && this.musicTrack !== 'off');
            const shouldPlay = !!(
                this.ctx &&
                !this.muted &&
                !this.tabHidden &&
                trackAllowed &&
                this.musicTrack !== 'off' &&
                this.musicVolume > 0.001
            );
            if (shouldPlay && !this.musicRunning) {
                this.startMusicLoop();
            } else if (!shouldPlay && this.musicRunning) {
                this.stopMusicLoop();
            }
        }

        clearAmbientLayers() {
            for (let i = 0; i < this.ambientTimers.length; i++) {
                global.clearTimeout(this.ambientTimers[i]);
            }
            this.ambientTimers = [];
            for (let i = 0; i < this.ambientNodes.length; i++) {
                const entry = this.ambientNodes[i];
                try {
                    if (entry.stop) entry.stop();
                } catch (err) {}
                try {
                    if (entry.disconnect) entry.disconnect();
                } catch (err) {}
            }
            this.ambientNodes = [];
        }

        scheduleAmbient(fn, delayMs) {
            const self = this;
            const id = global.setTimeout(function () {
                const idx = self.ambientTimers.indexOf(id);
                if (idx !== -1) self.ambientTimers.splice(idx, 1);
                fn();
            }, delayMs);
            this.ambientTimers.push(id);
            return id;
        }

        stopMusicLoop() {
            this.musicGeneration++;
            this.musicRunning = false;
            if (this.musicTimer !== null) {
                global.clearTimeout(this.musicTimer);
                this.musicTimer = null;
            }
            this.clearAmbientLayers();
        }

        startMusicLoop() {
            this.stopMusicLoop();
            if (!this.ctx || this.musicTrack === 'off') return;
            this.musicRunning = true;
            this.musicStep = 0;
            const gen = this.musicGeneration;
            const self = this;

            const tick = function () {
                if (!self.musicRunning || gen !== self.musicGeneration || !self.ctx) return;
                if (self.ctx.state === 'suspended') {
                    self.musicTimer = global.setTimeout(tick, 450);
                    return;
                }
                const delayMs = self.playMusicStep(self.musicTrack, self.musicStep);
                self.musicStep++;
                self.musicTimer = global.setTimeout(tick, delayMs);
            };
            tick();

            // Launch organic nature ambience layers routed through musicGain
            if (this.musicTrack === 'forest') {
                this.startForestAmbience(gen);
            } else if (this.musicTrack === 'night') {
                this.startNightAmbience(gen);
            }
        }

        getNoiseBuffer() {
            if (this.noiseBuffer) return this.noiseBuffer;
            if (!this.ctx) return null;
            const len = Math.floor(this.ctx.sampleRate * 2.5);
            const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
            const data = buf.getChannelData(0);
            let last = 0;
            for (let i = 0; i < len; i++) {
                // Soft pink-ish filtered noise for gentle breeze
                const white = Math.random() * 2 - 1;
                last = (last + 0.04 * white) / 1.04;
                data[i] = last * 2.8;
            }
            this.noiseBuffer = buf;
            return buf;
        }

        cleanupOnEnd(osc, nodes) {
            osc.onended = function () {
                try { osc.disconnect(); } catch (e) {}
                for (let i = 0; i < nodes.length; i++) {
                    try { nodes[i].disconnect(); } catch (e) {}
                }
            };
        }

        connectWithOptionalPan(node, panVal) {
            if (this.ctx && typeof this.ctx.createStereoPanner === 'function') {
                const panner = this.ctx.createStereoPanner();
                panner.pan.setValueAtTime(Math.max(-0.8, Math.min(0.8, panVal || 0)), this.ctx.currentTime);
                node.connect(panner);
                panner.connect(this.musicGain);
                return panner;
            }
            node.connect(this.musicGain);
            return null;
        }

        startForestAmbience(gen) {
            if (!this.ctx || !this.musicGain) return;
            const self = this;

            // 1. Soft bandpass breeze texture (continuous, cleanly stopped on cleanup)
            try {
                const buf = this.getNoiseBuffer();
                if (buf) {
                    const src = this.ctx.createBufferSource();
                    src.buffer = buf;
                    src.loop = true;

                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'bandpass';
                    filter.frequency.setValueAtTime(520, this.ctx.currentTime);
                    filter.Q.setValueAtTime(0.65, this.ctx.currentTime);

                    const breezeGain = this.ctx.createGain();
                    breezeGain.gain.setValueAtTime(FOREST_BREEZE_VOLUME, this.ctx.currentTime);

                    // Slow LFO gently sweeping wind warmth
                    const lfo = this.ctx.createOscillator();
                    const lfoGain = this.ctx.createGain();
                    lfo.type = 'sine';
                    lfo.frequency.setValueAtTime(0.11, this.ctx.currentTime);
                    lfoGain.gain.setValueAtTime(180, this.ctx.currentTime);
                    lfo.connect(lfoGain);
                    lfoGain.connect(filter.frequency);

                    src.connect(filter);
                    filter.connect(breezeGain);
                    breezeGain.connect(this.musicGain);

                    src.start();
                    lfo.start();
                    this.ambientNodes.push(src, lfo, filter, breezeGain, lfoGain);
                }
            } catch (err) {}

            // 2. Organic birdsong / chirps at calm random intervals
            const scheduleBird = function () {
                if (!self.musicRunning || gen !== self.musicGeneration || !self.ctx) return;
                self.playBirdCall();
                const nextMs = 2600 + Math.random() * 4400;
                self.scheduleAmbient(scheduleBird, nextMs);
            };
            this.scheduleAmbient(scheduleBird, 1200 + Math.random() * 1400);
        }

        playBirdCall() {
            if (!this.ctx || !this.musicGain || this.muted || this.tabHidden) return;
            try {
                const now = this.ctx.currentTime;
                const pan = (Math.random() - 0.5) * 1.1;
                const chirpCount = Math.random() < 0.4 ? 3 : 2;
                const baseFreq = 1650 + Math.random() * 950;
                const wave = Math.random() < 0.65 ? 'sine' : 'triangle';

                for (let i = 0; i < chirpCount; i++) {
                    const t0 = now + i * (0.14 + Math.random() * 0.08);
                    const dur = 0.09 + Math.random() * 0.07;
                    const startF = baseFreq * (1 + (Math.random() - 0.5) * 0.14);
                    const peakF = startF * (1.18 + Math.random() * 0.22);

                    const osc = this.ctx.createOscillator();
                    const filter = this.ctx.createBiquadFilter();
                    const gain = this.ctx.createGain();
                    osc.type = wave;
                    osc.frequency.setValueAtTime(startF, t0);
                    osc.frequency.exponentialRampToValueAtTime(peakF, t0 + dur * 0.52);
                    osc.frequency.exponentialRampToValueAtTime(startF * 0.94, t0 + dur);

                    // Soft lowpass keeps phone-speaker clarity without harsh edge
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(4000, t0);

                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(FOREST_BIRD_VOLUME * (0.75 + Math.random() * 0.3), t0 + 0.018);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

                    osc.connect(filter);
                    filter.connect(gain);
                    const panner = this.connectWithOptionalPan(gain, pan);
                    this.cleanupOnEnd(osc, panner ? [filter, gain, panner] : [filter, gain]);
                    osc.start(t0);
                    osc.stop(t0 + dur + 0.03);
                }
            } catch (err) {}
        }

        startNightAmbience(gen) {
            if (!this.ctx || !this.musicGain) return;
            const self = this;

            // 1. Soft background crickets (රැහැයියෝ) — warm pulsing chirps
            const scheduleCricket = function () {
                if (!self.musicRunning || gen !== self.musicGeneration || !self.ctx) return;
                self.playCricketPulse();
                const nextMs = 1500 + Math.random() * 2100;
                self.scheduleAmbient(scheduleCricket, nextMs);
            };
            this.scheduleAmbient(scheduleCricket, 700 + Math.random() * 900);

            // 2. Occasional distant owl hoot (බකමූණෝ) — soft "hoo... hoo-oo" with gentle echo
            const scheduleOwl = function () {
                if (!self.musicRunning || gen !== self.musicGeneration || !self.ctx) return;
                self.playOwlHoot();
                const nextMs = 7500 + Math.random() * 8500;
                self.scheduleAmbient(scheduleOwl, nextMs);
            };
            this.scheduleAmbient(scheduleOwl, 3800 + Math.random() * 2600);
        }

        playCricketPulse() {
            if (!this.ctx || !this.musicGain || this.muted || this.tabHidden) return;
            try {
                const now = this.ctx.currentTime;
                const pan = (Math.random() - 0.5) * 1.2;
                const carrierFreq = 2650 + Math.random() * 480;
                const pulses = 3 + Math.floor(Math.random() * 3);

                for (let i = 0; i < pulses; i++) {
                    const t0 = now + i * 0.095;
                    const osc = this.ctx.createOscillator();
                    const filter = this.ctx.createBiquadFilter();
                    const gain = this.ctx.createGain();

                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(carrierFreq, t0);

                    filter.type = 'bandpass';
                    filter.frequency.setValueAtTime(carrierFreq, t0);
                    filter.Q.setValueAtTime(4.0, t0);

                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(NIGHT_CRICKET_VOLUME, t0 + 0.012);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.068);

                    osc.connect(filter);
                    filter.connect(gain);
                    const panner = this.connectWithOptionalPan(gain, pan);
                    this.cleanupOnEnd(osc, panner ? [filter, gain, panner] : [filter, gain]);
                    osc.start(t0);
                    osc.stop(t0 + 0.085);
                }
            } catch (err) {}
        }

        playOwlHoot() {
            if (!this.ctx || !this.musicGain || this.muted || this.tabHidden) return;
            try {
                const now = this.ctx.currentTime;
                const pan = (Math.random() - 0.5) * 0.85;
                const base = 365 + Math.random() * 35;

                // Two gentle soothing hoots: "hoo... hoo-oo" + quiet echo tail
                const hoots = [
                    { offset: 0.0, dur: 0.55, f1: base * 1.04, f2: base, vol: NIGHT_OWL_VOLUME },
                    { offset: 0.82, dur: 0.85, f1: base * 1.02, f2: base * 0.86, vol: NIGHT_OWL_VOLUME * 0.92 },
                    { offset: 1.48, dur: 0.65, f1: base * 0.99, f2: base * 0.86, vol: NIGHT_OWL_VOLUME * 0.28 }
                ];

                for (let i = 0; i < hoots.length; i++) {
                    const h = hoots[i];
                    const t0 = now + h.offset;
                    const osc = this.ctx.createOscillator();
                    const filter = this.ctx.createBiquadFilter();
                    const gain = this.ctx.createGain();

                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(h.f1, t0);
                    osc.frequency.exponentialRampToValueAtTime(h.f2, t0 + h.dur);

                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(1100, t0);

                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(h.vol, t0 + 0.09);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + h.dur);

                    osc.connect(filter);
                    filter.connect(gain);
                    const panner = this.connectWithOptionalPan(gain, pan);
                    this.cleanupOnEnd(osc, panner ? [filter, gain, panner] : [filter, gain]);
                    osc.start(t0);
                    osc.stop(t0 + h.dur + 0.06);
                }
            } catch (err) {}
        }

        musicNote(type, freq, duration, volume, filterFreq, attack) {
            if (!this.ctx || !this.musicGain || this.muted || this.musicMuted || this.tabHidden) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(freq, now);

                const atk = attack || 0.04;
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(volume, now + atk);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

                if (filterFreq) {
                    const filter = this.ctx.createBiquadFilter();
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(filterFreq, now);
                    filter.Q.setValueAtTime(0.7, now);
                    osc.connect(filter);
                    filter.connect(gain);
                    this.cleanupOnEnd(osc, [filter, gain]);
                } else {
                    osc.connect(gain);
                    this.cleanupOnEnd(osc, [gain]);
                }
                gain.connect(this.musicGain);
                osc.start(now);
                osc.stop(now + duration + 0.06);
            } catch (err) {
                // Keep silent on audio errors
            }
        }

        playMusicStep(track, step) {
            // 1. "tea" — Warm mellow electric-piano lo-fi chord loop (Fmaj7 - Em7 - Dm7 - Cmaj7)
            if (track === 'tea') {
                const chords = [
                    [174.61, 220.00, 261.63, 329.63], // Fmaj7
                    [164.81, 196.00, 246.94, 293.66], // Em7
                    [146.83, 174.61, 220.00, 261.63], // Dm7
                    [130.81, 164.81, 196.00, 246.94]  // Cmaj7
                ];
                const melody = [523.25, 0, 440.00, 392.00, 493.88, 0, 392.00, 329.63, 440.00, 0, 349.23, 329.63, 392.00, 0, 329.63, 261.63];
                const beatInBar = step % 4;
                if (beatInBar === 0) {
                    const chord = chords[Math.floor(step / 4) % chords.length];
                    for (let i = 0; i < chord.length; i++) {
                        this.musicNote('sine', chord[i], 2.55, i === 0 ? 0.19 : 0.14, 2100, 0.08);
                    }
                    // Warm triangle bass overtone clearly audible on phone speakers
                    this.musicNote('triangle', chord[0] * 0.5, 2.5, 0.145, 980, 0.07);
                }
                const m = melody[step % melody.length];
                if (m > 0) {
                    this.musicNote('triangle', m, 0.85, 0.135, 2500, 0.025);
                }
                return 680;
            }

            // 2. "forest" — Airy slow pentatonic pad & occasional soft chime notes
            if (track === 'forest') {
                const pads = [
                    [196.00, 293.66, 392.00], // Gsus / open fifth
                    [220.00, 329.63, 392.00], // Am7 open
                    [174.61, 261.63, 329.63], // Fmaj open
                    [130.81, 196.00, 293.66]  // Csus2
                ];
                const pentatonic = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50];
                if (step % 4 === 0) {
                    const pad = pads[Math.floor(step / 4) % pads.length];
                    for (let i = 0; i < pad.length; i++) {
                        this.musicNote('sine', pad[i], 4.2, 0.16, 1850, 0.45);
                    }
                }
                if (step % 2 === 1 && Math.random() < 0.78) {
                    const note = pentatonic[Math.floor(Math.random() * pentatonic.length)];
                    this.musicNote('sine', note, 1.9, 0.125, 2600, 0.03);
                }
                return 950;
            }

            // 3. "night" — Dreamy slow ambient arpeggio with gentle lowpad warmth
            if (track === 'night') {
                const basses = [110.00, 87.31, 98.00, 130.81]; // A2, F2, G2, C3
                const arp = [
                    329.63, 392.00, 493.88, 659.25,
                    261.63, 329.63, 440.00, 523.25,
                    293.66, 392.00, 493.88, 587.33,
                    329.63, 392.00, 493.88, 783.99
                ];
                if (step % 4 === 0) {
                    const b = basses[Math.floor(step / 4) % basses.length];
                    this.musicNote('sine', b, 3.3, 0.22, 1050, 0.4);
                    this.musicNote('triangle', b * 1.5, 3.2, 0.115, 1450, 0.42);
                }
                const n = arp[step % arp.length];
                this.musicNote('sine', n, 1.55, 0.145, 2400, 0.035);
                return 740;
            }

            return 1000;
        }

        tone(type, startFreq, endFreq, duration, volume) {
            if (this.muted || this.sfxMuted || !this.ctx || !this.sfxGain) return;
            try {
                const now = this.ctx.currentTime;
                const osc = this.ctx.createOscillator();
                const gain = this.ctx.createGain();
                osc.type = type;
                osc.frequency.setValueAtTime(startFreq, now);
                if (endFreq !== startFreq) {
                    osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
                }
                gain.gain.setValueAtTime(0.0001, now);
                gain.gain.linearRampToValueAtTime(volume, now + 0.012);
                gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
                osc.connect(gain);
                gain.connect(this.sfxGain);
                this.cleanupOnEnd(osc, [gain]);
                osc.start(now);
                osc.stop(now + duration + 0.02);
            } catch (err) {
                // Keep silent on audio errors
            }
        }

        playLane() {
            this.tone('sine', 360, 480, 0.07, 0.08);
        }

        playDuck() {
            this.tone('triangle', 310, 170, 0.12, 0.09);
        }

        playDodgeSuccess(combo) {
            const boost = Math.min(combo, 6) * 40;
            this.tone('triangle', 520 + boost, 760 + boost, 0.13, 0.1);
            const self = this;
            global.setTimeout(function () {
                self.tone('sine', 690 + boost, 920 + boost, 0.14, 0.08);
            }, 60);
        }

        playSidestep() {
            this.tone('sine', 440, 560, 0.08, 0.06);
        }

        playGoodCollect(combo) {
            const boost = Math.min(combo, 5) * 40;
            const self = this;
            this.tone('sine', 587 + boost, 659 + boost, 0.09, 0.1);
            global.setTimeout(function () {
                self.tone('triangle', 784 + boost, 987 + boost, 0.14, 0.11);
            }, 65);
            global.setTimeout(function () {
                self.tone('sine', 1046 + boost, 1175 + boost, 0.16, 0.085);
            }, 125);
        }

        playHit() {
            this.tone('sawtooth', 190, 90, 0.22, 0.11);
        }

        playUnlock() {
            const self = this;
            const notes = [523, 659, 784, 1046];
            for (let i = 0; i < notes.length; i++) {
                (function (idx, freq) {
                    global.setTimeout(function () {
                        self.tone('triangle', freq, freq * 1.04, idx === notes.length - 1 ? 0.34 : 0.14, 0.11);
                    }, idx * 85);
                })(i, notes[i]);
            }
        }

        playPowerup(kind) {
            const self = this;
            if (kind === 'battery') {
                // Zippy electric recharge sweep
                this.tone('triangle', 480, 960, 0.14, 0.11);
                global.setTimeout(function () {
                    self.tone('sine', 920, 1480, 0.16, 0.09);
                }, 70);
                return;
            }
            if (kind === 'shield') {
                // Airy shield lock chime
                this.tone('sine', 523, 659, 0.12, 0.095);
                global.setTimeout(function () {
                    self.tone('triangle', 784, 987, 0.18, 0.09);
                }, 65);
                return;
            }
            // Heal warm sparkle
            this.tone('sine', 440, 554, 0.12, 0.095);
            global.setTimeout(function () {
                self.tone('triangle', 659, 880, 0.2, 0.1);
            }, 80);
        }

        playShieldBreak() {
            const self = this;
            this.tone('triangle', 980, 420, 0.14, 0.1);
            global.setTimeout(function () {
                self.tone('sine', 640, 1120, 0.12, 0.08);
            }, 55);
        }

        playRushStart() {
            const self = this;
            const seq = [392, 523, 659, 784];
            for (let i = 0; i < seq.length; i++) {
                (function (idx, freq) {
                    global.setTimeout(function () {
                        self.tone('triangle', freq, freq * 1.05, 0.13, 0.095);
                    }, idx * 55);
                })(i, seq[i]);
            }
        }

        playStreakMilestone() {
            const self = this;
            this.tone('sine', 659, 784, 0.11, 0.085);
            global.setTimeout(function () {
                self.tone('triangle', 987, 1175, 0.19, 0.085);
            }, 70);
        }

        // Gentle shimmer chord routed through musicGain for Rainbow Finale
        playFinaleShimmer() {
            if (!this.ensureContext() || !this.musicGain || this.muted || this.tabHidden || this.musicVolume <= 0.001) {
                return;
            }
            if (this.creditsMode && this.creditsMuted) return;
            try {
                const notes = [523.25, 659.25, 783.99, 1046.50, 1318.51];
                const now = this.ctx.currentTime;
                for (let i = 0; i < notes.length; i++) {
                    const t0 = now + i * 0.09;
                    const osc = this.ctx.createOscillator();
                    const filter = this.ctx.createBiquadFilter();
                    const gain = this.ctx.createGain();
                    osc.type = i % 2 === 0 ? 'sine' : 'triangle';
                    osc.frequency.setValueAtTime(notes[i], t0);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(2200, t0);
                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(0.095 - i * 0.012, t0 + 0.08);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.4);
                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(this.musicGain);
                    this.cleanupOnEnd(osc, [filter, gain]);
                    osc.start(t0);
                    osc.stop(t0 + 2.5);
                }
            } catch (err) {}
        }

        // Grand Ending celebratory fanfare & warm chord loop routed through musicGain
        playEndingFanfare() {
            this.stopEndingFanfare();
            if (!this.ensureContext() || !this.musicGain || this.muted || this.tabHidden || this.musicVolume <= 0.001) {
                return;
            }
            const self = this;
            const playTone = function (type, freq, startOffset, dur, vol, filterFreq) {
                if (!self.ctx || !self.musicGain || self.muted || self.tabHidden || self.musicVolume <= 0.001) return;
                try {
                    const t0 = self.ctx.currentTime + startOffset;
                    const osc = self.ctx.createOscillator();
                    const filter = self.ctx.createBiquadFilter();
                    const gain = self.ctx.createGain();
                    osc.type = type;
                    osc.frequency.setValueAtTime(freq, t0);
                    filter.type = 'lowpass';
                    filter.frequency.setValueAtTime(filterFreq || 2200, t0);
                    gain.gain.setValueAtTime(0.0001, t0);
                    gain.gain.linearRampToValueAtTime(vol, t0 + 0.035);
                    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
                    osc.connect(filter);
                    filter.connect(gain);
                    gain.connect(self.musicGain);
                    self.cleanupOnEnd(osc, [filter, gain]);
                    osc.start(t0);
                    osc.stop(t0 + dur + 0.06);
                } catch (err) {}
            };

            // Bright triumphant opening arpeggio + warm celebratory chord progression
            const fanfare = [
                { f: 523.25, t: 0.00, d: 0.35, v: 0.14, w: 'triangle' },
                { f: 659.25, t: 0.12, d: 0.35, v: 0.13, w: 'triangle' },
                { f: 783.99, t: 0.24, d: 0.38, v: 0.13, w: 'triangle' },
                { f: 1046.50, t: 0.38, d: 1.25, v: 0.15, w: 'triangle' },
                { f: 261.63, t: 0.38, d: 1.60, v: 0.12, w: 'sine' },
                { f: 392.00, t: 0.38, d: 1.50, v: 0.09, w: 'sine' },
                { f: 659.25, t: 0.38, d: 1.45, v: 0.09, w: 'sine' },
                { f: 880.00, t: 0.85, d: 0.45, v: 0.11, w: 'triangle' },
                { f: 987.77, t: 1.05, d: 0.45, v: 0.11, w: 'triangle' },
                { f: 1046.50, t: 1.28, d: 1.80, v: 0.14, w: 'sine' },
                { f: 1318.51, t: 1.38, d: 1.65, v: 0.10, w: 'sine' }
            ];
            for (let i = 0; i < fanfare.length; i++) {
                const n = fanfare[i];
                playTone(n.w, n.f, n.t, n.d, n.v, 2400);
            }

            // Soft joyful chord chime loop while player enjoys the clapping scene
            const chords = [
                [261.63, 329.63, 392.00, 523.25], // C
                [220.00, 261.63, 329.63, 440.00], // Am
                [174.61, 220.00, 261.63, 349.23], // F
                [196.00, 246.94, 293.66, 392.00]  // G
            ];
            let chordIdx = 0;
            const loopChord = function () {
                if (!self.ctx || !self.musicGain || self.muted || self.tabHidden || self.musicVolume <= 0.001) return;
                const c = chords[chordIdx % chords.length];
                chordIdx++;
                for (let j = 0; j < c.length; j++) {
                    playTone('sine', c[j], 0, 1.9, j === 0 ? 0.095 : 0.068, 1250);
                }
                // Gentle sparkle high note
                playTone('triangle', c[3] * 2, 0.35, 0.9, 0.045, 2200);
                const id = global.setTimeout(loopChord, 2000);
                self.endingTimers.push(id);
            };
            const startLoopId = global.setTimeout(loopChord, 2400);
            this.endingTimers.push(startLoopId);
        }

        stopEndingFanfare() {
            for (let i = 0; i < this.endingTimers.length; i++) {
                global.clearTimeout(this.endingTimers[i]);
            }
            this.endingTimers = [];
        }

        playGameOver() {
            const self = this;
            this.tone('triangle', 350, 290, 0.18, 0.09);
            global.setTimeout(function () {
                self.tone('triangle', 260, 170, 0.34, 0.1);
            }, 150);
        }
    }

    global.NandaAudio = SoundEngine;
})(window);
