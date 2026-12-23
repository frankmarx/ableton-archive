# How Ableton projects work

Background for working on Ableton Archive. Items marked **(observed)** were
worked out from real sets saved by Live 10 and Live 11, because Ableton
doesn't document its file format. Check them against a real file before
building on them for another version.

## Words

| Word | Meaning |
| --- | --- |
| **Set** | One `.als` file. What you open in Live, usually one song or version |
| **Project** | A folder with one or more sets and their samples |
| **Sample** | Any audio file a set uses, including recordings |
| **Clip** | A piece of audio or MIDI on a track. It points to a sample |
| **Take lane** | Older recordings kept under a track. Not heard |
| **Pack** | Sounds installed through Ableton |
| **User Library** | The user's own presets and samples, shared by all projects |
| **Collect All and Save** | Live's command that copies outside samples into the project |

## A project folder

```
Song Project/
  Ableton Project Info/     marks this folder as a project
  Song.als                  a set
  Song v2.als               another set, sharing the samples
  Backup/                   older saves of the sets, made by Live
  Samples/
    Recorded/               recorded in Live
    Imported/               brought in by Collect All and Save
    Processed/              made by Live: Consolidate, Freeze, Reverse, Crop
```

- A folder is a project if it has `Ableton Project Info`. The ` Project`
  ending is only Live's habit, not proof.
- Loose sets have no such folder. The app uses the folder they're in.
- A project can sit inside another. The app treats them as two projects and
  shows the inner one on the outer one's page.
- `Backup/` is skipped: it holds old saves, not separate songs.
- `Song.wav.asd` beside a sample is Live's analysis of it: waveform and warp
  markers. Live can make it again, but the app copies it along.

## The important part: sets don't contain audio

A set is a list of instructions that **points** to audio files elsewhere. So:

- Copying only the `.als` gives a set full of missing samples.
- A set can use files from anywhere: its own project, another project, the
  User Library, Downloads, a drive that's been unplugged for years.
- Moving or renaming a folder can break sets in *other* projects.
- Deleting a project can silence songs that borrowed a sample from it.

Drum groups are a common cause: copy one from an old project into a new song,
and the new song may keep pointing at the old project's folder.

## Inside an .als file

It's gzipped XML. A small file can unzip to 100 MB, which is why the app
searches the text instead of building an XML tree.

Every use of a sample is a `<SampleRef>` holding a `<FileRef>`. The same
sample can appear hundreds of times, and every one needs updating. There are
two layouts **(observed)**.

**Live 11**

```xml
<FileRef>
  <RelativePathType Value="3" />
  <RelativePath Value="Samples/Recorded/Kick.wav" />
  <Path Value="/Users/me/Music/Song Project/Samples/Recorded/Kick.wav" />
  <LivePackName Value="" />
  <OriginalFileSize Value="687030" />
  <OriginalCrc Value="41822" />
</FileRef>
```

**Live 10 and older**: folders are a list, and an empty `Dir` means "up one".

```xml
<FileRef>
  <HasRelativePath Value="true" />
  <RelativePathType Value="3" />
  <RelativePath>
    <RelativePathElement Id="0" Dir="Samples" />
    <RelativePathElement Id="1" Dir="Recorded" />
  </RelativePath>
  <Name Value="Kick.wav" />
  <SearchHint>
    <PathHint> ...the full path, as another list of folders... </PathHint>
    <FileSize Value="687030" />
    <Crc Value="41822" />
  </SearchHint>
</FileRef>
```

A drive with a long history has both, so all code must handle both.

**`RelativePathType` (observed)**

| Value | The sample is |
| --- | --- |
| 0 | Somewhere else; only the full path is useful |
| 1 | Outside the project, given relative to it (`../Other Project/...`) |
| 3 | Inside the project |
| 5 | In Ableton's Core Library or a Pack |
| 6 | In the User Library |
| 7 | Built into Live |

Types 5 and 7, and anything with a `LivePackName`, came with Ableton. The app
doesn't copy those or call them missing. User Library samples are the user's
own, so they're copied.

