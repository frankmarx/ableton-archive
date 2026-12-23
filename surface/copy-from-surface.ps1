# Copies music files from the Surface to the hard drive, into
# Music\surface-archive. Start it with "Run on Surface.bat".
#
#   1. Looks for every sample the Ableton projects on the drive are missing.
#   2. Lists the stem folders it finds, so you can pick which to copy.
#   3. Lets you add any other folder.
#
# It shows what it will copy and asks before starting. Nothing on the Surface
# is changed, and nothing already on the drive is replaced.

$ErrorActionPreference = 'Stop'

# Size in bytes (0 = unknown), a tab, then the file name.
$wantedList = @'
332813968	000102_0004.wav
2572432	000307_0017.wav
59020432	001029_0033.wav
0	010219_0035.wav
51476252	02 Spectacle.wav
29904044	07 Anywhere.wav
3416108	21-Audio 0001 [2022-09-18 212645] R.wav
3416108	21-Audio 0001 [2022-09-18 212645].wav
2058284	21-Audio 0008 [2022-09-18 214131].wav
6783020	25-Audio 0005 [2021-11-12 124629].wav
1632044	25-Audio 0007 [2021-11-12 125104].wav
6783020	26-Audio 0005 [2021-11-12 124629].wav
1632044	26-Audio 0007 [2021-11-12 125104].wav
65536	3-Audio 1 [2022-06-21 190728]-1.wav
65536	3-Audio 1 [2022-06-21 190728]-2.wav
65536	3-Audio 1 [2022-06-21 190728]-3.wav
65536	3-Audio 1 [2022-06-21 190728]-4.wav
65536	3-Audio 1 [2022-06-21 190728]-5.wav
65536	3-Audio 1 [2022-06-21 190728].wav
65536	3-Audio 1 [2022-06-21 190734]-1.wav
65536	3-Audio 1 [2022-06-21 190734]-2.wav
65536	3-Audio 1 [2022-06-21 190734]-3.wav
65536	3-Audio 1 [2022-06-21 190734]-4.wav
65536	3-Audio 1 [2022-06-21 190734]-5.wav
65536	3-Audio 1 [2022-06-21 190734]-6.wav
65536	3-Audio 1 [2022-06-21 190734]-7.wav
65536	3-Audio 1 [2022-06-21 190734]-8.wav
65536	3-Audio 1 [2022-06-21 190734].wav
15535148	33-Audio 0008 [2023-12-16 210921].wav
125944364	33-Audio 0009 [2023-12-16 211020].wav
0	4-Audio 0001 [2020-03-11 111702].wav
5701632	4-Audio 0001 [2024-03-27 182619].wav
11415596	4-Audio 0001 [2024-06-30 102137].wav
4390912	4-Audio 0003 [2024-03-27 183203].wav
786432	4-Audio 0004 [2024-03-27 183236].wav
1769472	4-Audio 0006 [2024-03-27 183325].wav
1048576	4-Audio 0008 [2024-03-27 183412].wav
1048576	4-Audio 0009 [2024-03-27 183430].wav
0	41 Break My Fall (1).wav
1904684	7-Audio 0001 [2022-06-14 195724].wav
0	89BPM Moment Beat.wav
33116370	Addison Rae - Diet Pepsi [Acapella].wav
63648150	American Boy (Instrumental).wav
30466126	Baby Keem - Honest (Acapella)-YConverter.app.wav
30912078	Baby_cest_vous.wav
54992494	Bache Kabul.wav
2521728	Break It to Me Gently BRENDA LEE (with lyrics) - sunryse111 (128k).m4a
43853612	Charli XCX - Stay Away [Official Audio].wav
66746338	Cherish the Day.wav
319443	Chimes.m4a
2457644	Close 0003 [2023-12-16 131411].wav
1907756	Close 0005 [2023-12-16 131713].wav
1047596	Close 0006 [2023-12-16 131733].wav
49063382	DAY 6 Acapella 85BPM, C# Minor .wav
67574010	Devil In A New Dress.wav
37674506	Dua Lipa - End Of An Era (Official Visualiser).wav
14966980	Easter Pink [vocals].wav
56642074	Estelle ft. Kanye West - American Boy (Official Acapella).wav
50183902	Fame (2016 Remaster).wav
34129612	Fraud 3.1.wav
33439352	Fraud Instrumental 69 BPM.wav
9349244	Freeze 22-21-Audio 1 [2022-09-17 163930] R.wav
9349244	Freeze 22-21-Audio 1 [2022-09-17 163930].wav
9349244	Freeze 23-21-Audio 3 [2022-09-17 163930] R.wav
9349244	Freeze 23-21-Audio 3 [2022-09-17 163930].wav
2228508	Freeze Cool Keys [2022-09-17 234952] R.wav
49381790	Grimes ｜ Genesis.wav
0	Honeymoon (Audio) - Lana Del Rey.wav
0	ill_come_running_back_to_you.wav
45281492	Inner Wave - Memory (Trees).wav
4607802	ISAIAH RASHAD - SUPAFICIAL (OFFICIAL AUDIO) - isaiah rashad (128k).m4a
50034948	Joey Bada$$ - Fallin' (Official Video).wav
36016056	Kali Uchis - Moonlight (138 bpm Acapella⧸Vocals).wav
21393044	Kanye West & Ty Dolla $ign - BURN (Lyrics).wav
46080510	Kanye West - Flashing Lights - (Acapella⧸Isolated Vocals).wav
41156834	Kanye West - I'M IN IT  Yeezus [Explicit Version].wav
191209004	Kick 0001 [2023-10-29 210224].wav
76562638	Lana Del Rey - A&W (Audio).wav
37839072	Men I Trust - Show Me How.wav
208279	N Clarkson St 11.m4a
1312477	N Clarkson St 9.m4a
32754834	Nas - Jodeci Member (Official Audio).wav
36619140	No More 3.0.wav
1424126	OLIVER_crash_cymbal_one_shot_real_clean_03 R-1.wav
1424126	OLIVER_crash_cymbal_one_shot_real_clean_03 R.wav
4687916	OLIVER_fx_juno_106_roll R.wav
42877006	pisha_-_who_you_really_are.wav
191209004	Room Back 0001 [2023-10-29 210226].wav
7546796	Room Back 0045 [2023-11-08 122828].wav
191209004	Room Front 0001 [2023-10-29 210227].wav
7546796	Room Front 0045 [2023-11-08 122828].wav
0	Room Return 0002 [2023-12-16 130237].wav
1837100	Room Return 0002 [2023-12-16 130237].wav
4804652	Room Return 0006 [2023-12-16 131135].wav
2457644	Room Return 0006 [2023-12-16 131411].wav
1907756	Room Return 0008 [2023-12-16 131713].wav
1047596	Room Return 0009 [2023-12-16 131733].wav
33684396	Sabrina Carpenter - Espresso (Official Audio).wav
35628180	Sabrina Carpenter - Feather (Lyric Video).wav
29765454	Simple1.wav
191209004	Snare Bottom 0001 [2023-10-29 210220].wav
191209004	Snare Top 0001 [2023-10-29 210223].wav
61640	Snare-LD.aif
388848	st (13)e3.wav
63426382	Stagnency.wav
36992846	strawberry.wav
457464	t1 (3)e2.wav
70081422	Tame Impala - New Person, Same Old Mistakes (Original Instrumental).wav
26459682	Tame_Impala_-_If_You_Want_Me_To_Show_You_Remastered.wav
53014606	teddy-pendergrass-love-t-k-o-official-audio-wkyjqp.wav
191209004	Tom 0001 [2023-10-29 210222].wav
40915164	Travis Scott - I KNOW ？ (Official Audio).wav
1137672	Tshirt Superstar 19.m4a
15680080	while in your dream stems 10-Audio.wav
15680080	while in your dream stems 13-Splice INSTRUMENT.wav
15680080	while in your dream stems 19-Audio.wav
15680080	while in your dream stems 21-Audio.wav
15680080	while in your dream stems 22-Serum 2.wav
15680080	while in your dream stems 32-Audio.wav
15680080	while in your dream stems 33-Audio.wav
15680080	while in your dream stems 34-Audio.wav
15680080	while in your dream stems 9-Group.wav
41136316	Yung Lean - 'Agony' (Official Audio).wav
'@

