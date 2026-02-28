import React from 'react';
import { useUI } from '../context/UIContext';
import { cx } from '../utils';
import { Menu } from 'lucide-react';

interface LayoutProps {
    sidebarContent: React.ReactNode;
    listContent: React.ReactNode;
    editorContent: React.ReactNode;
}

export const Layout: React.FC<LayoutProps> = ({
    sidebarContent,
    listContent,
    editorContent
}) => {
    const { view, setView } = useUI();
    const [sidebarOpen, setSidebarOpen] = React.useState(true);

    return (
        <div className="layout-container" style={{ height: '100vh', display: 'flex', overflow: 'hidden' }}>

            {/* Sidebar - Folders & Tags */}
            <aside
                className={cx("sidebar", !sidebarOpen && "sidebar-closed")}
                style={{
                    width: sidebarOpen ? '260px' : '0px',
                    backgroundColor: 'var(--bg-secondary)',
                    borderRight: '1px solid var(--border-color)',
                    transition: 'width 0.2s ease',
                    overflow: sidebarOpen ? 'auto' : 'hidden',
                    flexShrink: 0,
                    display: 'flex',
                    flexDirection: 'column'
                }}
                aria-hidden={!sidebarOpen}
            >
                <div style={{ padding: '16px', display: sidebarOpen ? 'block' : 'none' }}>
                    {sidebarContent}
                </div>
            </aside>

            {/* Main Content Area */}
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>

                {/* Top bar for mobile / sidebar toggle */}
                <header style={{
                    height: '48px',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0 16px',
                    flexShrink: 0
                }}>
                    <button
                        onClick={() => setSidebarOpen(!sidebarOpen)}
                        aria-label="Toggle Sidebar"
                        style={{ padding: '4px', borderRadius: '4px', color: 'var(--text-secondary)' }}
                        className="hover:bg-hover"
                    >
                        <Menu size={20} />
                    </button>

                    <div style={{ flex: 1 }} />

                    {/* Breadcrumb or view toggle back hook for narrow screens */}
                    {view === 'editor' && (
                        <button
                            onClick={() => setView('list')}
                            style={{ padding: '4px 12px', fontSize: '14px', backgroundColor: 'var(--bg-hover)', borderRadius: '4px' }}
                        >
                            ← Back to List
                        </button>
                    )}
                </header>

                {/* Dynamic Split View / Single View handling */}
                <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>

                    {/* List panel (hidden on small screens if editor is open, otherwise split) */}
                    <div
                        className="list-panel"
                        style={{
                            width: '320px',
                            borderRight: '1px solid var(--border-color)',
                            display: (view === 'editor' && window.innerWidth < 768) ? 'none' : 'flex',
                            flexDirection: 'column',
                            backgroundColor: 'var(--bg-primary)',
                            flexShrink: 0
                        }}
                    >
                        {listContent}
                    </div>

                    {/* Editor panel */}
                    <div
                        className="editor-panel"
                        style={{
                            flex: 1,
                            display: (view === 'list' && window.innerWidth < 768) ? 'none' : 'flex',
                            flexDirection: 'column',
                            minWidth: 0,
                            backgroundColor: 'var(--bg-primary)',
                        }}
                    >
                        {editorContent}
                    </div>

                </div>
            </main>

        </div>
    );
};
