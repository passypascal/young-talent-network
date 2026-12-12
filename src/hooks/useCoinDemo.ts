import { useSyncExternalStore } from 'react';
import { execute, initialWallet, type DemoWallet, type Order, type Quote } from '@/lib/coinDemo';

// In-memory only: the demonstration wallet is never saved and resets on reload.
let wallet: DemoWallet = initialWallet();
const listeners = new Set<() => void>();
const set = (next: DemoWallet) => { wallet = next; listeners.forEach(l => l()); };
const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

/** Simulated YAT Coin wallet shared by the demonstration screens. */
export function useCoinDemo() {
  const current = useSyncExternalStore(subscribe, () => wallet);
  const run = (order: Order): Quote => { const res = execute(order, wallet); if (res.quote.ok) set(res.wallet); return res.quote; };
  return { wallet: current, run, reset: () => set(initialWallet()) };
}
