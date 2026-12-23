# Ableton Archive

A local web app for musicians with years of Ableton projects on an external
drive. It lists every project on the drive, and loads any set or project onto
the Mac with all its samples found, copied and relinked, ready to open. Projects
on the Mac can be sent back to a separate clean folder on the drive.

React front end, small Node backend, one user, one computer, no internet.

**Read `CONTEXT.md` before changing anything in `backend/src/sync/` or
`backend/src/load/`.** It explains how Ableton stores projects and links
samples. Most mistakes here come from guessing at that.

## Commands

```
npm install
npm start        # build, then serve on http://localhost:8799
npm run dev      # live reload on http://localhost:5180
npm run lint
npm test
npm run build
```

Needs Node 20.19+. `docs/setup.md` has users put it in `node/`, which isn't in
git, and the launcher uses that one first. After a backend change, restart the server,
`npm run dev` included. Before calling work done, run lint, test and build.

## Rules that must hold

The drive can be the only copy of someone's music. These come before any
feature.

1. **Never write to the drive, with two exceptions.** `setArchived.mjs`
   renames a project's folder when the user presses Archive. Send to Harddrive
   writes inside the clean folder (`cleanFolder`), and nowhere else. Nothing
   inside an old project is ever changed, moved or deleted. If a feature needs
   anything more, stop and ask first.
2. **Never replace or delete a copy.** A second load or send gets `(2)` in its
   name. Updating a project in the clean folder moves the version there to
   `Older versions` first. Those are only deleted if the user sets
   `keepOlderVersions` to a number. It's `"all"` by default: keep it that way.
3. **A half-finished copy never looks finished.** Copies are built in a hidden
   `.loading-*` or `.sending-*` folder, checked, then renamed into place.
4. **Never hide a problem with a sample.** Missing or uncertain samples go in
   the report, in the app and in `Loaded from drive.txt` or `Sent to drive.txt`.
5. **Edit `.als` XML as text.** Change only sample links and take lanes. Never
   parse and re-serialize it: everything else must stay byte for byte.
6. **Old takes stay behind.** Audio only used in take lanes isn't copied, and
   the lanes are emptied in the copy. A send says so first, since takes
   recorded on the Mac may be nowhere else.
7. **The backend only answers localhost,** and changes need the
   `X-Ableton-Archive: 1` header. Keep both, so other websites can't reach it.
8. **It works offline.** No CDNs, web fonts or outside requests.

## How it fits together

**Sync:** `scanFolder` lists files, `groupProjects` sorts sets into projects,
`readSet` summarizes each `.als`, and `archive` saves it all to
`data/archive.json`. Sets with the same size and date as last time aren't read
again. The saved list is why browsing works with the drive unplugged.

**Load:** `planLoad` decides everything without copying: which samples, where
they go, what's missing. `/api/check` shows that plan and `/api/load` carries
it out: `loadProject` copies, `relinkSet` edits the sets, then the result is
opened again and checked before it gets its real name.

**Send:** the same code as a load, going the other way. `directions.mjs` holds
everything that differs. The Mac's projects come from `readMac`, which reads
them fresh each time.

**Full backup:** `fullBackup.mjs` sends each project `backupState.mjs` says needs
it, with the same code as a single send. New copies go in one folder, and old
ones are updated in place. It never updates a copy with a later save than the
Mac's: those are listed for the user to decide.

**Backed up or not:** `copies.mjs` matches projects on the Mac to copies in the
clean folder, from the `From the Mac:` line in `Sent to drive.txt`, or by folder
name if that project has moved. The labels in the list only compare the dates
of sets. A project's page uses `compareCopy.mjs`, which plans an update and
compares that with what's on the drive, so it also catches a changed sample.
Only the clean folder is ever compared, and a sync leaves it out: it belongs to
On My Mac alone.

**Jobs:** a sync, load, send or full backup runs one at a time (`lib/job.mjs`) and the front end
polls `/api/job`.

| Where | What |
| --- | --- |
| `settings.json` | The user's drive, folders and limits. In git with the defaults, for the user to edit |
| `settings.example.json` | The same defaults, to go back to. Change both together |
| `backend/src/config/` | `settings.mjs` checks and explains that file, `config.mjs` loads and saves it |
| `README.md` | A short overview and glossary. Details go in `docs/` |
| `docs/` | `setup.md` and `how-it-works.md` for users, `dev-setup.md` for developers. Keep them current |
| `backend/src/router.mjs`, `routes/` | The API, kept thin |
| `backend/src/sync/` | Reading the drive; `setXml.mjs` knows the `.als` layout |
| `backend/src/load/` | Finding samples, planning, copying, relinking, the report. Used by sends too |
| `backend/src/send/` | The clean folder: picking it, matching, comparing, keeping older versions |
| `backend/src/lib/` | Paths, fingerprints, jobs, archived names, the text notes in copies |
| `src/pages/` | `ProjectsPage` is the drive, `MacPage` is On My Mac |
| `src/utils/directions.js` | What the shared buttons and windows say and call in each view |
| `src/components/projects/`, `load/`, `mac/` | Browsing, the load and send window, the comparison |
| `src/hooks/`, `utils/`, `services/` | State, pure helpers, backend calls |
| `data/` | Saved project lists. Not in git, safe to delete |
| `Ableton Archive.app` | Double-click launcher for `npm start` |

## API

