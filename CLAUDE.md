# Ableton Archive

A local web app for musicians with years of Ableton projects on an external
drive. It lists every project on the drive, and loads any set or project onto
the Mac with all its samples found, copied and relinked, ready to open.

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

Needs Node 20.19+. After a backend change, restart the server, `npm run dev`
included. Before calling work done, run lint, test and build.

## Rules that must hold

The drive can be the only copy of someone's music. These come before any
feature.

1. **Never write to the drive.** The one exception is `setArchived.mjs`,
   which renames a project's folder when the user presses Archive. Nothing
   inside a project is ever changed, moved or deleted. If a feature needs
   anything more, stop and ask first.
2. **Never replace or delete a loaded project.** A second load gets `(2)` in
   its name.
3. **A half-finished copy never looks finished.** Loads are built in a hidden
   `.loading-*` folder, checked, then renamed into place.
4. **Never hide a problem with a sample.** Missing or uncertain samples go in
   the report, in the app and in `Loaded from drive.txt`.
5. **Edit `.als` XML as text.** Change only sample links and take lanes. Never
   parse and re-serialize it: everything else must stay byte for byte.
6. **Old takes stay behind.** Audio only used in take lanes isn't copied, and
   the lanes are emptied in the copy.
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

**Jobs:** a sync or load runs one at a time (`lib/job.mjs`) and the front end
polls `/api/job`.

| Where | What |
| --- | --- |
| `backend/src/config/config.mjs` | Every setting: port, folders, space to keep free |
| `backend/src/router.mjs`, `routes/` | The API, kept thin |
| `backend/src/sync/` | Reading the drive; `setXml.mjs` knows the `.als` layout |
| `backend/src/load/` | Finding samples, planning, copying, relinking, the report |
| `backend/src/lib/` | Paths, fingerprints, jobs, archived names |
| `src/pages/ProjectsPage.jsx` | The only page |
| `src/components/projects/`, `load/` | Browsing, and the load window |
| `src/hooks/`, `utils/`, `services/` | State, pure helpers, backend calls |
| `data/` | Saved list and settings. Not in git, safe to delete |
| `Ableton Archive.app` | Double-click launcher for `npm start` |
| `drive-copy/` | Standalone tool that copies music between two drives |
| `surface/` | Standalone script that gathers missing samples off a Windows PC |

## API

| Route | Does |
| --- | --- |
| `GET /api/archive` | The project list, and whether the drive is connected |
| `POST /api/sync` | Read the drive again (job) |
| `POST /api/check` `{projectId, setId}` | What a load would do |
| `POST /api/load` `{projectId, setId, into, name}` | Do it (job) |
| `GET /api/job` | Progress of the current job |
| `GET /api/folders` | Folders a load can go in |
| `POST /api/archived` `{projectId, archived}` | Archive, or put back |
| `GET /api/plugins` | A set's plugins, and which look installed |
| `GET /api/audio` | Play a sample from a loaded project |
| `POST /api/open` | Open a loaded set, or show it in Finder |
| `PUT /api/settings` | Change the drive folder |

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
- Places in the app are in the URL hash (`#/in/<folder>`, `#/project/<id>`),
  so Back works. View choices are kept with `useSavedChoice`.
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
- **Privacy prompts.** macOS can block the terminal from the drive, Music or
  Documents. That shows up as `EPERM`, not as a missing file.

## Not confirmed yet

- Sets from Live 12: no test data so far.
- `surface/`: never run on Windows by the person who wrote it.
- "Installed" next to a plugin is a guess from filenames.
- An archived project nested inside another archived one can't be put back
  until the outer one is.

## Decided, and not built

- Changes on the Mac are **not** sent back to the drive. A "Send back to
  drive" button is the likeliest next feature. It would break rule 1, so agree
  on the design first: save a new version beside the original, never over it.
- Cloud storage was considered and set aside.
- Matching exported songs to their projects.

## This setup

Loads go to `~/Music/Ableton/Ableton Projects`. The launcher expects this repo
at `~/Documents/Code/ableton-archive`. The drive folder is set in the app and
saved in `data/settings.json`, and the copy tool's drives are in
`drive-copy/drives.json`. Neither file is in git: this repo is public, so keep
drive names, song names and personal paths out of it.

The user is a musician who codes: explain results plainly, and flag risks to
their music before anything else.
