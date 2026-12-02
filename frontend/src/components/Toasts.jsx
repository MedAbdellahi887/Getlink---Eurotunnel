import { useTranslation } from 'react-i18next';
import { useJourney } from '../contexts/JourneyContext';
import { EVENTS } from '../data/journey';

export default function Toasts() {
  const { t } = useTranslation();
  const { toasts, dismissToast } = useJourney();
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((x) => (
        <div key={x.id} className="toast">
          <span aria-hidden="true">{EVENTS.find((e) => e.id === x.kind)?.icon || 'ℹ️'}</span>
          <span>{x.text}</span>
          <button onClick={() => dismissToast(x.id)} aria-label={t('common.close')}>×</button>
        </div>
      ))}
    </div>
  );
}
