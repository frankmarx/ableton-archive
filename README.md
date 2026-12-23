# Ableton Archive

Browse the Ableton projects on a hard drive and load any of them onto the
MacBook, ready to open. Runs only on this Mac and works
offline.

## Run it

```
npm install     # first time only
npm start       # then open http://localhost:8799
```

Or double-click **Ableton Archive.app** in this folder: it does both in
Terminal, then opens the app in its own Chrome window.

Plug in the drive and press **Sync drive**. After that the list can be
browsed with the drive unplugged. Switch between directories and all
projects, and between cards and rows; the app remembers both. If macOS asks whether your terminal may
use a removable drive or the Music folder, allow it.

Needs Node 20.19 or newer (`node -v`).

## What loading does

Load one set, or a whole project with every set in it. Either way you get a
project folder. For each set:

1. Finds every sample the set plays: in the project, where the set last saw
   it (drive or Mac), then anywhere on the drive by name and size, confirmed
   with the checksum Ableton saves.
2. Copies the set and those samples to `~/Music/Ableton/Ableton Projects`,
   or a folder inside it that you click to or type (never inside
   another project). Outside samples go in `Samples/Imported`.
   Click its name in the load window to call the copy something else.
3. Clears old takes (take lanes) from the copy and links every sample to its
   new place.
4. Checks the finished copy, then shows a report. It's also saved in the
   project as `Loaded from drive.txt`.

- If two different files could be the right one, the best match is used and
  the others go in `Samples/Needs Review` with `ALT` in the name.
- Loading only reads the drive. A second load makes a new "(2)" folder
  instead of replacing the first.
- Changes made on the Mac are **not** copied back to the drive.
- Plugins, Ableton Packs and Kontakt libraries aren't copied.

### Before you delete a backup

Test the loaded copy in Ableton Live first. The app checks that every sample
it linked is there, but it can't tell whether the song sounds right.

1. Open each set in the loaded project and play it through.
2. Check that Live isn't reporting missing files, and read
   `Loaded from drive.txt` for missing or uncertain samples.
3. Remember that the copy leaves out old takes. Only the original has them.

Until every set passes, keep the original and its backups.

## Archiving

**Archive**, on a project's page or after a load, hides a project from the
list. It adds `(archived)` to the folder's name on the drive and changes
nothing inside. **Show archived** lists them, and **Put back in the list**
undoes it. Other projects that borrow its samples still load. Opened straight
from the drive, though, they'd need those samples found again.

## Settings

The drive folder can be changed in the app. Everything else is in
`backend/src/config/config.mjs`: port, destination folder, and how much
space to keep free (5 GB).

## Code

```
npm run dev      # app + backend with live reload, http://localhost:5180
npm test         # backend on a small fake drive, and the directory view
npm run lint
```

| Folder | What's there |
| --- | --- |
| `backend/src/sync/` | Reading the drive: `scanFolder`, `readSet`, `groupProjects` |
| `backend/src/sync/setXml.mjs` | How an `.als` file is laid out (Live 9-11) |
| `backend/src/load/` | Finding samples, planning, copying, relinking, the report |
| `backend/src/routes/` | The API, kept thin |
| `src/components/projects/`, `load/` | The list, and the load modal |
| `data/` | The saved list and settings (not in git; safe to delete) |

Code style, and the rules that keep the drive safe, are in `CLAUDE.md`. How
Ableton stores projects and links samples is in `CONTEXT.md`.
