import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { useJourney } from '../contexts/JourneyContext';
import { setScene } from '../audio/sound';

/** Choisit l'ambiance sonore selon la page et l'état de la traversée. */
export default function SoundDirector() {
  const { pathname } = useLocation();
  const { status, zone } = useJourney();
  useEffect(() => {
    if (status === 'running') setScene(zone === 'tunnel' ? 'tunnel' : 'train');
    else if (pathname === '/') setScene('ocean');
    else setScene(null);
  }, [pathname, status, zone]);
  useEffect(() => () => setScene(null), []);
  return null;
}