$audio = @('.wav', '.aif', '.aiff', '.mp3', '.m4a', '.flac', '.ogg')
$skipFolders = @('Windows', 'Program Files', 'Program Files (x86)', 'ProgramData', 'AppData', '$Recycle.Bin',
  'System Volume Information', 'Recovery', 'PerfLogs', '$WinREAgent', 'node_modules', '.git')

function Format-Size([double]$bytes) {
  if ($bytes -ge 1e9) { return ('{0:N1} GB' -f ($bytes / 1e9)) }
  return ('{0:N0} MB' -f [Math]::Ceiling($bytes / 1e6))
}

function Get-TotalSize($files) {
  $total = [double]0
  foreach ($file in $files) { $total += $file.Length }
  return $total
}

function Get-ReadyDrives {
  foreach ($drive in [System.IO.DriveInfo]::GetDrives()) {
    if ($drive.IsReady -and ($drive.DriveType -eq 'Fixed' -or $drive.DriveType -eq 'Removable')) { $drive }
  }
}

# The hard drive is the one holding Music\Ableton\Projects.
function Find-ArchiveDrive {
  foreach ($drive in Get-ReadyDrives) {
    if ([System.IO.Directory]::Exists($drive.Name + 'Music\Ableton\Projects')) { return $drive }
  }
  return $null
}

