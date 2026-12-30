---
name: link-elevenlabs
description: Use when ElevenLabs must be linked for reel voices, when someone asks how to add, change, test or remove the ElevenLabs API key, whether the ElevenLabs connector is enough, or when a reel tool says that ElevenLabs is not linked or that the key was refused.
---

# Link ElevenLabs

`REEL` is `python3 "${CLAUDE_SKILL_DIR}/../animated-reel/reel.py"`.

1. Run `REEL link --status`. If the key works, say so and stop.
2. Tell the user: the ElevenLabs key page opens, and a private window asks for the key. The key needs the permissions Text to Speech, Speech to Text, User (read) and Voices (read).
3. Run `REEL link` with the longest Bash timeout. On a Mac the window opens by itself. On other systems the user runs the command in their own terminal.
4. Report the plan, the voice characters left, and whether both voices were found.

**The key never goes through the chat.** Do not ask for it, and do not put it in a command. If the user pasted it in the chat, advise them to delete that key on the ElevenLabs page, make a new one, and enter it in the window.

## Other ways to give the key

| Way | How |
|---|---|
| This project only | `REEL link --env` |
| Environment variable | `ELEVENLABS_API_KEY`, set by the user before Claude Code starts |
| By hand | `ELEVENLABS_API_KEY=...` in `.env` of the project |
| Delete the saved key | `REEL link --remove` |

First match wins: project `.env`, saved key, environment variable.

## Is the connector enough?

No. The reel tool is a script, and scripts cannot use a Claude connector. It also needs the time of every spoken letter for captions and mouth movement. The ElevenLabs API gives that; the documentation of the connector does not mention it. The connector is optional, for example to try voices in chat.
