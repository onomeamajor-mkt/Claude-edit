# START HERE: Motion Kit

Motion Kit makes motion-graphics videos with Claude, two ways:
- **Recreate a video you like, then make it yours.** Put the video in the `inputs` folder and say what to change
  (your words, logo, product, colours, voice line). Claude rebuilds it frame by frame, checks it against the original
  and gives you the MP4.
- **Start from an idea.** Describe the video; Claude plans it in scenes and builds it.

Works on Windows 10/11 and macOS 13.5 (Ventura) or newer.

## What you need

- **Claude Code**: the Code tab of the Claude desktop app (download it at claude.ai/download), or `claude` in a
  terminal. It needs a paid Claude plan (Pro or higher) or an Anthropic API account.
- An internet connection and about 1 GB of free space.
- Nothing else: Claude installs the rest for you (Node.js and the video tools, all free).

## 1. Put this folder in a good place

- Keep it on this computer, **not in a folder that syncs to the cloud** (OneDrive, iCloud Drive, Dropbox, Google
  Drive). Setup adds about 1 GB of small tool files here, and syncing breaks them.
  Good places: on Windows `C:\Users\<you>\Motion Kit`; on a Mac your home folder (Finder, Go, Home).
- You can rename the folder now, before setup.

## 2. Open it in Claude

In the Claude desktop app, open the **Code** tab, choose **this folder** (the one with this file in it) and start a
session. (In a terminal: go into this folder and run `claude`.)

## 3. Type `start`

Claude says hello and sets up your computer (about 5-10 minutes, once per computer). You may see an installer window
or a permission prompt once: click **Yes** / **Continue**, and on a Mac type your computer password when the
installer asks. Claude may also ask you to approve the commands it runs. At the end it shows you a test picture: then
the computer is ready.

## 4. Make a video

**Recreate one**: put the video file (MP4 or MOV) in `inputs`, with your logo and anything else that should be in
it, then tell Claude, for example:

```
Recreate inputs/launch.mp4 for my app "Notely". My logo is inputs/notely.svg.
Change "Introducing Flow" to "Introducing Notely" and keep the music.
```

**From an idea**:

```
Make a 20-second vertical video announcing our new feature "Smart Reports".
Text: "Reports that write themselves" / "Connect your data" / "Get a summary every Monday" / "Try it free at example.com".
Brand colour #2F6BFF, logo is in inputs.
```

Claude shows you pictures along the way and puts the video in `output`. Then send notes in your own words ("at 0:06
the logo comes in too fast") and Claude makes the next version. Earlier versions are kept.

## Good to know

- Claude can't watch or listen: it reads the frames and the sound levels. Watch each version and say what feels off.
- Recreating a video to learn, or to post "I recreated this", is common: credit the original creator. Reuse its
  music or sound only where you're allowed to; for a commercial version, use your own.
- Use your real logo, text and numbers. Claude won't invent them.
- Rendering needs the internet (the fonts come from Google Fonts).
- Remotion, the video engine inside, is free for individuals and companies of up to 3 people. Bigger companies need
  a Remotion company licence for commercial work: remotion.dev/license.
- Stopped halfway? Claude keeps notes in `PROGRESS.md`. Open the folder again and type `carry on`.
- If anything goes wrong, tell Claude what you see, or type `check the setup`.
- For another project, extract the zip again into a new folder (setup there is quicker).
