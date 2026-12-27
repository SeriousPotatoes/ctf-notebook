# CTF Notebook

Keep track of the hacking practice challenges you work on, and turn your notes into write-ups.

**[Open the notebook →](https://seriouspotatoes.github.io/ctf-notebook/)**

![The notebook: a list of challenges, with solves by type and by site counted in tally marks](preview.png)

## What it does

- **Remembers what you tried:** what worked, what didn't, and every hint you used
- **Drafts your write-up** from your notes, and marks the parts you still need to fill in
- **Hides flags** in your notes when it makes a write-up, so you don't post one by accident
- **Works for any site:** picoCTF, TryHackMe, Hack The Box, a school CTF. Filter by site, and "picoctf" and "Pico CTF" count as the same place
- **Counts what you've solved** by type and by site, in tally marks
- **Asks for help the right way:** one button copies the challenge and everything you tried into a message for [CTF Hint Coach](https://github.com/SeriousPotatoes/ctf-hint-coach), a Claude Skill that gives hints and not answers

You add challenges yourself. It doesn't connect to your accounts on those sites or import your solves.

In a live competition, that button stays off unless you say the rules clearly allow AI.

## Where your notes go

They stay in your browser. There's no account, no server and no trackers, and the page loads nothing from other sites.

That also means **clearing your browser data erases them**, and they don't follow you to another device. Use **Save a backup** now and then, and **Open a backup** to bring them back or move them.

Flag hiding looks for text shaped like `name{something}`. Other kinds of flags can slip through, so read your write-up before you post it, and check that the site allows write-ups.

## Run your own copy

It's plain HTML, CSS and JavaScript with nothing to install. Fork this repository, then turn on GitHub Pages under **Settings → Pages**.

The checks in `tests/` run in Chromium. It hasn't been tested in Safari or Firefox yet.

## Credits

Made by [SeriousPotatoes](https://github.com/SeriousPotatoes) with Claude's help. [MIT license](LICENSE).
