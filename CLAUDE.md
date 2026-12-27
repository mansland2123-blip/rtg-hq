# RTG HQ

Electron app for Road to Glory careers in NCAA Football 14. Installed copies check `update.json` on `main` at launch and every 30 minutes, so pushing that file ships to users. It began as a copy of Program HQ (`mansland2123-blip/program-hq`, the dynasty app). The two are separate: changes to one never reach the other.

## Ship an update
1. Edit files in `app/`, raise `version` in `app/package.json` and `app/package-lock.json`. A new file also goes in `index.html` and the `NEED` list in `app/updater.js`.
2. Test first. The app must open and call `HQ.ready()`, or installed copies roll back.
3. `node tool/release.mjs "What changed, in plain words"` rebuilds `update.json`.
4. Commit and push to `main`.

A new exe is only needed when `app/boot.js`, Electron or `node_modules` changes: `cd tool && node pack.mjs win32`, zipped as `RTG-HQ-Windows.zip` on a GitHub release.

## Layout
- `app/boot.js` permanent launcher, picks the newest good copy and rolls back bad ones
- `app/main.js` windows, files, settings, keys. `app/updater.js` updates. `app/ai.js` AI providers
- `app/engine.js` reads the save (TDB database). `app/ui.js`, `app/style.css` shared screens. Dynasty-only code left over from Program HQ is unused
- `app/rtg.js` is the player side. It only reads saves (`app/portal.js` is the one exception)
- `app/rtgphone.js` coach texts, the schools list and the numbers read from `LGPL`: `LPLV` coach trust (max 1000), `LPRP` skill points, `LMTR` legend score (all confirmed on screen by the user). `LTRP` is recorded in state but not identified
- `app/squad.js` what every coach knows about his roster: who graduates, who could go pro or transfer, and needs. Learned by comparing one save before and after an offseason: seniors leave unless `PRSD` is 1 (redshirting this season), early pros are juniors and redshirt sophomores 87 and up, transfers are nearly all buried freshmen. Coaches must say "could" for the last two
- `app/look.js` logos, jersey, matchup graphics and the main screens, loaded last. Team logos are trademarks: never commit one. `main.js` downloads them from ESPN by the ids in `LOGOID` and keeps them in the settings folder; teams without one get a drawn crest
- `app/campus.js` classes, friends (real teammates), free time and weekly events. All invented, kept in `S.cam`, one draw per game week. An event needs a `w` condition that is true in the save, and must suit high school too unless it checks `hsk()`
- High school saves: the player's team has `CGID` 24, week is `SGNM`, opponents come from `HSTM`/`HSPG`, and `RCPR` rows for his `PGID` hold the real schools and points (`PTCM` is his commitment). No high school coach exists in the save, so that name is made up
- High school results: `HSPG.HSPW` is -1 until played, then `HSAS`/`HSHS` are the away and home scores (confirmed by a known 42-14 home win). No player stats are saved in high school, even for played games. Other schools' records are made up by the game
- High school players are minors: football, school, family and recruiting talk only
- Transfer portal: opens the week after the player's last game (his bowl, or week 17 with no bowl), which is the only offseason week RTG gives. Never mid-season, one move a year. The story side is in `app/rtgphone.js`
- `app/portal.js` makes the real move: he trades places with a player at his position (a senior first, then the lowest rated), then `LGPL`, `DEID`, `STTM.CFUC` and `TMCO.SLNU` point at the new school. A mid-season version of this swap was played through a full season and an offseason. The user confirmed the portal-week version works in the game. Advancing to the next season after it has not been reported yet

## Rules
- This repository is meant to be public. Never commit saves, keys, team logos or personal details.
- Only `app/portal.js` may change a save: portal week only, backup first, checks before and after. Everything else only reads.
- Results come from the save. Never ask the user to type in results.
- Anything invented (personalities, trust, priorities) is labelled as RTG HQ's own.
