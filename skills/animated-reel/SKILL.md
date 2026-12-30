---
name: animated-reel
description: Make a new animated 3D explainer reel for @fyremaps (buddy "Fyre", map topics) or @accym.pov (buddy "Claude", hardware and code topics) or @cloudwink.pro (buddy "Wink", cloud, backup and phone storage topics) with the same characters, voices, room and card style as earlier episodes. Use when the user asks for a new reel, episode or animated video for any of these pages.
---

# Animated reel

A 40-60 second vertical video (1080x1920). An impatient human in a beanie asks an everyday question. A small flame buddy explains it as if to a five-year-old, names the real tech terms, and ends on a dry joke.

The characters, room, voices, music, camera, captions and blinking are already built. For each reel you write **two files**: `episode.json` (script and sounds) and `episode.js` (faces, gestures, cards).

## Keep token use low

- Read this file and the two files in `template/example/`. Do not read `engine.js`, `reel.py` or old episodes unless something breaks.
- Write each episode file once, in full. Fix mistakes with small edits.
- Every call resends the whole chat, so make few calls. Aim for 8 or 9 per reel.
- Look at one full picture sheet, then only at the frames you changed.
- Do not open Instagram or any browser unless the user asks for it in this request. `REEL new` lists past reels and the last saved view counts.
- Do not start subagents. For several reels at once, use the `reel-batch` skill. Do not load other video skills.

## Steps

`REEL` is `python3 "${CLAUDE_SKILL_DIR}/reel.py"`. Reels and past episodes live in one project folder, the one that holds `accounts/`. The tool finds it from `REEL_HOME`, or by looking upwards from the current folder. If it finds none, ask the user which folder to use, then run `REEL init` there. Voices need an ElevenLabs key: if a command says that it is not linked or was refused, use the `link-elevenlabs` skill. Type it in full, or define a shell function. A shell variable holding the whole command fails in zsh.

1. `REEL new fyremaps <slug>` or `REEL new accym <slug>` or `REEL new cloudwink <slug>`. It lists past reels and top views, prints the work folder and picks the episode number. `cd` into that folder; every other command runs there. If the user gives no topic, run it first without a slug: it only prints the list. Then pick a topic the page has not covered.
2. Write `episode.json`, keeping the `show` and `ep` it was given. Include `title`, `purpose` and `caption`.
3. `REEL voice`. Prints every line with its words numbered from 0. You need those numbers in the next step. Unchanged lines are not made again, so re-running costs nothing.
4. Write `episode.js`, add `sfx` to `episode.json` and run `REEL test`, all in one call. `test` builds, checks the audio and makes one picture sheet, `x/sheet.jpg`. Read it.
5. Fix, `REEL build`, and look at the changed moments and the term tags in the same call: `REEL snap e3:5,h2:0` (line:word) or `REEL snap 12.5,20`. It overwrites `x/sheet.jpg`.
6. `REEL render` in the background (about 4 minutes). It makes the video and cover, checks for black or frozen frames, writes the `post.md` draft (never over an existing one) and prints usage. Look at `x/final.jpg` and the cover.
7. Hand over (see the end of this file).

## Script rules

- Open with a question a normal person really asks. The first line must make sense without sound.
- 90 to 135 words, 12 to 16 lines. Short sentences. The human interrupts often; the buddy never talks for more than about 7 seconds.
- **Simple idea first, then the tech term.** "Every place has two numbers. They are called coordinates." Teach 2 to 4 terms and show each on a card.
- End with the buddy's dry joke, linked to the topic.
- It must be true. Simplify, but say in the hand-over what you simplified.
- Never claim a product feature that the user or the product page has not confirmed.
- For @accym.pov, the topic is hardware or code, and not only ESP32. Do not claim that one of the user's own projects works unless the user says so.

| | fyremaps | accym |
|---|---|---|
| Buddy's name | Fyre. Write `Fire` in `say`; captions show "Fyre" automatically | Claude |
| Belly badge | map pin, or the page's own `logo.png` | none |
| Desk | globe, rolled maps | small robot, breadboard, circuit poster |
| Hand prop | phone | circuit board with a screen |
| Label and end card | MAPS, EXPLAINED / fyremaps.com | HARDWARE, EXPLAINED / @accym.pov |

For `cloudwink`: the buddy is Wink, the belly badge is a white cloud, the desk has a framed photo and loose prints, the prop is the phone, the label is CLOUD, EXPLAINED and the end card is cloudwink.pro. Extra rules for this page: no `whoosh` sounds (use `click`, `pop`, `ding`), and never say "forever".

Voices are fixed: Krish is the human, Bunty is the buddy.

## episode.json

