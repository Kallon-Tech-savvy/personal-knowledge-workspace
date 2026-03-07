import { useSyncExternalStore } from 'react';
import type { pkwstate } from '../types';
import { store } from '../store/pubsub';

/**
 * Hook to select a specific slice of the Domain State dynamically.
 * Helps prevent full app re-renders down the tree.
 * 
 * Usage: `const note = useDomainStore(s => s.notes[id])`
 */
export function useDomainStore<T>(selector: (state: pkwstate) => T): T {
    // By ensuring our components only select raw stable object references, 
    // we bypass React 18 infinite loop issues natively without lag.
    return useSyncExternalStore(
        store.subscribe,
        () => selector(store.getState())
    );
}
