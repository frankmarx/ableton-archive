# Setting up Ableton Archive

For a first-time user with a MacBook, Ableton Live and a hard drive. Nothing
else has to be installed, and you don't need to know how to code. What the app
does once it's running is in [how-it-works.md](how-it-works.md).

You need macOS 13.5 or newer, and the internet for setup. After the first start,
the app works offline.

Every gray box below is a command. Copy it, paste it into Terminal, and press
Return. Do them in order, and wait for each one to finish.

## 1. Open Terminal

Press Command-Space, type `Terminal`, and press Return.

## 2. Download the app

Make a folder for it:

```
mkdir -p ~/Documents/Code/ableton-archive
```

Go into that folder:

```
cd ~/Documents/Code/ableton-archive
```

Download the app into it:

```
curl -fL https://github.com/frankmarx/ableton-archive/archive/refs/heads/main.tar.gz | tar xz --strip-components 1
```

If macOS asks whether Terminal may use your Documents folder, allow it.

## 3. Add Node

Node is what runs the app. This puts it inside the app's folder, so nothing is
installed on the rest of your Mac and it doesn't need your password.

Make a folder for it:

```
mkdir -p node
```

Download it there. This picks the right one for your Mac:

```
curl -f https://nodejs.org/dist/v24.24.0/node-v24.24.0-darwin-$(uname -m | sed s/x86_64/x64/).tar.gz | tar xz --strip-components 1 -C node
```

Check that it worked. This should print `v24.24.0`:

```
node/bin/node -v
```

## 4. Find your drive's name

Plug in the drive, then list what's connected:

```
ls /Volumes
```

Your drive is in the list, next to `Macintosh HD`. To see the folders on it, use
its name in place of `My Drive`, and keep the quotes:

```
ls "/Volumes/My Drive"
```

Remember two things: the drive's name, and the folder your projects are in. If
macOS asks whether Terminal may use a removable drive, allow it.

## 5. Edit your settings

Open the settings file in TextEdit:

```
open -e settings.json
```

Change these three lines, keeping the quotes and the commas:

```
"driveName": "My Drive",
"driveFolder": "Music",
"cleanFolder": "Clean Projects",
```

- **`driveName`**: the drive's name from step 4, exactly as it was listed.
- **`driveFolder`**: the folder on the drive with your projects. For a folder
  inside another, write `Music/Ableton`. For the whole drive, leave it as `""`.
- **`cleanFolder`**: a new folder on the drive for cleaned copies, called
  whatever you like. Don't use one that already has things in it. The app makes
  it the first time you send a project.

Press Command-S to save, then close TextEdit. The other lines can stay as they
are. [Settings](#settings) explains them.

## 6. Start it

```
open "Ableton Archive.app"
```

A second Terminal window opens. The first time, it installs a few more things
into the app's folder, which can take a minute. Then the app opens in a window
of its own. Keep that Terminal window open while you use it. To quit,
close it.

If the app's window doesn't open, go to <http://localhost:8799> in your browser.

Press **Sync drive**. The first sync reads every set, so a big drive takes a
while. Later ones only read what changed. If macOS asks to use the drive or your
Music folder, allow it.

You're set up. From now on, only this step is needed: double-click **Ableton
Archive** in `Documents/Code/ableton-archive`, or drag it to your Dock.

## Settings

Your `settings.json` looks something like this:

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

To change them later, open the file again:

```
open -e ~/Documents/Code/ableton-archive/settings.json
```

Save it, then quit the app and start it again. You can also press **Change**
next to a folder in the app, which writes to the same file and needs no restart.

- `driveFolder` and `cleanFolder` are inside the drive named in `driveName`. A
  full path starting with `/Volumes/` works too. Both have to be on the same
  drive.
- If something in the file is wrong, the app says what in Terminal and doesn't
  start. That's on purpose: guessing could point it at the wrong folder.
- `settings.example.json` is an untouched copy. To start over, copy what's in it
  into `settings.json`. Your music isn't affected.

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
| "Can't find Node" | Do step 3 again. Start with `cd ~/Documents/Code/ableton-archive` |
| `no such file or directory: settings.json` | Run `cd ~/Documents/Code/ableton-archive`, then try again |
| "Can't open .../Documents/Code/ableton-archive" | The app's folder was moved. Move it back, or change `PROJECT` in `Ableton Archive.app/Contents/Resources/Ableton Archive.command` |

## Updating the app

Quit the app, then run these. The second one skips `settings.json`, so yours
stays as it is. Don't use the download command from step 2 for this: it would
put the default settings back.

```
cd ~/Documents/Code/ableton-archive
```

```
curl -fL https://github.com/frankmarx/ableton-archive/archive/refs/heads/main.tar.gz | tar xz --strip-components 1 --exclude '*/settings.json'
```

The next start installs anything new, so be online for it.

## Removing the app

Quit it, then drag `Documents/Code/ableton-archive` to the Trash. Node and your
settings go with it. Your projects stay, on the Mac and on the drive. npm, which
comes with Node, also leaves some downloads in a hidden folder. This deletes
them, but skip it if you use Node for anything else:

```
rm -rf ~/.npm
```

## Working on the code

To change the app itself, clone it with git instead of step 2, and update with
`git pull`. Any Node from 20.19 works. To use the one from step 3, run
`export PATH="$PWD/node/bin:$PATH"` in the app's folder first, once per Terminal
window.

`settings.json` is in git, so keep your own out of your commits. Run this once
before you edit it:

```
git update-index --skip-worktree settings.json
```

Then:

```
npm run dev      # live reload, at http://localhost:5180
npm test
npm run lint
npm run build
```

`CLAUDE.md` has the code layout and the rules that keep the drive safe.
`CONTEXT.md` explains how Ableton stores projects.
