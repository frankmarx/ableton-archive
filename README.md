# Ableton Archive

Years of Ableton projects on a hard drive, and no idea what's in half of them?
This Mac app lists every project on the drive and loads any of them onto your
MacBook, with all their samples found and relinked. When you're done, it sends a
clean copy back to the drive and tells you what's backed up.

It runs only on your Mac, works offline, and leaves your old projects alone. The
one thing it changes there is a folder's name, when you archive a project.

## Where to go

| Guide | What's in it |
| --- | --- |
| [Setup](docs/setup.md) | Start here. Installing the app and choosing your folders, with nothing but a MacBook, Ableton and a hard drive |
| [How it works](docs/how-it-works.md) | What every part of the app does, and what happens to your files |
| [Developer setup](docs/dev-setup.md) | Running it from the code and changing it |

## What it does

- **On the drive:** browse, search, and hide old projects by archiving them.
- **Load to MacBook:** copy a set or a whole project to the Mac, ready to open.
- **On My Mac:** see which projects are backed up, and what's changed since.
- **Send to Harddrive:** put a clean copy in a folder of its own on the drive.
- **Run full backup:** send everything that's out of date or not backed up.

**Before you delete any backup, open the new copy in Live and play it through.**
The app checks that every sample it linked is there. It can't hear whether the
song sounds right. See [Before you delete a
backup](docs/how-it-works.md#before-you-delete-a-backup).

## Glossary

**Ableton's words**

| Word | Meaning |
| --- | --- |
| Set | One `.als` file. It's what you open in Live, usually one song or version |
| Project | A folder with one or more sets and their samples |
| Sample | Any audio file a set uses, including your own recordings |
| Take | One pass of a recording. Live keeps the ones you didn't use in take lanes |
| Plugin | An instrument or effect made by someone else, installed separately from Live |
| Pack | Sounds installed through Ableton |

**This app's words**

| Word | Meaning |
| --- | --- |
| Drive folder | The folder on your hard drive with your old projects |
| Projects folder | The folder on your Mac where loaded projects go |
| Clean folder | The folder on the drive that only holds copies sent from the app |
| Clean copy | A project with its samples gathered inside it, and old takes and unused audio left out |
| Sync | Reading the drive to refresh the list of projects |
| Load | Copying from the drive to the Mac |
| Send | Copying from the Mac to the clean folder |
| Full backup | Sending every project that's out of date or not backed up |
| Relink | Pointing a set at its samples' new places, so Live finds them |
| Archive | Hiding a project from the list. It stays on the drive, with `(archived)` added to its folder's name |
| Original | The old project on the drive that a copy was made from |
| Out of date | Changed on the Mac since it was last sent |
| Older version | What was in the clean folder before you updated it. A full copy, kept in `Older versions` |
| Missing sample | One the app couldn't find anywhere. It's listed in the report |
| Needs review | A sample where the app wasn't sure which file is the right one |
| Report | The text file in each copy: where it came from, and any sample to check |
