import { create } from 'zustand';
import { watch } from './sim';

export type Tab = 'markeder' | 'live' | 'kuponer' | 'mig';
export type Sheet =
  | { kind: 'ticket'; id: string; i: number }
  | { kind: 'combo' }
  | { kind: 'account'; next?: Sheet }
  | { kind: 'search' }
  | { kind: 'desk' };

interface Nav {
  tab: Tab;
  market: string | null;
  sheet: Sheet | null;
}

export const useNav = create<Nav>(() => ({ tab: 'markeder', market: null, sheet: null }));
useNav.subscribe((n) => watch(n.market));

export const go = (to: Partial<Nav>) => useNav.setState({ sheet: null, ...to });
export const openTicket = (id: string, i: number) => go({ sheet: { kind: 'ticket', id, i } });
