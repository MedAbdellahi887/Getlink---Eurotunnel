import { createContext, useContext } from 'react';
import { useConnection } from '../hooks/useConnection';

const Ctx = createContext({ status: 'offline', sync: { state: 'idle', count: 0 }, pending: 0 });
export const useConn = () => useContext(Ctx);

export function ConnectionProvider({ children }) {
  const value = useConnection();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
