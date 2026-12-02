import { useTranslation } from 'react-i18next';
import { useConn } from '../contexts/ConnectionContext';

export default function ConnectionBadge() {
  const { t } = useTranslation();
  const { status, sync, pending } = useConn();
  let extra = '';
  if (sync.state === 'syncing') extra = t('conn.syncing');
  else if (sync.state === 'done' && sync.count) extra = t('conn.synced', { count: sync.count });
  else if (pending > 0) extra = status === 'offline' ? t('conn.pending', { count: pending }) : t('conn.syncError');
  return (
    <span className={`conn ${status}`} role="status" aria-live="polite" title={[t(`conn.${status}`), extra].filter(Boolean).join(' · ')}>
      <span className="dot" aria-hidden="true" />
      <span className="conn-text">
        {t(`conn.${status}`)}
        {status === 'offline' && <span className="muted"> · {t('conn.offlineReady')}</span>}
        {extra && status !== 'offline' && <span className="muted"> · {extra}</span>}
      </span>
    </span>
  );
}
