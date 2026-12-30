---
name: schedule-reels
description: Use when finished reels must be scheduled or bulk scheduled on Instagram through Meta Business Suite in Chrome, when someone says "schedule these reels", "schedule all created reels", "post one a day" or "fill the calendar", or when a Business Suite run stopped halfway and it is unclear which reels went in.
---

# Schedule reels

Schedules finished reels on one Instagram account through the reel form in Meta Business Suite, one reel at a time, in the user's own signed-in Chrome. A small tool keeps the queue and prints the exact browser calls for each reel. Each reel takes three browser batches and two uploads.

**Main rule: a reel counts as scheduled only when Meta confirms it. With no confirmation, read the Scheduled list before you try again.** A blind retry can post the same reel twice.

`QUEUE` is `python3 "${CLAUDE_SKILL_DIR}/scripts/queue_reels.py"`. Type it in full; a shell variable that holds the whole command fails in zsh. Run it in the folder where `queue.json` should live.

## Before you start

- The Claude in Chrome extension is connected. Load `tabs_context_mcp`, `tabs_create_mcp`, `navigate`, `computer`, `find`, `file_upload`, `javascript_tool` and `browser_batch` in one ToolSearch call.
- The Instagram account is connected to Meta Business Suite. If it is not, the user connects it and signs in. Never type a password.
- `ffmpeg` is installed.
- Business Suite is in English. The helpers find buttons by their English names.

## Steps

1. **Read the ids.** Open the reel form in Business Suite ("Create reel"). `asset_id` and `business_id` are in the address. Look at the date field: `dd/mm/yyyy` is `dmy`, `mm/dd/yyyy` is `mdy`.
2. **Make the queue.** `QUEUE init --account <name as the form shows it> --asset-id N --business-id N --date-order dmy`, then `QUEUE add <reel folder>... --start 2027-02-01 --time 19:00`. The order of the folders is the posting order. Keep reels on similar topics apart. The time is the time zone that Business Suite shows.
3. **Check.** `QUEUE check`. Fix every problem it prints.
4. **Get a yes.** Show the user the plan from `QUEUE list`, the account, and that uploads are smaller copies. Ask about the AI label too: this form had no switch for it when this skill was written, so a user who wants the label must add it in the Instagram app. Do not schedule before a clear yes. One yes covers the whole plan shown, not later additions.
5. **Make upload copies.** `QUEUE shrink` in the background. The Chrome upload tool stops at 10 MB. You can start on the first reel when its copy is ready.
6. **Schedule each reel.** `QUEUE steps <id> --tab <tab id>` prints the calls. Send them in order: batch 1, video upload, batch 2, cover upload, batch 3. Use the `ref` that `find` returned in the batch just before the upload.
7. **Record it.** When batch 3 returns "Your reel is scheduled to publish on ..." with the right date, run `QUEUE done <id>`. Then take the next reel.
8. **Audit at the end.** See below. Report the count from the audit, not from memory.

## When a step stops

Each helper stops with a reason instead of clicking on. Nothing is scheduled until the last call of batch 3.

| Message | Do this |
|---|---|
| `upload not finished` | Slow connection. Take a screenshot. If the percentage moves, send batch 2 again. |
| `caption box is not empty` | The caption was typed already. Start this reel again from batch 1. |
| `cover missing` | The cover did not attach. Run `await RS.pickCover()`, `find`, and upload the cover again. Then send batch 3. |
| `wrong target` | Stop. Open the account list and look. Only the wanted account may be selected. |
| `date or time is ...` | Read the values. Set the field by hand, then send only the last call of batch 3. |
| `date order is ...` | Correct `date_order` in `queue.json` and print the steps again. |
| `RS is not defined` | The page was loaded again. Start this reel from batch 1. |
| `no confirmation`, a lost connection, or the page jumped away | Read the Scheduled list. If the reel is there with the right date, run `done`. If not, start it from batch 1. |

After the same stop three times on one reel, show the user a screenshot and ask.

## Audit

Open `https://business.facebook.com/latest/posts/scheduled_posts?asset_id=N&business_id=N` in a second tab, so the form stays as it is. Wait until the list shows. Send the text of `scripts/composer.js` with `await RS.list()` as its last line. Save the returned lines to a file and run `QUEUE audit <file>`.

The list loads more rows as it scrolls. If the audit says that Meta shows nothing for the last reels, scroll the list down with `computer`, run `await RS.list()` again and add the new lines to the file. The audit compares days, so check the hour in a screenshot.

## Common mistakes

- Scheduling to the Facebook Page as well. The form selects it by default; batch 1 removes it.
- Using `let` or `const` in one `javascript_tool` call and reading it in the next. Values do not carry over. Use `window`.
- Keeping an old `ref`. A `ref` can change after each step, so use the newest one.
- Clicking by screen position. The form moves when the video or cover loads.
- Uploading the original from the browser. It is over 10 MB. A user who wants full quality must drag the file in.
