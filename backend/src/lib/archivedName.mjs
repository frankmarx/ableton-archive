// An archived project is one whose folder name ends in this. It's hidden
// from the list, and anyone looking at the drive can see why.
const MARK = ' (archived)'

export const isArchived = (folder) => folder.split('/').some((name) => name.endsWith(MARK))
export const isMarked = (folder) => folder.endsWith(MARK)
export const mark = (folder) => `${folder}${MARK}`

// A path as it was before anything in it was archived.
export const unmarked = (target) =>
  target
    .split('/')
    .map((name) => (name.endsWith(MARK) ? name.slice(0, -MARK.length) : name))
    .join('/')
