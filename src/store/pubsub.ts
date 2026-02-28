import { useSyncExternalStore } from 'react';
import type { Note, Folder, Tag, pkwstate } from '../types/index';
import { storage } from './storage';

type Listener = () => void;

class DOMStore {
    private state: pkwstate;
    private listeners: Set<Listener> = new Set();

    // Debounce saving to localStorage to prevent blocking the main thread during fast typing.
    private saveTimeout: number | null = null;

    constructor() {
        this.state = storage.load();
    }

    getState = () => this.state;

    subscribe = (listener: Listener) => {
        this.listeners.add(listener);
        return () => this.listeners.delete(listener);
    };

    private notify() {
        for (const listener of this.listeners) {
            listener();
        }
        this.scheduleSave();
    }

    private scheduleSave() {
        if (this.saveTimeout !== null) {
            clearTimeout(this.saveTimeout);
        }
        // Debounce to 500ms
        this.saveTimeout = window.setTimeout(() => {
            storage.save(this.state);
            this.saveTimeout = null;
        }, 500);
    }

    /** Notes Mutators */
    upsertNote = (note: Note) => {
        this.state = {
            ...this.state,
            notes: { ...this.state.notes, [note.id]: note }
        };
        this.notify();
    };

    deleteNote = (id: string) => {
        const { [id]: _, ...restNotes } = this.state.notes;
        this.state = {
            ...this.state,
            notes: restNotes
        };
        this.notify();
    };

    /** Folders Mutators */
    upsertFolder = (folder: Folder) => {
        this.state = {
            ...this.state,
            folders: { ...this.state.folders, [folder.id]: folder }
        };
        this.notify();
    };

    deleteFolder = (id: string) => {
        const { [id]: _, ...restFolders } = this.state.folders;

        // Cleanup reference in Notes
        const newNotes = { ...this.state.notes };
        let notesChanged = false;
        for (const noteId in newNotes) {
            if (newNotes[noteId].folderId === id) {
                newNotes[noteId] = { ...newNotes[noteId], folderId: undefined };
                notesChanged = true;
            }
        }

        this.state = {
            ...this.state,
            folders: restFolders,
            notes: notesChanged ? newNotes : this.state.notes
        };
        this.notify();
    };

    /** Tags Mutators */
    upsertTag = (tag: Tag) => {
        this.state = {
            ...this.state,
            tags: { ...this.state.tags, [tag.id]: tag }
        };
        this.notify();
    };

    deleteTag = (id: string) => {
        const { [id]: _, ...restTags } = this.state.tags;

        // Cleanup references in Notes
        const newNotes = { ...this.state.notes };
        let notesChanged = false;
        for (const noteId in newNotes) {
            if (newNotes[noteId].tags.includes(id)) {
                newNotes[noteId] = {
                    ...newNotes[noteId],
                    tags: newNotes[noteId].tags.filter(t => t !== id)
                };
                notesChanged = true;
            }
        }

        this.state = {
            ...this.state,
            tags: restTags,
            notes: notesChanged ? newNotes : this.state.notes
        };
        this.notify();
    };
}

export const store = new DOMStore();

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
