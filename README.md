# බේරියන්! — DodgeBro!

**ප්‍රශ්න වලින් බේරෙන්න · Dodge the Drama**

පවුලේ උත්සවේදී නැන්දම්මා, ආදරවන්තයා, සහ යාළුවා අහන සිංහල/English ප්‍රශ්න `120`ක් (`bad 60 + good 60`), Power-ups 3ක්, Family Rush, සහ WhatsApp Share Score Card එක්ක හදපු original HTML5 Canvas + Vanilla JS dodge mini-game එක!

## 🎮 Game Modes 4ක්

- **නැන්දම්මා අහන ප්‍රශ්න** (`තේ වෙලාව 🍵`) — bad `20` + good `20`
- **ආදර ජෝඩු ප්‍රශ්න** (`චැට් වෙලාව 💬`) — bad `20` + good `20`
- **යාළුවා අහන ප්‍රශ්න** (`ආතල් වෙලාව 😎`) — bad `20` + good `20`
- **ඔක්කොම එකට** (`මිශ්‍ර වටය 🎲`) — සියලුම `120` ප්‍රශ්න මිශ්‍ර කරලා, කවුද ඇහුවේ කියන tag එකත් එක්ක!

## 🕹️ සෙල්ලම් කරන හැටි (How to Play)

- **Desktop:** `↑` / `↓` හෝ `W` / `S` lane මාරු කරන්න · `Space` / `→` / `D` Phone බලලා dodge කරන්න · `P` / `Esc` Pause
- **Mobile / Touch:** `▲ උඩට`, `▼ යටට`, `📱 Phone බලන්න!` බොත්තම් හෝ Canvas උඩ Swipe / Tap
- **කොළ ප්‍රශ්න (`★`):** ඒ lane එකේම කෙළින් ඉඳලා එකතු කරගත්තොත් **`+1,000`** ලැබෙනවා (`score` සහ `totalScore` දෙකටම). මගහැරුණත් දඬුවමක් නැහැ.
- **රතු ප්‍රශ්න (`!`):** වැදුණොත් **`-1,000`** (`0`ට අඩු නොවෙයි) සහ **`-1 ❤️`**. Lane මාරු කරලා හෝ `Space` Phone-duck කරලා බේරුණොත් `0` ලකුණු (streak එක දිගටම යනවා). Phone-duck එකට **`10s` recharge cooldown** එකක් තියෙන නිසා spam කරන්න බැහැ — **Battery 100%** power-up එකෙන් ක්ෂණිකව refill කරගන්න පුළුවන්!
- **Power-ups 3ක්:** **තේ / කැවුම් (`+1 ❤️`)**, **Airplane Mode (`🛡️` 1-hit shield)**, **Battery 100% (`⚡` instant dodge refill)**.
- **නෑගම් රශ්! (Family Rush):** ඉඳහිට `10s` කෙටි වේගවත් mini-wave එකක් එනවා.
- **WhatsApp Challenge / Share Score Card:** Game Over screen එකේ `📲 යාළුවන්ට Challenge කරන්න!` එකෙන් `1080×1080` PNG Score Card එක Share / Download / Copy කරන්න පුළුවන්.
- **Permanent Unlocks (Top Progress Bar):**
  - **`100,000`:** **⚡ සුපිරි වීරයා** avatar unlock (flowing crimson cape + gold lightning badge!).
  - **`200,000`:** **`+1` අමතර හදවතක්** (Max `4 ❤️`).
- **Auto-Save / Continue / Reset:** Pause, tab switch, close, සහ සෑම තත්පර කිහිපයකටම වතාවක් run එක save වෙනවා (`nandaQuestionsSavedRunV1`). Start screen එකේ **"දිගටම කරන්න (Continue)"** button එකෙන් `1.2s` safe grace period එක්ක resume කරන්න පුළුවන්. Start / Pause menu එකේ **"මුල ඉඳලාම Reset"** එකෙන් confirmation එක්ක සියල්ල 0 කරන්න පුළුවන්.
- Per-mode high scores `nandaQuestionsHighScoresV3` එකේ සහ cumulative progress `nandaQuestionsProgressV1` එකේ සුරැකෙනවා.

## 📱 PWA විදියට Install කරගන්න

`index.html` කෙලින්ම double-click කරලා (`file://`) open කළත් zero console errors එක්ක වැඩ කරනවා (`sw.js` සහ `manifest.json` register වෙන්නේ `https:` හෝ `localhost` / `127.0.0.1` වලදී පමණයි).

```bash
cd my-dodge-game
python -m http.server 8000
```
`http://localhost:8000` open කරලා **Install App** click කරන්න, නැත්නම් GitHub Pages (`https://`) වලට deploy කරන්න.

> **WhatsApp / Facebook Link Preview (`og:image`):** GitHub Pages වලට deploy කළාම [index.html](index.html) එකේ `og:image` meta tag එක relative `icons/og-preview.png` වෙනුවට ඔයාගේ full `https://<user>.github.io/<repo>/icons/og-preview.png` URL එකට මාරු කරන්න.

## 🙏 Attribution & Honest Workflow Note

- **Learning Reference (MIT License):** 3-lane dodge genre mechanics අධ්‍යයනයට [`paddo/magpie-swoop`](https://github.com/paddo/magpie-swoop) (MIT License) යොදාගත්තා. කිසිම code එකක් හෝ asset එකක් copy කරලා නැහැ.
- **Workflow:** AI + REA static evidence analysis (`INVESTIGATION.md`) එක්ක සාදන ලද collaborative learning project එකකි.
