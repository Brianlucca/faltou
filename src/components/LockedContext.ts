import { createContext } from 'react';

/** Com o app bloqueado, as folhas (`Modal`) precisam sumir: um deep link poderia abri-las por cima. */
export const LockedContext = createContext(false);
