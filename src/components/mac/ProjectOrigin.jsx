// Where a project on the Mac was cloned from, from the note in its folder,
// and whether that original is archived on the drive.
function ProjectOrigin({ origin }) {
  if (!origin) return <p className="project-view__facts">Not cloned from the drive, going by its folder. It may have been made on this Mac.</p>

  return (
    <p className="project-view__facts">
      Cloned from {origin.folder} on the drive. The original {origin.archived ? 'is archived' : "isn't archived"}.
    </p>
  )
}

export default ProjectOrigin
