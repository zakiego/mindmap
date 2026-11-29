// The same mark as apps/web's favicon: a root idea with two branches.
export function MindmapMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path d="M8 12c3 0 3-6 7-6M8 12c3 0 3 6 7 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <rect x="2" y="9" width="7" height="6" rx="3" fill="currentColor" />
      <circle cx="18" cy="6" r="3" fill="currentColor" />
      <circle cx="18" cy="18" r="3" fill="currentColor" />
    </svg>
  )
}
