(function (global) {
    'use strict';

    // === Mobile-Only PWA Install Gate Toggle ===
    const ALLOW_MOBILE_BROWSER_PLAY = false;
    const INSTALL_STARTED_KEY = 'dodgebro_install_started_at';
    const INSTALL_DONE_KEY = 'dodgebro_installed_flag';
    const INSTALL_COOLDOWN_MS = 30000;
    const INSTALL_COUNTDOWN_SECONDS = 20;

    // Capture beforeinstallprompt as early as possible (before DOMContentLoaded)
    let earlyDeferredInstallPrompt = null;
    let earlyInstallPromptListener = null;
    let earlyAppInstalledListener = null;

    global.addEventListener('beforeinstallprompt', function (e) {
        e.preventDefault();
        earlyDeferredInstallPrompt = e;
        if (typeof earlyInstallPromptListener === 'function') {
            earlyInstallPromptListener(e);
        }
    });
    global.addEventListener('appinstalled', function () {
        earlyDeferredInstallPrompt = null;
        if (typeof earlyAppInstalledListener === 'function') {
            earlyAppInstalledListener();
        }
    });

    // === Tunable Gameplay Constants ===
    const DUCK_DURATION_SECONDS = 0.45;
    const DUCK_COOLDOWN_SECONDS = 10;

    // === Tunable Spawn Pacing & Power-up Constants ===
    const INITIAL_SPAWN_MIN_SECONDS = 1.8;
    const INITIAL_SPAWN_MAX_SECONDS = 2.2;
    const POWERUP_CHANCE = 0.22;
    const POWERUP_MIN_GAP_SECONDS = 6;

    // === Tunable Family Rush ("නෑගම් රශ්!") Constants ===
    const RUSH_DURATION_SECONDS = 10;
    const RUSH_FIRST_DELAY_SECONDS = 37;
    const RUSH_COOLDOWN_MIN_SECONDS = 45;
    const RUSH_COOLDOWN_MAX_SECONDS = 55;
    const RUSH_SPAWN_FACTOR = 0.72;
    const RUSH_SPEED_BONUS = 48;

    const GOOD_POINTS = 1000;
    const BAD_HIT_PENALTY = 1000;
    const UNLOCK_CHARACTER_SCORE = 100000;
    const UNLOCK_EXTRA_HEART_SCORE = 200000;
    const BASE_MAX_HEARTS = 3;
    const BONUS_MAX_HEARTS = 4;

    // === Tunable Grand Ending Trigger Delay ===
    const ENDING_DELAY_AFTER_HEART_SECONDS = 10;

    // === Tunable Credits Scroll & Rainbow Finale Constants ===
    const CREDITS_SCROLL_SPEED_PX = 46;
    const CREDITS_FINALE_FADE_IN_MS = 1000;
    const CREDITS_FINALE_HOLD_MS = 2800;
    const CREDITS_FINALE_FADE_OUT_MS = 2200;

    const HIGH_SCORES_KEY = 'nandaQuestionsHighScoresV3';
    const PROGRESS_KEY = 'nandaQuestionsProgressV1';
    const SAVED_RUN_KEY = 'nandaQuestionsSavedRunV1';
    const SETTINGS_KEY = 'nandaQuestionsSettingsV1';
    const VALID_TRACKS = ['tea', 'forest', 'night', 'off'];
    const VALID_THEMES = ['home', 'city', 'night', 'forest', 'beach'];
    const AUTO_SAVE_INTERVAL_SECONDS = 8.0;
    const RESUME_GRACE_SECONDS = 1.2;
    const MAX_PARTICLES_PLAY = 45;
    const MAX_PARTICLES_ENDING = 80;
    const MAX_POPUPS = 10;

    const LOGICAL_WIDTH = 960;
    const LOGICAL_HEIGHT = 540;
    const LANE_HEIGHT = 96;
    const LANES = [272, 368, 464];
    const PLAYER_X = 165;
    const SPEAKER_X = 895;
    const ALL_MODE_LANE_BY_SOURCE = {
        auntie: 0,
        couple: 1,
        friend: 2
    };

    function createEmptyScores() {
        return { auntie: 0, couple: 0, friend: 0, all: 0 };
    }

    function createDefaultProgress() {
        return {
            totalScore: 0,
            unlockedCapeHero: false,
            unlockedExtraHeart: false,
            selectedAvatar: 'default',
            endingSeen: false
        };
    }

    function createDefaultSettings() {
        return {
            musicVolume: 0.7,
            sfxVolume: 0.85,
            musicTrack: 'tea',
            bgTheme: 'home',
            language: 'si',
            hapticsEnabled: true
        };
    }

    function loadSettings() {
        const s = createDefaultSettings();
        const parsed = safeGetJSON(SETTINGS_KEY);
        if (parsed && typeof parsed === 'object') {
            const mv = Number(parsed.musicVolume);
            const sv = Number(parsed.sfxVolume);
            if (Number.isFinite(mv)) s.musicVolume = Math.max(0, Math.min(1, mv));
            if (Number.isFinite(sv)) s.sfxVolume = Math.max(0, Math.min(1, sv));
            if (VALID_TRACKS.indexOf(parsed.musicTrack) !== -1) s.musicTrack = parsed.musicTrack;
            if (VALID_THEMES.indexOf(parsed.bgTheme) !== -1) s.bgTheme = parsed.bgTheme;
            if (parsed.language === 'si' || parsed.language === 'en') s.language = parsed.language;
            if (typeof parsed.hapticsEnabled === 'boolean') s.hapticsEnabled = parsed.hapticsEnabled;
        }
        return s;
    }

    function safeGetJSON(key) {
        try {
            const raw = global.localStorage.getItem(key);
            return raw ? JSON.parse(raw) : null;
        } catch (err) {
            return null;
        }
    }

    function safeSetJSON(key, value) {
        try {
            global.localStorage.setItem(key, JSON.stringify(value));
        } catch (err) {
            // Safe fallback on restricted file:// environments
        }
    }

    function safeRemove(key) {
        try {
            global.localStorage.removeItem(key);
        } catch (err) {
            // Safe fallback
        }
    }

    function loadHighScores() {
        const scores = createEmptyScores();
        const parsed = safeGetJSON(HIGH_SCORES_KEY);
        if (parsed && typeof parsed === 'object') {
            const keys = global.NandaData.MODE_ORDER;
            for (let i = 0; i < keys.length; i++) {
                const k = keys[i];
                const n = parseInt(parsed[k], 10);
                scores[k] = Number.isFinite(n) && n > 0 ? n : 0;
            }
        }
        return scores;
    }

    function normalizeAvatar(avatarId, unlockedCapeHero) {
        if (avatarId === 'girl') return 'girl';
        if (avatarId === 'capeHero' && unlockedCapeHero) return 'capeHero';
        return 'default';
    }

    function loadProgress() {
        const p = createDefaultProgress();
        const parsed = safeGetJSON(PROGRESS_KEY);
        if (parsed && typeof parsed === 'object') {
            const ts = parseInt(parsed.totalScore, 10);
            p.totalScore = Number.isFinite(ts) && ts > 0 ? ts : 0;
            p.unlockedCapeHero = Boolean(parsed.unlockedCapeHero);
            p.unlockedExtraHeart = Boolean(parsed.unlockedExtraHeart);
            p.selectedAvatar = normalizeAvatar(parsed.selectedAvatar, p.unlockedCapeHero);
            p.endingSeen = Boolean(parsed.endingSeen);
        }
        return p;
    }

    function loadSavedRun() {
        const parsed = safeGetJSON(SAVED_RUN_KEY);
        if (!parsed || typeof parsed !== 'object') return null;
        if (!global.NandaData.MODES[parsed.mode]) return null;
        const hearts = parseInt(parsed.hearts, 10);
        if (!Number.isFinite(hearts) || hearts <= 0) return null;
        return parsed;
    }

    function pickRandom(list) {
        return list[Math.floor(Math.random() * list.length)];
    }

    function formatNumber(n) {
        return Math.max(0, Math.floor(n)).toLocaleString('en-US');
    }

    class NandaDodgeGame {
        constructor() {
            this.canvas = document.getElementById('game-canvas');
            this.ctx = this.canvas.getContext('2d');
            this.settings = loadSettings();
            this.audio = new global.NandaAudio(this.settings);

            // HUD elements
            this.scoreEl = document.getElementById('hud-score');
            this.highScoreEl = document.getElementById('hud-high-score');
            this.comboEl = document.getElementById('hud-combo');
            this.modeSubtitleEl = document.getElementById('hud-mode-subtitle');
            this.stageEl = document.getElementById('hud-stage');
            this.heartsEl = document.getElementById('hud-hearts');
            this.dodgeBarEl = document.getElementById('dodge-bar-fill');
            this.dodgeLabelEl = document.getElementById('dodge-bar-label');
            this.dodgeMeterEl = document.querySelector('.dodge-meter');
            this.muteBtn = document.getElementById('btn-mute');
            this.pauseBtn = document.getElementById('btn-pause');
            this.settingsBtn = document.getElementById('btn-settings');
            this.modalSettingsBtns = Array.prototype.slice.call(document.querySelectorAll('.btn-open-settings'));

            // Settings modal elements
            this.settingsOverlay = document.getElementById('overlay-settings');
            this.settingsCloseBtn = document.getElementById('btn-settings-close');
            this.settingsDoneBtn = document.getElementById('btn-settings-done');
            this.musicSlider = document.getElementById('slider-music');
            this.sfxSlider = document.getElementById('slider-sfx');
            this.musicValEl = document.getElementById('val-music-vol');
            this.sfxValEl = document.getElementById('val-sfx-vol');
            this.musicMuteBtn = document.getElementById('btn-music-mute');
            this.sfxMuteBtn = document.getElementById('btn-sfx-mute');
            this.trackButtons = Array.prototype.slice.call(document.querySelectorAll('.track-btn'));
            this.themeButtons = Array.prototype.slice.call(document.querySelectorAll('.theme-btn'));
            this.langButtons = Array.prototype.slice.call(document.querySelectorAll('.lang-btn'));
            this.hapticsToggleBtn = document.getElementById('btn-haptics-toggle');
            this.stageFrameEl = document.querySelector('.stage-frame');
            this.rushBannerEl = document.getElementById('rush-banner');

            // Share Score Card modal elements
            this.openShareBtn = document.getElementById('btn-open-share');
            this.shareOverlay = document.getElementById('overlay-share');
            this.shareCloseBtn = document.getElementById('btn-share-close');
            this.sharePreviewImg = document.getElementById('share-card-preview');
            this.shareNowBtn = document.getElementById('btn-share-now');
            this.shareDownloadBtn = document.getElementById('btn-share-download');
            this.shareCopyBtn = document.getElementById('btn-share-copy');
            this.shareOpen = false;
            this.lastShareCanvas = null;

            this.settingsOpen = false;
            this.stateBeforeSettings = 'menu';

            // Credits overlay elements
            this.openCreditsBtn = document.getElementById('btn-open-credits');
            this.replayEndingBtn = document.getElementById('btn-replay-ending');
            this.endingOverlay = document.getElementById('overlay-ending');
            this.endingTitleEl = document.getElementById('ending-title');
            this.endingSubtitleEl = document.getElementById('ending-subtitle');
            this.endingHeroBadgeEl = document.getElementById('ending-hero-badge');
            this.endingContinueBtn = document.getElementById('btn-ending-continue');
            this.endingCreditsBtn = document.getElementById('btn-ending-credits');
            this.endingResetBtn = document.getElementById('btn-ending-reset');
            this.creditsOverlay = document.getElementById('overlay-credits');
            this.creditsViewport = document.getElementById('credits-viewport');
            this.creditsRoll = document.getElementById('credits-roll');
            this.creditsSectionsEl = document.getElementById('credits-sections');
            this.creditsClosingCardEl = document.getElementById('credits-closing-card');
            this.creditsTitleEl = document.getElementById('credits-game-title');
            this.creditsTaglineEl = document.getElementById('credits-tagline');
            this.creditsFinaleEl = document.getElementById('credits-finale');
            this.creditsFinaleWordsEl = document.getElementById('credits-finale-words');
            this.creditsEndReplayEl = document.getElementById('credits-end-replay');
            this.creditsFinaleReplayBtn = document.getElementById('btn-credits-finale-replay');
            this.creditsPauseBtn = document.getElementById('btn-credits-pause');
            this.creditsReplayBtn = document.getElementById('btn-credits-replay');
            this.creditsMusicBtn = document.getElementById('btn-credits-music');
            this.creditsCloseBtn = document.getElementById('btn-credits-close');
            this.creditsOpen = false;
            this.creditsPaused = false;
            this.creditsPhase = 'idle'; // 'idle' | 'scrolling' | 'finale' | 'done'
            this.creditsY = 0;
            this.creditsEndY = 0;
            this.creditsTimers = [];

            // Top progress bar elements
            this.totalScoreEl = document.getElementById('progress-total-score');
            this.progressFillEl = document.getElementById('progress-bar-fill');
            this.milestoneHeroEl = document.getElementById('milestone-hero');
            this.milestoneHeartEl = document.getElementById('milestone-heart');
            this.toastEl = document.getElementById('unlock-toast');

            // Overlays
            this.menuOverlay = document.getElementById('overlay-menu');
            this.pauseOverlay = document.getElementById('overlay-pause');
            this.gameOverOverlay = document.getElementById('overlay-gameover');
            this.resetModalOverlay = document.getElementById('overlay-reset-confirm');

            this.finalScoreEl = document.getElementById('final-score');
            this.finalBestEl = document.getElementById('final-best');
            this.finalQuipEl = document.getElementById('final-quip');
            this.finalDodgedEl = document.getElementById('final-dodged');
            this.finalCollectedEl = document.getElementById('final-collected');
            this.newRecordEl = document.getElementById('new-record-badge');

            this.modeButtons = Array.prototype.slice.call(document.querySelectorAll('.mode-btn'));
            this.charCards = Array.prototype.slice.call(document.querySelectorAll('.char-card[data-avatar]'));
            this.heartUpgradeCard = document.getElementById('card-extra-heart');
            this.cardHeroProgressEl = document.getElementById('card-hero-progress');
            this.cardHeroProgressTextEl = document.getElementById('card-hero-progress-text');
            this.cardHeartProgressEl = document.getElementById('card-heart-progress');
            this.cardHeartProgressTextEl = document.getElementById('card-heart-progress-text');
            this.cardHeartLockEl = document.getElementById('card-heart-lock');
            this.cardHeartTitleEl = document.getElementById('card-heart-title');
            this.cardHeartStatusEl = document.getElementById('card-heart-status');
            this.previewCanvases = Array.prototype.slice.call(document.querySelectorAll('.char-preview-canvas'));
            // Cache enclosing overlay elements once so we never call .closest() inside the 60fps loop
            this.previewItems = this.previewCanvases.map(function (c) {
                return {
                    canvas: c,
                    overlay: c.closest('.overlay'),
                    avatarId: c.getAttribute('data-preview-avatar')
                };
            });
            this.fullscreenBtn = document.getElementById('btn-fullscreen');
            this.hudCache = {
                score: null,
                best: null,
                combo: null,
                hearts: '',
                dodgeClass: '',
                dodgeWidth: '',
                dodgeLabel: '',
                duckCooling: null,
                duckText: '',
                readyFlash: null
            };
            this.progressDirty = false;

            this.startBtn = document.getElementById('btn-start');
            this.continueBtn = document.getElementById('btn-continue');
            this.continueMetaEl = document.getElementById('continue-meta');
            this.restartBtn = document.getElementById('btn-restart');
            this.changeModeBtn = document.getElementById('btn-change-mode');
            this.resumeBtn = document.getElementById('btn-resume');
            this.saveExitBtn = document.getElementById('btn-save-exit');
            this.newRunBtn = document.getElementById('btn-new-run');
            this.resetOpenBtns = Array.prototype.slice.call(document.querySelectorAll('.btn-reset-open'));
            this.resetConfirmBtn = document.getElementById('btn-reset-confirm');
            this.resetCancelBtn = document.getElementById('btn-reset-cancel');

            this.upBtn = document.getElementById('btn-up');
            this.downBtn = document.getElementById('btn-down');
            this.duckBtn = document.getElementById('btn-duck');

            // Persistent state
            this.highScores = loadHighScores();
            this.progress = loadProgress();
            this.savedRun = loadSavedRun();
            this.selectedMode = 'auntie';
            this.badBag = null;
            this.goodBag = null;
            this.initShuffleBags();

            // Runtime state
            this.state = 'menu';
            this.score = 0;
            this.streak = 0;
            this.dodgedCount = 0;
            this.collectedCount = 0;
            this.elapsed = 0;
            this.scrollOffset = 0;
            this.shakeTimer = 0;
            this.shakeStrength = 0;
            this.gameOverInputGuard = 0;
            this.readyFlashTimer = 0;
            this.autoSaveTimer = 0;
            this.toastTimer = 0;
            this.previousOverlayBeforeReset = 'menu';

            // Power-up, Rush & Streak state
            this.runSpawnCount = 0;
            this.lastPowerupTime = -99;
            this.rushActive = false;
            this.rushTimer = 0;
            this.nextRushAt = RUSH_FIRST_DELAY_SECONDS;
            this.streakGlowTimer = 0;

            // Grand Ending state
            this.endingDelayTimer = 0;
            this.endingGiftSequence = false;
            this.giftRespawnTimer = 0;
            this.endingTime = 0;
            this.endingConfettiTimer = 0;
            this.endingReturnToSettings = false;

            // Player state
            const startMaxHearts = this.getMaxHearts();
            this.player = {
                x: PLAYER_X,
                lane: 1,
                y: LANES[1],
                targetY: LANES[1],
                health: startMaxHearts,
                maxHealth: startMaxHearts,
                avatar: this.progress.selectedAvatar,
                isDucking: false,
                duckTimer: 0,
                duckDuration: DUCK_DURATION_SECONDS,
                duckCooldown: 0,
                duckCooldownDuration: DUCK_COOLDOWN_SECONDS,
                invulnerableTimer: 0,
                invulnerableDuration: RESUME_GRACE_SECONDS,
                hitTimer: 0,
                happyTimer: 0,
                inDanger: false,
                hasShield: false,
                tilt: 0,
                squashX: 1,
                squashY: 1
            };

            // Entities
            this.questions = [];
            this.popups = [];
            this.particles = [];
            this.speakerThrowTimers = [0, 0, 0];
            this.speakerThrowKinds = [null, null, null];
            this.spawnTimer = 0;
            this.nextSpawnDelay = 2.4;
            this.questionCounter = 0;

            // Loop timing
            this.lastTime = null;
            this.animTime = 0;

            // Touch swipe tracking
            this.touchStartY = null;
            this.touchStartX = null;

            this.setupCanvas();
            this.bindEvents();
            this.applyLanguage(this.settings.language);
            this.updateMuteUI();
            this.updateHUD();
            this.installGateActive = false;
            this.installTimer = null;
            this.isInstallingApp = false;
            this.initInstallGate();

            const self = this;
            global.requestAnimationFrame(function (now) {
                self.loop(now);
            });
        }

        getMaxHearts() {
            return this.progress.unlockedExtraHeart ? BONUS_MAX_HEARTS : BASE_MAX_HEARTS;
        }

        getModeConfig() {
            return global.NandaData.MODES[this.selectedMode] || global.NandaData.MODES.auntie;
        }

        initShuffleBags() {
            const badPool = global.NandaData.getPoolForMode(this.selectedMode, 'bad');
            const goodPool = global.NandaData.getPoolForMode(this.selectedMode, 'good');
            this.badBag = new global.NandaData.ShuffleBag(badPool);
            this.goodBag = new global.NandaData.ShuffleBag(goodPool);
        }

        selectMode(modeId) {
            if (!global.NandaData.MODES[modeId]) return;
            this.selectedMode = modeId;
            this.initShuffleBags();
            this.updateModeUI();
            this.updateHUD();
        }

        selectAvatar(avatarId, clickedCard) {
            if (avatarId === 'capeHero' && !this.progress.unlockedCapeHero) {
                this.triggerCardShake(clickedCard);
                this.showToast(this.getLangPack().toastHeroLocked);
                return;
            }
            const safeAvatar = normalizeAvatar(avatarId, this.progress.unlockedCapeHero);
            this.progress.selectedAvatar = safeAvatar;
            this.player.avatar = safeAvatar;
            safeSetJSON(PROGRESS_KEY, this.progress);
            this.updateAvatarUI();
            this.renderVisiblePreviews(this.animTime);
        }

        triggerCardShake(el) {
            if (!el) return;
            el.classList.remove('shake');
            void el.offsetWidth;
            el.classList.add('shake');
        }

        updateAvatarUI() {
            const unlockedHero = this.progress.unlockedCapeHero || this.progress.totalScore >= UNLOCK_CHARACTER_SCORE;
            const unlockedHeart = this.progress.unlockedExtraHeart || this.progress.totalScore >= UNLOCK_EXTRA_HEART_SCORE;
            const L = this.getLangPack();

            const nameMap = {
                default: L.avatarBoyShort,
                girl: L.avatarGirlShort,
                capeHero: L.avatarHeroShort
            };

            for (let i = 0; i < this.charCards.length; i++) {
                const card = this.charCards[i];
                const id = card.getAttribute('data-avatar');
                const isLocked = id === 'capeHero' && !unlockedHero;
                const isActive = id === this.progress.selectedAvatar && !isLocked;
                card.classList.toggle('locked', isLocked);
                card.classList.toggle('active', isActive);
                card.setAttribute('aria-pressed', isActive ? 'true' : 'false');

                const nameEl = card.querySelector('.char-card-name');
                if (nameEl) nameEl.textContent = nameMap[id] || id;
                const statusEl = card.querySelector('.char-card-status');
                if (statusEl) {
                    statusEl.textContent = isLocked ? L.cardLockedHero : (isActive ? L.cardSelected : L.cardSelect);
                }
                const lockBadge = card.querySelector('[data-hero-lock]');
                if (lockBadge) lockBadge.classList.toggle('hidden', !isLocked);
            }

            // Update mini progress bars inside Settings showcase cards
            const ts = Math.max(0, this.progress.totalScore);
            const heroPct = Math.min(100, (ts / UNLOCK_CHARACTER_SCORE) * 100);
            const heartPct = Math.min(100, (ts / UNLOCK_EXTRA_HEART_SCORE) * 100);
            if (this.cardHeroProgressEl) this.cardHeroProgressEl.style.width = heroPct.toFixed(1) + '%';
            if (this.cardHeroProgressTextEl) {
                this.cardHeroProgressTextEl.textContent = formatNumber(Math.min(ts, UNLOCK_CHARACTER_SCORE)) + ' / 100,000';
            }
            if (this.cardHeartProgressEl) this.cardHeartProgressEl.style.width = heartPct.toFixed(1) + '%';
            if (this.cardHeartProgressTextEl) {
                this.cardHeartProgressTextEl.textContent = formatNumber(Math.min(ts, UNLOCK_EXTRA_HEART_SCORE)) + ' / 200,000';
            }
            if (this.heartUpgradeCard) {
                this.heartUpgradeCard.classList.toggle('locked', !unlockedHeart);
                this.heartUpgradeCard.classList.toggle('unlocked', unlockedHeart);
            }
            if (this.cardHeartLockEl) this.cardHeartLockEl.classList.toggle('hidden', unlockedHeart);
            if (this.cardHeartTitleEl) this.cardHeartTitleEl.textContent = L.cardHeartTitle;
            if (this.cardHeartStatusEl) {
                this.cardHeartStatusEl.textContent = unlockedHeart ? L.cardHeartActive : L.cardLockedHeart;
            }
        }

        renderVisiblePreviews(time) {
            if (!global.NandaRenderer || !global.NandaRenderer.renderCharacterPreview) return;
            // Skip preview canvas rendering completely during active gameplay unless a modal is open
            if (this.state === 'playing' && !this.settingsOpen && !this.shareOpen) return;
            if (this.state === 'ending' && !this.settingsOpen) return;
            const unlockedHero = this.progress.unlockedCapeHero || this.progress.totalScore >= UNLOCK_CHARACTER_SCORE;
            for (let i = 0; i < this.previewItems.length; i++) {
                const item = this.previewItems[i];
                if (item.overlay && item.overlay.classList.contains('hidden')) continue;
                const isLocked = item.avatarId === 'capeHero' && !unlockedHero;
                global.NandaRenderer.renderCharacterPreview(item.canvas, item.avatarId, time, isLocked);
            }
        }

        updateModeUI() {
            const cfg = this.getModeConfig();
            const L = this.getLangPack();
            this.stageEl.textContent = L.modeBadges[this.selectedMode] || cfg.badge;
            this.stageEl.style.background = cfg.accent;
            if (this.modeSubtitleEl) {
                this.modeSubtitleEl.textContent = L.appSubtitle + ' · ' + (L.modeShort[this.selectedMode] || cfg.shortLabel);
            }
            for (let i = 0; i < this.modeButtons.length; i++) {
                const btn = this.modeButtons[i];
                const isSelected = btn.getAttribute('data-mode') === this.selectedMode;
                btn.classList.toggle('active', isSelected);
                btn.setAttribute('aria-pressed', isSelected ? 'true' : 'false');
            }
        }

        updateProgressUI() {
            const ts = Math.max(0, this.progress.totalScore);
            const pct = Math.min(100, (ts / UNLOCK_EXTRA_HEART_SCORE) * 100);
            const L = this.getLangPack();
            if (this.totalScoreEl) {
                this.totalScoreEl.textContent = formatNumber(ts);
            }
            if (this.progressFillEl) {
                this.progressFillEl.style.width = pct.toFixed(2) + '%';
            }
            if (this.milestoneHeroEl) {
                const icon = this.progress.unlockedCapeHero ? '✅' : '🔒';
                this.milestoneHeroEl.textContent = icon + ' ' + L.milestoneHero;
                this.milestoneHeroEl.classList.toggle('unlocked', this.progress.unlockedCapeHero);
            }
            if (this.milestoneHeartEl) {
                const icon = this.progress.unlockedExtraHeart ? '✅' : '🔒';
                this.milestoneHeartEl.textContent = icon + ' ' + L.milestoneHeart;
                this.milestoneHeartEl.classList.toggle('unlocked', this.progress.unlockedExtraHeart);
            }
        }

        updateContinueUI() {
            this.savedRun = loadSavedRun();
            if (!this.continueBtn) return;
            const L = this.getLangPack();
            if (this.savedRun) {
                this.continueBtn.classList.remove('hidden');
                if (this.continueMetaEl) {
                    const label = L.modeShort[this.savedRun.mode] || this.savedRun.mode;
                    this.continueMetaEl.textContent = label + ' · ' + formatNumber(this.savedRun.score || 0);
                }
            } else {
                this.continueBtn.classList.add('hidden');
            }
        }

        showToast(message) {
            if (!this.toastEl) return;
            this.toastEl.textContent = message;
            this.toastEl.classList.remove('hidden');
            this.toastTimer = 3.6;
        }

        checkUnlocks() {
            let changed = false;
            const L = this.getLangPack();
            if (!this.progress.unlockedCapeHero && this.progress.totalScore >= UNLOCK_CHARACTER_SCORE) {
                this.progress.unlockedCapeHero = true;
                changed = true;
                this.showToast(L.toastHeroUnlock);
                this.audio.playUnlock();
                this.vibrate([40, 40, 60]);
            }
            if (!this.progress.unlockedExtraHeart && this.progress.totalScore >= UNLOCK_EXTRA_HEART_SCORE) {
                this.progress.unlockedExtraHeart = true;
                changed = true;
                this.player.maxHealth = BONUS_MAX_HEARTS;
                this.player.health = Math.min(BONUS_MAX_HEARTS, this.player.health + 1);
                this.showToast(L.toastHeartUnlock);
                this.audio.playUnlock();
                this.vibrate([40, 40, 60]);
            }
            if (changed) {
                safeSetJSON(PROGRESS_KEY, this.progress);
                this.updateAvatarUI();
                this.updateProgressUI();
            }
        }

        initInstallGate() {
            const gateEl = document.getElementById('overlay-install-gate');
            if (!gateEl) return;

            const isStandalone = Boolean(
                (global.matchMedia && (
                    global.matchMedia('(display-mode: standalone)').matches ||
                    global.matchMedia('(display-mode: fullscreen)').matches
                )) || global.navigator.standalone === true
            );
            const isMobileUA = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
            const isSmallCoarse = Boolean(
                global.matchMedia &&
                global.matchMedia('(pointer: coarse)').matches &&
                Math.min(global.screen.width, global.screen.height) <= 820
            );
            const isMobile = isMobileUA || isSmallCoarse;
            const isLocalDev = location.hostname === 'localhost' || location.hostname === '127.0.0.1' || location.protocol === 'file:';

            if (ALLOW_MOBILE_BROWSER_PLAY || !isMobile || isStandalone || isLocalDev) {
                this.installGateActive = false;
                gateEl.classList.add('hidden');
                return;
            }

            // Show mobile-only install gate & block browser gameplay
            this.installGateActive = true;
            gateEl.classList.remove('hidden');

            const installBtn = document.getElementById('btn-install-app');
            const skipBtn = document.getElementById('btn-install-skip');
            const statusBox = document.getElementById('install-status-box');
            const statusText = document.getElementById('install-status-text');
            const spinner = document.getElementById('install-spinner');
            const self = this;

            // Keep #btn-install-skip strictly hidden when ALLOW_MOBILE_BROWSER_PLAY === false
            if (skipBtn) {
                skipBtn.classList.toggle('hidden', !ALLOW_MOBILE_BROWSER_PLAY);
            }

            const readStartedAt = function () {
                try {
                    const n = parseInt(global.localStorage.getItem(INSTALL_STARTED_KEY) || '0', 10);
                    return Number.isFinite(n) ? n : 0;
                } catch (err) {
                    return 0;
                }
            };
            const isCooldownActive = function () {
                const started = readStartedAt();
                return started > 0 && (Date.now() - started) < INSTALL_COOLDOWN_MS;
            };
            const saveRaw = function (k, v) {
                try { global.localStorage.setItem(k, v); } catch (err) {}
            };
            const removeRaw = function (k) {
                try { global.localStorage.removeItem(k); } catch (err) {}
            };

            const clearCountdown = function () {
                if (self.installTimer !== null) {
                    global.clearInterval(self.installTimer);
                    self.installTimer = null;
                }
            };

            const showInstallingState = function (initialLeftSecs) {
                if (installBtn) {
                    installBtn.disabled = true;
                    installBtn.classList.add('installing', 'hidden');
                }
                if (statusBox) statusBox.classList.remove('hidden');
                if (spinner) spinner.classList.remove('hidden');

                let secsLeft = Math.max(0, Math.min(INSTALL_COUNTDOWN_SECONDS, Math.ceil(initialLeftSecs)));
                const renderMsg = function () {
                    if (!statusText) return;
                    if (secsLeft > 0) {
                        statusText.innerHTML = '⏳ <strong>DodgeBro!</strong> Install වෙමින් පවතී... (' + secsLeft + 's)<br>Home Screen එකට add වෙන්න තත්පර ~20ක් යයි. එතකම් ඉවසලා ඉන්න — කිසිම දේකට බය වෙන්න එපා!';
                    } else {
                        if (spinner) spinner.classList.add('hidden');
                        statusText.innerHTML = 'Home Screen එක check කරලා <strong>DodgeBro!</strong> icon එකෙන් open කරන්න.';
                    }
                };
                clearCountdown();
                renderMsg();
                if (secsLeft > 0) {
                    self.installTimer = global.setInterval(function () {
                        secsLeft--;
                        renderMsg();
                        if (secsLeft <= 0) {
                            clearCountdown();
                        }
                    }, 1000);
                }
            };

            const showInstalledState = function () {
                clearCountdown();
                self.isInstallingApp = false;
                earlyDeferredInstallPrompt = null;
                if (installBtn) {
                    installBtn.disabled = true;
                    installBtn.classList.add('installing', 'hidden');
                }
                if (statusBox) statusBox.classList.remove('hidden');
                if (spinner) spinner.classList.add('hidden');
                if (statusText) {
                    statusText.innerHTML = '✅ <strong>DodgeBro!</strong> Install වුණා! දැන් Home Screen එකට ගිහින් <strong>DodgeBro!</strong> icon එකෙන් open කරන්න.';
                }
            };

            const revealInstallButton = function () {
                if (!installBtn || self.isInstallingApp || isCooldownActive()) return;
                // Fresh beforeinstallprompt means user uninstalled & revisited — clear old installed flag
                removeRaw(INSTALL_DONE_KEY);
                installBtn.disabled = false;
                installBtn.classList.remove('installing', 'hidden');
            };

            // Check existing active 30s cooldown (even after browser tab refresh!)
            if (isCooldownActive()) {
                const elapsedMs = Date.now() - readStartedAt();
                const remainingSecs = Math.max(0, INSTALL_COUNTDOWN_SECONDS - elapsedMs / 1000);
                showInstallingState(remainingSecs);
            } else {
                let alreadyDone = false;
                try { alreadyDone = global.localStorage.getItem(INSTALL_DONE_KEY) === '1'; } catch (err) {}
                if (earlyDeferredInstallPrompt) {
                    revealInstallButton();
                } else if (alreadyDone) {
                    showInstalledState();
                }
            }

            earlyInstallPromptListener = function () {
                // Only block if 30s cooldown is still active; ignore stale installed flag on fresh prompt
                if (!isCooldownActive() && !self.isInstallingApp) {
                    revealInstallButton();
                }
            };

            earlyAppInstalledListener = function () {
                saveRaw(INSTALL_DONE_KEY, '1');
                showInstalledState();
            };

            if (installBtn) {
                installBtn.addEventListener('click', function () {
                    if (self.isInstallingApp || !earlyDeferredInstallPrompt || isCooldownActive()) {
                        return;
                    }
                    self.isInstallingApp = true;
                    installBtn.disabled = true;
                    installBtn.classList.add('installing');

                    const promptRef = earlyDeferredInstallPrompt;
                    earlyDeferredInstallPrompt = null;

                    let promptPromise;
                    try {
                        promptPromise = promptRef.prompt();
                    } catch (err) {
                        self.isInstallingApp = false;
                        installBtn.classList.add('hidden');
                        return;
                    }

                    Promise.resolve(promptPromise).then(function () {
                        return promptRef.userChoice;
                    }).then(function (choice) {
                        if (choice && choice.outcome === 'accepted') {
                            saveRaw(INSTALL_STARTED_KEY, String(Date.now()));
                            showInstallingState(INSTALL_COUNTDOWN_SECONDS);
                        } else {
                            // Dismissed: reset guard and hide button until browser fires a fresh event
                            self.isInstallingApp = false;
                            installBtn.disabled = false;
                            installBtn.classList.remove('installing');
                            installBtn.classList.add('hidden');
                        }
                    }).catch(function () {
                        self.isInstallingApp = false;
                        installBtn.disabled = false;
                        installBtn.classList.remove('installing');
                        installBtn.classList.add('hidden');
                    });
                });
            }
        }

        initFullscreenButton() {
            if (!this.fullscreenBtn) return;
            const doc = document;
            const fsEnabled = Boolean(doc.fullscreenEnabled || doc.webkitFullscreenEnabled);
            const rootEl = doc.documentElement;
            const canRequest = typeof (rootEl.requestFullscreen || rootEl.webkitRequestFullscreen) === 'function';
            if (!fsEnabled || !canRequest) {
                this.fullscreenBtn.classList.add('hidden');
                return;
            }
            this.fullscreenBtn.classList.remove('hidden');
            const self = this;
            const syncIcon = function () {
                const isFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
                self.fullscreenBtn.textContent = isFs ? '🗗' : '⛶';
                self.fullscreenBtn.setAttribute('aria-label', isFs ? 'Exit Fullscreen' : 'Fullscreen');
            };
            this.fullscreenBtn.addEventListener('click', function () {
                try {
                    const isFs = Boolean(doc.fullscreenElement || doc.webkitFullscreenElement);
                    if (isFs) {
                        const exitFn = doc.exitFullscreen || doc.webkitExitFullscreen;
                        if (exitFn) exitFn.call(doc);
                    } else {
                        const reqFn = rootEl.requestFullscreen || rootEl.webkitRequestFullscreen;
                        const p = reqFn.call(rootEl);
                        if (p && typeof p.catch === 'function') {
                            p.then(function () {
                                self.tryLockLandscape();
                            }).catch(function () {});
                        } else {
                            self.tryLockLandscape();
                        }
                    }
                } catch (err) {}
            });
            doc.addEventListener('fullscreenchange', syncIcon);
            doc.addEventListener('webkitfullscreenchange', syncIcon);
            syncIcon();
        }

        tryLockLandscape() {
            try {
                if (global.screen && global.screen.orientation && typeof global.screen.orientation.lock === 'function') {
                    const p = global.screen.orientation.lock('landscape');
                    if (p && typeof p.catch === 'function') p.catch(function () {});
                }
            } catch (err) {}
        }

        isPortraitMobileBlocked() {
            const isMobileUA = /Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent || '');
            const isSmallCoarse = Boolean(
                global.matchMedia &&
                global.matchMedia('(pointer: coarse)').matches &&
                Math.min(global.screen.width, global.screen.height) <= 820
            );
            return (isMobileUA || isSmallCoarse) && (global.innerHeight > global.innerWidth);
        }

        checkOrientationPause() {
            if (this.isPortraitMobileBlocked() && this.state === 'playing') {
                this.state = 'paused';
                this.saveActiveRun();
                if (this.pauseOverlay) this.pauseOverlay.classList.remove('hidden');
            }
        }

        flushProgressIfDirty() {
            if (this.progressDirty) {
                this.progressDirty = false;
                safeSetJSON(PROGRESS_KEY, this.progress);
            }
        }

        saveActiveRun() {
            this.flushProgressIfDirty();
            if (this.state !== 'playing' && this.state !== 'paused') return;
            if (this.player.health <= 0) return;
            const badState = this.badBag ? this.badBag.exportState() : { bagKeys: [], lastKey: null };
            const goodState = this.goodBag ? this.goodBag.exportState() : { bagKeys: [], lastKey: null };
            const snapshot = {
                mode: this.selectedMode,
                score: this.score,
                hearts: this.player.health,
                maxHearts: this.player.maxHealth,
                elapsedTime: this.elapsed,
                spawnTimer: this.spawnTimer,
                duckCooldownRemaining: this.player.duckCooldown,
                streak: this.streak,
                dodgedCount: this.dodgedCount,
                collectedCount: this.collectedCount,
                runSpawnCount: this.runSpawnCount,
                hasShield: Boolean(this.player.hasShield),
                playerLane: this.player.lane,
                badBag: badState.bagKeys,
                goodBag: goodState.bagKeys,
                lastBadId: badState.lastKey,
                lastGoodId: goodState.lastKey,
                selectedAvatar: this.progress.selectedAvatar
            };
            safeSetJSON(SAVED_RUN_KEY, snapshot);
            this.savedRun = snapshot;
        }

        clearSavedRun() {
            safeRemove(SAVED_RUN_KEY);
            this.savedRun = null;
            this.updateContinueUI();
        }

        setupCanvas() {
            const dpr = Math.min(global.devicePixelRatio || 1, 2);
            this.canvas.width = LOGICAL_WIDTH * dpr;
            this.canvas.height = LOGICAL_HEIGHT * dpr;
            this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        bindEvents() {
            const self = this;

            global.addEventListener('resize', function () {
                self.setupCanvas();
                self.checkOrientationPause();
                self.updateHUD();
                if (self.creditsOpen && self.creditsPhase === 'scrolling' && !self.creditsPaused) {
                    self.measureCreditsBounds();
                }
            });
            global.addEventListener('orientationchange', function () {
                global.setTimeout(function () {
                    self.setupCanvas();
                    self.checkOrientationPause();
                    self.updateHUD();
                }, 120);
            });

            // Auto-save & pause background music when tab/app is hidden or closed
            document.addEventListener('visibilitychange', function () {
                self.audio.setTabHidden(document.hidden);
                if (document.hidden && (self.state === 'playing' || self.state === 'paused')) {
                    self.saveActiveRun();
                }
            });
            global.addEventListener('beforeunload', function () {
                if (self.state === 'playing' || self.state === 'paused') {
                    self.saveActiveRun();
                }
            });

            global.addEventListener('keydown', function (e) {
                if (self.installGateActive) return;
                const code = e.code;
                if (code === 'ArrowUp' || code === 'ArrowDown' || code === 'Space') {
                    e.preventDefault();
                }

                if (e.repeat) return;

                if (self.shareOpen) {
                    if (code === 'Escape') self.closeShareModal();
                    return;
                }

                if (self.creditsOpen) {
                    if (code === 'Escape') self.closeCredits();
                    return;
                }

                if (self.settingsOpen) {
                    if (code === 'Escape') self.closeSettings();
                    return;
                }

                if (self.state === 'resetConfirm') {
                    if (code === 'Escape') self.closeResetModal();
                    return;
                }

                if (self.state === 'menu') {
                    if (code === 'Enter') self.startGame();
                    return;
                }

                if (self.state === 'gameover') {
                    if ((code === 'Space' || code === 'Enter') && self.gameOverInputGuard <= 0) {
                        self.startGame();
                    }
                    return;
                }

                if (code === 'KeyP' || code === 'Escape') {
                    self.togglePause();
                    return;
                }

                if (self.state !== 'playing') return;

                if (code === 'ArrowUp' || code === 'KeyW') {
                    self.moveLane(-1);
                } else if (code === 'ArrowDown' || code === 'KeyS') {
                    self.moveLane(1);
                } else if (code === 'Space' || code === 'ArrowRight' || code === 'KeyD') {
                    self.triggerDuck();
                }
            });

            for (let i = 0; i < this.modeButtons.length; i++) {
                const btn = this.modeButtons[i];
                btn.addEventListener('click', function () {
                    self.audio.unlock();
                    self.audio.playLane();
                    self.selectMode(btn.getAttribute('data-mode'));
                });
            }

            for (let i = 0; i < this.charCards.length; i++) {
                const card = this.charCards[i];
                card.addEventListener('click', function () {
                    self.audio.unlock();
                    const id = card.getAttribute('data-avatar');
                    if (id !== 'capeHero' || self.progress.unlockedCapeHero) {
                        self.audio.playLane();
                    }
                    self.selectAvatar(id, card);
                });
            }
            if (this.heartUpgradeCard) {
                this.heartUpgradeCard.addEventListener('click', function () {
                    if (!self.progress.unlockedExtraHeart) {
                        self.triggerCardShake(self.heartUpgradeCard);
                        self.showToast(self.getLangPack().toastHeartLocked);
                    }
                });
            }

            this.startBtn.addEventListener('click', function () { self.startGame(); });
            if (this.continueBtn) {
                this.continueBtn.addEventListener('click', function () { self.resumeSavedRun(); });
            }
            this.restartBtn.addEventListener('click', function () { self.startGame(); });
            this.changeModeBtn.addEventListener('click', function () { self.openModeMenu(); });
            this.resumeBtn.addEventListener('click', function () { self.togglePause(); });
            if (this.saveExitBtn) {
                this.saveExitBtn.addEventListener('click', function () { self.saveAndExit(); });
            }
            if (this.newRunBtn) {
                this.newRunBtn.addEventListener('click', function () { self.startGame(); });
            }
            for (let i = 0; i < this.resetOpenBtns.length; i++) {
                this.resetOpenBtns[i].addEventListener('click', function () { self.openResetModal(); });
            }
            if (this.resetConfirmBtn) {
                this.resetConfirmBtn.addEventListener('click', function () { self.performFullReset(); });
            }
            if (this.resetCancelBtn) {
                this.resetCancelBtn.addEventListener('click', function () { self.closeResetModal(); });
            }
            this.pauseBtn.addEventListener('click', function () { self.togglePause(); });
            this.muteBtn.addEventListener('click', function () {
                self.audio.toggleMute();
                self.updateMuteUI();
            });

            // Optional Fullscreen API toggle (auto-hidden on iPhone Safari / unsupported browsers)
            this.initFullscreenButton();

            if (this.settingsBtn) {
                this.settingsBtn.addEventListener('click', function () {
                    self.audio.unlock();
                    self.openSettings();
                });
            }
            for (let i = 0; i < this.modalSettingsBtns.length; i++) {
                this.modalSettingsBtns[i].addEventListener('click', function () {
                    self.audio.unlock();
                    self.openSettings();
                });
            }
            if (this.settingsCloseBtn) {
                this.settingsCloseBtn.addEventListener('click', function () { self.closeSettings(); });
            }
            if (this.settingsDoneBtn) {
                this.settingsDoneBtn.addEventListener('click', function () { self.closeSettings(); });
            }
            if (this.musicSlider) {
                this.musicSlider.addEventListener('input', function () {
                    self.audio.unlock();
                    const vol = Math.max(0, Math.min(1, parseInt(self.musicSlider.value, 10) / 100));
                    self.settings.musicVolume = vol;
                    self.audio.setMusicVolume(vol);
                    self.saveSettings();
                    self.updateSettingsUI();
                });
            }
            if (this.sfxSlider) {
                this.sfxSlider.addEventListener('input', function () {
                    self.audio.unlock();
                    const vol = Math.max(0, Math.min(1, parseInt(self.sfxSlider.value, 10) / 100));
                    self.settings.sfxVolume = vol;
                    self.audio.setSfxVolume(vol);
                    self.saveSettings();
                    self.updateSettingsUI();
                });
            }
            if (this.musicMuteBtn) {
                this.musicMuteBtn.addEventListener('click', function () {
                    self.audio.unlock();
                    self.audio.toggleMusicMute();
                    self.updateSettingsUI();
                });
            }
            if (this.sfxMuteBtn) {
                this.sfxMuteBtn.addEventListener('click', function () {
                    self.audio.unlock();
                    self.audio.toggleSfxMute();
                    self.updateSettingsUI();
                });
            }
            for (let i = 0; i < this.trackButtons.length; i++) {
                this.trackButtons[i].addEventListener('click', function () {
                    self.audio.unlock();
                    const track = this.getAttribute('data-track');
                    if (VALID_TRACKS.indexOf(track) === -1) return;
                    self.settings.musicTrack = track;
                    self.audio.setMusicTrack(track);
                    self.saveSettings();
                    self.updateSettingsUI();
                });
            }
            for (let i = 0; i < this.themeButtons.length; i++) {
                this.themeButtons[i].addEventListener('click', function () {
                    self.audio.unlock();
                    self.audio.playLane();
                    const theme = this.getAttribute('data-theme');
                    if (VALID_THEMES.indexOf(theme) === -1) return;
                    self.settings.bgTheme = theme;
                    self.saveSettings();
                    self.updateSettingsUI();
                });
            }
            for (let i = 0; i < this.langButtons.length; i++) {
                this.langButtons[i].addEventListener('click', function () {
                    self.audio.unlock();
                    self.audio.playLane();
                    const lang = this.getAttribute('data-lang');
                    if (lang !== 'si' && lang !== 'en') return;
                    self.settings.language = lang;
                    self.saveSettings();
                    self.applyLanguage(lang);
                });
            }

            // Credits roll controls
            if (this.openCreditsBtn) {
                this.openCreditsBtn.addEventListener('click', function () {
                    self.openCredits();
                });
            }
            if (this.creditsPauseBtn) {
                this.creditsPauseBtn.addEventListener('click', function () {
                    self.toggleCreditsPause();
                });
            }
            if (this.creditsReplayBtn) {
                this.creditsReplayBtn.addEventListener('click', function () {
                    self.replayCredits();
                });
            }
            if (this.creditsMusicBtn) {
                this.creditsMusicBtn.addEventListener('click', function () {
                    const playing = self.audio.toggleCreditsMusic();
                    self.updateCreditsMusicBtn(playing);
                });
            }
            if (this.creditsCloseBtn) {
                this.creditsCloseBtn.addEventListener('click', function () {
                    self.closeCredits();
                });
            }
            if (this.creditsFinaleReplayBtn) {
                this.creditsFinaleReplayBtn.addEventListener('click', function () {
                    self.replayCredits();
                });
            }
            if (this.hapticsToggleBtn) {
                this.hapticsToggleBtn.addEventListener('click', function () {
                    self.settings.hapticsEnabled = !self.settings.hapticsEnabled;
                    self.saveSettings();
                    self.updateSettingsUI();
                    if (self.settings.hapticsEnabled) self.vibrate(25);
                });
            }
            if (this.openShareBtn) {
                this.openShareBtn.addEventListener('click', function () { self.openShareModal(); });
            }
            if (this.shareCloseBtn) {
                this.shareCloseBtn.addEventListener('click', function () { self.closeShareModal(); });
            }
            if (this.shareNowBtn) {
                this.shareNowBtn.addEventListener('click', function () { self.shareChallengeCard(); });
            }
            if (this.shareDownloadBtn) {
                this.shareDownloadBtn.addEventListener('click', function () { self.downloadShareCard(); });
            }
            if (this.shareCopyBtn) {
                this.shareCopyBtn.addEventListener('click', function () { self.copyChallengeText(); });
            }
            if (this.replayEndingBtn) {
                this.replayEndingBtn.addEventListener('click', function () {
                    self.audio.unlock();
                    self.replayEndingFromSettings();
                });
            }
            if (this.endingContinueBtn) {
                this.endingContinueBtn.addEventListener('click', function () { self.exitEndingToMenu(); });
            }
            if (this.endingCreditsBtn) {
                this.endingCreditsBtn.addEventListener('click', function () { self.openCreditsFromEnding(); });
            }
            if (this.endingResetBtn) {
                this.endingResetBtn.addEventListener('click', function () { self.openResetModal(); });
            }

            const bindActionBtn = function (el, handler) {
                el.addEventListener('pointerdown', function (e) {
                    e.preventDefault();
                    self.audio.unlock();
                    if (self.state === 'playing') handler();
                });
            };
            bindActionBtn(this.upBtn, function () { self.moveLane(-1); });
            bindActionBtn(this.downBtn, function () { self.moveLane(1); });
            bindActionBtn(this.duckBtn, function () { self.triggerDuck(); });

            this.canvas.addEventListener('touchstart', function (e) {
                if (self.state !== 'playing' || !e.touches.length) return;
                self.audio.unlock();
                self.touchStartY = e.touches[0].clientY;
                self.touchStartX = e.touches[0].clientX;
            }, { passive: true });

            this.canvas.addEventListener('touchend', function (e) {
                if (self.state !== 'playing' || self.touchStartY === null) return;
                const touch = e.changedTouches[0];
                const dy = touch.clientY - self.touchStartY;
                const dx = touch.clientX - self.touchStartX;
                self.touchStartY = null;
                self.touchStartX = null;

                if (Math.abs(dy) >= 24 && Math.abs(dy) > Math.abs(dx)) {
                    self.moveLane(dy < 0 ? -1 : 1);
                } else if (Math.abs(dx) < 20 && Math.abs(dy) < 20) {
                    self.triggerDuck();
                }
            }, { passive: true });
        }

        getLangPack() {
            return global.NandaI18n.getPack(this.settings.language);
        }

        setText(el, txt) {
            if (el) el.textContent = txt;
        }

        setHTML(el, html) {
            if (el) el.innerHTML = html;
        }

        applyLanguage(lang) {
            const safeLang = lang === 'en' ? 'en' : 'si';
            this.settings.language = safeLang;
            const L = global.NandaI18n.getPack(safeLang);

            // Update HTML lang attribute & page title (anti-auto-translate stays intact)
            document.documentElement.lang = safeLang;
            document.title = L.docTitle;

            // Header (renamed: බේරියන්! / DodgeBro!)
            this.setText(document.querySelector('.top-bar h1'), L.appTitle);
            this.setText(this.modeSubtitleEl, L.appSubtitle);
            if (this.pauseBtn) this.pauseBtn.setAttribute('aria-label', L.btnPauseAria);
            if (this.settingsBtn) this.settingsBtn.setAttribute('aria-label', L.btnSettingsAria);

            // Progress bar label
            const progLabel = document.querySelector('.progress-total');
            if (progLabel) {
                progLabel.innerHTML = L.progressTotalLabel + ' <strong id="progress-total-score">' + formatNumber(this.progress.totalScore) + '</strong>';
                this.totalScoreEl = document.getElementById('progress-total-score');
            }

            // HUD card labels
            const hudLabels = document.querySelectorAll('.hud-strip .hud-label');
            if (hudLabels.length >= 4) {
                hudLabels[0].textContent = L.hudScore;
                hudLabels[1].textContent = L.hudStreak;
                hudLabels[2].textContent = L.hudBest;
                hudLabels[3].textContent = L.hudHearts;
            }

            // Mode buttons
            for (let i = 0; i < this.modeButtons.length; i++) {
                const btn = this.modeButtons[i];
                const id = btn.getAttribute('data-mode');
                this.setText(btn.querySelector('.mode-name'), L.modeLabels[id] || id);
                this.setText(btn.querySelector('.mode-tag'), L.modeTags[id] || '');
            }

            // Character & Unlocks showcase heading
            this.setText(document.getElementById('lbl-characters-section'), L.charactersSectionTitle);

            // Start menu tips & buttons (dynamic cooldown value)
            const tips = document.querySelectorAll('.tips-list li');
            if (tips.length >= 3) {
                tips[0].innerHTML = '<span class="dot green-dot"></span> ' + L.tipGood;
                tips[1].innerHTML = '<span class="dot red-dot"></span> ' + L.tipBad.replace('{cooldown}', String(DUCK_COOLDOWN_SECONDS));
                tips[2].innerHTML = L.tipUnlocks;
            }
            this.setText(this.startBtn, L.btnStart);
            for (let i = 0; i < this.resetOpenBtns.length; i++) {
                this.resetOpenBtns[i].textContent = L.btnResetLink;
            }

            // Continue button text (keep meta span)
            if (this.continueBtn) {
                this.continueBtn.innerHTML = L.btnContinue + ' <span id="continue-meta" class="continue-meta"></span>';
                this.continueMetaEl = document.getElementById('continue-meta');
            }

            // Pause modal
            this.setText(document.querySelector('#overlay-pause h2'), L.pauseTitle);
            this.setText(document.querySelector('#overlay-pause .subtitle'), L.pauseSubtitle);
            this.setText(this.resumeBtn, L.btnResume);
            this.setText(this.saveExitBtn, L.btnSaveExit);
            this.setText(this.newRunBtn, L.btnNewRun);

            // Game Over modal
            this.setText(this.newRecordEl, L.newRecordBadge);
            this.setText(document.querySelector('#overlay-gameover h2'), L.gameOverTitle);
            const statSpans = document.querySelectorAll('#overlay-gameover .stat-box span');
            if (statSpans.length >= 4) {
                statSpans[0].textContent = L.statScore;
                statSpans[1].textContent = L.statBest;
                statSpans[2].textContent = L.statDodged;
                statSpans[3].textContent = L.statCollected;
            }
            this.setText(this.restartBtn, L.btnRestart);
            this.setText(this.changeModeBtn, L.btnChangeMode);

            // Reset confirmation modal
            this.setText(document.querySelector('#overlay-reset-confirm h2'), L.resetTitle);
            this.setText(document.querySelector('#overlay-reset-confirm .subtitle'), L.resetBody);
            this.setText(this.resetConfirmBtn, L.btnResetConfirm);
            this.setText(this.resetCancelBtn, L.btnResetCancel);

            // Settings modal
            this.setText(document.getElementById('settings-title'), L.settingsTitle);
            this.setText(document.querySelector('label[for="slider-music"]'), L.musicVolLabel);
            this.setText(document.querySelector('label[for="slider-sfx"]'), L.sfxVolLabel);
            const sTitles = document.querySelectorAll('#overlay-settings .setting-title');
            if (sTitles.length >= 3) {
                sTitles[0].textContent = L.musicTrackLabel;
                sTitles[1].textContent = L.bgThemeLabel;
                sTitles[2].textContent = L.langLabel;
            }
            const trackMap = { tea: L.trackTea, forest: L.trackForest, night: L.trackNight, off: L.trackOff };
            for (let i = 0; i < this.trackButtons.length; i++) {
                const tb = this.trackButtons[i];
                tb.textContent = trackMap[tb.getAttribute('data-track')] || tb.textContent;
            }
            const themeMap = { home: L.themeHome, city: L.themeCity, night: L.themeNight, forest: L.themeForest, beach: L.themeBeach };
            for (let i = 0; i < this.themeButtons.length; i++) {
                const thb = this.themeButtons[i];
                thb.textContent = themeMap[thb.getAttribute('data-theme')] || thb.textContent;
            }
            this.setText(this.openCreditsBtn, L.btnCredits);
            this.setText(this.replayEndingBtn, L.btnReplayEnding);
            this.setText(this.endingTitleEl, L.endingTitle);
            this.setText(this.endingSubtitleEl, L.endingSubtitle);
            this.setText(this.endingContinueBtn, L.endingContinueBtn);
            this.setText(this.endingCreditsBtn, L.endingCreditsBtn);
            this.setText(this.endingResetBtn, L.endingResetBtn);
            this.updateEndingHeroBadge();
            this.setText(this.settingsDoneBtn, L.btnSettingsDone);
            this.setText(document.getElementById('lbl-haptics'), L.hapticsLabel);
            this.setText(this.openShareBtn, L.btnChallengeFriends);
            this.setText(document.getElementById('share-modal-title'), L.shareModalTitle);
            this.setText(this.shareNowBtn, L.btnShareNow);
            this.setText(this.shareDownloadBtn, L.btnDownloadPng);
            this.setText(this.shareCopyBtn, L.btnCopyText);
            this.setText(this.rushBannerEl, L.rushBanner);

            // Touch controls & footer hint (dynamic cooldown value)
            this.setText(this.upBtn, L.btnUp);
            this.setText(this.downBtn, L.btnDown);
            this.setHTML(document.querySelector('.footer-note'), L.footerHtml.replace('{cooldown}', String(DUCK_COOLDOWN_SECONDS)));

            // Canvas player duck labels
            this.player.duckLabelNormal = L.duckLabelNormal;
            this.player.duckLabelGirl = L.duckLabelGirl;
            this.player.duckLabelHero = L.duckLabelHero;

            // Update any active flying speech bubbles immediately!
            for (let i = 0; i < this.questions.length; i++) {
                const q = this.questions[i];
                if (q.kind === 'gift') {
                    q.label = L.giftTag;
                } else if (q.kind === 'powerup') {
                    const pMap = { heal: L.powerupHealLabel, shield: L.powerupShieldLabel, battery: L.powerupBatteryLabel };
                    q.label = pMap[q.powerupKind] || q.label;
                } else {
                    q.text = safeLang === 'en' ? (q.en || q.si || q.text) : (q.si || q.text);
                    q.speakerLabel = L.speakerLabels[q.source] || q.speakerLabel;
                }
            }

            // Refresh dynamic sections
            this.renderCreditsContent(L);
            this.updateModeUI();
            this.updateAvatarUI();
            this.updateProgressUI();
            this.updateContinueUI();
            this.updateSettingsUI();
            this.updateMuteUI();
            this.updateHUD();
        }

        clearCreditsTimers() {
            for (let i = 0; i < this.creditsTimers.length; i++) {
                global.clearTimeout(this.creditsTimers[i]);
            }
            this.creditsTimers = [];
        }

        measureCreditsBounds() {
            if (!this.creditsViewport || !this.creditsRoll) return;
            const vh = this.creditsViewport.clientHeight || 420;
            const th = this.creditsRoll.scrollHeight || 900;
            // Trigger finale smoothly as Seneca closing card moves through upper-middle (no long blank gap!)
            this.creditsEndY = -(th - vh * 0.42);
            if (this.creditsY === 0 || this.creditsY > vh + 40) {
                this.creditsY = vh + 18;
            }
        }

        renderCreditsContent(L) {
            this.setText(this.creditsTitleEl, L.appTitle);
            this.setText(this.creditsTaglineEl, L.creditsTagline);
            this.setText(this.creditsFinaleWordsEl, L.finaleWords || L.creditsSignature);
            this.setText(this.creditsReplayBtn, L.creditsReplay);
            this.setText(this.creditsFinaleReplayBtn, L.creditsReplay);
            this.setText(this.creditsCloseBtn, L.creditsClose);
            this.setText(this.creditsPauseBtn, this.creditsPaused ? L.creditsResume : L.creditsPause);

            if (!this.creditsSectionsEl) return;
            let html = '';
            for (let i = 0; i < L.creditsSections.length; i++) {
                const sec = L.creditsSections[i];
                html += '<section class="credits-section"><h3>' + sec.heading + '</h3>';
                for (let j = 0; j < sec.lines.length; j++) {
                    html += '<p>' + sec.lines[j] + '</p>';
                }
                html += '</section>';
            }
            this.creditsSectionsEl.innerHTML = html;

            if (this.creditsClosingCardEl) {
                const cc = L.creditsClosingCard;
                if (cc) {
                    this.creditsClosingCardEl.innerHTML =
                        '<h3>' + cc.heading + '</h3>' +
                        '<p class="closing-body">' + cc.body + '</p>' +
                        '<p class="closing-quote">' + cc.quote + '</p>';
                    this.creditsClosingCardEl.classList.remove('hidden');
                } else {
                    this.creditsClosingCardEl.classList.add('hidden');
                }
            }

            if (this.creditsOpen && this.creditsPhase === 'scrolling' && !this.creditsPaused) {
                this.measureCreditsBounds();
            }
        }

        updateCreditsMusicBtn(isPlaying) {
            const L = this.getLangPack();
            this.setText(this.creditsMusicBtn, isPlaying ? L.creditsMusicOn : L.creditsMusicOff);
        }

        startCreditsFinale() {
            if (!this.creditsOpen || this.creditsPhase === 'finale') return;
            this.creditsPhase = 'finale';
            this.clearCreditsTimers();
            if (this.creditsRoll) this.creditsRoll.classList.add('hidden');
            if (this.creditsEndReplayEl) this.creditsEndReplayEl.classList.add('hidden');
            if (this.creditsFinaleEl) {
                this.creditsFinaleEl.classList.remove('hidden', 'visible', 'fading-out');
                void this.creditsFinaleEl.offsetWidth;
                this.creditsFinaleEl.classList.add('visible');
            }
            // Gentle Web Audio shimmer chord routed through musicGain
            this.audio.playFinaleShimmer();
            const self = this;
            const holdTimer = global.setTimeout(function () {
                if (!self.creditsOpen || self.creditsPhase !== 'finale') return;
                if (self.creditsFinaleEl) {
                    self.creditsFinaleEl.classList.remove('visible');
                    self.creditsFinaleEl.classList.add('fading-out');
                }
                const doneTimer = global.setTimeout(function () {
                    if (!self.creditsOpen || self.creditsPhase !== 'finale') return;
                    self.creditsPhase = 'done';
                    if (self.creditsFinaleEl) self.creditsFinaleEl.classList.add('hidden');
                    if (self.creditsEndReplayEl) self.creditsEndReplayEl.classList.remove('hidden');
                }, CREDITS_FINALE_FADE_OUT_MS);
                self.creditsTimers.push(doneTimer);
            }, CREDITS_FINALE_FADE_IN_MS + CREDITS_FINALE_HOLD_MS);
            this.creditsTimers.push(holdTimer);
        }

        updateCreditsScroll(dt) {
            if (!this.creditsOpen || this.creditsPaused || this.creditsPhase !== 'scrolling') return;
            if (!this.creditsRoll) return;
            this.creditsY -= CREDITS_SCROLL_SPEED_PX * dt;
            this.creditsRoll.style.transform = 'translate3d(-50%, ' + this.creditsY.toFixed(1) + 'px, 0)';
            if (this.creditsY <= this.creditsEndY) {
                this.startCreditsFinale();
            }
        }

        openCredits() {
            if (!this.creditsOverlay) return;
            this.creditsOpen = true;
            this.creditsPaused = false;
            if (this.settingsOverlay) this.settingsOverlay.classList.add('hidden');
            this.creditsOverlay.classList.remove('hidden');

            this.renderCreditsContent(this.getLangPack());
            this.replayCredits();

            this.audio.enterCreditsMusic();
            const isPlaying = !this.audio.muted && !this.audio.creditsMuted && this.audio.musicVolume > 0.001;
            this.updateCreditsMusicBtn(isPlaying);
        }

        toggleCreditsPause() {
            if (!this.creditsRoll || !this.creditsViewport) return;
            if (this.creditsPhase === 'finale' || this.creditsPhase === 'done') {
                this.replayCredits();
                return;
            }
            this.creditsPaused = !this.creditsPaused;
            const L = this.getLangPack();
            this.setText(this.creditsPauseBtn, this.creditsPaused ? L.creditsResume : L.creditsPause);
            // Switch cleanly to manual scroll while paused so user can read freely
            this.creditsViewport.classList.toggle('manual-scroll', this.creditsPaused);
            this.creditsRoll.classList.toggle('manual-mode', this.creditsPaused);
            if (!this.creditsPaused) {
                this.creditsViewport.scrollTop = 0;
                this.measureCreditsBounds();
                this.creditsRoll.style.transform = 'translate3d(-50%, ' + this.creditsY.toFixed(1) + 'px, 0)';
            }
        }

        replayCredits() {
            if (!this.creditsRoll || !this.creditsViewport) return;
            this.clearCreditsTimers();
            this.creditsPaused = false;
            this.creditsPhase = 'scrolling';
            this.setText(this.creditsPauseBtn, this.getLangPack().creditsPause);
            if (this.creditsFinaleEl) {
                this.creditsFinaleEl.classList.add('hidden');
                this.creditsFinaleEl.classList.remove('visible', 'fading-out');
            }
            if (this.creditsEndReplayEl) {
                this.creditsEndReplayEl.classList.add('hidden');
            }
            this.creditsViewport.scrollTop = 0;
            this.creditsViewport.classList.remove('manual-scroll');
            this.creditsRoll.classList.remove('hidden', 'manual-mode');
            const vh = this.creditsViewport.clientHeight || 420;
            const th = this.creditsRoll.scrollHeight || 900;
            this.creditsY = vh + 18;
            this.creditsEndY = -(th - vh * 0.42);
            this.creditsRoll.style.transform = 'translate3d(-50%, ' + this.creditsY.toFixed(1) + 'px, 0)';
        }

        closeCredits() {
            if (!this.creditsOpen) return;
            this.clearCreditsTimers();
            this.creditsOpen = false;
            this.creditsPhase = 'idle';
            if (this.creditsOverlay) this.creditsOverlay.classList.add('hidden');
            this.audio.exitCreditsMusic();
            if (this.settingsOverlay) this.settingsOverlay.classList.remove('hidden');
            this.updateSettingsUI();
            this.updateAvatarUI();
            this.renderVisiblePreviews(this.animTime);
        }

        saveSettings() {
            safeSetJSON(SETTINGS_KEY, this.settings);
        }

        updateSettingsUI() {
            const mPct = Math.round(this.settings.musicVolume * 100);
            const sPct = Math.round(this.settings.sfxVolume * 100);
            if (this.musicSlider) this.musicSlider.value = String(mPct);
            if (this.sfxSlider) this.sfxSlider.value = String(sPct);
            const L = this.getLangPack();
            if (this.musicValEl) this.musicValEl.textContent = this.audio.musicMuted ? L.mutedText : mPct + '%';
            if (this.sfxValEl) this.sfxValEl.textContent = this.audio.sfxMuted ? L.mutedText : sPct + '%';
            if (this.musicMuteBtn) {
                this.musicMuteBtn.classList.toggle('muted', this.audio.musicMuted);
                this.musicMuteBtn.textContent = this.audio.musicMuted ? '🔇' : '🎵';
            }
            if (this.sfxMuteBtn) {
                this.sfxMuteBtn.classList.toggle('muted', this.audio.sfxMuted);
                this.sfxMuteBtn.textContent = this.audio.sfxMuted ? '🔇' : '🔊';
            }
            for (let i = 0; i < this.trackButtons.length; i++) {
                const btn = this.trackButtons[i];
                btn.classList.toggle('active', btn.getAttribute('data-track') === this.settings.musicTrack);
            }
            for (let i = 0; i < this.themeButtons.length; i++) {
                const btn = this.themeButtons[i];
                btn.classList.toggle('active', btn.getAttribute('data-theme') === this.settings.bgTheme);
            }
            for (let i = 0; i < this.langButtons.length; i++) {
                const btn = this.langButtons[i];
                btn.classList.toggle('active', btn.getAttribute('data-lang') === this.settings.language);
            }
            if (this.hapticsToggleBtn) {
                const on = Boolean(this.settings.hapticsEnabled);
                this.hapticsToggleBtn.classList.toggle('active', on);
                this.hapticsToggleBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
                this.hapticsToggleBtn.textContent = on ? L.hapticsOn : L.hapticsOff;
            }
            if (this.replayEndingBtn) {
                this.replayEndingBtn.classList.toggle('hidden', !this.progress.endingSeen);
            }
        }

        updateEndingHeroBadge() {
            if (!this.endingHeroBadgeEl) return;
            const L = this.getLangPack();
            const map = {
                default: L.avatarDefault,
                girl: L.avatarGirl,
                capeHero: L.avatarHero
            };
            this.endingHeroBadgeEl.textContent = map[this.player.avatar] || L.avatarDefault;
        }

        spawnGiftBox() {
            this.questionCounter++;
            this.questions.push({
                id: this.questionCounter,
                lane: 1,
                x: SPEAKER_X - 110,
                y: LANES[1],
                speed: 170,
                kind: 'gift',
                label: this.getLangPack().giftTag,
                resolved: false,
                passedPlayer: false
            });
        }

        startEndingGiftSequence() {
            if (this.endingGiftSequence) return;
            this.endingGiftSequence = true;
            this.giftRespawnTimer = 0;
            // Cancel active Family Rush gracefully so player cannot die unfairly
            if (this.rushActive) {
                this.rushActive = false;
                if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
                if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active');
            }
            // Gracefully fade out remaining bubbles
            for (let i = 0; i < this.questions.length; i++) {
                const q = this.questions[i];
                if (q.kind !== 'gift') {
                    q.fading = true;
                    q.fadeAlpha = 1;
                    q.resolved = true;
                }
            }
            this.spawnGiftBox();
        }

        spawnEndingConfettiBurst(count) {
            const colors = ['#f43f5e', '#fbbf24', '#10b981', '#38bdf8', '#a855f7', '#fb923c', '#fef08a'];
            for (let i = 0; i < count; i++) {
                this.particles.push({
                    x: Math.random() * LOGICAL_WIDTH,
                    y: -15 - Math.random() * 140,
                    vx: (Math.random() - 0.5) * 90,
                    vy: 85 + Math.random() * 115,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    size: 4 + Math.random() * 4.5,
                    shape: Math.random() < 0.7 ? 'rect' : 'circle',
                    rot: Math.random() * Math.PI * 2,
                    spin: (Math.random() - 0.5) * 6,
                    timer: 4.5 + Math.random() * 2.5,
                    maxTimer: 7.0
                });
            }
        }

        triggerGrandEnding(isReplay) {
            this.state = 'ending';
            this.endingTime = 0;
            this.endingConfettiTimer = 0;
            this.endingGiftSequence = false;
            this.endingDelayTimer = 0;
            this.giftRespawnTimer = 0;
            this.endingReturnToSettings = Boolean(isReplay);

            this.questions = [];
            this.popups = [];
            this.particles = [];
            this.rushActive = false;
            this.rushTimer = 0;
            if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
            if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active', 'streak-glow');

            this.player.isDucking = false;
            this.player.hitTimer = 0;
            this.player.happyTimer = 1.0;
            this.player.inDanger = false;
            this.player.avatar = this.progress.selectedAvatar;

            if (!isReplay) {
                this.progress.endingSeen = true;
                safeSetJSON(PROGRESS_KEY, this.progress);
                this.clearSavedRun();
            }

            this.menuOverlay.classList.add('hidden');
            this.pauseOverlay.classList.add('hidden');
            this.gameOverOverlay.classList.add('hidden');
            if (this.settingsOverlay) this.settingsOverlay.classList.add('hidden');
            this.settingsOpen = false;
            this.pauseBtn.disabled = true;

            this.updateEndingHeroBadge();
            this.updateSettingsUI();
            if (this.endingOverlay) this.endingOverlay.classList.remove('hidden');

            this.spawnEndingConfettiBurst(60);
            this.audio.playEndingFanfare();
            this.vibrate([35, 30, 35, 30, 65]);
        }

        replayEndingFromSettings() {
            if (!this.progress.endingSeen) return;
            this.triggerGrandEnding(true);
        }

        exitEndingToMenu() {
            this.audio.stopEndingFanfare();
            if (this.endingOverlay) this.endingOverlay.classList.add('hidden');
            this.openModeMenu();
        }

        openCreditsFromEnding() {
            this.audio.stopEndingFanfare();
            if (this.endingOverlay) this.endingOverlay.classList.add('hidden');
            this.state = 'menu';
            this.menuOverlay.classList.remove('hidden');
            this.openCredits();
        }

        vibrate(pattern) {
            if (!this.settings.hapticsEnabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
                return;
            }
            try {
                navigator.vibrate(pattern);
            } catch (err) {
                // Ignore unsupported vibration errors
            }
        }

        buildChallengeText() {
            const L = this.getLangPack();
            const modeName = L.modeLabels[this.selectedMode] || this.selectedMode;
            const url = (typeof location !== 'undefined' && /^https?:/.test(location.protocol)) ? ('\n' + location.href) : '';
            if (this.settings.language === 'en') {
                return '🔥 DodgeBro! (' + modeName + ')\nScore: ' + formatNumber(this.score) + ' | Best: ' + formatNumber(this.highScores[this.selectedMode] || 0) + '\n' + L.shareCardCta + url;
            }
            return '🔥 බේරියන්! (' + modeName + ')\nලකුණු: ' + formatNumber(this.score) + ' | හොඳම: ' + formatNumber(this.highScores[this.selectedMode] || 0) + '\n' + L.shareCardCta + url;
        }

        openShareModal() {
            if (!this.shareOverlay || !global.NandaRenderer.generateShareScoreCard) return;
            const L = this.getLangPack();
            const modeName = L.modeLabels[this.selectedMode] || this.selectedMode;
            this.lastShareCanvas = global.NandaRenderer.generateShareScoreCard({
                header: L.shareCardHeader,
                subtitle: L.shareCardSub,
                modeLabel: modeName,
                avatar: this.player.avatar,
                hasShield: this.player.hasShield,
                runLabel: L.statScore,
                bestLabel: L.statBest,
                totalLabel: L.shareCardTotalLabel,
                scoreText: formatNumber(this.score),
                bestText: formatNumber(this.highScores[this.selectedMode] || 0),
                totalText: formatNumber(this.progress.totalScore),
                cta: L.shareCardCta
            });
            if (this.sharePreviewImg) {
                this.sharePreviewImg.src = this.lastShareCanvas.toDataURL('image/png');
            }
            this.shareOpen = true;
            this.shareOverlay.classList.remove('hidden');
        }

        closeShareModal() {
            this.shareOpen = false;
            if (this.shareOverlay) this.shareOverlay.classList.add('hidden');
        }

        downloadShareCard() {
            if (!this.lastShareCanvas) return;
            const L = this.getLangPack();
            const link = document.createElement('a');
            link.download = L.shareFilename || 'beriyan-score.png';
            link.href = this.lastShareCanvas.toDataURL('image/png');
            link.click();
            this.showToast(L.shareDownloadedToast);
        }

        copyChallengeText() {
            const text = this.buildChallengeText();
            const L = this.getLangPack();
            const self = this;
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
                navigator.clipboard.writeText(text).then(function () {
                    self.showToast(L.shareCopiedToast);
                }).catch(function () {
                    self.fallbackCopyText(text, L.shareCopiedToast);
                });
            } else {
                this.fallbackCopyText(text, L.shareCopiedToast);
            }
        }

        fallbackCopyText(text, toastMsg) {
            try {
                const ta = document.createElement('textarea');
                ta.value = text;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
                this.showToast(toastMsg);
            } catch (err) {}
        }

        shareChallengeCard() {
            const text = this.buildChallengeText();
            const L = this.getLangPack();
            if (!navigator.share) {
                this.copyChallengeText();
                return;
            }
            if (this.lastShareCanvas && typeof this.lastShareCanvas.toBlob === 'function' && typeof File === 'function') {
                this.lastShareCanvas.toBlob(function (blob) {
                    if (blob) {
                        const file = new File([blob], L.shareFilename || 'beriyan-score.png', { type: 'image/png' });
                        if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
                            navigator.share({ files: [file], title: L.appTitle, text: text }).catch(function () {});
                            return;
                        }
                    }
                    navigator.share({ title: L.appTitle, text: text }).catch(function () {});
                }, 'image/png');
            } else {
                navigator.share({ title: L.appTitle, text: text }).catch(function () {});
            }
        }

        openSettings() {
            if (this.settingsOpen) return;
            this.stateBeforeSettings = this.state;
            this.settingsOpen = true;
            // Gently pause an active run while settings modal is open
            if (this.state === 'playing') {
                this.state = 'paused';
                this.saveActiveRun();
            }
            this.updateSettingsUI();
            if (this.settingsOverlay) this.settingsOverlay.classList.remove('hidden');
        }

        closeSettings() {
            if (!this.settingsOpen) return;
            this.settingsOpen = false;
            if (this.settingsOverlay) this.settingsOverlay.classList.add('hidden');
            // Resume only if an active run was paused by opening settings
            if (this.stateBeforeSettings === 'playing') {
                this.state = 'playing';
                this.lastTime = null;
            }
        }

        updateMuteUI() {
            const L = this.getLangPack();
            this.muteBtn.textContent = this.audio.muted ? '🔇' : '🔊';
            this.muteBtn.setAttribute('aria-label', this.audio.muted ? L.btnUnmuteAria : L.btnMuteAria);
        }

        openResetModal() {
            this.previousOverlayBeforeReset = this.state;
            this.state = 'resetConfirm';
            if (this.resetModalOverlay) this.resetModalOverlay.classList.remove('hidden');
        }

        closeResetModal() {
            if (this.resetModalOverlay) this.resetModalOverlay.classList.add('hidden');
            if (this.previousOverlayBeforeReset === 'paused') {
                this.state = 'paused';
            } else if (this.previousOverlayBeforeReset === 'ending') {
                this.state = 'ending';
            } else {
                this.state = 'menu';
            }
        }

        performFullReset() {
            this.audio.stopEndingFanfare();
            safeRemove(SAVED_RUN_KEY);
            safeRemove(PROGRESS_KEY);
            safeRemove(HIGH_SCORES_KEY);

            this.highScores = createEmptyScores();
            this.progress = createDefaultProgress();
            this.progressDirty = false;
            this.savedRun = null;
            this.score = 0;
            this.streak = 0;
            this.dodgedCount = 0;
            this.collectedCount = 0;
            this.endingDelayTimer = 0;
            this.endingGiftSequence = false;
            this.giftRespawnTimer = 0;
            this.endingTime = 0;
            this.player.avatar = 'default';
            this.player.maxHealth = BASE_MAX_HEARTS;
            this.player.health = BASE_MAX_HEARTS;
            this.player.duckCooldown = 0;

            if (this.resetModalOverlay) this.resetModalOverlay.classList.add('hidden');
            if (this.endingOverlay) this.endingOverlay.classList.add('hidden');
            this.pauseOverlay.classList.add('hidden');
            this.gameOverOverlay.classList.add('hidden');
            this.menuOverlay.classList.remove('hidden');
            this.pauseBtn.disabled = true;
            this.state = 'menu';

            this.initShuffleBags();
            this.updateAvatarUI();
            this.updateProgressUI();
            this.updateSettingsUI();
            this.updateContinueUI();
            this.updateHUD();
            this.showToast(this.getLangPack().toastResetDone);
        }

        saveAndExit() {
            this.saveActiveRun();
            this.openModeMenu();
        }

        openModeMenu() {
            this.state = 'menu';
            this.questions = [];
            this.popups = [];
            this.particles = [];
            this.pauseBtn.disabled = true;
            this.gameOverOverlay.classList.add('hidden');
            this.pauseOverlay.classList.add('hidden');
            this.menuOverlay.classList.remove('hidden');
            this.updateModeUI();
            this.updateAvatarUI();
            this.updateContinueUI();
            this.updateProgressUI();
            this.updateHUD();
        }

        startGame() {
            if (this.isPortraitMobileBlocked()) return;
            this.tryLockLandscape();
            this.audio.unlock();
            this.clearSavedRun();
            this.initShuffleBags();

            const maxHearts = this.getMaxHearts();
            this.state = 'playing';
            this.score = 0;
            this.streak = 0;
            this.dodgedCount = 0;
            this.collectedCount = 0;
            this.elapsed = 0;
            this.scrollOffset = 0;
            this.shakeTimer = 0;
            this.shakeStrength = 0;
            this.gameOverInputGuard = 0;
            this.readyFlashTimer = 0;
            this.autoSaveTimer = 0;
            this.runSpawnCount = 0;
            this.lastPowerupTime = -99;
            this.rushActive = false;
            this.rushTimer = 0;
            this.nextRushAt = RUSH_FIRST_DELAY_SECONDS;
            this.streakGlowTimer = 0;
            this.endingDelayTimer = 0;
            this.endingGiftSequence = false;
            this.giftRespawnTimer = 0;
            this.endingTime = 0;
            this.audio.stopEndingFanfare();
            if (this.endingOverlay) this.endingOverlay.classList.add('hidden');
            if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
            if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active', 'streak-glow');

            this.player.lane = 1;
            this.player.y = LANES[1];
            this.player.targetY = LANES[1];
            this.player.health = maxHearts;
            this.player.maxHealth = maxHearts;
            this.player.avatar = this.progress.selectedAvatar;
            this.player.isDucking = false;
            this.player.duckTimer = 0;
            this.player.duckDuration = DUCK_DURATION_SECONDS;
            this.player.duckCooldown = 0;
            this.player.duckCooldownDuration = DUCK_COOLDOWN_SECONDS;
            this.player.invulnerableTimer = 0;
            this.player.hitTimer = 0;
            this.player.happyTimer = 0;
            this.player.inDanger = false;
            this.player.hasShield = false;
            this.player.tilt = 0;
            this.player.squashX = 1;
            this.player.squashY = 1;

            this.questions = [];
            this.popups = [];
            this.particles = [];
            this.speakerThrowTimers = [0, 0, 0];
            this.speakerThrowKinds = [null, null, null];
            this.questionCounter = 0;
            this.spawnTimer = 1.15;
            this.nextSpawnDelay = this.computeNextSpawnDelay();
            this.lastTime = null;

            this.menuOverlay.classList.add('hidden');
            this.pauseOverlay.classList.add('hidden');
            this.gameOverOverlay.classList.add('hidden');
            this.pauseBtn.disabled = false;

            this.updateModeUI();
            this.updateAvatarUI();
            this.updateProgressUI();
            this.updateHUD();
            this.saveActiveRun();
        }

        resumeSavedRun() {
            if (this.isPortraitMobileBlocked()) return;
            this.tryLockLandscape();
            const saved = loadSavedRun();
            if (!saved) {
                this.startGame();
                return;
            }
            this.audio.unlock();
            this.selectedMode = saved.mode;
            this.initShuffleBags();
            this.badBag.restoreState(saved.badBag, saved.lastBadId);
            this.goodBag.restoreState(saved.goodBag, saved.lastGoodId);

            if (saved.selectedAvatar) {
                this.progress.selectedAvatar = normalizeAvatar(saved.selectedAvatar, this.progress.unlockedCapeHero);
            }

            const maxHearts = Math.max(this.getMaxHearts(), parseInt(saved.maxHearts, 10) || BASE_MAX_HEARTS);
            const restoredHearts = Math.max(1, Math.min(maxHearts, parseInt(saved.hearts, 10) || maxHearts));
            const lane = Math.max(0, Math.min(LANES.length - 1, parseInt(saved.playerLane, 10) || 1));

            this.state = 'playing';
            this.score = Math.max(0, parseInt(saved.score, 10) || 0);
            this.streak = Math.max(0, parseInt(saved.streak, 10) || 0);
            this.dodgedCount = Math.max(0, parseInt(saved.dodgedCount, 10) || 0);
            this.collectedCount = Math.max(0, parseInt(saved.collectedCount, 10) || 0);
            this.elapsed = Math.max(0, Number(saved.elapsedTime) || 0);
            this.runSpawnCount = Math.max(0, parseInt(saved.runSpawnCount, 10) || 0);
            this.lastPowerupTime = -99;
            this.rushActive = false;
            this.rushTimer = 0;
            this.nextRushAt = this.elapsed + RUSH_FIRST_DELAY_SECONDS;
            this.endingDelayTimer = 0;
            this.endingGiftSequence = false;
            this.giftRespawnTimer = 0;
            this.endingTime = 0;
            this.audio.stopEndingFanfare();
            if (this.endingOverlay) this.endingOverlay.classList.add('hidden');
            if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
            if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active', 'streak-glow');
            this.spawnTimer = Math.max(0, Number(saved.spawnTimer) || 0);
            this.nextSpawnDelay = this.computeNextSpawnDelay();
            this.autoSaveTimer = 0;

            this.player.lane = lane;
            this.player.y = LANES[lane];
            this.player.targetY = LANES[lane];
            this.player.maxHealth = maxHearts;
            this.player.health = restoredHearts;
            this.player.avatar = this.progress.selectedAvatar;
            this.player.isDucking = false;
            this.player.duckTimer = 0;
            this.player.duckCooldown = Math.max(0, Math.min(DUCK_COOLDOWN_SECONDS, Number(saved.duckCooldownRemaining) || 0));
            this.player.invulnerableTimer = RESUME_GRACE_SECONDS;
            this.player.hitTimer = 0;
            this.player.happyTimer = 0;
            this.player.inDanger = false;
            this.player.hasShield = Boolean(saved.hasShield);
            this.player.tilt = 0;
            this.player.squashX = 1;
            this.player.squashY = 1;

            // Clear mid-air projectiles on resume so player never takes an unfair instant hit
            this.questions = [];
            this.popups = [];
            this.particles = [];
            this.speakerThrowTimers = [0, 0, 0];
            this.speakerThrowKinds = [null, null, null];
            this.lastTime = null;

            this.menuOverlay.classList.add('hidden');
            this.pauseOverlay.classList.add('hidden');
            this.gameOverOverlay.classList.add('hidden');
            this.pauseBtn.disabled = false;

            this.updateModeUI();
            this.updateAvatarUI();
            this.updateProgressUI();
            this.updateHUD();
            this.spawnPopup(LOGICAL_WIDTH / 2, 185, this.getLangPack().resumePopup, '#0f766e');
        }

        togglePause() {
            if (this.state === 'playing') {
                this.state = 'paused';
                this.saveActiveRun();
                this.pauseOverlay.classList.remove('hidden');
            } else if (this.state === 'paused') {
                if (this.isPortraitMobileBlocked()) return;
                this.tryLockLandscape();
                this.state = 'playing';
                this.pauseOverlay.classList.add('hidden');
                this.lastTime = null;
            }
        }

        endGame() {
            this.state = 'gameover';
            this.shakeTimer = 0;
            this.shakeStrength = 0;
            this.rushActive = false;
            if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
            if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active', 'streak-glow');
            this.gameOverInputGuard = 0.45;
            this.pauseBtn.disabled = true;
            this.flushProgressIfDirty();
            this.clearSavedRun();

            const currentBest = this.highScores[this.selectedMode] || 0;
            const isNewRecord = this.score > currentBest;
            if (isNewRecord) {
                this.highScores[this.selectedMode] = this.score;
                safeSetJSON(HIGH_SCORES_KEY, this.highScores);
            }

            const L = this.getLangPack();
            const quips = L.gameOverQuips[this.selectedMode] || L.gameOverQuips.auntie;
            this.finalScoreEl.textContent = formatNumber(this.score);
            this.finalBestEl.textContent = formatNumber(this.highScores[this.selectedMode]);
            this.finalDodgedEl.textContent = String(this.dodgedCount);
            this.finalCollectedEl.textContent = String(this.collectedCount);
            this.finalQuipEl.textContent = pickRandom(quips);
            this.newRecordEl.classList.toggle('hidden', !isNewRecord);
            this.updateAvatarUI();
            this.updateProgressUI();
            this.gameOverOverlay.classList.remove('hidden');
            this.audio.playGameOver();
        }

        spawnDustPuff(x, y) {
            if (this.particles.length >= MAX_PARTICLES_PLAY) return;
            for (let i = 0; i < 6; i++) {
                this.particles.push({
                    x: x + (Math.random() - 0.5) * 20,
                    y: y + 26 + Math.random() * 6,
                    vx: -30 - Math.random() * 45,
                    vy: (Math.random() - 0.5) * 25,
                    color: 'rgba(180, 130, 80, 0.55)',
                    size: 4 + Math.random() * 4,
                    timer: 0.28 + Math.random() * 0.14,
                    maxTimer: 0.42
                });
            }
        }

        moveLane(delta) {
            const next = Math.max(0, Math.min(LANES.length - 1, this.player.lane + delta));
            if (next !== this.player.lane) {
                this.spawnDustPuff(this.player.x, this.player.y);
                this.player.lane = next;
                this.player.targetY = LANES[next];
                this.player.tilt = delta < 0 ? -0.15 : 0.15;
                this.player.squashX = 0.9;
                this.player.squashY = 1.12;

                if (this.player.isDucking) {
                    this.player.isDucking = false;
                    this.player.duckTimer = 0;
                    this.player.duckCooldown = DUCK_COOLDOWN_SECONDS;
                }
                this.audio.playLane();
            }
        }

        triggerDuck() {
            if (this.player.isDucking || this.player.duckCooldown > 0) return;
            this.player.isDucking = true;
            this.player.duckTimer = DUCK_DURATION_SECONDS;
            this.player.squashX = 1.08;
            this.player.squashY = 0.9;
            this.audio.playDuck();
        }

        spawnPopup(x, y, text, color) {
            if (this.popups.length >= MAX_POPUPS) {
                this.popups.shift();
            }
            this.popups.push({
                x: x,
                y: y,
                text: text,
                color: color,
                timer: 0.95,
                maxTimer: 0.95
            });
        }

        spawnBurst(x, y, color, count) {
            const room = Math.max(0, MAX_PARTICLES_PLAY - this.particles.length);
            const n = Math.min(count, room);
            for (let i = 0; i < n; i++) {
                const angle = (Math.PI * 2 * i) / count + Math.random() * 0.3;
                const speed = 60 + Math.random() * 95;
                this.particles.push({
                    x: x,
                    y: y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed,
                    color: color,
                    size: 4 + Math.random() * 3.5,
                    timer: 0.45 + Math.random() * 0.25,
                    maxTimer: 0.7
                });
            }
        }

        computeNextSpawnDelay() {
            const initBase = INITIAL_SPAWN_MIN_SECONDS + Math.random() * (INITIAL_SPAWN_MAX_SECONDS - INITIAL_SPAWN_MIN_SECONDS);
            const reduction = Math.min(0.65, this.elapsed * 0.009);
            let delay = Math.max(1.05, initBase - reduction);
            if (this.rushActive) {
                delay *= RUSH_SPAWN_FACTOR;
            }
            return Math.max(0.75, delay);
        }

        pickPowerupKind() {
            const needsHeal = this.player.health < this.player.maxHealth;
            const needsShield = !this.player.hasShield;
            const needsBattery = this.player.duckCooldown > 1.5;

            const candidates = [];
            if (needsHeal) {
                candidates.push('heal', 'heal');
            }
            if (needsBattery) {
                candidates.push('battery', 'battery');
            }
            if (needsShield) {
                candidates.push('shield');
            }
            if (candidates.length === 0) return 'battery';
            return pickRandom(candidates);
        }

        spawnPowerupOrb(lane, kind, speedBase) {
            const L = this.getLangPack();
            const labelMap = {
                heal: L.powerupHealLabel,
                shield: L.powerupShieldLabel,
                battery: L.powerupBatteryLabel
            };
            this.questionCounter++;
            this.lastPowerupTime = this.elapsed;
            this.questions.push({
                id: this.questionCounter,
                lane: lane,
                x: SPEAKER_X - 150,
                y: LANES[lane],
                speed: speedBase * 0.92,
                kind: 'powerup',
                powerupKind: kind,
                label: labelMap[kind] || kind,
                resolved: false,
                passedPlayer: false
            });
        }

        spawnWave() {
            const blockedLanes = {};
            for (let i = 0; i < this.questions.length; i++) {
                if (this.questions[i].x > SPEAKER_X - 310) {
                    blockedLanes[this.questions[i].lane] = true;
                }
            }

            const speedBase = Math.min(355, 215 + this.elapsed * 1.9) + (this.rushActive ? RUSH_SPEED_BONUS : 0);
            this.runSpawnCount++;

            // Guaranteed early onboarding power-ups (before losing first heart!)
            if (this.runSpawnCount === 3 && !this.player.hasShield) {
                const freeLanes = [0, 1, 2].filter(function (l) { return !blockedLanes[l]; });
                if (freeLanes.length > 0) {
                    this.spawnPowerupOrb(pickRandom(freeLanes), 'shield', speedBase);
                    return;
                }
            }
            if (this.runSpawnCount === 7) {
                const freeLanes = [0, 1, 2].filter(function (l) { return !blockedLanes[l]; });
                if (freeLanes.length > 0) {
                    let introKind = 'battery';
                    if (this.player.health < this.player.maxHealth) {
                        introKind = 'heal';
                    } else if (this.player.duckCooldown > 1.0) {
                        introKind = 'battery';
                    } else if (!this.player.hasShield) {
                        introKind = 'shield';
                    }
                    this.spawnPowerupOrb(pickRandom(freeLanes), introKind, speedBase);
                    return;
                }
            }

            // Organic power-up spawns after onboarding
            if (this.runSpawnCount > 7 &&
                (this.elapsed - this.lastPowerupTime) >= POWERUP_MIN_GAP_SECONDS &&
                Math.random() < POWERUP_CHANCE) {
                const freeLanes = [0, 1, 2].filter(function (l) { return !blockedLanes[l]; });
                if (freeLanes.length > 0) {
                    this.spawnPowerupOrb(pickRandom(freeLanes), this.pickPowerupKind(), speedBase);
                    return;
                }
            }

            const allowDouble = (this.elapsed >= 16 || this.rushActive) &&
                Math.random() < (this.rushActive ? 0.56 : Math.min(0.45, (this.elapsed - 12) * 0.012));
            const desiredCount = allowDouble ? 2 : 1;

            if (this.selectedMode === 'all') {
                let spawned = 0;
                const deferred = [];
                for (let attempt = 0; attempt < 5 && spawned < desiredCount; attempt++) {
                    const isBad = Math.random() < 0.67;
                    const bag = isBad ? this.badBag : this.goodBag;
                    const entry = bag.next();
                    const lane = ALL_MODE_LANE_BY_SOURCE[entry.source];

                    if (blockedLanes[lane]) {
                        deferred.push({ bag: bag, entry: entry });
                        continue;
                    }

                    blockedLanes[lane] = true;
                    this.questionCounter++;
                    this.speakerThrowTimers[lane] = 0.48;
                    this.speakerThrowKinds[lane] = entry.kind;

                    const lang = this.settings.language;
                    const L = this.getLangPack();
                    this.questions.push({
                        id: this.questionCounter,
                        lane: lane,
                        x: SPEAKER_X - 155 + spawned * 75,
                        y: LANES[lane],
                        speed: speedBase + Math.random() * 24,
                        text: lang === 'en' ? entry.en : entry.si,
                        si: entry.si,
                        en: entry.en,
                        kind: entry.kind,
                        source: entry.source,
                        speakerLabel: L.speakerLabels[entry.source] || entry.speakerLabel,
                        speakerIcon: entry.speakerIcon,
                        resolved: false,
                        passedPlayer: false
                    });
                    spawned++;
                }
                for (let i = deferred.length - 1; i >= 0; i--) {
                    deferred[i].bag.putBack(deferred[i].entry);
                }
                return;
            }

            const chosen = [];
            if (Math.random() < 0.58 && !blockedLanes[this.player.lane]) {
                chosen.push(this.player.lane);
            }
            const candidates = [0, 1, 2].sort(function () { return Math.random() - 0.5; });
            for (let i = 0; i < candidates.length && chosen.length < desiredCount; i++) {
                const l = candidates[i];
                if (chosen.indexOf(l) === -1 && !blockedLanes[l]) {
                    chosen.push(l);
                }
            }
            if (chosen.length === 0) return;

            for (let i = 0; i < chosen.length; i++) {
                const lane = chosen[i];
                const isBad = Math.random() < 0.67;
                const entry = isBad ? this.badBag.next() : this.goodBag.next();
                this.questionCounter++;
                this.speakerThrowTimers[lane] = 0.48;
                this.speakerThrowKinds[lane] = entry.kind;

                const lang = this.settings.language;
                const L = this.getLangPack();
                this.questions.push({
                    id: this.questionCounter,
                    lane: lane,
                    x: SPEAKER_X - 155 + i * 85,
                    y: LANES[lane],
                    speed: speedBase + Math.random() * 24,
                    text: lang === 'en' ? entry.en : entry.si,
                    si: entry.si,
                    en: entry.en,
                    kind: entry.kind,
                    source: entry.source,
                    speakerLabel: L.speakerLabels[entry.source] || entry.speakerLabel,
                    speakerIcon: entry.speakerIcon,
                    resolved: false,
                    passedPlayer: false
                });
            }
        }

        update(dt) {
            this.animTime += dt;

            if (global.NandaRenderer && global.NandaRenderer.updateAmbientLife) {
                global.NandaRenderer.updateAmbientLife(dt, this.settings.bgTheme);
            }

            if (this.toastTimer > 0) {
                this.toastTimer = Math.max(0, this.toastTimer - dt);
                if (this.toastTimer === 0 && this.toastEl) {
                    this.toastEl.classList.add('hidden');
                }
            }

            if (this.state === 'ending') {
                this.endingTime += dt;
                this.scrollOffset += 24 * dt;
                this.endingConfettiTimer += dt;
                if (this.endingConfettiTimer >= 0.45 && this.particles.length < MAX_PARTICLES_ENDING) {
                    this.endingConfettiTimer = 0;
                    this.spawnEndingConfettiBurst(8);
                }
                for (let i = this.particles.length - 1; i >= 0; i--) {
                    const pt = this.particles[i];
                    pt.x += pt.vx * dt + Math.sin(this.animTime * 3 + i) * 18 * dt;
                    pt.y += pt.vy * dt;
                    pt.timer -= dt;
                    if (pt.timer <= 0 || pt.y >= LOGICAL_HEIGHT + 30) {
                        this.particles.splice(i, 1);
                    }
                }
                return;
            }

            if (this.state === 'gameover') {
                if (this.gameOverInputGuard > 0) this.gameOverInputGuard -= dt;
                return;
            }

            if (this.state === 'menu') {
                this.scrollOffset += 46 * dt;
                return;
            }

            if (this.state !== 'playing') return;

            this.elapsed += dt;
            this.autoSaveTimer += dt;
            if (this.autoSaveTimer >= AUTO_SAVE_INTERVAL_SECONDS) {
                this.autoSaveTimer = 0;
                this.saveActiveRun();
            }

            const speedScale = (1 + Math.min(0.55, this.elapsed * 0.007)) * (this.rushActive ? 1.25 : 1.0);
            this.scrollOffset += 105 * speedScale * dt;

            // Grand Ending Trigger: 10s of active play after +1 Heart (200,000) unlocked while !endingSeen
            if (this.progress.unlockedExtraHeart && !this.progress.endingSeen) {
                if (!this.endingGiftSequence) {
                    this.endingDelayTimer += dt;
                    if (this.endingDelayTimer >= ENDING_DELAY_AFTER_HEART_SECONDS) {
                        this.startEndingGiftSequence();
                    }
                } else {
                    const hasGift = this.questions.some(function (q) { return q.kind === 'gift'; });
                    if (!hasGift) {
                        this.giftRespawnTimer -= dt;
                        if (this.giftRespawnTimer <= 0) {
                            this.spawnGiftBox();
                        }
                    }
                }
            }

            // Family Rush ("නෑගම් රශ්!") periodic ~10s mini-wave (paused during Gift Box sequence)
            if (!this.endingGiftSequence) {
                if (this.rushActive) {
                    this.rushTimer -= dt;
                    if (this.rushTimer <= 0) {
                        this.rushActive = false;
                        this.nextRushAt = this.elapsed + RUSH_COOLDOWN_MIN_SECONDS + Math.random() * (RUSH_COOLDOWN_MAX_SECONDS - RUSH_COOLDOWN_MIN_SECONDS);
                        if (this.rushBannerEl) this.rushBannerEl.classList.add('hidden');
                        if (this.stageFrameEl) this.stageFrameEl.classList.remove('rush-active');
                    }
                } else if (this.elapsed >= this.nextRushAt) {
                    this.rushActive = true;
                    this.rushTimer = RUSH_DURATION_SECONDS;
                    if (this.rushBannerEl) {
                        this.rushBannerEl.textContent = this.getLangPack().rushBanner;
                        this.rushBannerEl.classList.remove('hidden');
                    }
                    if (this.stageFrameEl) this.stageFrameEl.classList.add('rush-active');
                    this.audio.playRushStart();
                    this.vibrate([20, 30, 20]);
                }
            }

            // Lightweight streak golden border glow pulse
            if (this.streakGlowTimer > 0) {
                this.streakGlowTimer = Math.max(0, this.streakGlowTimer - dt);
                if (this.streakGlowTimer === 0 && this.stageFrameEl) {
                    this.stageFrameEl.classList.remove('streak-glow');
                }
            }

            if (this.shakeTimer > 0) {
                this.shakeTimer = Math.max(0, this.shakeTimer - dt);
            }
            if (this.readyFlashTimer > 0) {
                this.readyFlashTimer = Math.max(0, this.readyFlashTimer - dt);
            }

            for (let l = 0; l < this.speakerThrowTimers.length; l++) {
                if (this.speakerThrowTimers[l] > 0) {
                    this.speakerThrowTimers[l] = Math.max(0, this.speakerThrowTimers[l] - dt);
                    if (this.speakerThrowTimers[l] === 0) {
                        this.speakerThrowKinds[l] = null;
                    }
                }
            }

            this.player.y += (this.player.targetY - this.player.y) * Math.min(1, dt * 18);
            this.player.tilt += (0 - this.player.tilt) * Math.min(1, dt * 12);
            this.player.squashX += (1 - this.player.squashX) * Math.min(1, dt * 12);
            this.player.squashY += (1 - this.player.squashY) * Math.min(1, dt * 12);

            if (this.player.hitTimer > 0) this.player.hitTimer = Math.max(0, this.player.hitTimer - dt);
            if (this.player.happyTimer > 0) this.player.happyTimer = Math.max(0, this.player.happyTimer - dt);

            if (this.player.isDucking) {
                this.player.duckTimer -= dt;
                if (this.player.duckTimer <= 0) {
                    this.player.isDucking = false;
                    this.player.duckTimer = 0;
                    this.player.duckCooldown = DUCK_COOLDOWN_SECONDS;
                }
            } else if (this.player.duckCooldown > 0) {
                const prev = this.player.duckCooldown;
                this.player.duckCooldown = Math.max(0, this.player.duckCooldown - dt);
                if (prev > 0 && this.player.duckCooldown === 0) {
                    this.readyFlashTimer = 0.65;
                }
            }

            if (this.player.invulnerableTimer > 0) {
                this.player.invulnerableTimer = Math.max(0, this.player.invulnerableTimer - dt);
            }

            if (!this.endingGiftSequence) {
                this.spawnTimer += dt;
                if (this.spawnTimer >= this.nextSpawnDelay) {
                    this.spawnTimer = 0;
                    this.nextSpawnDelay = this.computeNextSpawnDelay();
                    this.spawnWave();
                }
            }

            let dangerDetected = false;
            for (let i = 0; i < this.questions.length; i++) {
                const q = this.questions[i];
                q.x -= q.speed * dt;

                if (q.fading) {
                    q.fadeAlpha = Math.max(0, (typeof q.fadeAlpha === 'number' ? q.fadeAlpha : 1) - dt * 2.2);
                    if (q.fadeAlpha <= 0) q.x = -340;
                    continue;
                }

                if (q.kind === 'gift') {
                    const gdx = Math.abs(q.x - this.player.x);
                    const gdy = Math.abs(q.y - this.player.y);
                    // Generous unmissable pickup tolerance around center lane
                    if (gdx < 82 && gdy < 76) {
                        this.triggerGrandEnding(false);
                        return;
                    }
                    if (!q.passedPlayer && q.x < this.player.x - 140) {
                        q.passedPlayer = true;
                        q.x = -340;
                        this.giftRespawnTimer = 2.5;
                    }
                    continue;
                }

                if (q.resolved) continue;

                if (q.kind === 'bad' && q.lane === this.player.lane && q.x > this.player.x && q.x - this.player.x < 280) {
                    dangerDetected = true;
                }

                const dx = Math.abs(q.x - this.player.x);
                const sameLane = q.lane === this.player.lane;

                if (q.kind === 'powerup') {
                    if (sameLane && dx < 68) {
                        q.resolved = true;
                        const L = this.getLangPack();
                        if (q.powerupKind === 'heal') {
                            this.player.health = Math.min(this.player.maxHealth, this.player.health + 1);
                            this.spawnPopup(this.player.x + 16, this.player.y - 54, L.powerupHealPopup, '#e11d48');
                            this.spawnBurst(this.player.x + 8, this.player.y - 10, '#fb7185', 14);
                        } else if (q.powerupKind === 'shield') {
                            this.player.hasShield = true;
                            this.spawnPopup(this.player.x + 16, this.player.y - 54, L.powerupShieldPopup, '#0891b2');
                            this.spawnBurst(this.player.x + 8, this.player.y - 10, '#22d3ee', 14);
                        } else if (q.powerupKind === 'battery') {
                            this.player.duckCooldown = 0;
                            this.readyFlashTimer = 0.65;
                            this.spawnPopup(this.player.x + 16, this.player.y - 54, L.powerupBatteryPopup, '#ca8a04');
                            this.spawnBurst(this.player.x + 8, this.player.y - 10, '#facc15', 16);
                        }
                        this.audio.playPowerup(q.powerupKind);
                        this.vibrate(30);
                        q.x = -340;
                        this.saveActiveRun();
                    } else if (!q.passedPlayer && q.x < this.player.x - 95) {
                        q.passedPlayer = true;
                        q.resolved = true;
                    }
                    continue;
                }

                if (q.kind === 'good') {
                    // Good collected: +1,000 to run score & cumulative totalScore
                    if (sameLane && dx < 68 && !this.player.isDucking) {
                        q.resolved = true;
                        this.collectedCount++;
                        this.streak++;
                        this.checkStreakMilestone();
                        this.score += GOOD_POINTS;
                        this.progress.totalScore += GOOD_POINTS;
                        this.progressDirty = true;
                        this.checkUnlocks();
                        this.updateProgressUI();

                        this.player.happyTimer = 0.55;
                        this.spawnPopup(
                            this.player.x + 16,
                            this.player.y - 54,
                            pickRandom(this.getLangPack().goodCallouts) + ' +' + formatNumber(GOOD_POINTS),
                            '#047857'
                        );
                        this.spawnBurst(this.player.x + 8, this.player.y - 12, '#fbbf24', 12);
                        this.audio.playGoodCollect(this.streak);
                        q.x = -340;
                    } else if (!q.passedPlayer && q.x < this.player.x - 95) {
                        // Missed good: NO heart loss, NO streak penalty
                        q.passedPlayer = true;
                        q.resolved = true;
                    }
                } else {
                    if (sameLane && dx < 72) {
                        if (this.player.isDucking) {
                            // Bad dodged/ducked under: 0 score points, keep streak visual counter alive
                            q.resolved = true;
                            this.dodgedCount++;
                            this.streak++;
                            this.checkStreakMilestone();
                            this.spawnPopup(
                                this.player.x + 16,
                                this.player.y - 54,
                                pickRandom(this.getLangPack().dodgeCallouts),
                                '#0f766e'
                            );
                            this.spawnBurst(this.player.x + 10, this.player.y - 10, '#10b981', 10);
                            this.audio.playDodgeSuccess(this.streak);
                        } else if (dx < 52 && this.player.invulnerableTimer <= 0) {
                            q.resolved = true;
                            // Airplane Mode 1-hit shield blocks damage & penalty!
                            if (this.player.hasShield) {
                                this.player.hasShield = false;
                                this.player.invulnerableTimer = 0.9;
                                this.spawnPopup(
                                    this.player.x + 16,
                                    this.player.y - 54,
                                    this.getLangPack().powerupShieldBlock,
                                    '#0891b2'
                                );
                                this.spawnBurst(this.player.x + 6, this.player.y - 8, '#22d3ee', 16);
                                this.audio.playShieldBreak();
                                this.vibrate([25, 20, 25]);
                                q.x = -340;
                                this.saveActiveRun();
                                continue;
                            }

                            // Bad hit: -1 heart AND -1,000 from both run score and totalScore (clamped >= 0)
                            this.player.health = Math.max(0, this.player.health - 1);
                            this.streak = 0;
                            this.score = Math.max(0, this.score - BAD_HIT_PENALTY);
                            this.progress.totalScore = Math.max(0, this.progress.totalScore - BAD_HIT_PENALTY);
                            safeSetJSON(PROGRESS_KEY, this.progress);
                            this.updateProgressUI();

                            this.player.invulnerableTimer = RESUME_GRACE_SECONDS;
                            this.player.hitTimer = 0.35;
                            this.shakeTimer = 0.25;
                            this.shakeStrength = 7;
                            this.spawnPopup(
                                this.player.x + 16,
                                this.player.y - 54,
                                '-' + formatNumber(BAD_HIT_PENALTY) + ' / -1 ❤️',
                                '#dc2626'
                            );
                            this.spawnBurst(this.player.x, this.player.y - 10, '#ef4444', 12);
                            this.audio.playHit();
                            this.vibrate([40, 30, 55]);
                            q.x = -340;

                            if (this.player.health <= 0) {
                                this.updateHUD();
                                this.endGame();
                                return;
                            }
                            this.saveActiveRun();
                        }
                    } else if (!q.passedPlayer && q.x < this.player.x - 95) {
                        q.passedPlayer = true;
                        q.resolved = true;
                        if (!sameLane) {
                            // Sidestepped bad question: 0 score points, keep streak visual alive
                            this.dodgedCount++;
                            this.streak++;
                            this.checkStreakMilestone();
                            this.spawnPopup(
                                this.player.x + 20,
                                this.player.y - 46,
                                pickRandom(this.getLangPack().sidestepCallouts),
                                '#0369a1'
                            );
                            this.audio.playSidestep();
                        }
                    }
                }
            }
            this.player.inDanger = dangerDetected;

            for (let i = this.questions.length - 1; i >= 0; i--) {
                if (this.questions[i].x <= -280) {
                    this.questions.splice(i, 1);
                }
            }

            for (let i = this.popups.length - 1; i >= 0; i--) {
                this.popups[i].y -= 48 * dt;
                this.popups[i].timer -= dt;
                if (this.popups[i].timer <= 0) {
                    this.popups.splice(i, 1);
                }
            }

            for (let i = this.particles.length - 1; i >= 0; i--) {
                const pt = this.particles[i];
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                pt.timer -= dt;
                if (pt.timer <= 0) {
                    this.particles.splice(i, 1);
                }
            }

            this.updateHUD();
        }

        checkStreakMilestone() {
            if (this.streak > 0 && this.streak % 5 === 0) {
                this.streakGlowTimer = 0.7;
                if (this.stageFrameEl) {
                    const el = this.stageFrameEl;
                    el.classList.remove('streak-glow');
                    global.requestAnimationFrame(function () {
                        el.classList.add('streak-glow');
                    });
                }
                this.showToast(this.getLangPack().streakToastPrefix + this.streak);
                this.audio.playStreakMilestone();
            }
        }

        updateHUD() {
            const c = this.hudCache;
            const best = Math.max(this.highScores[this.selectedMode] || 0, this.score);
            if (c.score !== this.score) {
                c.score = this.score;
                this.scoreEl.textContent = formatNumber(this.score);
            }
            if (c.best !== best) {
                c.best = best;
                this.highScoreEl.textContent = formatNumber(best);
            }
            if (c.combo !== this.streak) {
                c.combo = this.streak;
                this.comboEl.textContent = this.streak > 0 ? this.streak + ' 🔥' : '0';
            }

            const heartsKey = this.player.health + '/' + this.player.maxHealth;
            if (c.hearts !== heartsKey) {
                c.hearts = heartsKey;
                let heartsStr = '';
                for (let i = 0; i < this.player.maxHealth; i++) {
                    heartsStr += i < this.player.health
                        ? '<span class="heart active">❤️</span>'
                        : '<span class="heart lost">🤍</span>';
                }
                this.heartsEl.innerHTML = heartsStr;
            }

            const L = this.getLangPack();
            const isNarrowLand = global.innerHeight <= 540 && global.innerWidth > global.innerHeight;
            let dodgeClass;
            let dodgeWidth;
            let dodgeLabel;
            let duckCooling;
            let duckText;
            let readyFlash = false;

            if (this.player.isDucking) {
                const pct = Math.max(0, (this.player.duckTimer / this.player.duckDuration) * 100);
                dodgeWidth = pct.toFixed(1) + '%';
                dodgeClass = 'dodge-fill active';
                dodgeLabel = isNarrowLand ? 'Active!' : L.dodgeActive;
                duckCooling = true;
                duckText = L.btnDuckActive;
            } else if (this.player.duckCooldown > 0) {
                const readyPct = Math.max(0, Math.min(100, (1 - this.player.duckCooldown / this.player.duckCooldownDuration) * 100));
                const secsLeft = this.player.duckCooldown.toFixed(1);
                dodgeWidth = readyPct.toFixed(1) + '%';
                dodgeClass = 'dodge-fill cooling';
                dodgeLabel = isNarrowLand ? (secsLeft + 's') : (L.dodgeCooling + ' ' + secsLeft + 's');
                duckCooling = true;
                duckText = '⏳ ' + secsLeft + 's';
            } else {
                dodgeWidth = '100%';
                dodgeClass = 'dodge-fill ready';
                dodgeLabel = isNarrowLand ? 'Shield ✓' : L.dodgeReady;
                duckCooling = false;
                duckText = L.btnDuckReady;
                readyFlash = this.readyFlashTimer > 0;
            }

            if (c.dodgeWidth !== dodgeWidth) {
                c.dodgeWidth = dodgeWidth;
                this.dodgeBarEl.style.width = dodgeWidth;
            }
            if (c.dodgeClass !== dodgeClass) {
                c.dodgeClass = dodgeClass;
                this.dodgeBarEl.className = dodgeClass;
            }
            if (c.dodgeLabel !== dodgeLabel) {
                c.dodgeLabel = dodgeLabel;
                this.dodgeLabelEl.textContent = dodgeLabel;
            }
            if (c.duckCooling !== duckCooling) {
                c.duckCooling = duckCooling;
                this.duckBtn.classList.toggle('cooling', duckCooling);
            }
            if (c.duckText !== duckText) {
                c.duckText = duckText;
                this.duckBtn.textContent = duckText;
            }
            if (this.dodgeMeterEl && c.readyFlash !== readyFlash) {
                c.readyFlash = readyFlash;
                this.dodgeMeterEl.classList.toggle('ready-flash', readyFlash);
            }
        }

        render() {
            const ctx = this.ctx;
            const R = global.NandaRenderer;
            const cfg = this.getModeConfig();
            const allSpeakers = ['auntie', 'couple', 'friend'];

            ctx.save();
            if (this.state === 'playing' && this.shakeTimer > 0) {
                const sx = (Math.random() - 0.5) * this.shakeStrength * 2;
                const sy = (Math.random() - 0.5) * this.shakeStrength * 2;
                ctx.translate(sx, sy);
            }

            if (this.state === 'ending') {
                R.drawEndingScene(
                    ctx,
                    LOGICAL_WIDTH,
                    LOGICAL_HEIGHT,
                    LANES,
                    LANE_HEIGHT,
                    this.player,
                    this.settings.bgTheme,
                    this.scrollOffset,
                    this.animTime,
                    this.particles,
                    this.endingTime
                );
                ctx.restore();
                return;
            }

            R.drawBackground(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, this.scrollOffset, cfg.tint, this.settings.bgTheme, this.animTime);
            R.drawAmbientLife(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, this.settings.bgTheme, this.animTime);
            R.drawLanes(ctx, LOGICAL_WIDTH, LOGICAL_HEIGHT, LANES, LANE_HEIGHT, this.scrollOffset, this.player.lane, this.settings.bgTheme);

            for (let l = 0; l < LANES.length; l++) {
                const speakerType = this.selectedMode === 'all' ? allSpeakers[l] : this.selectedMode;
                const throwKind = this.speakerThrowTimers[l] > 0 ? this.speakerThrowKinds[l] : null;
                R.drawSpeaker(ctx, SPEAKER_X, LANES[l], speakerType, throwKind, this.animTime + l * 0.7);
            }

            R.drawPlayer(ctx, this.player, this.animTime);

            const showSpeakerTag = this.selectedMode === 'all';
            for (let i = 0; i < this.questions.length; i++) {
                const q = this.questions[i];
                if (q.kind === 'gift') {
                    R.drawGiftBox(ctx, q, this.animTime);
                } else if (q.kind === 'powerup') {
                    R.drawPowerupBubble(ctx, q, this.animTime);
                } else {
                    R.drawSpeechBubble(ctx, q, showSpeakerTag, this.animTime);
                }
            }

            R.drawConfetti(ctx, this.particles);
            R.drawFloatingTexts(ctx, this.popups);

            ctx.restore();
        }

        loop(now) {
            if (this.lastTime === null) {
                this.lastTime = now;
            }
            const rawDt = (now - this.lastTime) / 1000;
            this.lastTime = now;
            const dt = Math.min(Math.max(rawDt, 0), 0.05);

            this.update(dt);
            this.updateCreditsScroll(dt);
            this.render();
            this.renderVisiblePreviews(this.animTime);

            const self = this;
            global.requestAnimationFrame(function (nextNow) {
                self.loop(nextNow);
            });
        }
    }

    global.addEventListener('DOMContentLoaded', function () {
        new NandaDodgeGame();
    });
})(window);