# Every audio file under a folder. Folders Windows won't open are skipped.
# Files in a stem folder also carry that folder's path.
function Find-Audio([string]$start) {
  $folders = New-Object 'System.Collections.Generic.Stack[string]'
  $stems = New-Object 'System.Collections.Generic.Stack[string]'
  $folders.Push($start)
  $stems.Push('')
  $looked = 0
  while ($folders.Count -gt 0) {
    $folder = $folders.Pop()
    $stem = $stems.Pop()
    $looked += 1
    if ($looked % 500 -eq 0) { Write-Host -NoNewline '.' }
    try { $items = (New-Object System.IO.DirectoryInfo $folder).GetFileSystemInfos() } catch { continue }
    foreach ($item in $items) {
      if ($item -is [System.IO.DirectoryInfo]) {
        if ($skipFolders -contains $item.Name) { continue }
        if ($item.Attributes -band [System.IO.FileAttributes]::ReparsePoint) {
          # Shortcuts to other folders would be searched twice. OneDrive
          # folders look similar but aren't links, so they stay in.
          $link = $null
          try { $link = (Get-Item -LiteralPath $item.FullName -Force).LinkType } catch { continue }
          if ($link) { continue }
        }
        $inside = $stem
        # Not "System", which has "stem" in it.
        if (-not $inside -and $item.Name -match '(?<!sy)stem|multi-?track') { $inside = $item.FullName }
        $folders.Push($item.FullName)
        $stems.Push($inside)
      }
      elseif ($audio -contains $item.Extension) {
        New-Object PSObject -Property @{ Path = $item.FullName; Name = $item.Name; Length = $item.Length; Stem = $stem }
      }
    }
  }
}

# Copies one file, keeping its folders, and checks the copy matches.
# Returns 'copied', 'already there', or what went wrong.
function Copy-Checked($file, [string]$target) {
  $to = [System.IO.Path]::Combine($target, $file.Path.Substring(3))
  $partial = $null
  try {
    $folder = [System.IO.Path]::GetDirectoryName($to)
    $base = [System.IO.Path]::GetFileNameWithoutExtension($to)
    $ext = [System.IO.Path]::GetExtension($to)
    $number = 2
    while ([System.IO.File]::Exists($to)) {
      if ((New-Object System.IO.FileInfo $to).Length -eq $file.Length) { return 'already there' }
      $to = [System.IO.Path]::Combine($folder, "$base ($number)$ext")
      $number += 1
    }
    [void][System.IO.Directory]::CreateDirectory($folder)
    $partial = "$to.partial"
    [System.IO.File]::Copy($file.Path, $partial, $true)
    $before = (Get-FileHash -LiteralPath $file.Path -Algorithm SHA1).Hash
    $after = (Get-FileHash -LiteralPath $partial -Algorithm SHA1).Hash
    if ($before -ne $after) { throw 'the copy did not match the original' }
    [System.IO.File]::Move($partial, $to)
    return 'copied'
  }
  catch {
    $problem = $_.Exception.Message
    if ($partial -and [System.IO.File]::Exists($partial)) {
      try { [System.IO.File]::Delete($partial) } catch { }
    }
    return "failed: $problem"
  }
}

# ---------------------------------------------------------------------------

$drive = Find-ArchiveDrive
if (-not $drive) {
  Write-Host "Can't find the hard drive. Plug it in, wait for it to show up in File Explorer, then run this again."
  exit 1
}
$target = $drive.Name + 'Music\surface-archive'
Write-Host "Hard drive: $($drive.Name)  ($(Format-Size $drive.AvailableFreeSpace) free)"
Write-Host "Copies go to: $target"
Write-Host ''

Write-Host -NoNewline 'Looking for audio on this Surface. This can take a few minutes '
$found = @(foreach ($source in Get-ReadyDrives) {
  if ($source.Name -ne $drive.Name) { Find-Audio $source.Name }
})
Write-Host ''
Write-Host "Found $($found.Count) audio files."
Write-Host ''

# 1. Samples the drive's projects are missing, by name and size.
$byName = @{}
foreach ($file in $found) {
  if (-not $byName.ContainsKey($file.Name)) { $byName[$file.Name] = New-Object System.Collections.ArrayList }
  [void]$byName[$file.Name].Add($file)
}
$chosen = @{}
$notFound = New-Object System.Collections.ArrayList
$foundCount = 0
foreach ($line in ($wantedList -split "`r?`n")) {
  $parts = $line -split "`t", 2
  if ($parts.Count -lt 2) { continue }
  $size = [long]$parts[0]
  $name = $parts[1]
  $matching = @()
  if ($byName.ContainsKey($name)) {
    $matching = @($byName[$name] | Where-Object { $size -eq 0 -or $_.Length -eq $size })
  }
  if ($matching.Count -eq 0) { [void]$notFound.Add($name); continue }
  $foundCount += 1
  foreach ($file in $matching) { $chosen[$file.Path] = $file }
}
Write-Host "Missing samples: found $foundCount of $($foundCount + $notFound.Count)."
Write-Host ''

