import React from 'react';
import { store } from '../store/pubsub';
import { useDomainStore } from '../hooks/useDomainStore';
import { useUI } from '../context/UIContext';
import { generateId } from '../utils';
import { Plus, Search, Trash2 } from 'lucide-react';

export const NoteList: React.FC = () => {
    const notesObj = useDomainStore(s => s.notes);
    const tagsObj = useDomainStore(s => s.tags);
    const { filters, setSearchQuery, activeNoteId, setActiveNoteId } = useUI();

    // Derived state: efficiently sort and filter locally since there are no API calls
    const notes = Object.values(notesObj)
        .filter(n => {
            // Apply folder filter
            if (filters.folderId && n.folderId !== filters.folderId) return false;
            // Apply tag filter (note must have ALL selected tags)
            if (filters.tagIds && filters.tagIds.length > 0) {
                const hasAllTags = filters.tagIds.every(id => n.tags.includes(id));
                if (!hasAllTags) return false;
            }
            // Apply search filter
            if (filters.searchQuery) {
                const q = filters.searchQuery.toLowerCase();
                return n.title.toLowerCase().includes(q) || n.content.toLowerCase().includes(q);
            }
            return true;
        })
        .sort((a, b) => b.updatedAt - a.updatedAt); // Most recent first


    const handleCreateNote = () => {
        const id = generateId();
        store.upsertNote({
            id,
            title: '',
            content: '',
            tags: [],
            folderId: filters.folderId || undefined,
            createdAt: Date.now(),
            updatedAt: Date.now()
        });
        setActiveNoteId(id);
    };



    return (
        <div className="flex-col h-full" style={{ backgroundColor: 'var(--bg-secondary)' }}>

            {/* Header & Search */}
            <div style={{ padding: '16px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                    <h2 style={{ fontSize: '18px', fontWeight: 600 }}>Notes</h2>
                    <button
                        onClick={handleCreateNote}
                        aria-label="Create new note"
                        style={{ padding: '4px', borderRadius: '4px', background: 'var(--accent-color)', color: '#fff' }}
                    >
                        <Plus size={18} />
                    </button>
                </div>

                <div style={{ position: 'relative' }}>
                    <Search size={16} style={{ position: 'absolute', left: '10px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-tertiary)' }} />
                    <input
                        type="text"
                        placeholder="Search notes..."
                        value={filters.searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        style={{
                            width: '100%',
                            padding: '8px 12px 8px 34px',
                            borderRadius: '6px',
                            backgroundColor: 'var(--bg-primary)',
                            border: '1px solid var(--border-color)',
                            fontSize: '14px'
                        }}
                    />
                </div>
            </div>

            {/* List items */}
            <div style={{ overflowY: 'auto', flex: 1, padding: '12px 8px' }}>
                {notes.length === 0 && (
                    <div style={{ textAlign: 'center', padding: '32px 16px', color: 'var(--text-tertiary)', fontSize: '14px' }}>
                        No notes found.
                    </div>
                )}

                {notes.map(note => (
                    <div key={note.id} style={{ position: 'relative', marginBottom: '4px' }}>
                        <button
                            draggable
                            onDragStart={(e) => {
                                e.dataTransfer.setData('text/plain', note.id);
                                e.dataTransfer.effectAllowed = 'move';
                            }}
                            onClick={() => setActiveNoteId(note.id)}
                            style={{
                                width: '100%',
                                textAlign: 'left',
                                padding: '12px',
                                paddingRight: '40px',
                                borderRadius: '6px',
                                backgroundColor: activeNoteId === note.id ? 'var(--bg-active)' : 'transparent',
                                display: 'flex',
                                flexDirection: 'column',
                                gap: '4px',
                                cursor: 'grab'
                            }}
                            className="hover:bg-hover note-item"
                        >
                            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-primary)' }} className="truncate">
                                {note.title || 'Untitled'}
                            </div>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }} className="truncate">
                                {note.content || 'No content'}
                            </div>
                            {note.tags.length > 0 && (
                                <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                                    {note.tags.map(tid => {
                                        const tag = tagsObj[tid];
                                        if (!tag) return null;
                                        return (
                                            <span
                                                key={tid}
                                                style={{
                                                    fontSize: '11px',
                                                    padding: '2px 6px',
                                                    backgroundColor: 'var(--bg-secondary)',
                                                    color: 'var(--text-secondary)',
                                                    borderRadius: '12px',
                                                    border: '1px solid var(--border-color)'
                                                }}
                                            >
                                                #{tag.name}
                                            </span>
                                        );
                                    })}
                                </div>
                            )}
                        </button>
                        <button
                            onClick={(e) => {
                                e.stopPropagation();
                                store.deleteNote(note.id);
                                if (activeNoteId === note.id) {
                                    setActiveNoteId(null);
                                }
                            }}
                            style={{
                                position: 'absolute',
                                right: '8px',
                                top: '50%',
                                transform: 'translateY(-50%)',
                                padding: '6px',
                                color: 'var(--text-tertiary)',
                                borderRadius: '4px',
                                zIndex: 10,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center'
                            }}
                            title="Delete note"
                            className="hover:bg-hover"
                            onMouseEnter={(e) => e.currentTarget.style.color = '#ef4444'}
                            onMouseLeave={(e) => e.currentTarget.style.color = 'var(--text-tertiary)'}
                        >
                            <Trash2 size={16} />
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
};
