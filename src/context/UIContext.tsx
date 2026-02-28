import React, { createContext, useContext, useState, useEffect } from 'react';
import type { ReactNode } from 'react';

type ViewMode = 'list' | 'editor';
type ThemePattern = 'light' | 'dark';

interface FilterState {
    searchQuery: string;
    folderId: string | null;
    tagIds: string[];
}

interface UIState {
    theme: ThemePattern;
    view: ViewMode;
    activeNoteId: string | null;
    filters: FilterState;
}

interface UIContextValue extends UIState {
    setTheme: (theme: ThemePattern) => void;
    setView: (view: ViewMode) => void;
    setActiveNoteId: (id: string | null) => void;

    // Filter mutations
    setSearchQuery: (query: string) => void;
    setFolderFilter: (folderId: string | null) => void;
    toggleTagFilter: (tagId: string) => void;
    clearFilters: () => void;
}

const defaultUIState: UIState = {
    theme: 'light',
    view: 'list',
    activeNoteId: null,
    filters: {
        searchQuery: '',
        folderId: null,
        tagIds: []
    }
};

const UIContext = createContext<UIContextValue | undefined>(undefined);

export const UIProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    // Try to load theme from localStorage or OS preference
    const [theme, setThemeState] = useState<ThemePattern>(() => {
        const saved = localStorage.getItem('pkw_theme');
        if (saved === 'dark' || saved === 'light') return saved;
        return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    });

    const [view, setView] = useState<ViewMode>(defaultUIState.view);
    const [activeNoteId, setActiveNoteIdInner] = useState<string | null>(defaultUIState.activeNoteId);
    const [filters, setFilters] = useState<FilterState>(defaultUIState.filters);

    // Sync theme to document element for native CSS vars
    useEffect(() => {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('pkw_theme', theme);
    }, [theme]);

    // Wrap setActiveNote so that entering a note auto-switches to editor mode
    const setActiveNoteId = (id: string | null) => {
        setActiveNoteIdInner(id);
        if (id) {
            setView('editor');
        }
    };

    const setSearchQuery = (query: string) => {
        setFilters(prev => ({ ...prev, searchQuery: query }));
    };

    const setFolderFilter = (folderId: string | null) => {
        setFilters(prev => ({ ...prev, folderId }));
    };

    const toggleTagFilter = (tagId: string) => {
        setFilters(prev => {
            const isActive = prev.tagIds.includes(tagId);
            return {
                ...prev,
                tagIds: isActive
                    ? prev.tagIds.filter(id => id !== tagId)
                    : [...prev.tagIds, tagId]
            };
        });
    };

    const clearFilters = () => {
        setFilters(defaultUIState.filters);
    };

    const value = {
        theme, view, activeNoteId, filters,
        setTheme: setThemeState, setView, setActiveNoteId,
        setSearchQuery, setFolderFilter, toggleTagFilter, clearFilters
    };

    return <UIContext.Provider value={value}>{children}</UIContext.Provider>;
};

export function useUI() {
    const context = useContext(UIContext);
    if (context === undefined) {
        throw new Error('useUI must be used within a UIProvider');
    }
    return context;
}
