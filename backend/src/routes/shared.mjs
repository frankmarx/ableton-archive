// What the drive's routes and the Mac's have in common.

import config from '../config/config.mjs'
import { planLoad } from '../load/planLoad.mjs'
import { markInstalled } from '../plugins/installedPlugins.mjs'

export const choice = (body) => ({ projectId: String(body.projectId ?? ''), setId: body.setId ? String(body.setId) : '' })

// A project as the app sees it. Samples stay on this side; the list only
// needs counts.
export const forList = (project) => ({
  ...project,
  sets: project.sets.map(({ samples: _samples, plugins, unreadable, ...set }) => ({
    ...set,
    broken: Boolean(unreadable),
    plugins: plugins.map((plugin) => plugin.name),
  })),
})

// What a load or a send would do.
export async function describePlan(way, wanted) {
  const plan = await planLoad(way, wanted)
  return {
    folderName: plan.folderName,
    size: plan.size,
    free: plan.free,
    fits: plan.free - plan.size >= config.keepFreeBytes,
    low: plan.free - plan.size < config.warnFreeBytes,
    // null = every older version is kept.
    keepOlder: config.keepOlderVersions === Infinity ? null : config.keepOlderVersions,
    samples: plan.linked,
    added: plan.added,
    missing: plan.missing,
    review: plan.review,
    takesLeftOut: plan.takesLeftOut,
    leftOut: plan.leftOut,
    plugins: await markInstalled(plan.plugins),
  }
}
