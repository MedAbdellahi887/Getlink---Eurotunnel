import { useTranslation } from 'react-i18next';

// Petit fichier à part (pas dans le morceau 3D chargé à la demande) : le même écran de chargement
// s'affiche dès le premier instant, pendant le téléchargement du code 3D puis pendant celui des modèles.
/** Écran de chargement de la scène : la navette traverse le tunnel FR → UK au rythme du vrai chargement. */
export default function SceneLoader({ progress = { p: 0.04, n: 0, total: 6 } }) {
  const { t } = useTranslation();
  const { p, n, total } = progress;
  const label = p >= 1 ? t('scene.stage.done') : p >= 0.9 ? t('scene.stage.light') : n > 0 ? t('scene.stage.models', { n, total }) : t('scene.stage.prepare');
  return (
    <div className="sl-card" style={{ '--p': p }}>
      <svg className="sl-scene" viewBox="0 0 240 64" aria-hidden="true">
        <path className="sl-wave sl-wave--back" d="M-40 14q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" />
        <path className="sl-wave" d="M-40 20q10-6 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0 20 0" />
        <rect className="sl-tube" x="10" y="34" width="220" height="22" rx="11" />
        {[40, 80, 120, 160, 200].map((x, i) => <circle key={x} className="sl-lamp" cx={x} cy="39" r="1.6" style={{ '--i': i }} />)}
        <g className="sl-shuttle">
          <path className="sl-beam" d="M58 45l22-6v12z" />
          <rect className="sl-car" x="16" y="40" width="20" height="10" rx="4" />
          <rect className="sl-car" x="38" y="40" width="20" height="10" rx="4" />
          <rect className="sl-win" x="20" y="42.5" width="12" height="2.6" rx="1.3" />
          <rect className="sl-win" x="42" y="42.5" width="12" height="2.6" rx="1.3" />
        </g>
        <text className="sl-end" x="12" y="30">FR</text>
        <text className="sl-end" x="228" y="30" textAnchor="end">UK</text>
      </svg>
      <span key={label} className="sl-text">{label}</span>
      <span className="sl-bar" aria-hidden="true"><i /></span>
    </div>
  );
}


/** Version autonome pour les « Suspense » des pages : même rendu que celui de Scene3D, sans progression. */
export function SceneLoaderFrame({ className }) {
  const { t } = useTranslation();
  return (
    <div className={`scene3d ${className} loading`}>
      <div className="scene3d-loader" role="status" aria-label={t('scene.loading')}><SceneLoader /></div>
    </div>
  );
}
