import type { pkwstate } from '../types/index';

const STORAGE_KEY = 'pkw_domain_state';
const CURRENT_SCHEMA_VERSION = 1;

interface PersistedData {
    version: number;
    data: pkwstate;
}

const defaultState: pkwstate = {
    notes: {},
    folders: {},
    tags: {}
};

export const storage = {
    load: (): pkwstate => {
        try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return defaultState;

            const parsed: PersistedData = JSON.parse(raw);

            // Basic schema validation & migration hooks
            if (parsed.version !== CURRENT_SCHEMA_VERSION) {
                // Here we'd map older versions to the new format.
                console.warn(`Upgrading schema from v${parsed.version} to v${CURRENT_SCHEMA_VERSION}`);
                // As a fallback for simple missing schema, we just use the data.
            }

            // Ensure all top level keys exist (defensive programming against corruption)
            const data = parsed.data || {};
            return {
                notes: data.notes || {},
                folders: data.folders || {},
                tags: data.tags || {}
            };
        } catch (e) {
            console.error('Failed to parse local data, returning default state:', e);
            return defaultState;
        }
    },

    /**
     * Performs an immediate sync to localStorage.
     * For frequent typing, this should be debounced by the caller or pub/sub.
     */
    save: (state: pkwstate) => {
        try {
            const payload: PersistedData = {
                version: CURRENT_SCHEMA_VERSION,
                data: state
            };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
        } catch (e) {
            console.error('Quota exceeded or storage failed:', e);
            // We could add fallback logic here (e.g. freeing up space, or notifying user)
        }
    }
};
