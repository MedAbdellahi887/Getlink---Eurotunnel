import { useTranslation } from 'react-i18next';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Flag, Info, PartyPopper, TrainFront, Users, X } from 'lucide-react';
import { useJourney } from '../contexts/JourneyContext';

const ICON = { disturbance: Activity, tunnel: TrainFront, uk: Flag, 'france-return': Flag, 'family-break': Users, done: PartyPopper };

export default function Toasts() {
  const { t } = useTranslation();
  const { toasts, dismissToast } = useJourney();
  return (
    <div className="toasts" role="status" aria-live="polite">
      <AnimatePresence initial={false}>
        {toasts.map((x) => {
          const Icon = ICON[x.kind] || Info;
          return (
            <motion.div
              key={x.id}
              layout
              className={`toast toast-${x.kind}`}
              initial={{ opacity: 0, y: -18, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 420, damping: 30 }}
            >
              <span className="toast-ico" aria-hidden="true"><Icon size={20} /></span>
              <span>{x.text}</span>
              <button onClick={() => dismissToast(x.id)} aria-label={t('common.close')}><X size={18} aria-hidden="true" /></button>
              <i className="toast-timer" aria-hidden="true" />
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
