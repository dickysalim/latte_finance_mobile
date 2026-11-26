import { createContext, useContext, type ComponentRef } from 'react';
import type { View } from 'react-native';

/** Tells the page that a bottom panel of this height covers it, so `field` has to stay above. 0 = closed. */
export type MakeRoom = (field: ComponentRef<typeof View> | null, panelHeight: number) => void;

export const PanelSpaceContext = createContext<MakeRoom>(() => {});

export const usePanelSpace = () => useContext(PanelSpaceContext);
