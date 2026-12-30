import { createContext, useContext } from 'react';
import type { Route } from './router';

export type Navigate = (route: Route, options?: { replace?: boolean; fromGame?: boolean }) => void;

export const NavContext = createContext<Navigate>(() => {});

export const useNavigate = (): Navigate => useContext(NavContext);
