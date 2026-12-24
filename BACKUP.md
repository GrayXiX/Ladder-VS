# Backing up and restoring The Ladder

## What is already saved off the phone

Everything in this repository is committed and pushed to:

- **Repo:** `https://github.com/GrayXiX/Ladder-VS` (branch `master`)
- **Live site:** `https://grayxix.github.io/Ladder-VS`

That includes the whole site (`site/`), shared profiles (`site/data/entities.json`),
tiers, hax, terms, VSBW references, research notes (`research/scaling/`), source
codices' readings, and the GitHub Pages workflow. GitHub keeps the full commit
history, so any earlier version can be recovered from there too.

If the phone is lost or wiped: sign in to GitHub on the new device, open/clone
`GrayXiX/Ladder-VS`, and continue from the latest commit. The live site stays up
regardless of what happens to the phone.

## What is *not* in GitHub

Two kinds of data live only on the phone:

1. **Profiles you add in the browser.** These are stored in the browser's
   `localStorage` (key `ladder.profiles.v1`), not in the repo. On the Profiles
   page, click **Export JSON** to download `ladder-profiles.json`, then keep
   that file somewhere off the phone (a private GitHub repo/gist, cloud drive,
   or email to yourself). On the new device, use **Import JSON** on the Profiles
   page to load it back. Export again whenever you add or change local profiles.
2. **`edits/`** (the chapter drafts). These are deliberately never committed to
   this public repository. They need their own private backup if you want them
   to survive a wiped phone.

OpenCode Mobile's chat history and the built-in Ubuntu environment are local to
the phone; there is no account sync for them here. The project files themselves
are safe in GitHub.

## Quick restore checklist

1. Sign in to GitHub and clone `https://github.com/GrayXiX/Ladder-VS` into
   `/root/projects/Lostlettepoet` (or open the repo in OpenCode Mobile).
2. Check that `git status` is clean and `git log -1` matches the latest work.
3. On the Profiles page, **Import JSON** from your saved `ladder-profiles.json`
   if you had local profiles.
4. Continue editing and push with `git add -A && git commit -m "..." && git push origin master`;
   the Pages workflow deploys automatically on every push to `master`.