**Also in the XML**

- `Creator="Ableton Live 11.3.43"` on the root: which version last saved it.
- `<AudioTrack>`, `<MidiTrack>`, `<GroupTrack>`, `<ReturnTrack>`. The name
  shown in Live is `<EffectiveName>`.
- `<Tempo>`, then `<Manual>`: the set's tempo.
- `<PluginDesc>`: a plugin and its settings. `<MxPatchRef>`: Max for Live.

## Telling samples apart

Names mean little: every kit has a `Kick 1.wav`. Live saves two better clues
with each link.

- **Size** in bytes.
- **CRC (observed):** a CRC-16 of the file's first 16,384 bytes, with
  polynomial `0x8005`, starting at 0, not reflected. It only covers the start
  of the file, so two files *can* share one. It's in `lib/fingerprint.mjs`.

When a sample isn't where the set says, the app looks in this order:

1. The saved place on the drive, relative to the project or by full path.
2. The saved full path on this Mac, if the size and CRC fit.
3. Anywhere on the drive with the same name and size, confirmed by CRC. When
   several fit, the one whose folders look most like the saved path wins.

The result is one of three:

- **Found:** linked. Exact copies in two places count as one file.
- **Review:** different files fit equally well, or nothing proves the match.
  The best one is linked, any others go in `Samples/Needs Review/` with `ALT`
  in the name, and the report says so.
- **Missing:** left as it was, and listed with where it was last seen.

The project list shows a quicker guess from names and sizes alone, so its
missing count can differ slightly from a real load.

## Take lanes

When you record several passes, Live keeps the unused ones in take lanes. They
aren't heard, but they still count as used samples, so **Collect All and Save
copies them too**, sometimes gigabytes. The app leaves them out:

- A `<SampleRef>` inside `<TakeLanes>` is an old take. If a normal clip plays
  the same file, it's heard and gets copied.
- `<TakeLanes>` is nested: a wrapper with a list of the same name inside. The
  inner one becomes `<TakeLanes />` and the wrapper stays, which matches what
  Live saves after you delete the lanes **(observed)**.

The original on the drive keeps every take.

## Relinking

Each sample in the copy is changed to type 3, with a new relative path and a
new full path. In the older layout that means rebuilding both folder lists.
Nothing else in the file changes.

Outside samples go to `Samples/Imported/`, the same place Live puts them. If
two different files share a name, the second becomes `Kick (2).wav`.

## Plugins

A set stores a plugin's name and settings, **never the plugin**. It has to be
installed and licensed on the computer that opens the set.

- Without it, the set still opens, but that device is silent or does nothing.
  Its settings normally stay in the set for when the plugin comes back.
- Formats count separately: `VST`, `VST3` and `AU` (Mac only). A set that uses
  the VST2 version of a plugin may not find the VST3 one.
- A newer major version is often a different plugin. Having Kontakt 8 doesn't
  mean a Kontakt 5 set will load.
- Kontakt and similar samplers keep their own libraries outside the project.
  Ableton doesn't list those files, so the app can't see or copy them.
- Waves hides all its plugins inside "WaveShell" files, so filenames can't
  show which are installed.

The only lasting protection is audio: freeze and flatten, or export stems,
while the plugin still works.

## Versions and computers

- Newer Live opens older sets. Once saved there, older Live usually can't open
  them.
- Sets from Windows hold Windows paths. Those never match on a Mac, so samples
  are found by relative path, or by name, size and CRC.
- A set's modified date is its last save, not when the song was written. Dates
  in recording names, like `Kick [2025-04-15 101502].aif`, are better clues.

## Drives

- exFAT works on Mac and Windows. macOS leaves `._name` and `.DS_Store` files
  on it, and the app ignores them.
- Drives are slow with many small files, so sync only rereads changed sets.
- Dragging a folder onto one with the same name in Finder can put it *inside*
  instead of replacing it. That's a common cause of `Song Project/Song
  Project`. The inner one is usually the newer copy, but check the dates.
- One copy on one drive is not a backup.
