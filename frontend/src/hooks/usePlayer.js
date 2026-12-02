import { useState } from 'react';
import { ls } from '../utils/storage';

export function usePlayer() {
  const [name, setName] = useState(() => ls.get('msm.player', ''));
  const update = (v) => {
    setName(v);
    ls.set('msm.player', v.slice(0, 24));
  };
  return [name, update];
}