- `lines`: in spoken order. `id` starts with `h` (human) or `e` (buddy). `say` starts with an acting tag such as `[curious]`, `[deadpan]`, `[warm]`, `[amazed]`, `[worried]`, `[playful]`. Optional: `speed` (default 1.06), `gap` in seconds before the line (default 0.15; use 0.3-0.4 before a joke), `stability` (0.5 is lively, 1 is steady; default 0.5 human, 1 buddy).
- `sfx`: `[line, word number, sound]`; word `-1` means line start. Sounds: `whoosh` (each card opening), `pop`, `high`, `ding` (a term or a success), `thud` (a fail), `click`, `type`, `run`.
- `quiet`: lines where the music drops, for the jokes. Music comes from `accounts/<page folder>/music.mp3` or `music.mp3` in the project. Without a file the reel has voices and sounds only; tell the user.
- `say` (optional, top level): fixes spelling in captions, for example `{"T X": "TX"}` when the voice must spell letters.
- `purpose`: one sentence, what the reel teaches and what it asks viewers. `caption`: ready to paste, hashtags as the last paragraph. Both go into `post.md`.
- `cover` (optional): the second used for the cover image, default 1.9.

## episode.js

Must define `HUMAN, FACE, ARMS, HOPS, PROP, SCREENS, ICONS, CARD`. Use `[]` or `{}` for any you do not need. Copy the shape of the example.

- Times: `S('e3')` line start, `AFT('e3')` line end, `wt('e3',5)` word 5.
- `HUMAN` moods: listen, think, gotit, curious, deadpan, amazed, happy, confused, worried, panic, sad, proud, stop. Set one at each line start; use `listen` while the buddy talks.
- `FACE` for the buddy: calm, kind, flat, think, explain, glad, proud, smug, shock, side, hurt, strain, crack. Change it 2 to 4 times in a long line. Keep the expressions clear.
- `ARMS`: rest, open, up, high, down, left, right, shrug, offer, hold. `HOPS`: times of small jumps.
- `PROP`: `[from, to, screen number]`. `SCREENS`: functions that draw on a canvas `x`: 360x660 for the phone, 720x576 for the board (its display is x 70-650, y 68-394).
- Camera: automatic. `h` lines show the human, `e` lines show the buddy, and an `e` line with a `CARD` shows the wide view with the card. To keep one card across two buddy lines, write `e5:'e4'` in `CARD`; the `e4` function then keeps drawing.

### Cards

Style: dark glass, bold white line icons, short capital labels, amber for what is being said now, red cross for wrong, green for right. One idea per card, 3 icons at most, and it must move with the words.

Area: x 48-1032, y 396-672. Good places: icons at y 470-500, labels at y 618-632, three columns at `IX[0]`, `IX[1]`, `IX[2]`.

Helpers available inside a card:
- Timing by word: `pop(id,i)` 0 to 1 with bounce, `fade(id,i)`, `glide(id,i,seconds)`, `said(id,i)` true or false. Word `-1` means line start.
- Drawing: `ic(name,x,y,size,opacity)`, `lab(text,x,y,colour,size)`, `tag(text,x,y,k,colour)` for a term, `pinM(x,y,size)`, `dot(x,y,colour)`, `cross(x,y,k)`, `tick(x,y,k)`, `alpha(k,()=>{...})`, `rr(x,y,w,h,radius)`, `st(colour,width)`, `ln(colour,[[x,y],[x,y]],...)`, `mix(a,b,k)`, `cl(k)`; `g` is the canvas.
- Colours: `AM` amber, `LO` blue, `WH` white, `RD` red, `GN` green, `GR` faint.
- Icons: mouth, ear, chip, sat, phone, tower, sun, car, turn, magnet, pizza, cafe, park, find, globe, you, city, door. Add new ones in `ICONS`.

## What to check

- `check`: every word matches, `h` and `e` are different speakers, nothing is out of sync. Numbers written as digits ("40.7" for "forty point seven") are fine. If a word is spoken twice or wrongly, change that line's text slightly and run `voice` again.
- Sheets: no text touching the card or screen edge, nothing overlapping, the right screen on the prop, faces that fit the line, and no picture that gives away the joke early.
- You cannot hear the audio. Say so.

## Hand over

Deliver one full-quality file; never a second compressed copy. In the reply give: links to the video and cover, length and size, the script, the terms taught, what was simplified, the checks, and a caption ready to paste (hook line, a question for the comments, 4 to 6 hashtags).

Report the time and tokens that `REEL render` printed. Do not run `REEL usage` again.

Never post without a clear yes. End by asking whether to post it to that page on Instagram, and whether the AI label should be on. To schedule one or more finished reels, use the `schedule-reels` skill.
