/**
 * Logo « Mission sous la Manche » (concept « Sous la ligne », fait avec la skill logo-design) :
 * un disque plein dont le bord haut ondule (la mer), le tunnel creusé dedans (vrai trou, laisse voir le fond)
 * et le phare de la navette au centre du tunnel. Une seule couleur : currentColor.
 * Source et kit complet : brand/logo/final/ ; version simplifiée pour 16 px : msm-symbol-small.svg.
 */
export default function Logo({ className = '', title }) {
  return (
    <svg className={`logo ${className}`} viewBox="0 0 256 256" role={title ? 'img' : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <g transform="translate(0 -28)" fill="currentColor">
        <path fillRule="evenodd" d="M30.4 92q24.4-17 48.8 0t48.8 0 48.8 0 48.8 0A104 104 0 1 1 30.4 92zM90 206V168a38 38 0 0 1 76 0v38z" />
        <circle className="logo-light" cx="128" cy="180" r="14" />
      </g>
    </svg>
  );
}
