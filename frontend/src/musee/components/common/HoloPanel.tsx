import type { ReactNode } from 'react'

interface HoloPanelProps {
  children: ReactNode
  className?: string
  variant?: '2046' | 'retro'
}

/**
 * Reusable atmospheric container supporting both the 1970s retro-futuristic
 * console aesthetic (2026) and the holographic 2046 museum glass aesthetic.
 */
export function HoloPanel({
  children,
  className = '',
  variant = '2046',
}: HoloPanelProps) {
  if (variant === 'retro') {
    return (
      <div
        className={`relative overflow-hidden rounded-3xl border border-amber-400/35 bg-[#111424]/85 shadow-[0_24px_70px_rgba(0,0,0,0.72),0_0_42px_rgba(245,158,11,0.12)] backdrop-blur-xl ${className}`}
      >
        <div className="retro-stripes h-1.5 w-full opacity-90" aria-hidden="true" />
        {children}
      </div>
    )
  }

  return (
    <div className={`holo-panel relative overflow-hidden rounded-3xl ${className}`}>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/60 to-transparent"
        aria-hidden="true"
      />
      {children}
    </div>
  )
}
