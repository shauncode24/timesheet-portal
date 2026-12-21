// Tones for the projects, as written here so Tailwind finds them. [bar, lighter bar for tasks]
export const PROJECT_TONES = [
  ['bg-accent', 'bg-accent/50'],
  ['bg-info', 'bg-info/50'],
  ['bg-heading', 'bg-heading/50'],
  ['bg-success', 'bg-success/50'],
  ['bg-warning', 'bg-warning/50'],
];

// One segmented bar for the whole range; the text under it names each segment.
export default function ShareChart({ projects }) {
  const summary = projects.map((project) => `${project.code} ${Math.round(project.share)}%`).join(' · ');

  return (
    <div>
      <div
        role="img"
        aria-label={`Share by project: ${summary}`}
        className="flex h-4 overflow-hidden rounded-full bg-surface-muted"
      >
        {projects.map((project, index) => (
          <span
            key={project.projectId}
            className={PROJECT_TONES[index % PROJECT_TONES.length][0]}
            style={{ width: `${project.share}%` }}
          />
        ))}
      </div>
      <p className="mt-3 text-sm text-ink-muted">{summary}</p>
    </div>
  );
}
