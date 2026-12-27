# RTG HQ

**Your Road to Glory career, with everything the game left out.** RTG HQ sits next to RPCS3 while you play NCAA Football 14. It reads your save and builds the world around your player: reporters, coaches who text you, campus life and a transfer portal that really moves you.

**[Download RTG HQ for Windows](https://github.com/mansland2123-blip/rtg-hq/releases/latest/download/RTG-HQ-Windows.zip)**

![My career](docs/desk.png)

## What you get

- **Press conferences** about your real games. What you say changes how coaches, teammates, fans and media see you, and promises come back after the next game.
- **Coaches who text you.** Ask your own coach where you stand. Once your season is over, talk to other schools about a spot. Every coach knows their real roster: who's back, who's graduating and who could leave.
- **A real transfer portal.** The week after your last college game, enter the portal, hear from schools that need you, pick one, and your player is on that team in the game.
- **High school careers.** See who's recruiting you, straight from your save, and text their coaches.
- **Campus life.** Classes, friends from your real roster, free time and things that happen around school.
- **Your season,** with every score, your stats by game, scouting reports, polls and the Heisman race. In college it also tracks coach trust, skill points and legend score.

![Press room](docs/press.png)

![Season](docs/season.png)

These pictures show drawn crests. In the app you get the real school logos.

## Get started

You need a Windows PC, RPCS3 and a Road to Glory career saved at least once.

1. Download the zip and extract the whole folder somewhere permanent.
2. Open **RTG HQ.exe**. Windows may warn you because the app isn't signed. Choose **More info**, then **Run anyway**.
3. It looks for your saves by itself. If it can't find them, choose your `savedata` folder, usually `dev_hdd0\home\00000001\savedata` inside RPCS3.

Stay online the first time so the logos can download. Updates arrive in the app by themselves.

## Before you use the portal

**Make the move** is the only thing in RTG HQ that changes your save. It makes a backup first, and **Undo the move** works until you advance the week.

- Save in the game and go to the **main menu** first. Make the move in RTG HQ, then load your career.
- The portal is new. A move has been loaded in the game on one Revamped career, but playing into the next season after it hasn't been confirmed yet. **Copy your save folder somewhere safe first.**
- You get one move a year, only in the week after your last game.

## Good questions

**What's real and what's made up?** Scores, stats, ratings, rosters and recruiting points come from your save. Personalities, conversations, campus life, and who calls you in the portal are made up. Coaches are characters in your game, not the real people.

**What leaves my PC?** Your save never does. School logos are downloaded from ESPN, and the app checks this page for updates. If you connect your own AI key in Settings, your messages and career facts go to the AI you picked.

**Why no stats in high school?** The game doesn't save them, only the final scores.

**Something looks wrong?** [Open an issue](https://github.com/mansland2123-blip/rtg-hq/issues) with a screenshot. It was built with NCAA Football 14 Revamped, so other setups may have surprises.

It's an Electron app in plain JavaScript. The code is in [`app/`](app). To build it: `npm ci` in `app` and `tool`, then `node pack.mjs win32` in `tool`.

Playing a dynasty instead? That's [Program HQ](https://github.com/mansland2123-blip/program-hq).

---

<sub>RTG HQ is an unofficial fan project. It isn't affiliated with or endorsed by EA, the NCAA, any school, ESPN or RPCS3, and it includes no game files. Logos belong to their schools. Fonts: Barlow, under the SIL Open Font License.</sub>
