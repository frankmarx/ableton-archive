# Setting up Ableton Archive

For a first-time user. What the app does once it's running is in
[how-it-works.md](how-it-works.md).

## What you need

- A Mac with Ableton Live
- The drive your projects are on
- [Node](https://nodejs.org) 20.19 or newer. To check, run `node -v` in Terminal.

The app needs the internet once, to install. After that it works offline.

## 1. Get it and start it

```
git clone https://github.com/frankmarx/ableton-archive.git ~/Documents/Code/ableton-archive
cd ~/Documents/Code/ableton-archive
npm install
npm start
```

`npm start` builds the app and runs it. Open <http://localhost:8799>. Keep the
Terminal window open while you use it, and press Control-C to quit.

From then on you can double-click **Ableton Archive.app** in the folder
instead. It expects the project at `~/Documents/Code/ableton-archive`. If yours
is somewhere else, change `PROJECT` in
`Ableton Archive.app/Contents/Resources/Ableton Archive.command`.

If macOS asks whether Terminal may use a removable drive or your Music folder,
allow it. If you said no, change it in System Settings > Privacy & Security >
Files & Folders.

## 2. Point it at your drive

The first start makes a file called `settings.json` in the project folder. Open
it in any text editor, set `driveName` to your drive's name as Finder shows it,
and set `driveFolder` to the folder your projects are in. Save, quit the app
and start it again.

You can also press **Change** next to a folder in the app. It writes to the same
file, and you don't need to restart.

Then plug in the drive and press **Sync drive**. The first sync reads every
set, so a big drive takes a while. Later ones only read what changed.

## 3. Pick a clean folder

This is where **Send to Harddrive** puts projects. In **On My Mac**, press
**Pick a folder** and type the full path of a new folder on the drive, such as
`/Volumes/My Drive/Clean Projects`. It has to be new or empty. The app makes it
if it isn't there.

## Settings

A `settings.json` looks like this:

```json
{
  "driveName": "My Drive",
  "driveFolder": "Music",
  "cleanFolder": "Clean Projects",
  "macFolder": "~/Music/Ableton/Ableton Projects",
  "olderVersionsFolder": "Older versions",
  "keepOlderVersions": "all",
  "keepFreeGB": 5,
  "warnBelowGB": 20
}
```

| Setting | What it is |
| --- | --- |
| `driveName` | The drive's name in Finder. If you rename the drive, change it here |
| `driveFolder` | The folder on the drive with your old projects. `""` means the whole drive |
| `cleanFolder` | The folder on the drive for cleaned projects. `""` means you haven't picked one |
| `macFolder` | Where projects go on the Mac, and what On My Mac lists |
| `olderVersionsFolder` | The folder inside the clean folder where updates keep what they replace |
| `keepOlderVersions` | `"all"`, or how many to keep of each project, such as `3` |
| `keepFreeGB` | A copy that would leave less space than this is refused |
| `warnBelowGB` | A copy that would leave less space than this gets a warning first |

- Restart the app after editing the file by hand.
- `driveFolder` and `cleanFolder` are inside the drive named in `driveName`. To
  use another drive for one of them, write its full path, starting with
  `/Volumes/`. Both have to be on the same drive.
- If something in the file is wrong, the app says what in Terminal and doesn't
  start. That's on purpose: guessing could point it at the wrong folder.
- To start over, delete `settings.json`. The next start makes a new one. Your
  music isn't affected.
- The file isn't in git, so your drive and folder names stay off GitHub.

### Before you change `keepOlderVersions`

Each older version is a full copy of the project with its samples, so they add
up: a 2 GB project updated five times is about 10 GB of older versions.

With a number, each update **permanently deletes** the oldest ones past that
number, for that project only. They don't go to the Trash. With `"all"`, the app
never deletes any, and you clear them out in Finder.

### Before you change a folder

- Changing a folder doesn't move anything. To keep your backups, move the clean
  folder in Finder first, then change the setting.
- Leave `About this folder.txt` in the clean folder. It's how the app knows the
  folder is its own.

## If something's wrong

| What you see | What to do |
| --- | --- |
| `Can't find /Volumes/...` | Plug in the drive, and check `driveName` and the folder |
| A folder "already has other things in it" | Pick a new or empty clean folder |
| "Your Mac blocked access" | Allow Terminal under Files & Folders in System Settings |
| "Ableton Archive is already running" | It's open in another Terminal window. Use that one, or quit it |
| `npm: command not found` | Install Node, then open a new Terminal window |

## Working on the code

```
npm run dev      # live reload, at http://localhost:5180
npm test
npm run lint
npm run build
```

`CLAUDE.md` has the code layout and the rules that keep the drive safe.
`CONTEXT.md` explains how Ableton stores projects.
