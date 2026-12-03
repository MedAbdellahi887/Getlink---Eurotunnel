import { Sparkles, CheckCircle2, Radio } from 'lucide-react'

interface EraBadgeProps {
  kind: 'retro-terminal' | 'historical' | 'projection'
  label?: string
}

/**
 * Semantic badge used across the museum to distinguish the 2026 launch terminal,
 * verified 2006–2026 historical exhibits, and 2026–2046 fictional projections.
 */
export function EraBadge({ kind, label }: EraBadgeProps) {
  if (kind === 'retro-terminal') {
    return (
      <span className="inline-flex items-center gap-2 rounded-full border border-amber-400/45 bg-amber-500/12 px-3.5 py-1 font-mono text-xs font-medium tracking-wider text-amber-200 uppercase">
        <Radio className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
        {label ?? 'Chrono-Terminal // Era 2026'}
      </span>
    )
  }

  if (kind === 'historical') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/40 bg-emerald-500/12 px-3 py-1 font-mono text-xs font-medium tracking-wide text-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        {label ?? 'Verified History (2006–2026)'}
      </span>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/45 bg-violet-500/15 px-3 py-1 font-mono text-xs font-medium tracking-wide text-violet-200">
      <Sparkles className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
      {label ?? 'Future Projection (2026–2046)'}
    </span>
  )
}
