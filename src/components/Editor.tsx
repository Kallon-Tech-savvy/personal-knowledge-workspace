import React, { useEffect, useState, useRef } from 'react';
import { store } from '../store/pubsub';
import { useDomainStore } from '../hooks/useDomainStore';
import { useUI } from '../context/UIContext';
import { Undo, Wand2, Eye, Edit2, ClipboardCopy, Check, Download, ChevronDown } from 'lucide-react';
import { getMockAICompletion } from '../utils/mockAI';
import { syncTagsForNote } from '../utils/tags';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { renderToString } from 'react-dom/server';
import html2pdf from 'html2pdf.js';
import { asBlob } from 'html-docx-js-typescript';

export const Editor: React.FC = () => {
    const { activeNoteId } = useUI();
    // We only subscribe to the currently active note to prevent massive rerenders
    const note = useDomainStore(s => activeNoteId ? s.notes[activeNoteId] : null);

    // Local state for 60fps typing without DOM stall
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [isReadMode, setIsReadMode] = useState(false);

    // Local state for fake AI completion
    const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
    const [isCopied, setIsCopied] = useState(false);
    const [isDownloadMenuOpen, setIsDownloadMenuOpen] = useState(false);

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
        const val = e.target.value;
        setTitle(val);
        if (note) {
            store.upsertNote({ ...note, title: val, updatedAt: Date.now() });
            syncTagsForNote(note.id, content, val); // sync on title change
        }
    };

    const handleContentChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const val = e.target.value;
        setContent(val);

        // Check for AI completion natively without lag
        const suggestion = getMockAICompletion(val);
        setAiSuggestion(suggestion);

        if (note) {
            store.upsertNote({ ...note, content: val, updatedAt: Date.now() });
            syncTagsForNote(note.id, val, title); // sync on content change
        }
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

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(content);
            setIsCopied(true);
            setTimeout(() => setIsCopied(false), 2000);
        } catch (err) {
            console.error('Failed to copy text: ', err);
        }
    };

    const handleDownload = async (format: 'md' | 'txt' | 'html' | 'pdf' | 'docx') => {
        setIsDownloadMenuOpen(false);
        let outputContent = content;
        let mimeType = 'text/markdown';
        let extension = 'md';

        const htmlString = renderToString(<ReactMarkdown remarkPlugins={[remarkGfm]}>{content || ''}</ReactMarkdown>);
        const fullHtml = `<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>${title || 'Untitled'}</title>
    <style>
        body { font-family: system-ui, sans-serif; max-width: 800px; margin: 40px auto; padding: 0 20px; line-height: 1.6; color: #333; }
        code { background: #f4f4f4; padding: 2px 5px; border-radius: 4px; }
        pre { background: #f4f4f4; padding: 15px; border-radius: 8px; overflow-x: auto; }
        pre code { background: transparent; padding: 0; }
        blockquote { border-left: 4px solid #ccc; margin: 0; padding-left: 15px; color: #666; }
        table { border-collapse: collapse; width: 100%; }
        th, td { border: 1px solid #ddd; padding: 8px; }
    </style>
</head>
<body>
    ${htmlString}
</body>
</html>`;

        if (format === 'txt') {
            mimeType = 'text/plain';
            extension = 'txt';
        } else if (format === 'html') {
            mimeType = 'text/html';
            extension = 'html';
            outputContent = fullHtml;
        }

        if (format === 'pdf') {
            // Note: html2pdf takes an element or string and saves it directly.
            const opt = {
                margin: 1,
                filename: `${title || 'Untitled'}.pdf`,
                image: { type: 'jpeg' as const, quality: 0.98 },
                html2canvas: { scale: 2 },
                jsPDF: { unit: 'in', format: 'letter', orientation: 'portrait' as const }
            };
            html2pdf().set(opt).from(fullHtml).save();
            return; // html2pdf handles the download trigger internally
        }

        if (format === 'docx') {
            try {
                // html-docx-js-typescript takes HTML and returns a Blob Promise
                const blob = await asBlob(fullHtml);
                const url = URL.createObjectURL(blob as Blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${title || 'Untitled'}.docx`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
            } catch (error) {
                console.error("Failed to generate DOCX:", error);
            }
            return;
        }

        // For plain text, markdown, or html logic
        const blob = new Blob([outputContent], { type: mimeType });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${title || 'Untitled'}.${extension}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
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
                    onClick={handleCopy}
                    style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', color: isCopied ? 'var(--accent-color)' : 'var(--text-secondary)', borderRadius: '4px' }}
                    className="hover:bg-hover"
                    title="Copy note content to clipboard"
                >
                    {isCopied ? <Check size={14} /> : <ClipboardCopy size={14} />}
                    {isCopied ? 'Copied!' : 'Copy'}
                </button>
                <div style={{ position: 'relative' }}>
                    <button
                        onClick={() => setIsDownloadMenuOpen(!isDownloadMenuOpen)}
                        style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', borderRadius: '4px', backgroundColor: isDownloadMenuOpen ? 'var(--bg-active)' : 'transparent' }}
                        className="hover:bg-hover"
                        title="Download options"
                    >
                        <Download size={14} /> Download <ChevronDown size={12} />
                    </button>
                    {isDownloadMenuOpen && (
                        <div style={{
                            position: 'absolute',
                            top: '100%',
                            right: 0,
                            marginTop: '4px',
                            backgroundColor: 'var(--bg-primary)',
                            border: '1px solid var(--border-color)',
                            borderRadius: '6px',
                            boxShadow: 'var(--shadow-md)',
                            zIndex: 50,
                            minWidth: '160px',
                            display: 'flex',
                            flexDirection: 'column',
                            padding: '4px'
                        }}>
                            <button onClick={() => handleDownload('md')} style={{ padding: '8px 12px', fontSize: '13px', textAlign: 'left', borderRadius: '4px', color: 'var(--text-primary)' }} className="hover:bg-hover">
                                Markdown (.md)
                            </button>
                            <button onClick={() => handleDownload('txt')} style={{ padding: '8px 12px', fontSize: '13px', textAlign: 'left', borderRadius: '4px', color: 'var(--text-primary)' }} className="hover:bg-hover">
                                Plain Text (.txt)
                            </button>
                            <button onClick={() => handleDownload('html')} style={{ padding: '8px 12px', fontSize: '13px', textAlign: 'left', borderRadius: '4px', color: 'var(--text-primary)' }} className="hover:bg-hover">
                                Webpage (.html)
                            </button>
                            <button onClick={() => handleDownload('pdf')} style={{ padding: '8px 12px', fontSize: '13px', textAlign: 'left', borderRadius: '4px', color: 'var(--text-primary)' }} className="hover:bg-hover">
                                PDF Document (.pdf)
                            </button>
                            <button onClick={() => handleDownload('docx')} style={{ padding: '8px 12px', fontSize: '13px', textAlign: 'left', borderRadius: '4px', color: 'var(--text-primary)' }} className="hover:bg-hover">
                                Word Document (.docx)
                            </button>
                        </div>
                    )}
                </div>
                <button
                    onClick={() => setIsReadMode(!isReadMode)}
                    style={{ padding: '6px 12px', fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px', color: 'var(--text-secondary)', borderRadius: '4px', backgroundColor: isReadMode ? 'var(--bg-active)' : 'transparent' }}
                    className="hover:bg-hover"
                    title={isReadMode ? "Switch to Edit Mode" : "Switch to Read Mode"}
                >
                    {isReadMode ? <Edit2 size={14} /> : <Eye size={14} />}
                    {isReadMode ? 'Edit' : 'Read'}
                </button>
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
                {isReadMode ? (
                    <div
                        className="markdown-body"
                        style={{
                            flex: 1,
                            fontSize: '16px',
                            lineHeight: 1.6,
                            color: 'var(--text-primary)',
                            overflowY: 'auto',
                            paddingBottom: '32px'
                        }}
                    >
                        <ReactMarkdown remarkPlugins={[remarkGfm]}>
                            {content || '*No content*'}
                        </ReactMarkdown>
                    </div>
                ) : (
                    <>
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
                    </>
                )}
            </div>
        </div>
    );
};
