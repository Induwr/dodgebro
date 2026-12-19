(function (global) {
    'use strict';

    const UI_STRINGS = {
        si: {
            docTitle: 'බේරියන්! — ප්‍රශ්න වලින් බේරෙන්න',
            appTitle: 'බේරියන්!',
            appSubtitle: 'ප්‍රශ්න වලින් බේරෙන්න',
            btnPauseAria: 'Pause',
            btnMuteAria: 'ශබ්දය නවත්තන්න',
            btnUnmuteAria: 'ශබ්දය දාන්න',
            btnSettingsAria: 'Settings',

            progressTotalLabel: 'මුළු ලකුණු:',
            milestoneHero: '100,000 සුපිරි වීරයා',
            milestoneHeart: '200,000 +1 හදවත',

            hudScore: 'වටයේ ලකුණු',
            hudStreak: 'Streak',
            hudBest: 'හොඳම',
            hudHearts: 'සිතේ ඉවසීම',

            dodgeReady: 'Dodge සූදානම්! (Space)',
            dodgeActive: 'Phone බලනවා... 📱',
            dodgeCooling: 'සූදානම් වෙමින්...',
            duckLabelNormal: 'Phone බලනවා 📱',
            duckLabelGirl: 'Phone බලනවා 📱',
            duckLabelHero: 'වීරයා Phone බලනවා! 📱',

            btnContinue: '▶ දිගටම කරන්න (Continue)',
            modeLabels: {
                auntie: 'නැන්දම්මා අහන ප්‍රශ්න',
                couple: 'ආදර ජෝඩු ප්‍රශ්න',
                friend: 'යාළුවා අහන ප්‍රශ්න',
                all: 'ඔක්කොම එකට'
            },
            modeShort: {
                auntie: 'නැන්දම්මා',
                couple: 'ආදරවන්තයා',
                friend: 'යාළුවා',
                all: 'ඔක්කොම'
            },
            modeBadges: {
                auntie: 'තේ වෙලාව 🍵',
                couple: 'චැට් වෙලාව 💬',
                friend: 'ආතල් වෙලාව 😎',
                all: 'මිශ්‍ර වටය 🎲'
            },
            modeTags: {
                auntie: 'තේ වෙලාව 🍵',
                couple: 'චැට් වෙලාව 💬',
                friend: 'ආතල් වෙලාව 😎',
                all: 'මිශ්‍ර වටය 🎲 (120)'
            },
            speakerLabels: {
                auntie: 'නැන්දම්මා',
                couple: 'ආදරවන්තයා',
                friend: 'යාළුවා',
                all: 'මිශ්‍ර'
            },

            avatarLabel: 'චරිතය:',
            avatarDefault: '🧑 ඩොජ් බෝයි',
            avatarGirl: '👧 ඩොජ් ගර්ල්',
            avatarGirlShort: 'ඩොජ් ගර්ල්',
            avatarBoyShort: 'ඩොජ් බෝයි',
            avatarHero: '⚡ සුපිරි වීරයා',
            avatarHeroShort: 'සුපිරි වීරයා',
            avatarLockHint: '🔒 100,000',
            charactersSectionTitle: '🎭 චරිත & Unlocks',
            cardSelected: 'තෝරාගෙන ඇත ✓',
            cardSelect: 'තෝරන්න',
            cardLockedHero: '🔒 100,000',
            cardLockedHeart: '🔒 200,000',
            cardHeartTitle: '+1 හදවත',
            cardHeartActive: '✅ Active (4 ❤️)',
            toastHeroLocked: '🔒 ලකුණු 100,000ක් සම්පූර්ණ කරලා unlock කරගන්න!',
            toastHeartLocked: '🔒 ලකුණු 200,000ක් සම්පූර්ණ කරලා +1 හදවත unlock කරගන්න!',

            tipGood: '<strong>කොළ ප්‍රශ්න (★)</strong> → ඒ lane එකේම කෙළින් ඉන්න: <strong>+1,000</strong>!',
            tipBad: '<strong>රතු ප්‍රශ්න (!)</strong> → වැදුණොත් <strong>-1,000</strong> සහ <strong>-1 ❤️</strong>! Lane මාරු / <kbd>Space</kbd> Phone බලන්න ({cooldown}s recharge).',
            tipUnlocks: '🎯 <strong>100,000</strong> = සුපිරි වීරයා · <strong>200,000</strong> = +1 හදවත · Power-ups &amp; Auto-save තියෙනවා!',

            btnStart: 'සෙල්ලම් කරමු! ▶',
            btnResetLink: 'මුල ඉඳලාම Reset',

            pauseTitle: 'තේ බොන්න නැවතුණා ☕',
            pauseSubtitle: 'Progress auto-save වෙලා තියෙනවා.',
            btnResume: 'දිගටම Play කරන්න',
            btnSaveExit: 'Save කරලා Exit වෙන්න',
            btnNewRun: 'අලුත් වටයක් (New Run)',

            newRecordBadge: '🏆 අලුත් වාර්තාවක්!',
            gameOverTitle: 'අහුවුණා බන්! 😅',
            statScore: 'ලකුණු',
            statBest: 'හොඳම',
            statDodged: 'බේරුණා',
            statCollected: 'කොළ ★',
            btnRestart: 'ආයෙ සෙල්ලම් කරමු! ↻',
            btnChangeMode: 'Mode මාරු කරන්න',

            resetTitle: 'සියල්ල Reset කරන්නද? ⚠️',
            resetBody: 'මුළු ලකුණු, unlocks, saved game, සහ high scores සියල්ල 0 කරලා මුල ඉඳලාම පටන් ගන්නද?',
            btnResetConfirm: 'ඔව්, Reset කරන්න',
            btnResetCancel: 'නැහැ, ආපසු',

            settingsTitle: '⚙️ Settings',
            musicVolLabel: '🎵 Music Volume',
            sfxVolLabel: '🔊 SFX Volume',
            mutedText: 'Muted',
            musicTrackLabel: '🎶 BG Music Track',
            trackTea: '🍵 Tea Lo-fi',
            trackForest: '🌿 Forest (කුරුලු හඬ)',
            trackNight: '🌙 Night (රැහැයියෝ + බකමූණෝ)',
            trackOff: '🔇 Off',
            bgThemeLabel: '🖼️ Background Theme',
            themeHome: '🏠 Home',
            themeCity: '🌆 City',
            themeNight: '🌙 Night',
            themeForest: '🌲 Forest',
            themeBeach: '🏖️ Beach',
            langLabel: '🌐 Language / භාෂාව',
            hapticsLabel: '📳 Vibration / කම්පනය',
            hapticsOn: 'On',
            hapticsOff: 'Off',
            btnCredits: '📜 Credits & නිර්මාණ විස්තර',
            btnReplayEnding: '🎁 අවසාන දර්ශනය',
            btnSettingsDone: 'හරි (Done)',

            giftTag: 'තෑග්ග!',
            endingTitle: '🎉 ඔයා දින්නා!',
            endingSubtitle: 'ප්‍රශ්නවලින් බේරිලා, අභියෝග ජයගෙන ඔයා ජීවිතය දින්නා!',
            endingContinueBtn: 'දිගටම Play කරන්න',
            endingCreditsBtn: '📜 Credits බලන්න',
            endingResetBtn: '🔄 මුල ඉඳලා Reset',

            btnUp: '▲ උඩට',
            btnDown: '▼ යටට',
            btnDuckReady: '📱 Phone බලන්න! (Dodge)',
            btnDuckActive: '📱 Phone බලනවා...',
            footerHtml: '<kbd>↑/↓</kbd> · <kbd>W/S</kbd> Lane · <kbd>Space</kbd> Dodge ({cooldown}s) · <span class="legend-bad">● රතු = -1,000 / -1❤️</span> · <span class="legend-good">● කොළ = +1,000</span>',

            powerupHealLabel: 'තේ / කැවුම්',
            powerupHealPopup: '+1 ❤️ තේ / කැවුම්!',
            powerupShieldLabel: 'Airplane Mode',
            powerupShieldPopup: '🛡️ Airplane Mode Active!',
            powerupShieldBlock: '🛡️ Blocked!',
            powerupBatteryLabel: 'Battery 100%',
            powerupBatteryPopup: '⚡ Battery 100%! Ready!',
            rushBanner: '⚡ නෑගම් රශ්!',
            streakToastPrefix: '🔥 සුපිරි Streak! x',

            btnChallengeFriends: '📲 යාළුවන්ට Challenge කරන්න!',
            shareModalTitle: '📲 Share Score Card',
            btnShareNow: '📲 Share',
            btnDownloadPng: '⬇️ Download PNG',
            btnCopyText: '📋 Copy Text',
            btnCloseShare: '✕ Close',
            shareCopiedToast: '📋 Challenge text copy වුණා!',
            shareDownloadedToast: '🖼️ Score Card PNG download වුණා!',
            shareFilename: 'beriyan-score.png',
            shareCardHeader: 'බේරියන්! • DodgeBro!',
            shareCardSub: 'ප්‍රශ්න වලින් බේරෙන්න',
            shareCardTotalLabel: 'මුළු ලකුණු',
            shareCardCta: 'මගේ score එක beat කරලා පෙන්නන්න! 🔥',

            resumePopup: 'දිගටම Play කරමු! (Safe 1.2s)',
            toastHeroUnlock: '🎉 සුපිරි වීරයා Unlock වුණා! Avatar Toggle එකෙන් තෝරන්න!',
            toastHeartUnlock: '💖 +1 අමතර හදවතක් Unlock වුණා! (Max 4 ❤️)',
            toastResetDone: '🔄 සියල්ල 0 කරලා මුල ඉඳලාම සූදානම්!',

            creditsPause: '⏸ Pause',
            creditsResume: '▶ Resume',
            creditsReplay: '↻ Replay',
            creditsMusicOn: '🎵 Music: On',
            creditsMusicOff: '🔇 Music: Off',
            creditsClose: '✕ Close',
            creditsTagline: 'පවුලේ උත්සවේකදී හිනා වෙවී බේරෙන්න හදපු මුල් සිංහල Arcade Game එකක්',
            creditsSections: [
                {
                    heading: '👑 නිර්මාණ අයිතිය සහ සංකල්පය',
                    lines: [
                        'සංකල්පය, ක්‍රීඩා සැලසුම, සිංහල හාස්‍යය & Brand Identity: <strong>I.$.I</strong>',
                        '<strong>© 2026 I.$.I</strong> — මුල් අදහස, සිංහල/ඉංග්‍රීසි ප්‍රශ්න එකතුව සහ Brand ලකුණේ නිර්මාණ අයිතිය <strong>I.$.I</strong> සතුයි.'
                    ]
                },
                {
                    heading: '🤖 භාවිත කළ AI Agents & මෙවලම්',
                    lines: [
                        '💻 <strong>Antigravity CLI (agy v1.6.1)</strong> — game code, refactor සහ PWA structure ගොඩනැගීම &amp; verify කිරීම කළ terminal AI coding agent',
                        '🧠 <strong>Gemini Helium (High)</strong> — <code>agy</code> ඇතුළේ ක්‍රියාත්මක වුණු active agent reasoning model එක',
                        '✨ <strong>GEMINI PRO</strong> — creative design partner, prompt architecture, සිංහල/ඉංග්‍රීසි මගපෙන්වීම &amp; balance tuning',
                        '🔎 <strong>REA (rea-agents@7.2.0)</strong> — static JavaScript inspection &amp; Evidence bundle workflow (<code>ev_82830bc...</code>)',
                        '⚙️ <strong>Node.js (v26.15.1)</strong> — local CLI verification &amp; syntax checks (<code>node --check</code>)',
                        '<em>AI Agent + Human Creator සහයෝගයෙන් මුල සිටම ගොඩනැගූ project එකකි.</em>'
                    ]
                },
                {
                    heading: '🛠️ අපි මේ Game එක හදපු විදිය',
                    lines: [
                        '🎨 <strong>HTML5 Canvas 2D + Vanilla JavaScript</strong> — බාහිර images නැතුව 100% procedural චරිත 3ක්, background themes 5ක් &amp; සුපිරි වීරයා',
                        '🎧 <strong>Web Audio API</strong> — 100% Copyright-Free සංගීතය (Tea Lo-fi, කුරුලු හඬ සහිත Forest, රැහැයියෝ &amp; බකමූණෝ සහිත Night) සහ SFX',
                        '📲 <strong>PWA (Manifest + Service Worker)</strong> — Phone සහ PC වල Offline play &amp; install හැකියාව'
                    ]
                },
                {
                    heading: '⚖️ License &amp; අවංක ස්තූතිය',
                    lines: [
                        'ඉගෙනුම් ආදර්ශයක් ලෙස භාවිත කළේ <strong>paddo/magpie-swoop</strong> (<strong>MIT License</strong>) — කිසිදු කේතයක් copy නොකර, dodge gameplay මූලධර්ම ඉගෙනගෙන මුල සිටම අලුතින් ලියන ලදී.',
                        'මෙය මිනිස් නිර්මාණශීලීත්වය + <strong>GEMINI PRO</strong> + <strong>REA</strong> එක්ව නිර්මාණය කළ ඉගෙනුම් සහ විනෝදාස්වාද නිර්මාණයකි.',
                        'Audio &amp; Visuals: 100% Original procedural code (තෙවන පාර්ශවීය MP3 හෝ copyrighted character logos භාවිත කර නැත).'
                    ]
                },
                {
                    heading: '🙏 විශේෂ ස්තූතිය',
                    lines: [
                        'මේක play කරලා හිනා වුණු, support කරපු හැම යාළුවෙක්ටම සහ පවුලේ අයට! ❤️'
                    ]
                }
            ],
            creditsClosingCard: {
                heading: '💡 මේ ක්‍රීඩාවේ සැබෑ අරුත',
                body: 'මේ ක්‍රීඩාවෙන් අපි හිනාවෙලා, විහිළුවට වගේ ප්‍රශ්නවලින් බේරුණාට, ඇත්ත ජීවිතයේදී ප්‍රශ්න කියන්නේ අපි හැමෝටම පොදු දෙයක්. 🌧️💛 ප්‍රශ්න නැති, අභියෝග නැති ජීවිතයකින් කිසිම වැඩක්වත් රසයක්වත් නැහැ — ඒක කිසිම ගැම්මක් නැති හිස් පිටුවක් වගෙයි. 📖✨ අපි හැමෝටම හිතාගන්නවත් බැරි අමාරු කාල, හදවතට බර අමාරු ප්‍රශ්න හම්බවෙනවා. හැබැයි කවදාවත් ඒවාට බයේ පැනලා යන්නේ නැතුව, පොඩි හිනාවක් එක්ක හිතේ ශක්තියෙන් මුහුණ දෙන්න! 💪😊 මොකද අද ඔයාට එන අමාරුම ප්‍රශ්න තමයි, හෙට ඔයාව තවත් ලස්සන, තවත් ශක්තිමත් මනුස්සයෙක් කරන්නේ. 🔥🌈❤️',
                quote: 'දේවල් අමාරු වෙන්නේ අපි නිර්භීත නොවන නිසයි. — සෙනෙකා'
            },
            creditsSignature: 'Play. Laugh. Dodge.',
            finaleWords: 'Play. Laugh. Dodge.',

            dodgeCallouts: ['බේරුණා!', 'Phone බැලුවා!', 'සූපිරි!', 'නියමයි!', 'කතාව මාරු කළා!', 'Escape!'],
            sidestepCallouts: ['ලස්සනට මගහැරියා!', 'ෂේප්!', 'Good!'],
            goodCallouts: ['නියමයි!', 'සුපිරි!', 'Bonus!', 'ලස්සනයි!', 'වැඩේ ගොඩ!'],
            hitCallouts: ['අහුවුණා!', 'ලොකු අවුලක්!', 'අයියෝ!', 'ගොඩ යන්න බෑ!'],
            gameOverQuips: {
                auntie: [
                    'අම්මා කතා කරනවා වගේ කියලා මාරු වෙන්න තිබුණා!',
                    'ප්ලේන් ටී එකක් බීලා ආයෙ උත්සාහ කරමු!',
                    'නැන්දම්මා අද ලොකු සූදානමකින් ඇවිත්!'
                ],
                couple: [
                    'Typing... කියලා තියලා ෂේප් වෙන්න තිබුණා!',
                    'චොකලට් එකක් අරන් ආයෙ චැට් එකට එමු!',
                    'Seen කරලා නිහඬ වුණ නිසා තමයි අහුවුණේ!'
                ],
                friend: [
                    'Phone එකේ battery බැස්සා කියලා ෂේප් වෙන්න තිබුණා!',
                    'කොත්තු එකක් කාලා ආයෙ මැච් එක ගහමු!',
                    'යාළුවා අද පොල්ලෙන් ගහලා තියෙන්නේ!'
                ],
                all: [
                    'තුන් දෙනාම එකපාර ඇවිත් — ලොකු මිෂන් එකක්!',
                    'තේ එකක් බීලා, චොකලට් කාලා ආයෙ උත්සාහ කරමු!',
                    'මේ වටේ තමයි නියම ආතල් එක!'
                ]
            }
        },
        en: {
            docTitle: 'DodgeBro! — Dodge the Drama',
            appTitle: 'DodgeBro!',
            appSubtitle: 'Dodge the Drama',
            btnPauseAria: 'Pause',
            btnMuteAria: 'Mute Audio',
            btnUnmuteAria: 'Unmute Audio',
            btnSettingsAria: 'Settings',

            progressTotalLabel: 'Total Score:',
            milestoneHero: '100,000 Super Hero',
            milestoneHeart: '200,000 +1 Heart',

            hudScore: 'Run Score',
            hudStreak: 'Streak',
            hudBest: 'Best',
            hudHearts: 'Patience',

            dodgeReady: 'Dodge Ready! (Space)',
            dodgeActive: 'Checking phone... 📱',
            dodgeCooling: 'Recharging...',
            duckLabelNormal: 'Checking phone 📱',
            duckLabelGirl: 'Checking phone 📱',
            duckLabelHero: 'Hero on phone! 📱',

            btnContinue: '▶ Continue Run',
            modeLabels: {
                auntie: 'Auntie Questions',
                couple: 'Couple Questions',
                friend: 'Best Friend Questions',
                all: 'All Mixed Together'
            },
            modeShort: {
                auntie: 'Auntie',
                couple: 'Partner',
                friend: 'Friend',
                all: 'Mixed'
            },
            modeBadges: {
                auntie: 'Tea Time 🍵',
                couple: 'Chat Time 💬',
                friend: 'Fun Time 😎',
                all: 'Mix Round 🎲'
            },
            modeTags: {
                auntie: 'Tea Time 🍵',
                couple: 'Chat Time 💬',
                friend: 'Fun Time 😎',
                all: 'Mix Round 🎲 (120)'
            },
            speakerLabels: {
                auntie: 'Auntie',
                couple: 'Partner',
                friend: 'Friend',
                all: 'Mixed'
            },

            avatarLabel: 'Avatar:',
            avatarDefault: '🧑 Dodge Boy',
            avatarGirl: '👧 Dodge Girl',
            avatarGirlShort: 'Dodge Girl',
            avatarBoyShort: 'Dodge Boy',
            avatarHero: '⚡ Super Hero',
            avatarHeroShort: 'Super Hero',
            avatarLockHint: '🔒 100,000',
            charactersSectionTitle: '🎭 Characters & Unlocks',
            cardSelected: 'Selected ✓',
            cardSelect: 'Select',
            cardLockedHero: '🔒 100,000',
            cardLockedHeart: '🔒 200,000',
            cardHeartTitle: '+1 Heart',
            cardHeartActive: '✅ Active (4 ❤️)',
            toastHeroLocked: '🔒 Reach 100,000 total score to unlock Super Hero!',
            toastHeartLocked: '🔒 Reach 200,000 total score to unlock +1 Heart!',

            tipGood: '<strong>Green bubbles (★)</strong> → Stay upright in that lane: <strong>+1,000</strong>!',
            tipBad: '<strong>Red bubbles (!)</strong> → Getting hit costs <strong>-1,000</strong> &amp; <strong>-1 ❤️</strong>! Switch lanes / <kbd>Space</kbd> check phone ({cooldown}s recharge).',
            tipUnlocks: '🎯 <strong>100,000</strong> = Super Hero · <strong>200,000</strong> = +1 Heart · Power-ups &amp; Auto-save included!',

            btnStart: 'Play Now! ▶',
            btnResetLink: 'Full Reset',

            pauseTitle: 'Tea Break ☕',
            pauseSubtitle: 'Your progress is auto-saved.',
            btnResume: 'Resume Game',
            btnSaveExit: 'Save & Exit',
            btnNewRun: 'New Run',

            newRecordBadge: '🏆 New High Score!',
            gameOverTitle: 'Caught Red-Handed! 😅',
            statScore: 'Score',
            statBest: 'Best',
            statDodged: 'Dodged',
            statCollected: 'Green ★',
            btnRestart: 'Play Again! ↻',
            btnChangeMode: 'Change Mode',

            resetTitle: 'Reset Everything? ⚠️',
            resetBody: 'Reset total score, unlocks, saved game, and all high scores back to 0?',
            btnResetConfirm: 'Yes, Reset All',
            btnResetCancel: 'No, Go Back',

            settingsTitle: '⚙️ Settings',
            musicVolLabel: '🎵 Music Volume',
            sfxVolLabel: '🔊 SFX Volume',
            mutedText: 'Muted',
            musicTrackLabel: '🎶 BG Music Track',
            trackTea: '🍵 Tea Lo-fi',
            trackForest: '🌿 Forest (Birdsong)',
            trackNight: '🌙 Night (Crickets + Owls)',
            trackOff: '🔇 Off',
            bgThemeLabel: '🖼️ Background Theme',
            themeHome: '🏠 Home',
            themeCity: '🌆 City',
            themeNight: '🌙 Night',
            themeForest: '🌲 Forest',
            themeBeach: '🏖️ Beach',
            langLabel: '🌐 Language / භාෂාව',
            hapticsLabel: '📳 Vibration / Haptics',
            hapticsOn: 'On',
            hapticsOff: 'Off',
            btnCredits: '📜 Credits & About',
            btnReplayEnding: '🎁 Replay Ending',
            btnSettingsDone: 'Done',

            giftTag: 'Gift!',
            endingTitle: '🎉 You Beat the Drama!',
            endingSubtitle: 'You dodged every challenge and won the game!',
            endingContinueBtn: 'Continue Playing (Endless)',
            endingCreditsBtn: '📜 View Credits',
            endingResetBtn: '🔄 Reset from Start',

            btnUp: '▲ Up',
            btnDown: '▼ Down',
            btnDuckReady: '📱 Check Phone! (Dodge)',
            btnDuckActive: '📱 Checking phone...',
            footerHtml: '<kbd>↑/↓</kbd> · <kbd>W/S</kbd> Lane · <kbd>Space</kbd> Dodge ({cooldown}s) · <span class="legend-bad">● Red = -1,000 / -1❤️</span> · <span class="legend-good">● Green = +1,000</span>',

            powerupHealLabel: 'Tea / Kevum',
            powerupHealPopup: '+1 ❤️ Tea / Kevum!',
            powerupShieldLabel: 'Airplane Mode',
            powerupShieldPopup: '🛡️ Airplane Mode Active!',
            powerupShieldBlock: '🛡️ Blocked!',
            powerupBatteryLabel: 'Battery 100%',
            powerupBatteryPopup: '⚡ Battery 100%! Ready!',
            rushBanner: '⚡ Family Rush!',
            streakToastPrefix: '🔥 On Fire! x',

            btnChallengeFriends: '📲 Challenge Friends!',
            shareModalTitle: '📲 Share Score Card',
            btnShareNow: '📲 Share',
            btnDownloadPng: '⬇️ Download PNG',
            btnCopyText: '📋 Copy Text',
            btnCloseShare: '✕ Close',
            shareCopiedToast: '📋 Challenge text copied!',
            shareDownloadedToast: '🖼️ Score Card PNG downloaded!',
            shareFilename: 'dodgebro-score.png',
            shareCardHeader: 'DodgeBro! • බේරියන්!',
            shareCardSub: 'Dodge the Drama',
            shareCardTotalLabel: 'Total Score',
            shareCardCta: 'Think you can beat my score? 🔥',

            resumePopup: 'Back in action! (Safe 1.2s)',
            toastHeroUnlock: '🎉 Super Hero Unlocked! Select it via the Avatar Toggle!',
            toastHeartUnlock: '💖 +1 Extra Heart Unlocked! (Max 4 ❤️)',
            toastResetDone: '🔄 Everything reset back to 0!',

            creditsPause: '⏸ Pause',
            creditsResume: '▶ Resume',
            creditsReplay: '↻ Replay',
            creditsMusicOn: '🎵 Music: On',
            creditsMusicOff: '🔇 Music: Off',
            creditsClose: '✕ Close',
            creditsTagline: 'An original Sri Lankan arcade game about laughing your way out of family questions',
            creditsSections: [
                {
                    heading: '👑 Original Concept & Ownership',
                    lines: [
                        'Concept, Game Design, Humor &amp; Brand Identity: <strong>I.$.I</strong>',
                        '<strong>© 2026 I.$.I</strong> — Original idea, Sinhala/English question pack, and brand mark owned by <strong>I.$.I</strong>.'
                    ]
                },
                {
                    heading: '🤖 AI Agents & Dev Stack Used',
                    lines: [
                        '💻 <strong>Antigravity CLI (agy v1.6.1)</strong> — terminal AI coding agent that generated, refactored, and verified the game code &amp; PWA structure',
                        '🧠 <strong>Gemini Helium (High)</strong> — active agent reasoning model inside <code>agy</code>',
                        '✨ <strong>GEMINI PRO</strong> — creative design partner, prompt architecture, Sinhala/English guidance &amp; balance tuning',
                        '🔎 <strong>REA (rea-agents@7.2.0)</strong> — static JavaScript inspection &amp; Evidence bundle workflow (<code>ev_82830bc...</code>)',
                        '⚙️ <strong>Node.js (v26.15.1)</strong> — local CLI verification &amp; syntax checks (<code>node --check</code>)',
                        '<em>Built from scratch through AI Agent + Human Creator collaboration.</em>'
                    ]
                },
                {
                    heading: '🛠️ How We Built It',
                    lines: [
                        '🎨 <strong>HTML5 Canvas 2D + Vanilla JavaScript</strong> — 100% procedural 3 playable characters, 5 background themes &amp; the Super Hero with zero external images',
                        '🎧 <strong>Web Audio API</strong> — 100% Copyright-Free music (Tea Lo-fi, Forest with birdsong, Night with crickets &amp; owls) and SFX',
                        '📲 <strong>PWA (Manifest + Service Worker)</strong> — Offline play &amp; installable on phones and PCs'
                    ]
                },
                {
                    heading: '⚖️ License &amp; Honest Attribution',
                    lines: [
                        'Learning reference: <strong>paddo/magpie-swoop</strong> (<strong>MIT License</strong>) — zero code copied; dodge mechanics were studied and rewritten completely from scratch.',
                        'Created collaboratively through human creativity + <strong>GEMINI PRO</strong> + <strong>REA</strong> for learning and fun.',
                        'Audio &amp; Visuals: 100% original procedural code (no third-party MP3s or copyrighted character logos).'
                    ]
                },
                {
                    heading: '🙏 Special Thanks',
                    lines: [
                        'To every friend and family member who played, laughed, and cheered this project on! ❤️'
                    ]
                }
            ],
            creditsClosingCard: {
                heading: '💡 The Real Meaning Behind This Game',
                body: "Even though we laugh and dodge questions for fun in this game, in real life problems are something we all share. 🌧️💛 A life without challenges or questions has no real flavor or purpose — it's like a blank page with no spark. 📖✨ Every single one of us faces tough seasons and heavy moments we never saw coming. Never run away in fear — meet them with a small smile and quiet courage! 💪😊 Because the hardest problems you face today are the very ones shaping you into a brighter, stronger person tomorrow. 🔥🌈❤️",
                quote: 'Challenges feel harder when we hesitate to face them. — Seneca'
            },
            creditsSignature: 'Play. Laugh. Dodge.',
            finaleWords: 'Play. Laugh. Dodge.',

            dodgeCallouts: ['Saved!', 'Checked phone!', 'Smooth!', 'Nice dodge!', 'Topic changed!', 'Escape!'],
            sidestepCallouts: ['Clean dodge!', 'Smooth move!', 'Good!'],
            goodCallouts: ['Awesome!', 'Sweet!', 'Bonus!', 'Nice catch!', 'Score!'],
            hitCallouts: ['Caught!', 'Big oof!', 'Busted!', 'Oh no!'],
            gameOverQuips: {
                auntie: [
                    'Should have faked a call from Mom and vanished!',
                    'Grab a plain tea and try again!',
                    'Auntie came extra prepared today!'
                ],
                couple: [
                    'Should have left "Typing..." on and escaped!',
                    'Bring chocolates and jump back into the chat!',
                    'That "Seen" silence gave it away!'
                ],
                friend: [
                    'Should have blamed a dead phone battery!',
                    'Grab some kottu and run it back!',
                    'Your buddy showed zero mercy today!'
                ],
                all: [
                    'All three teamed up — ultimate family boss fight!',
                    'Sip some tea, grab chocolate, and dodge again!',
                    'Now that was peak Sri Lankan chaos!'
                ]
            }
        }
    };

    function getPack(lang) {
        return lang === 'en' ? UI_STRINGS.en : UI_STRINGS.si;
    }

    global.NandaI18n = {
        UI_STRINGS: UI_STRINGS,
        getPack: getPack
    };
})(typeof window !== 'undefined' ? window : globalThis);
