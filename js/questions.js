(function (global) {
    'use strict';

    const MODES = {
        auntie: {
            id: 'auntie',
            label: 'නැන්දම්මා අහන ප්‍රශ්න',
            shortLabel: 'නැන්දම්මා',
            badge: 'තේ වෙලාව 🍵',
            speakerLabel: 'නැන්දම්මා',
            speakerIcon: '👵',
            tint: '#ffedd5',
            accent: '#9d174d',
            sareeColor: '#9d174d',
            sareeTrim: '#ffd166'
        },
        couple: {
            id: 'couple',
            label: 'ආදර ජෝඩු ප්‍රශ්න',
            shortLabel: 'ආදරවන්තයා',
            badge: 'චැට් වෙලාව 💬',
            speakerLabel: 'ආදරවන්තයා',
            speakerIcon: '💕',
            tint: '#fce7f3',
            accent: '#be185d',
            sareeColor: '#be185d',
            sareeTrim: '#fbcfe8'
        },
        friend: {
            id: 'friend',
            label: 'යාළුවා අහන ප්‍රශ්න',
            shortLabel: 'යාළුවා',
            badge: 'ආතල් වෙලාව 😎',
            speakerLabel: 'යාළුවා',
            speakerIcon: '😎',
            tint: '#e0f2fe',
            accent: '#0369a1',
            sareeColor: '#1d4ed8',
            sareeTrim: '#fde047'
        },
        all: {
            id: 'all',
            label: 'ඔක්කොම එකට',
            shortLabel: 'ඔක්කොම',
            badge: 'මිශ්‍ර වටය 🎲',
            speakerLabel: 'මිශ්‍ර',
            speakerIcon: '🎲',
            tint: '#fef3c7',
            accent: '#7c2d12',
            sareeColor: '#7c2d12',
            sareeTrim: '#ffd166'
        }
    };

    const MODE_ORDER = ['auntie', 'couple', 'friend', 'all'];

    function makeEntries(source, kind, pairs) {
        return pairs.map(function (pair) {
            return {
                text: pair.si,
                si: pair.si,
                en: pair.en,
                kind: kind,
                source: source,
                speakerLabel: MODES[source].speakerLabel,
                speakerIcon: MODES[source].speakerIcon
            };
        });
    }

    const QUESTION_POOLS = {
        auntie: {
            bad: makeEntries('auntie', 'bad', [
                { si: 'රැකියාවක් නැද්ද?', en: 'Still no job?' },
                { si: 'කවද්ද බඳින්නේ?', en: "When's the wedding?" },
                { si: 'පඩිය කීයද?', en: "What's your salary?" },
                { si: 'A/L ලකුණු කොහොමද?', en: 'How were your A/L results?' },
                { si: 'මහත් වෙලාද?', en: 'Put on some weight?' },
                { si: 'කෙට්ටු වෙලාද?', en: 'Got too skinny, huh?' },
                { si: 'තාම ගෙදරද?', en: 'Still living at home?' },
                { si: 'අර ළමයා පිටරට!', en: "Neighbor's kid moved abroad!" },
                { si: 'කැම්පස් යන්නැද්ද?', en: 'Not going to uni?' },
                { si: 'ෆෝන් එකේමද?', en: 'Always glued to the phone?' },
                { si: 'වයස කීයද දැන්?', en: 'How old are you now?' },
                { si: 'වාහනයක් ගන්නැද්ද?', en: 'When are you buying a car?' },
                { si: 'ආණ්ඩුවේ රස්සාවක්?', en: 'Why not a government job?' },
                { si: 'යාළු වෙලා ඉන්නවද?', en: 'Seeing anyone special?' },
                { si: 'පුංචිගේ පුතා බැන්දා!', en: "Your cousin got married!" },
                { si: 'පිටරට යන්නැද්ද?', en: 'Not going overseas?' },
                { si: 'ඔය කොණ්ඩෙ මොකද?', en: "What's with that hairstyle?" },
                { si: 'රෑට නිදාගන්නැද්ද?', en: 'Never sleeping at night?' },
                { si: 'සල්ලි ඉතුරුද?', en: 'Saving any money?' },
                { si: 'තාම ඉගෙනගන්නවද?', en: 'Still studying?' }
            ]),
            good: makeEntries('auntie', 'good', [
                { si: 'කෑවද පුතේ?', en: 'Had your meal, dear?' },
                { si: 'තේ එකක් බොමුද?', en: 'Want a nice cup of tea?' },
                { si: 'ලස්සනට ඉන්නවා!', en: "You're looking great!" },
                { si: 'කේක් කෑල්ලක් කමුද?', en: 'Grab a slice of cake!' },
                { si: 'මෙන්න රු. 1000ක්!', en: "Here's Rs. 1,000 for you!" },
                { si: 'හරිම නිහතමානී!', en: 'So humble and polite!' },
                { si: 'ෂර්ට් එක ලස්සනයි!', en: 'Love that shirt!' },
                { si: 'තව බත් බෙදන්නද?', en: 'Need more rice?' },
                { si: 'කැවුම් ටිකක් ගන්න!', en: 'Take some kevum!' },
                { si: 'හරිම දක්ෂයිනේ!', en: "You're so talented!" },
                { si: 'සනීපෙන් ඉන්නවද?', en: 'Keeping well?' },
                { si: 'වතුර එකක් ගේන්නද?', en: 'Need a glass of water?' },
                { si: 'ඔයා ගැන ආඩම්බරයි!', en: "I'm so proud of you!" },
                { si: 'වඩේ එකක් කමුද?', en: 'Fancy a crispy wade?' },
                { si: 'විවේක ගන්නවා නේද?', en: 'Getting enough rest?' },
                { si: 'පරිස්සමින් යන්න!', en: 'Get home safe!' },
                { si: 'වටලප්පම් දෙන්නද?', en: 'Want some watalappan?' },
                { si: 'හරිම හොඳ හිතක්!', en: 'You have such a kind heart!' },
                { si: 'පලතුරු ටිකක් කන්න!', en: 'Have some fresh fruit!' },
                { si: 'මෙන්න පොඩි තෑග්ගක්!', en: "Here's a little gift!" }
            ])
        },
        couple: {
            bad: makeEntries('couple', 'bad', [
                { si: 'ඇයි Online හිටියේ?', en: 'Why were you online?' },
                { si: 'Seen කරලා නිහඬද?', en: 'Left me on seen?' },
                { si: 'ලයික් දැම්මේ කාටද?', en: 'Whose post did you like?' },
                { si: 'මට ආදරේ නැද්ද?', en: "Don't you love me?" },
                { si: 'අද විශේෂ දවසක්?', en: 'Forgot what day it is?' },
                { si: 'උත්තර පරක්කු ඇයි?', en: 'Why the late reply?' },
                { si: 'Password එක මොකද්ද?', en: "What's your password?" },
                { si: 'මම ලස්සන නැද්ද?', en: "Don't I look good?" },
                { si: 'මට වඩා ගේම්ද?', en: 'Games over me?' },
                { si: 'කාත් එක්කද ගියේ?', en: 'Who did you go with?' },
                { si: 'කෙටි උත්තර ඇයි?', en: 'Why the dry replies?' },
                { si: 'පළවෙනි දවස මතකද?', en: 'Remember our first day?' },
                { si: 'ඔයා වෙනස් වෙලා!', en: "You've changed!" },
                { si: 'වෙන කෙනෙක් ඉන්නවද?', en: 'Is there someone else?' },
                { si: 'ඇයි Call නොගත්තේ?', en: "Why didn't you call?" },
                { si: 'Status හංගුවද?', en: 'Did you hide your status?' },
                { si: 'අදත් යාළුවො එක්කද?', en: 'Out with friends again?' },
                { si: 'වෙනස්කම පේන්නැද්ද?', en: "Notice anything different?" },
                { si: 'වැරැද්ද කාගෙද?', en: 'Whose fault was it?' },
                { si: 'අපි කතා කරන්න ඕන!', en: 'We need to talk!' }
            ]),
            good: makeEntries('couple', 'good', [
                { si: 'මට ඔයාව මතක් වුණා!', en: 'I missed you!' },
                { si: 'ඔයා ලස්සනයි අද!', en: 'You look amazing today!' },
                { si: 'ගිහින් ආවම කියන්න!', en: 'Text me when home!' },
                { si: 'කාලද ඉන්නේ?', en: 'Have you eaten yet?' },
                { si: 'අද Meet වෙමුද?', en: 'Wanna meet up today?' },
                { si: 'ඔයා එක්ක ඉන්න ආසයි!', en: 'Love being with you!' },
                { si: 'මෙන්න චොකලට් එකක්!', en: "Here's some chocolate!" },
                { si: 'ගේම් ගහන්න, අවුලක් නෑ!', en: 'Go game, totally fine!' },
                { si: 'ඔයා තමයි හොඳම!', en: "You're simply the best!" },
                { si: 'මහන්සි නම් නිදාගන්න!', en: 'Tired? Get some sleep!' },
                { si: 'අද ඔයාට මම Treat!', en: 'My treat today!' },
                { si: 'කෝපි එකක් බොමුද?', en: 'Grab a coffee together?' },
                { si: 'ඔයාගේ හිනාව ලස්සනයි!', en: 'Your smile is the best!' },
                { si: 'පොඩි Surprise එකක්!', en: 'Got a little surprise!' },
                { si: 'සමාවෙන්න, මට වැරදුණා!', en: 'Sorry, my bad!' },
                { si: 'අද Stress වෙන්න එපා!', en: "Don't stress today!" },
                { si: 'අද Movie එකක් බලමු!', en: 'Movie night tonight?' },
                { si: 'මම හැමදාම ඔයා එක්ක!', en: "I'm always with you!" },
                { si: 'හිතට සතුටුද අද?', en: 'Feeling happy today?' },
                { si: 'ගොඩක් ආදරෙයි!', en: 'Love you lots!' }
            ])
        },
        friend: {
            bad: makeEntries('friend', 'bad', [
                { si: 'සල්ලි ටිකක් දියන්!', en: 'Lend me some cash!' },
                { si: 'අද Treat එකක් ඕන!', en: 'You owe us a treat!' },
                { si: 'ණය කවද්ද දෙන්නේ?', en: "When's the payback?" },
                { si: 'ඔයා දැන් Busy නේද?', en: 'Too busy for us now?' },
                { si: 'Bike එක දියන්කෝ!', en: 'Bro, hand over the bike!' },
                { si: 'Note ටික එවන්නකෝ!', en: 'Send the notes ASAP!' },
                { si: 'Exam පාස් වෙයිද?', en: 'Think you’ll pass?' },
                { si: 'තාම Single ද බන්?', en: 'Still single, bro?' },
                { si: 'Crush එක reply කළාද?', en: 'Did your crush reply?' },
                { si: 'Match එක කෑවේ ඔයා!', en: 'You threw the match!' },
                { si: 'උදේ 5ට Gym යමු!', en: '5 AM gym tomorrow!' },
                { si: 'ඇයි කලින් නොකිව්වේ?', en: "Why didn't you say so?" },
                { si: 'ගිය පාරත් පොල්ල තිබ්බා!', en: 'You bailed last time too!' },
                { si: 'මගේ පංගුව කෝ?', en: "Where's my share?" },
                { si: 'Data ටිකක් දියන්!', en: 'Hotspot me some data!' },
                { si: 'වැඩේ හරිගියේ නැද්ද?', en: 'Did that flop again?' },
                { si: 'Photo ටික තාම නෑ!', en: 'Still no photos, bro?' },
                { si: 'Bill එක Split කරමුද?', en: 'Splitting the bill?' },
                { si: 'පැරදුණේ ඔයා නිසා!', en: 'We lost because of you!' },
                { si: 'Group project කොහොමද?', en: 'How’s the group project?' }
            ]),
            good: makeEntries('friend', 'good', [
                { si: 'කොත්තු මගේ ගානේ!', en: 'Kottu is on me!' },
                { si: 'මෙන්න ණය සල්ලි!', en: "Here's what I owe you!" },
                { si: 'අද කෑම මගේ Treat!', en: 'Lunch is on me today!' },
                { si: 'ආතල් එකක් ගමුද?', en: "Let's go have fun!" },
                { si: 'අවුලක් නෑ, මම ඉන්නවා!', en: "No worries, I got you!" },
                { si: 'Bike එක අරන් යන්න!', en: 'Take my bike, man!' },
                { si: 'ගේම් එකක් ගහමුද?', en: 'Up for a quick game?' },
                { si: 'Note ටික ඔක්කොම එව්වා!', en: 'Sent all the notes!' },
                { si: 'ඔයා සුපිරි බන්!', en: "You're awesome, bro!" },
                { si: 'Bill එක මම ගෙව්වා!', en: 'Already paid the bill!' },
                { si: 'තේ මගේ ගානේ!', en: 'Tea is on me!' },
                { si: 'ඔයාගේ Idea එක සුපිරි!', en: 'Brilliant idea, man!' },
                { si: 'පාටියකට යමුද?', en: 'Hit a party tonight?' },
                { si: 'Trip එකක් Plan කරමුද?', en: "Let's plan a trip!" },
                { si: 'Photo ටික පට්ටයි!', en: 'Those photos are fire!' },
                { si: 'Match එක දින්නා මචං!', en: 'We won the match!' },
                { si: 'උදව්වක් ඕන නම් කියන්න!', en: 'Need help? Just ask!' },
                { si: 'හවස Cricket ගහමුද?', en: 'Cricket this evening?' },
                { si: 'කතා කරලා සෙට් වෙමු!', en: "Let's catch up soon!" },
                { si: 'මචං ඔයා නම් Legend!', en: "Bro, you're a legend!" }
            ])
        }
    };

    function getPoolForMode(modeId, kind) {
        if (modeId === 'all') {
            return QUESTION_POOLS.auntie[kind]
                .concat(QUESTION_POOLS.couple[kind])
                .concat(QUESTION_POOLS.friend[kind]);
        }
        const modePool = QUESTION_POOLS[modeId] || QUESTION_POOLS.auntie;
        return modePool[kind].slice();
    }

    function fisherYatesShuffle(arr) {
        const copy = arr.slice();
        for (let i = copy.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            const tmp = copy[i];
            copy[i] = copy[j];
            copy[j] = tmp;
        }
        return copy;
    }

    class ShuffleBag {
        constructor(items) {
            this.sourceItems = items.slice();
            this.bag = [];
            this.lastKey = null;
            this.refill();
        }

        // Key uses stable Sinhala text so saved bags stay language-independent
        itemKey(item) {
            return item.source + '|' + item.kind + '|' + (item.si || item.text);
        }

        refill() {
            const shuffled = fisherYatesShuffle(this.sourceItems);
            if (shuffled.length > 1 && this.lastKey !== null && this.itemKey(shuffled[0]) === this.lastKey) {
                const swapIdx = 1 + Math.floor(Math.random() * (shuffled.length - 1));
                const tmp = shuffled[0];
                shuffled[0] = shuffled[swapIdx];
                shuffled[swapIdx] = tmp;
            }
            this.bag = shuffled;
        }

        next() {
            if (this.bag.length === 0) {
                this.refill();
            }
            const item = this.bag.shift();
            this.lastKey = this.itemKey(item);
            return item;
        }

        putBack(item) {
            if (item) {
                this.bag.unshift(item);
            }
        }

        exportState() {
            const self = this;
            return {
                bagKeys: this.bag.map(function (item) { return self.itemKey(item); }),
                lastKey: this.lastKey
            };
        }

        restoreState(bagKeys, lastKey) {
            if (!Array.isArray(bagKeys) || bagKeys.length === 0) {
                this.lastKey = typeof lastKey === 'string' ? lastKey : null;
                this.refill();
                return;
            }
            const lookup = {};
            for (let i = 0; i < this.sourceItems.length; i++) {
                lookup[this.itemKey(this.sourceItems[i])] = this.sourceItems[i];
            }
            const restored = [];
            for (let i = 0; i < bagKeys.length; i++) {
                const match = lookup[bagKeys[i]];
                if (match) restored.push(match);
            }
            this.lastKey = typeof lastKey === 'string' ? lastKey : null;
            if (restored.length > 0) {
                this.bag = restored;
            } else {
                this.refill();
            }
        }
    }

    const DODGE_CALLOUTS = ['බේරුණා!', 'Phone බැලුවා!', 'සූපිරි!', 'නියමයි!', 'කතාව මාරු කළා!', 'Escape!'];
    const SIDESTEP_CALLOUTS = ['ලස්සනට මගහැරියා!', 'ෂේප්!', 'Good!'];
    const GOOD_CALLOUTS = ['නියමයි!', 'සුපිරි!', 'Bonus!', 'ලස්සනයි!', 'වැඩේ ගොඩ!'];
    const HIT_CALLOUTS = ['අහුවුණා!', 'ලොකු අවුලක්!', 'අයියෝ!', 'ගොඩ යන්න බෑ!'];

    const GAME_OVER_QUIPS = {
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
    };

    const api = {
        MODES: MODES,
        MODE_ORDER: MODE_ORDER,
        QUESTION_POOLS: QUESTION_POOLS,
        getPoolForMode: getPoolForMode,
        fisherYatesShuffle: fisherYatesShuffle,
        ShuffleBag: ShuffleBag,
        DODGE_CALLOUTS: DODGE_CALLOUTS,
        SIDESTEP_CALLOUTS: SIDESTEP_CALLOUTS,
        GOOD_CALLOUTS: GOOD_CALLOUTS,
        HIT_CALLOUTS: HIT_CALLOUTS,
        GAME_OVER_QUIPS: GAME_OVER_QUIPS
    };

    global.NandaData = api;
})(typeof window !== 'undefined' ? window : globalThis);
