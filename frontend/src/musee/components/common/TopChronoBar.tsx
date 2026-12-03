import { Compass, Eye, EyeOff, RotateCcw } from 'lucide-react'
import { useMuseum } from '../../context/useMuseum'

/**
 * Persistent accessible top header displaying the active temporal era (2026 or 2046),
 * museum navigation status, and a reduced-motion toggle for visitor comfort.
 */
export function TopChronoBar() {
  const { stage, reducedMotion, toggleReducedMotion, returnTo2026 } = useMuseum()

  const is2026 = stage === 'welcome'
  const isTransitioning =
    stage === 'time-travel-forward' || stage === 'time-travel-return'

  if (isTransitioning) {
    return null
  }

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 px-4 py-3 sm:px-6 sm:py-4">
      <div className="pointer-events-auto mx-auto flex max-w-7xl items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#060b1d]/75 px-4 py-2.5 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-9 w-9 items-center justify-center rounded-xl border ${
              is2026
                ? 'border-amber-400/45 bg-amber-500/15 text-amber-300'
                : 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300'
            }`}
            aria-hidden="true"
          >
            <Compass className="h-4 w-4" />
          </div>
          <div>
            <p className="font-display text-xs font-semibold tracking-wide text-slate-100 sm:text-sm">
              Museum of the Future 2046
            </p>
            <p className="font-mono text-[11px] text-slate-400">
              {is2026
                ? 'DEPARTURE TERMINAL · YEAR 2026'
                : 'ARRIVAL WING · YEAR 2046'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          {!is2026 && (
            <button
              type="button"
              onClick={returnTo2026}
              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 font-mono text-xs font-medium text-amber-200 transition hover:border-amber-300/60 hover:bg-amber-500/20 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Return to 2026</span>
              <span className="sm:hidden">2026</span>
            </button>
          )}

          <button
            type="button"
            onClick={toggleReducedMotion}
            aria-pressed={reducedMotion}
            title={
              reducedMotion
                ? 'Reduced motion is active. Click to enable full 3D motion.'
                : 'Full 3D motion is active. Click to reduce motion.'
            }
            className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 font-mono text-xs text-slate-200 transition hover:border-cyan-400/40 hover:bg-white/10 cursor-pointer"
          >
            {reducedMotion ? (
              <EyeOff className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            ) : (
              <Eye className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            )}
            <span className="hidden md:inline">
              {reducedMotion ? 'Motion: Reduced' : 'Motion: Full'}
            </span>
          </button>
        </div>
      </div>
    </header>
  )
}
