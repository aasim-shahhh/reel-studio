---
name: reel-batch
description: Use when several animated reels are wanted for the same account at once, when someone says "make 10 reels", "a month of reels", "batch", "in parallel", "spin up agents" or "sub-agents" for reels, or when a reel batch stopped halfway and must continue.
---

# Reel batch

Makes several reels for one account at the same time. You are the coordinator. Each reel gets its own agent, and all agents read the same account context, see each other's scripts and share notes.

**Main rule: scripts in parallel, review together, machine work in turn.** No voice is made before the user approves the scripts, because voices cost credits. The machine runs one heavy job at a time.

`BATCH` is `python3 "${CLAUDE_SKILL_DIR}/scripts/batch.py"`. Type it in full. Run it inside the project that holds `accounts/`.

For one reel, use `animated-reel` alone.

## What is shared

| File in `accounts/<page>/` | Holds | Written by |
|---|---|---|
| `context.md` | Audience, tone, always, never, lessons. Used by every batch of this account | you |
| `batches/<name>/batch.json` | Topics, checked facts, episode numbers, voice limits | `new` |
| `batches/<name>/scripts/` | Scripts handed in, used to find repeats | `submit` |
| `batches/<name>/notes.md` | Tips between agents | `note` |

`BATCH context` prints all of it to an agent, with the openings and endings of the latest earlier reels.

## Steps

1. **Topics.** Write a JSON list: `[{"slug": "cold-battery", "question": "Why does my phone die in the cold?", "truth": "the checked fact, and the terms to teach"}]`. Agents stay inside `truth`, so check every fact yourself. Pick topics this account has not covered.
2. **Create.** `BATCH new accym feb-batch topics.json`. It makes the folders and gives out episode numbers.
3. **Context.** Fill in `context.md`; agents stop while it has a TODO. Use what you know about the account and what the user told you. If the file exists already, read it and correct it.
4. **Ask once.** Tell the user the number of reels and agents, that each agent uses its own tokens, and the most voice characters the batch can use (`spend_max` times the number of reels). Start after a yes. Skip the question if the user already gave the number of reels and asked for agents.
5. **Phase A, in parallel.** Start one `reel-studio:reel-maker` agent per reel, all in one message, 10 at most at a time. If that agent type is missing, use `general-purpose` and add "Read `<this skill>/../../agents/reel-maker.md` and follow it". Prompt:
   `Work folder: <path>. BATCH: python3 "<full path>/batch.py". Skill: <full path>/animated-reel. Do phase A, then stop.`
6. **Review.** `BATCH review feb-batch`. Read all scripts side by side. Fix false facts, repeated openings, the same kind of joke, and every CLASH. To edit, change `episode.json` and run `BATCH submit` in that work folder. Show the scripts to the user.
7. **Approve.** After the user's yes: `BATCH approve feb-batch all`, or episode numbers. Approval covers the exact words; changed words need a new approval.
8. **Pilot.** Message one agent to start phase B and wait for it. Fix what it found, and put lessons into `context.md`.
9. **Phase B, in parallel.** Start `BATCH worker feb-batch` in the background. Then message the other agents to start phase B, 4 at a time. More agents only wait, because heavy jobs take turns.
10. **Check and hand over.** `BATCH status feb-batch`. For each rendered reel look at `x/final.jpg` and the cover. Give the user links to all videos and covers, and every open problem. Add lasting lessons to `context.md`.

Continue an agent with SendMessage, so it keeps what it read. If it is gone, start a new one with the same prompt and "Do phase B". All state is on disk.

## Rules

- One batch, one account. Two accounts need two batches, because their voice and facts differ.
- Scheduling is not parallel. There is one browser form, so use `schedule-reels` for one reel after another.
- Never post from an agent.

## When something stops

| You see | Do this |
|---|---|
| `BUSY` | Normal. The agent runs the same command again. |
| `not enough voice quota` | Stop new voices. Tell the user how many reels are left without a voice. |
| `differs from the approved script` | Look at the change. If it is good, let the agent submit, then approve that episode again. |
| `render failed` in status | Read the worker output, fix the cause, run `BATCH done` in that folder, and start the worker again. |
| Mac hot, or the user wants a break | `BATCH stop feb-batch`. The current render finishes. Start the worker again later. |
| An agent died | `BATCH status`, then a new agent for that folder. |
