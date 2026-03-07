import React from 'react';
import { store } from '../store/pubsub';
import { useDomainStore } from '../hooks/useDomainStore';
import { useUI } from '../context/UIContext';
import { generateId } from '../utils';
import { Folder as FolderIcon, Hash, Plus } from 'lucide-react';

export const Sidebar: React.FC = () => {
    // DO NOT invoke Object.values inside useDomainStore, as it returns a new array reference every call.
    // Instead subscribe to the stable object references.
    const foldersObj = useDomainStore(s => s.folders);
    const tagsObj = useDomainStore(s => s.tags);

    const folders = Object.values(foldersObj);
    const tags = Object.values(tagsObj);

    const { filters, setFolderFilter, toggleTagFilter } = useUI();

    return (
        <div className="flex-col h-full gap-4" style={{ height: '100%', overflowY: 'auto' }}>

            {/* Brand / Top */}
            <div className="flex items-center gap-2" style={{ fontWeight: 600, paddingBottom: '16px', borderBottom: '1px solid var(--border-color)' }}>
                <div style={{ width: 24, height: 24, background: 'var(--accent-color)', borderRadius: 4 }} />
                Knowledge Base
            </div>

            {/* Folders Section */}
            <div className="flex-col gap-1">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 8px', marginBottom: '4px' }}>
                    <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.05em' }}>
                        Folders
                    </div>
                    <button
                        onClick={() => {
                            const name = window.prompt('New Folder Name:');
                            if (name) {
                                store.upsertFolder({ id: generateId(), name, createdAt: Date.now() });
                            }
                        }}
                        style={{ color: 'var(--text-tertiary)' }}
                        className="hover:text-primary"
                        aria-label="Create new folder"
                    >
                        <Plus size={14} />
                    </button>
                </div>

                <button
                    onClick={() => setFolderFilter(null)}
                    onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                    onDrop={(e) => {
                        e.preventDefault();
                        const noteId = e.dataTransfer.getData('text/plain');
                        if (noteId) {
                            const note = store.getState().notes[noteId];
                            if (note && note.folderId) store.upsertNote({ ...note, folderId: undefined });
                        }
                    }}
                    style={{
                        padding: '6px 8px', borderRadius: '4px', fontSize: '14px',
                        backgroundColor: filters.folderId === null ? 'var(--bg-active)' : 'transparent',
                        display: 'flex', alignItems: 'center', gap: '8px', width: '100%'
                    }}
                    className="hover:bg-hover"
                >
                    <FolderIcon size={16} /> All Notes
                </button>

                {folders.map(f => (
                    <button
                        key={f.id}
                        onClick={() => setFolderFilter(f.id)}
                        onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }}
                        onDrop={(e) => {
                            e.preventDefault();
                            const noteId = e.dataTransfer.getData('text/plain');
                            if (noteId) {
                                const note = store.getState().notes[noteId];
                                if (note && note.folderId !== f.id) store.upsertNote({ ...note, folderId: f.id });
                            }
                        }}
                        style={{
                            padding: '6px 8px', borderRadius: '4px', fontSize: '14px',
                            backgroundColor: filters.folderId === f.id ? 'var(--bg-active)' : 'transparent',
                            display: 'flex', alignItems: 'center', gap: '8px', width: '100%'
                        }}
                        className="hover:bg-hover"
                    >
                        <FolderIcon size={16} /> {f.name}
                    </button>
                ))}
            </div>

            {/* Tags Section */}
            <div className="flex-col gap-1" style={{ marginTop: 'auto', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--text-tertiary)', fontWeight: 600, letterSpacing: '0.05em', padding: '0 8px', marginBottom: '4px' }}>
                    Tags
                </div>
                {tags.map(t => {
                    const isActive = filters.tagIds.includes(t.id);
                    return (
                        <button
                            key={t.id}
                            onClick={() => toggleTagFilter(t.id)}
                            style={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: '8px',
                                padding: '4px 8px',
                                fontSize: '13px',
                                color: isActive ? 'var(--accent-color)' : 'var(--text-secondary)',
                                backgroundColor: isActive ? 'var(--bg-active)' : 'transparent',
                                borderRadius: '4px',
                                width: '100%',
                                textAlign: 'left'
                            }}
                            className="hover:bg-hover"
                        >
                            <Hash size={14} /> {t.name}
                        </button>
                    );
                })}
            </div>

            <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '16px', marginTop: '16px' }}>
                <button
                    onClick={() => {
                        alert('Generating 1,000 mock notes...');
                        for (let i = 0; i < 1000; i++) {
                            store.upsertNote({
                                id: generateId(),
                                title: `Mock Note ${i}`,
                                content: `This is the auto-generated content for mock note number ${i}. It helps test the DOM list rendering and pub/sub system limits.`,
                                tags: [],
                                createdAt: Date.now() - Math.random() * 10000000,
                                updatedAt: Date.now() - Math.random() * 10000000
                            });
                        }
                    }}
                    style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '14px', color: 'var(--text-secondary)', padding: '6px 8px', width: '100%' }}
                    className="hover:bg-hover"
                    title="Scale Test: Inject 1000 Mock Notes"
                >
                    {/* <Settings size={16} /> Inject 1000 Notes */}
                </button>
            </div>
        </div >
    );
};
