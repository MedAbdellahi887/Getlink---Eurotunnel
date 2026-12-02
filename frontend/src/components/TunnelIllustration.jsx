// Illustration originale (SVG) : navette entrant dans le tunnel. Aucune image externe → disponible hors ligne.
export default function TunnelIllustration({ label }) {
  return (
    <svg className="illus" viewBox="0 0 640 400" role="img" aria-label={label}>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1d4ea2" /><stop offset="1" stopColor="#8fb5f0" /></linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a6fd0" /><stop offset="1" stopColor="#0b2b66" /></linearGradient>
        <radialGradient id="glow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="#f2c94c" stopOpacity="0.9" /><stop offset="1" stopColor="#f2c94c" stopOpacity="0" /></radialGradient>
      </defs>
      <rect width="640" height="400" fill="url(#sky)" />
      <circle cx="520" cy="80" r="60" fill="url(#glow)" />
      <path d="M0 250 Q160 210 320 250 T640 240 V400 H0Z" fill="url(#sea)" />
      <path d="M0 270 Q120 255 240 272 T480 268 T640 270" stroke="#ffffff55" strokeWidth="2" fill="none" />
      <path d="M0 400 V290 Q0 250 60 250 H600 Q640 250 640 290 V400Z" fill="#12315f" opacity="0.0" />
      <g>
        <path d="M120 400 V250 A200 200 0 0 1 520 250 V400Z" fill="#06142b" />
        <path d="M150 400 V255 A170 170 0 0 1 490 255 V400Z" fill="#0b1f3a" stroke="#f2c94c" strokeWidth="6" />
        <path d="M190 400 V262 A130 130 0 0 1 450 262 V400Z" fill="#050f1f" />
        <g stroke="#f2c94c" strokeWidth="3" opacity="0.7">
          <line x1="320" y1="400" x2="320" y2="330" /><line x1="250" y1="400" x2="285" y2="335" /><line x1="390" y1="400" x2="355" y2="335" />
        </g>
      </g>
      <g transform="translate(40 300)">
        <rect x="0" y="22" width="190" height="46" rx="10" fill="#e9eef8" />
        <rect x="0" y="52" width="190" height="10" fill="#c8102e" />
        <rect x="12" y="30" width="28" height="16" rx="4" fill="#6ea3ff" /><rect x="50" y="30" width="28" height="16" rx="4" fill="#6ea3ff" />
        <rect x="88" y="30" width="28" height="16" rx="4" fill="#6ea3ff" /><rect x="126" y="30" width="28" height="16" rx="4" fill="#6ea3ff" />
        <path d="M190 22 H208 Q226 26 230 48 V68 H190Z" fill="#1d4ea2" />
        <circle cx="30" cy="72" r="8" fill="#222" /><circle cx="90" cy="72" r="8" fill="#222" /><circle cx="150" cy="72" r="8" fill="#222" /><circle cx="210" cy="72" r="8" fill="#222" />
      </g>
      <text x="320" y="60" textAnchor="middle" fontSize="22" fontWeight="800" fill="#fff" opacity="0.9">FR  ⇄  UK</text>
    </svg>
  );
}
