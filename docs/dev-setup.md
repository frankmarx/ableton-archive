# Developer setup

For running the app from its code and changing it. To just use it, see
[setup.md](setup.md).

## Get it running

You need git and Node 20.19 or newer (`node -v`).

```
git clone https://github.com/frankmarx/ableton-archive.git
cd ableton-archive
npm install
```

`settings.json` is in git with the defaults, and this repo is public. Run this
once **before you edit it**, so your drive and folder names don't end up in a
commit:

```
git update-index --skip-worktree settings.json
```

Then fill it in. [setup.md](setup.md#settings) explains each setting.

```
npm start
```

That builds the app and serves it at <http://localhost:8799>. Double-clicking
**Ableton Archive.app** does the same, and installs what's missing first.

To use the Node from the setup guide instead of your own, run
`export PATH="$PWD/node/bin:$PATH"` in the app's folder, once per Terminal
window. The double-click app uses that one whenever `node/` is there.

## Commands

| Command | What it does |
| --- | --- |
| `npm run dev` | The app with live reload, at <http://localhost:5180> |
| `npm start` | Builds it, then serves it at <http://localhost:8799> |
| `npm test` | Runs the tests, on a small fake drive in a temp folder |
| `npm run lint` | Checks the code for mistakes |
| `npm run build` | Builds the front end into `dist/` |

- Restart after a backend change, with `npm run dev` too.
- Run lint, test and build before you call something done.
- To update, run `git pull`, then `npm install`.

## Try changes without risking your music

`npm start` and `npm run dev` use your real drive and folders. To try something
on fake ones, make a JSON file outside the repo:

```json
{
  "driveFolder": "/tmp/archive-test/drive",
  "macFolder": "/tmp/archive-test/mac",
  "dataDir": "/tmp/archive-test/data"
}
```

Put a copy of a project or two in the `drive` folder, then point the app at the
file:

```
ARCHIVE_CONFIG=/tmp/archive-test/config.json npm run dev
```

Your own `settings.json` isn't read or changed that way.

## Where things are

| Folder | What's there |
| --- | --- |
| `backend/src/sync/` | Reading the drive and the Mac. `setXml.mjs` knows how an `.als` file is laid out |
| `backend/src/load/` | Finding samples, planning, copying, relinking, the report |
| `backend/src/send/` | The clean folder, comparing it with the Mac, older versions |
| `backend/src/config/` | Reading and checking `settings.json` |
| `backend/src/routes/` | The API, kept thin |
| `backend/tests/` | Backend tests, and the fake drive they use |
| `src/` | The React front end |
| `data/` | Saved project lists. Not in git, safe to delete |
| `Ableton Archive.app` | The double-click launcher |

## Read before changing anything

- [CLAUDE.md](../CLAUDE.md) has the rules that keep people's music safe, the full
  code layout, the API and the code style.
- [CONTEXT.md](../CONTEXT.md) explains how Ableton stores projects and links
  samples. Read it before touching `sync/` or `load/`.
