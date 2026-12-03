import { useEffect, useRef } from 'react'
import gsap from 'gsap'
import { Bot, Compass, RotateCcw, Sparkles } from 'lucide-react'
import { useMuseum } from '../../context/useMuseum'
import { THEMATIC_ROOMS } from '../../data/rooms'
import { EraBadge } from '../common/EraBadge'
import { HoloPanel } from '../common/HoloPanel'

/**
 * 2046 Arrival Threshold: Confirms arrival in 2046 with the futuristic holographic
 * visual system and provides the entry dock for Stage C (Meet ARIA & The 6 Rooms).
 */
export function ArrivalPreview() {
  const { returnTo2026, startExperience, reducedMotion } = useMuseum()
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (reducedMotion || !rootRef.current) return

    const ctx = gsap.context(() => {
      gsap.from('.arrival-reveal', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      })
    }, rootRef)

    return () => ctx.revert()
  }, [reducedMotion])

  return (
    <main
      ref={rootRef}
      className="relative min-h-screen w-full overflow-hidden bg-[#040714] px-4 pt-24 pb-16 sm:px-6 lg:px-8"
    >
      {/* 2046 Deep Navy + Electric Cyan/Violet Ambient Aura */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.16),transparent_55%),radial-gradient(ellipse_at_bottom_right,rgba(139,92,246,0.18),transparent_55%)]"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto flex max-w-6xl flex-col gap-8">
        {/* Arrival Banner */}
        <HoloPanel className="arrival-reveal p-6 sm:p-10">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <EraBadge kind="projection" label="Arrival Confirmed · Year 2046" />
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/35 bg-cyan-500/10 px-3 py-1 font-mono text-xs text-cyan-200">
                  <Bot className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  ARIA Virtual Guide Ready
                </span>
              </div>

              <h1 className="holo-glow-text font-futuristic text-3xl font-bold tracking-wide text-white sm:text-4xl md:text-5xl">
                Welcome to 2046
              </h1>

              <p className="max-w-2xl text-base leading-relaxed text-slate-200">
                &ldquo;Greetings, temporal visitor. I am <strong className="text-cyan-300">ARIA</strong>,
                curator of the Museum of the Future 2046. Your chronological jump from
                2026 is complete. Ahead lie six thematic wings bridging verified human
                history (2006–2026) and speculative horizons (2026–2046).&rdquo;
              </p>
            </div>

            <div className="flex flex-wrap gap-3 lg:flex-col lg:items-stretch">
              <button
                type="button"
                onClick={startExperience}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-cyan-400/45 bg-cyan-500/15 px-5 py-3 font-display text-sm font-semibold text-cyan-100 transition hover:bg-cyan-500/25 cursor-pointer"
              >
                <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                <span>Replay Time Travel</span>
              </button>
              <button
                type="button"
                onClick={returnTo2026}
                className="inline-flex items-center justify-center gap-2 rounded-2xl border border-amber-400/40 bg-amber-500/12 px-5 py-3 font-display text-sm font-semibold text-amber-100 transition hover:bg-amber-500/22 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Return to 2026</span>
              </button>
            </div>
          </div>
        </HoloPanel>

        {/* Preview of the Six Thematic Wings (Foundation for Next Stages) */}
        <section aria-labelledby="wings-heading" className="space-y-4">
          <div className="arrival-reveal flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Compass className="h-5 w-5 text-cyan-300" aria-hidden="true" />
              <h2
                id="wings-heading"
                className="font-display text-xl font-semibold text-white sm:text-2xl"
              >
                The Six Thematic Wings (Architecture Ready)
              </h2>
            </div>
            <p className="font-mono text-xs text-slate-400">
              Next Phase: ARIA Dialogue · Lobby · 6 Rooms · Before/After · Passport
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {THEMATIC_ROOMS.map((room) => (
              <HoloPanel key={room.id} className="arrival-reveal flex flex-col justify-between p-5">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="font-mono text-xs font-semibold uppercase tracking-wider"
                      style={{ color: room.accentColor }}
                    >
                      Wing 0{room.order} · {room.badgeLabel}
                    </span>
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: room.accentColor,
                        boxShadow: `0 0 12px ${room.accentColor}`,
                      }}
                      aria-hidden="true"
                    />
                  </div>
                  <h3 className="font-display text-lg font-bold text-white">
                    {room.title}
                  </h3>
                  <p className="text-xs font-medium text-cyan-200/80">
                    {room.subtitle}
                  </p>
                  <p className="text-sm leading-relaxed text-slate-300">
                    {room.description}
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[11px] text-slate-400">
                  <span>4 Periods: 2006–2046</span>
                  <span className="text-cyan-300">Ready for Stage D</span>
                </div>
              </HoloPanel>
            ))}
          </div>
        </section>
      </div>
    </main>
  )
}
