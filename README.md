# reel-studio

Make animated explainer reels with Claude Code, one or many at a time, and schedule them on Instagram.

You talk to Claude in normal words. Claude writes the script, makes the voices, builds the 3D scene, renders the video and drafts the caption.

## 1. Install

In Claude Code, run:

```
/plugin marketplace add aasim-shahhh/reel-studio
/plugin install reel-studio@reel-studio
```

Then restart Claude Code.

You also need these on your computer:

- Python 3.9 or newer, with two packages: `python3 -m pip install numpy pillow`
- [Node.js](https://nodejs.org)
- [ffmpeg](https://ffmpeg.org) (on a Mac: `brew install ffmpeg`)

## 2. Link your accounts

| Link this | Needed for | How |
|---|---|---|
| **ElevenLabs API key** | Voices | Run `/reel-studio:link-elevenlabs` |
| **Claude in Chrome** extension | Scheduling only | Install it in Chrome and sign in |
| **Instagram in Meta Business Suite** | Scheduling only | Connect Instagram at [business.facebook.com](https://business.facebook.com). Set the language to English |

### ElevenLabs key

1. Run `/reel-studio:link-elevenlabs`. The [ElevenLabs key page](https://elevenlabs.io/app/developers/api-keys) opens.
2. Make a key with these permissions: Text to Speech, Speech to Text, User (read), Voices (read).
3. Paste it in the private window that opens. **Do not paste it in the chat.** On Linux or Windows, Claude gives you a command to run in your own terminal.

Claude tests the key and saves it on your computer. The voices come from the ElevenLabs Voice Library, which needs a paid plan. The ElevenLabs connector for Claude does not replace the key.

## 3. Make your first reel

Open an empty folder in Claude Code and say:

> Set up this folder for reels, then make an accym reel about why batteries hate the cold.

Claude asks before it posts anything. Your files are here:

```
accounts/accym.pov/01-cold-battery/
  out/       the video and the cover
  post.md    the caption
```

## Commands

Say what you want, or type the command.

| Command | What it does | Example |
|---|---|---|
| `/reel-studio:animated-reel` | Makes one reel | "Make a fyremaps reel about GPS" |
| `/reel-studio:reel-batch` | Makes many reels with parallel agents | "Make 8 reels for accym in parallel" |
| `/reel-studio:schedule-reels` | Schedules finished reels on Instagram | "Schedule these 5 reels, one a day at 19:00" |
| `/reel-studio:link-elevenlabs` | Links or tests the ElevenLabs key | "Is ElevenLabs linked?" |

Pages you can use now: `accym`, `fyremaps` and `cloudwink`. A new page needs changes in `reel.py` and `template/engine.js`.

## Good to know

- **Cost:** voices use ElevenLabs characters, about 500 for a short reel and more for a long one. Each parallel agent uses its own Claude tokens.
- **Many reels:** agents write scripts at the same time and share one account file, `accounts/<page>/context.md`. You approve all scripts before any voice is made. Rendering runs one reel at a time.
- **Scheduling:** Chrome uploads must be under 10 MB, so Claude uploads a smaller copy. Your original stays the same. Start with one reel to check that the Meta form still works as expected.
- **Music:** none is included. Put a track that you may use at `music.mp3` in your reels folder. Without it, the reel has voices and sounds only.
- **Logo:** put your own at `accounts/<page>/logo.png` before you make a `fyremaps` reel: 1254 x 1254 px, transparent, with the picture between x 270-960 and y 170-1040.

## If something goes wrong

| Problem | Do this |
|---|---|
| "ElevenLabs is not linked" or "refused the key" | Run `/reel-studio:link-elevenlabs` |
| "no project found" | Open your reels folder, or ask Claude to set up this folder for reels |
| "BUSY" | The computer is working on another reel. Claude tries again |
| Scheduling stopped halfway | Ask Claude to check the Scheduled list first, so nothing is posted twice |

## Run the tool without Claude

In a terminal, inside a copy of this repository:

```
python3 skills/animated-reel/reel.py                 all commands
python3 skills/animated-reel/reel.py link            link the ElevenLabs key
python3 skills/animated-reel/reel.py link --status   test the key
python3 skills/animated-reel/reel.py link --remove   delete the saved key
```

You can also set the key as `ELEVENLABS_API_KEY`, in the environment or in a `.env` file in your reels folder. Never commit that file. If there are several keys, `.env` is used first, then the saved key, then the environment.

## Update

In a terminal, then restart Claude Code:

```
claude plugin marketplace update reel-studio
claude plugin update reel-studio@reel-studio
```

## Rights

This repository has no open-source licence yet. The bundled font and code libraries keep their own licences, see [THIRD-PARTY-NOTICES.md](THIRD-PARTY-NOTICES.md). This project is not affiliated with Anthropic, ElevenLabs or Meta.
