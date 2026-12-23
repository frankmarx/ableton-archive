// What to call each backup state (backend/src/send/backupState.mjs). A card only
// ever says one of three things, so `card` is what a partly backed up one gets.

export const BACKUP = {
  done: { label: 'Backed up', tone: 'good' },
  changed: { label: 'Out of date', tone: 'warn' },
  partly: { label: 'Partly backed up', card: 'Not backed up', tone: 'bad' },
  none: { label: 'Not backed up', tone: 'bad' },
}
