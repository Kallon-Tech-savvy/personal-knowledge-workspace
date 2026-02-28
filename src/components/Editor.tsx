import React, { useEffect, useState, useRef } from 'react';
import { useDomainStore, store } from '../store/pubsub';
import { useUI } from '../context/UIContext';
import { Undo, Wand2 } from 'lucide-react';
import { getMockAICompletion } from '../utils/mockAI';

export const Editor: React.FC = () => {
    const { activeNoteId } = useUI();
    // We only subscribe to the currently active note to prevent massive rerenders
    const note = useDomainStore(s => activeNoteId ? s.notes[activeNoteId] : null);

    // Local state for 60fps typing without DOM stall
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');

    // Local state for fake AI completion
    const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);

    // Track previous state for our single-step Undo
    const lastSavedStateRef = useRef<{ title: string; content: string } | null>(null);

    // Sync upstream when the active note changes in the store from external selection
    useEffect(() => {
        if (note) {
            setTitle(note.title);
            setContent(note.content);
            lastSavedStateRef.current = { title: note.title, content: note.content };
            setAiSuggestion(null); // Clear suggestion on new note
        }
    }, [activeNoteId]); // Only reset on focus ID change, NOT every note keystroke update

    // Local autosave dispatch
    const handleTitleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setTitle(e.target.value);
        if (note) store.upsertNote({ ...note, title: e.target.value, updatedAt: Date.now() });
    };

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setContent(val);

        // Check for AI completion natively without lag
        const suggestion = getMockAICompletion(val);
        setAiSuggestion(suggestion);

        if (note) store.upsertNote({ ...note, content: val, updatedAt: Date.now() });
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        if (e.key === 'Tab' && aiSuggestion) {
            e.preventDefault();
            const newContent = content + aiSuggestion;
            setContent(newContent);
            setAiSuggestion(null);
            if (note) store.upsertNote({ ...note, content: newContent, updatedAt: Date.now() });
        }
    };

    const handleUndo = () => {
        if (lastSavedStateRef.current && note) {
            setTitle(lastSavedStateRef.current.title);
            setContent(lastSavedStateRef.current.content);
            store.upsertNote({
                ...note,
                title: lastSavedStateRef.current.title,
                content: lastSavedStateRef.current.content,
                updatedAt: Date.now()
            });
            setAiSuggestion(null);
        }
    };

    if (!note) {
        return (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-tertiary)' }}>
                Select a note or create one to start editing
            </div>
        );
    }

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '32px 48px', position: 'relative' }}>

            {/* Utility Bar */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '24px', gap: '8px' }}>
                {aiSuggestion && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', color: 'var(--accent-color)', marginRight: 'auto' }}>
                        <Wand2 size={14} /> Press Tab to complete sentence
                    </div>
                )}
                <button
                    onClick={handleUndo}
                    style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', borderRadius: '4px' }}
                    className="hover:bg-hover"
                    title="Undo to last opened state"
                >
                    <Undo size={14} /> Undo
                </button>
            </div>

            <input
                value={title}
                onChange={handleTitleChange}
                placeholder="Note Title"
                style={{
                    fontSize: '36px',
                    fontWeight: 700,
                    marginBottom: '24px',
                    color: 'var(--text-primary)',
                    width: '100%',
                    backgroundColor: 'transparent'
                }}
            />

            <div style={{ position: 'relative', flex: 1, display: 'flex' }}>
                <textarea
                    value={content}
                    onChange={handleContentChange}
                    onKeyDown={handleKeyDown}
                    placeholder="Start typing..."
                    style={{
                        flex: 1,
                        fontSize: '16px',
                        resize: 'none',
                        lineHeight: 1.6,
                        color: 'var(--text-primary)',
                        width: '100%',
                        backgroundColor: 'transparent',
                        zIndex: 2,
                        position: 'absolute',
                        top: 0, left: 0, bottom: 0, right: 0
                    }}
                />
                {/* Fake text overlay for AI grayed-out suggest preview */}
                {aiSuggestion && (
                    <div
                        style={{
                            position: 'absolute',
                            pointerEvents: 'none',
                            top: 0, left: 0, bottom: 0, right: 0,
                            fontSize: '16px',
                            lineHeight: 1.6,
                            color: 'transparent',
                            whiteSpace: 'pre-wrap',
                            wordWrap: 'break-word',
                            zIndex: 1,
                            padding: '2px' // to match textarea standard padding roughly
                        }}
                    >
                        {content}<span style={{ color: 'var(--text-tertiary)' }}>{aiSuggestion}</span>
                    </div>
                )}
            </div>
        </div>
    );
};
