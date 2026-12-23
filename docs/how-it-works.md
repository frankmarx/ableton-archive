# How the app behaves

What each part of the app does, and what happens to your files. To install it
or change a folder, see [setup.md](setup.md).

## The three places

| Place | What's in it | What the app does there |
| --- | --- | --- |
| **Drive folder** | Your old projects | Reads. Archiving renames a project's folder. Nothing else changes |
| **Projects folder on the Mac** | Projects you're working on | Adds loaded projects. Never changes or deletes one |
| **Clean folder on the drive** | Cleaned backups | Adds and updates projects you send |

```
 Drive folder  --- Load to MacBook --->  Mac  --- Send to Harddrive --->  Clean folder
```

The clean folder can be inside the drive folder, but the app treats them as
separate. It never shows up in the drive's list.

## On the drive

**Sync drive** reads the drive and saves a list of every project, so you can
browse with the drive unplugged. Sync again after the drive's contents change.

- Browse by folder or all projects at once, as cards or a list.
- Search by project, set, track or plugin.
- A project's page shows its sets, tempo, tracks, plugins and missing samples.

### Load to MacBook

Copies one set or a whole project to the Mac. The window shows the size,
what's missing and where it will go before anything is copied. Then the app:

1. Finds every sample the sets play. It looks in the project, then where the set
   last saw the sample, then anywhere on the drive by name and size, confirmed
   with the checksum Ableton saves.
2. Copies the sets and samples. Samples from outside the project go in
   `Samples/Imported`.
3. Clears old takes from the copy, and links each sample to its new place.
4. Checks the finished copy, then shows a report.

To call the copy something else, click its name in the window. It can go in any
folder inside the projects folder, but never inside another project.

The report is saved in the project as `Loaded from drive.txt`. Loading the same
project again makes a second copy with `(2)` in its name.

When several different files could be the right sample, the best match is used.
The others go in `Samples/Needs Review`, with `ALT` in the name.

### Archive

Hides a project you're done with. It adds `(archived)` to the folder's name on
the drive and changes nothing inside. **Show archived** lists them, and **Put
back in the list** undoes it.

Other projects that borrow its samples still load in the app. If you open one of
those straight from the drive, Live will ask you to find the samples again.

### Before you delete a backup

Test the loaded copy in Live first.

1. Open each set in the loaded project and play it through.
2. Check that Live isn't reporting missing files, and read
   `Loaded from drive.txt` for missing or uncertain samples.
3. Remember that the copy leaves out old takes. Only the original has them.

Until every set passes, keep the original and its backups.

## On My Mac

Lists what's in the projects folder on the Mac. It's read fresh each time, so
there's nothing to sync. Each project's page says where it was cloned from, and
whether that original is archived.

### Is it backed up?

| Label | What it means |
| --- | --- |
| **Backed up** | The clean folder has these sets, with the same save dates |
| **Out of date** | A set was saved, added or removed since |
| **Not backed up** | It isn't in the clean folder, or only some of its sets are |

Cards only show this label. A project's page has the rest: how many sets are
inside, whether only some were sent, and whether the original is archived.

Only the clean folder is checked, never your old projects. With the drive
unplugged, there are no labels.

The labels compare the save dates of sets. If you edit a sample's file without
saving the set, only the project's page notices.

### Send to Harddrive

Puts a cleaned copy in the clean folder, with the same window and steps as
loading. It sends what you last saved in Live, so save first. The report is
`Sent to drive.txt`, which also says where the project was first cloned from.

**Old takes and unused audio aren't sent.** If you recorded them on the Mac,
they may be nowhere else. The window warns you first. Keep the project on the
Mac if you still want them.

### Run full backup

Sends every project that's out of date or not backed up, one after another. The
button is there whenever at least one needs it. Before anything is copied, the
window shows the total size, the space left on the drive, which projects are
going, and any missing samples or takes that stay behind.

- **New copies** all go in one folder, which you pick. It's the clean folder
  itself unless you choose or type another inside it.
- **Out of date copies** are updated where they already are, and the versions
  they replace go to `Older versions`. If you pick a different folder, they
  don't move there.
- **A newer save on the drive** is skipped and listed, so an old version never
  goes over a new one. Compare the two on the project's page and decide there.
- **If one project fails,** the rest still go. The report says which and why.
- **To stop,** press **Stop after this project**. If you unplug the drive, the
  backup ends there. Run it again to do what's left.

It won't start if it would leave less space than `keepFreeGB`.

### When it's in both places

The project's page lists what's different: tempo, tracks, plugins, samples,
whole sets, and files. If the drive has the newer save, it says so.

**Update the drive's version** sends the Mac's version. The one it replaces
moves to a folder for older versions:

```
Clean Projects/
  Night Drive Project/                       the current version
  Older versions/
    Night Drive Project, until 2026-12-23/   replaced that day
```

Each older version is a full copy, so they take up real space. They're all kept
unless you set `keepOlderVersions` to a number (see [setup.md](setup.md)). They
don't count as backups, and don't show up anywhere in the app.

### Getting a project back

The app can't load from the clean folder yet. In Finder, copy the project's
folder from there to the projects folder on the Mac.

## What the app never does

- Change, move or delete anything inside an old project.
- Replace a project on the Mac.
- Write to the drive outside the clean folder, apart from the archive rename.
- Leave a half-finished copy looking finished. Copies are built in a hidden
  folder and only get their real name once they've been checked.
- Go online, or answer anything but this Mac.

It deletes only two things: its own unfinished copies, and older versions past
the number you set, if you set one.

## What it can't do

- **Tell if a song sounds right.** Open a copy in Live before you delete
  anything it replaces.
- **Copy plugins, Ableton Packs or Kontakt libraries.** They have to be
  installed on the Mac.
- **Be sure a plugin is installed.** "Installed" is a guess from file names.
