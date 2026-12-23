# Setting up Ableton Archive

For a first-time user with a MacBook, Ableton Live and a hard drive. Nothing
else has to be installed, and you don't need to know how to code. What the app
does once it's running is in [how-it-works.md](how-it-works.md).

You need macOS 13.5 or newer, and the internet for steps 2 to 4. After that the
app works offline.

Every gray box below is a command. Copy it, paste it into Terminal, and press
Return. Do them in order, and wait for each one to finish.

## 1. Open Terminal

Press Command-Space, type `Terminal`, and press Return.

## 2. Install Node

Node is what runs the app. Download it:

```
curl -fo /tmp/node.pkg https://nodejs.org/dist/v24.24.0/node-v24.24.0.pkg
```

Then install it:

```
sudo installer -pkg /tmp/node.pkg -target /
```

It asks for your Mac's password. Nothing shows while you type it, which is
normal. Press Return when you're done.

Check that it worked. This should print `v24.24.0`:

```
node -v
```

## 3. Download the app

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

## 4. Install what it needs

```
npm install
```

This can take a minute. It's fine if it mentions funding or a newer npm.

## 5. Find your drive's name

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

## 6. Edit your settings

Make your settings file:

```
cp settings.example.json settings.json
```

Open it in TextEdit:

```
open -e settings.json
```

Change these three lines, keeping the quotes and the commas:

```
"driveName": "My Drive",
"driveFolder": "Music",
"cleanFolder": "Clean Projects",
```

- **`driveName`**: the drive's name from step 5, exactly as it was listed.
- **`driveFolder`**: the folder on the drive with your projects. For a folder
  inside another, write `Music/Ableton`. For the whole drive, leave it as `""`.
- **`cleanFolder`**: a new folder on the drive for cleaned copies, called
  whatever you like. Don't use one that already has things in it. The app makes
  it the first time you send a project.

Press Command-S to save, then close TextEdit. The other lines can stay as they
are. [Settings](#settings) explains them.

## 7. Start it

```
open "Ableton Archive.app"
```

A second Terminal window opens and starts the app, then the app opens in a
window of its own. Keep that Terminal window open while you use it. To quit,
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
| `command not found: node` or `npm` | Do step 2 again, then open a new Terminal window |
| `no such file or directory: settings.json` | Run `cd ~/Documents/Code/ableton-archive`, then try again |
| "Can't open .../Documents/Code/ableton-archive" | The app's folder was moved. Move it back, or change `PROJECT` in `Ableton Archive.app/Contents/Resources/Ableton Archive.command` |

## Updating the app

Quit the app, then run these. Your settings and music aren't touched.

```
cd ~/Documents/Code/ableton-archive
```

```
curl -fL https://github.com/frankmarx/ableton-archive/archive/refs/heads/main.tar.gz | tar xz --strip-components 1
```

```
npm install
```

## Working on the code

To change the app itself, clone it with git instead of step 3, and update with
`git pull`. Any Node from 20.19 works.

```
npm run dev      # live reload, at http://localhost:5180
npm test
npm run lint
npm run build
```

`CLAUDE.md` has the code layout and the rules that keep the drive safe.
`CONTEXT.md` explains how Ableton stores projects.