# 2. Stem folders.
$stemGroups = @($found | Where-Object { $_.Stem } | Group-Object -Property Stem | Sort-Object -Property Name)
if ($stemGroups.Count -gt 0) {
  Write-Host 'Stem folders:'
  for ($i = 0; $i -lt $stemGroups.Count; $i += 1) {
    $group = $stemGroups[$i]
    Write-Host ('  {0,3}  {1,8}  {2}' -f ($i + 1), (Format-Size (Get-TotalSize $group.Group)), $group.Name)
  }
  Write-Host ''
  $answer = Read-Host 'Which ones? Type numbers like 1,4,7, or A for all, or press Enter for none'
  $picked = @()
  if ($answer.Trim() -eq 'a') { $picked = $stemGroups }
  else {
    foreach ($match in [regex]::Matches($answer, '\d+')) {
      $number = [int]$match.Value
      if ($number -ge 1 -and $number -le $stemGroups.Count) { $picked += $stemGroups[$number - 1] }
    }
  }
  foreach ($group in $picked) { foreach ($file in $group.Group) { $chosen[$file.Path] = $file } }
}
else { Write-Host 'No folders with "stem" or "multitrack" in the name.' }

# 3. Anything else.
while ($true) {
  Write-Host ''
  $folder = (Read-Host 'Another folder to copy? Drag it here and press Enter, or just press Enter to go on').Trim().Trim('"').TrimEnd('\')
  if (-not $folder) { break }
  if (-not [System.IO.Directory]::Exists($folder)) { Write-Host "Can't find that folder."; continue }
  $folder = [System.IO.Path]::GetFullPath($folder)
  if ($folder.StartsWith($drive.Name, [System.StringComparison]::OrdinalIgnoreCase)) { Write-Host "That's already on the hard drive."; continue }
  if ($folder.Length -lt 4) { Write-Host 'Pick a folder, not a whole drive.'; continue }
  # Everything in it this time, so whole Ableton projects come along intact.
  $files = @(Get-ChildItem -LiteralPath $folder -Recurse -File -Force -ErrorAction SilentlyContinue)
  foreach ($file in $files) {
    $chosen[$file.FullName] = New-Object PSObject -Property @{ Path = $file.FullName; Name = $file.Name; Length = $file.Length; Stem = '' }
  }
  Write-Host "Added $($files.Count) files."
}

$files = @($chosen.Values | Sort-Object -Property Path)
if ($files.Count -eq 0) {
  Write-Host 'Nothing to copy.'
  exit 0
}
$total = Get-TotalSize $files
Write-Host ''
Write-Host "Ready to copy $($files.Count) files ($(Format-Size $total)) to $target"
if ($total + 1e9 -gt $drive.AvailableFreeSpace) {
  Write-Host "That won't fit on the hard drive. Run this again and pick less."
  exit 1
}
if ((Read-Host 'Copy them? Type Y for yes').Trim() -ne 'y') {
  Write-Host 'Nothing was copied.'
  exit 0
}

$copied = 0
$already = 0
$log = New-Object System.Collections.ArrayList
$done = 0
foreach ($file in $files) {
  $done += 1
  Write-Host "[$done of $($files.Count)] $($file.Name)"
  $result = Copy-Checked $file $target
  if ($result -eq 'copied') { $copied += 1 }
  elseif ($result -eq 'already there') { $already += 1 }
  else { Write-Host "    $result" }
  [void]$log.Add("$result`t$($file.Path)")
}
$failed = $files.Count - $copied - $already

if ($notFound.Count -gt 0) {
  [void]$log.Add('')
  [void]$log.Add('MISSING SAMPLES NOT ON THIS SURFACE')
  foreach ($name in $notFound) { [void]$log.Add($name) }
}
[void][System.IO.Directory]::CreateDirectory($target)
$logFile = [System.IO.Path]::Combine($target, ('copy log {0}.txt' -f (Get-Date -Format 'yyyy-MM-dd HHmmss')))
[System.IO.File]::WriteAllLines($logFile, [string[]]$log.ToArray())

Write-Host ''
Write-Host "Copied $copied, already there $already, failed $failed."
Write-Host "Full list: $logFile"
Write-Host 'Eject the drive before you unplug it.'