| Route | Does |
| --- | --- |
| `GET /api/archive` | The project list, and whether the drive is connected |
| `POST /api/sync` | Read the drive again (job) |
| `POST /api/check` `{projectId, setId}` | What a load would do |
| `POST /api/load` `{projectId, setId, into, name}` | Do it (job) |
| `GET /api/job` | Progress of the current job |
| `GET /api/mac` | Projects on the Mac, where each was cloned from, and its copies |
| `POST /api/send/check`, `/api/send` | Like check and load, to the clean folder. `{projectId, copy}` updates a copy |
| `POST /api/compare` `{projectId, copy}` | What an update would change |
| `POST /api/backup/check` | What a full backup would send, and its size |
| `POST /api/backup` `{into}` | Do it (job) |
| `POST /api/job/stop` | Stop a full backup after the project it's on |
| `GET /api/folders` | Folders a load can go in, or a send with `?for=send` |
| `POST /api/archived` `{projectId, archived}` | Archive, or put back |
| `GET /api/plugins` | A set's plugins, and which look installed |
| `GET /api/audio` | Play a sample from a copy the app made |
| `POST /api/open` | Open a loaded set, or show it in Finder |
| `PUT /api/settings` | Change the drive folder, the clean folder or the Mac's projects folder |

- An empty `setId` means the whole project.
- `into` is inside the main projects folder. `''` is that folder, `Beats/` is
  an existing or new folder, and `Beats/New` is a new folder that must not
  exist yet. Never inside another project.
- `name` renames the copy. With one set, the set gets the name too. With
  several, only the project folder does.
- Project and set ids are hashes of their paths, so **they change when a
  folder is renamed or archived**. Don't hold on to one across a rename.

## Code style

- Plain JavaScript and ES modules. The backend uses Node only: no packages.
  Ask before adding any dependency.
- One component per file, with a short comment saying what it's for and its
  CSS beside it. No inline styles.
- Pages stay thin. State goes in `hooks/`, pure logic in `utils/` with tests,
  fetches in `services/`. Reuse a component before writing a new one.
- Colors, fonts and radii are CSS variables in `src/styles/base.css`.
- Places in the app are in the URL hash (`#/in/<folder>`, `#/project/<id>`,
  and the same after `#/mac`), so Back works. View choices are kept with `useSavedChoice`.
- Comments say why, not what. Delete dead code.
- Errors the user will see use `httpError(status, message)`: say what
  happened and what to do next, in plain words.
- App text is plain, short and in sentence case.

## Testing

- `backend/tests/fixtures.mjs` builds a small fake drive in a temp folder.
  Import it before anything from `backend/src/`.
- **Never test against a real drive or a real projects folder.** To try the
  app by hand, point `ARCHIVE_CONFIG` at a JSON file with your own
  `driveFolder`, `macFolder` and `dataDir`.
- Add a test for any change to finding samples, relinking, copying, folder
  rules or archiving. Load tests should confirm the drive didn't change.
- Cover both `.als` layouts. A fix for one often breaks the other.
- Tests can't prove Ableton is happy. After changing `relinkSet.mjs`, ask the
  user to open a loaded set in Live before relying on it.

## Traps

- **Memory.** A string sliced from a set's XML keeps all of it alive, and a
  set can unzip to 100 MB. `readSet` copies what it keeps through JSON. Drop
  that and a large sync runs out of memory.
- **`$` in filenames.** Use a function as the replacement in
  `String.replace`, or `$&` in a sample name corrupts the set.
- **Names on a Mac.** They ignore case, and accents can be stored two ways.
  Compare with `nameKey()`.
- **`isInside()`, not `startsWith()`,** for paths. `New` isn't inside
  `New York`.
- **Archived folders.** Sets still point at a sample's old path after its
  project is archived. `findSample.mjs` handles that; keep it working.
- **The notes are read back.** `lib/notes.mjs` finds lines like `From the Mac:`
  in the text files `writeReport.mjs` writes. Change both together.
- **`settings.json` is edited by hand.** Folders in it haven't been through the
  app's checks, so `cleanFolder.mjs` checks the clean folder on every use. A bad
  file stops the app from starting. Don't fall back to defaults.
- **Older versions are copies too.** They have notes naming a project on the
  Mac. `copies.mjs` leaves them out by folder and by name, since the folder can
  be renamed.
- **Privacy prompts.** macOS can block the terminal from the drive, Music or
  Documents. That shows up as `EPERM`, not as a missing file.

## Not confirmed yet

- A sent project opened in Live from the drive.
- Sets from Live 12: no test data so far.
- "Installed" next to a plugin is a guess from filenames.
- An archived project nested inside another archived one can't be put back
  until the outer one is.

## Decided, and not built

- Sending over an old project. Sends only go to the clean folder.
- Loading a project back from the clean folder. Copy it in Finder for now.
- Cloud storage was considered and set aside.
- Matching exported songs to their projects.

## This setup

Loads go to `~/Music/Ableton/Ableton Projects`. This repo is at
`~/Documents/Code/ableton-archive`, but the launcher works from any folder as long
as it stays next to the code. The port, 8799, is in the launcher too,
so it isn't a setting. This repo is public, so keep
drive names, song names and personal paths out of it.

**Never commit the user's own `settings.json`.** It's tracked, so an edited one
shows up as a change. Leave it out of commits, or on their Mac run
`git update-index --skip-worktree settings.json` once so git ignores the edits.

The user is a musician who codes: explain results plainly, and flag risks to
their music before anything else.
