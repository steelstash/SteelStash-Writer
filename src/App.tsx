import React, { useState, useEffect } from 'react';
import { statusColors } from './types';
import type { World, Book, Scene, SceneStatus, WikiEntry, WikiScope, WikiCategory } from './types';
import { SceneEditor } from './SceneEditor';
import { Corkboard } from './Corkboard';
import { WikiPanel } from './WikiPanel';

const STORAGE_KEY = 'steelstash_writer_data_v1';

const initialData: World[] = [
    {
        id: 'world-1',
        name: 'My First World',
        wiki: [
            {
                id: 'wiki-1',
                name: 'Kaelen',
                aliases: 'The Wanderer',
                category: 'Character',
                scope: 'World',
                summary: 'Protagonist searching for the lost archive.',
                details: 'Carries a brass astrolabe. Loyal to a fault.'
            }
        ],
        books: [
            {
                id: 'book-1',
                title: 'Book One',
                wiki: [],
                scenes: [
                    {
                        id: 'scene-1',
                        title: 'Scene 1: The Opening',
                        status: 'Draft',
                        synopsis: 'Introduce Kaelen and the immediate conflict.',
                        content: 'Kaelen checked the brass astrolabe before stepping into the rain...'
                    }
                ]
            }
        ]
    }
];

export default function App() {
    const [worlds, setWorlds] = useState<World[]>(() => {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (!saved) return initialData;
        const parsed: World[] = JSON.parse(saved);
        return parsed.map((w) => ({
            ...w,
            wiki: w.wiki || [],
            books: w.books.map((b) => ({ ...b, wiki: b.wiki || [] }))
        }));
    });

    const [activeWorldId, setActiveWorldId] = useState<string>(worlds[0]?.id || '');
    const [activeBookId, setActiveBookId] = useState<string>(worlds[0]?.books[0]?.id || '');
    const [activeSceneId, setActiveSceneId] = useState<string>(worlds[0]?.books[0]?.scenes[0]?.id || '');
    const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);
    const [wikiOpen, setWikiOpen] = useState<boolean>(false);
    const [selectedWikiId, setSelectedWikiId] = useState<string | null>(null);
    const [pendingWikiDraft, setPendingWikiDraft] = useState<{ name: string; category: WikiCategory } | null>(null);
    const [viewMode, setViewMode] = useState<'editor' | 'corkboard'>('editor');

    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(worlds));
    }, [worlds]);
    const activeWorld = worlds.find((w) => w.id === activeWorldId);
    const activeBook = activeWorld?.books.find((b) => b.id === activeBookId);
    const activeScene = activeBook?.scenes.find((s) => s.id === activeSceneId);

    const combinedWiki: WikiEntry[] = [
        ...(activeWorld?.wiki || []),
        ...(activeBook?.wiki || [])
    ];

    const wordCount = activeScene?.content
        ? activeScene.content.trim().split(/\s+/).filter(Boolean).length
        : 0;

    const addWorld = () => {
        const name = prompt('Enter new World name:');
        if (!name?.trim()) return;
        const newWorld: World = { id: `world-${Date.now()}`, name: name.trim(), books: [], wiki: [] };
        setWorlds([...worlds, newWorld]);
        setActiveWorldId(newWorld.id);
        setActiveBookId('');
        setActiveSceneId('');
    };

    const addBook = () => {
        if (!activeWorld) return;
        const title = prompt('Enter new Book title:');
        if (!title?.trim()) return;
        const newBook: Book = { id: `book-${Date.now()}`, title: title.trim(), scenes: [], wiki: [] };
        setWorlds(worlds.map((w) => (w.id === activeWorld.id ? { ...w, books: [...w.books, newBook] } : w)));
        setActiveBookId(newBook.id);
        setActiveSceneId('');
    };

    const addScene = () => {
        if (!activeWorld || !activeBook) return;
        const title = prompt('Enter new Scene title:');
        if (!title?.trim()) return;
        const newScene: Scene = { id: `scene-${Date.now()}`, title: title.trim(), status: 'Idea', synopsis: '', content: '' };
        setWorlds(
            worlds.map((w) =>
                w.id === activeWorld.id
                    ? { ...w, books: w.books.map((b) => (b.id === activeBook.id ? { ...b, scenes: [...b.scenes, newScene] } : b)) }
                    : w
            )
        );
        setActiveSceneId(newScene.id);
    };

    const updateSceneById = (sceneId: string, updates: Partial<Scene>) => {
        if (!activeWorld || !activeBook) return;
        setWorlds(
            worlds.map((w) =>
                w.id === activeWorld.id
                    ? {
                        ...w,
                        books: w.books.map((b) =>
                            b.id === activeBook.id
                                ? { ...b, scenes: b.scenes.map((s) => (s.id === sceneId ? { ...s, ...updates } : s)) }
                                : b
                        )
                    }
                    : w
            )
        );
    };
    const moveScene = (index: number, direction: -1 | 1) => {
        if (!activeWorld || !activeBook) return;
        const newIndex = index + direction;
        if (newIndex < 0 || newIndex >= activeBook.scenes.length) return;
        const updatedScenes = [...activeBook.scenes];
        const [moved] = updatedScenes.splice(index, 1);
        updatedScenes.splice(newIndex, 0, moved);
        setWorlds(
            worlds.map((w) =>
                w.id === activeWorld.id
                    ? { ...w, books: w.books.map((b) => (b.id === activeBook.id ? { ...b, scenes: updatedScenes } : b)) }
                    : w
            )
        );
    };

    const addWikiEntry = (entryData: Omit<WikiEntry, 'id'>) => {
        if (!activeWorld) return;
        const newEntry: WikiEntry = { ...entryData, id: `wiki-${Date.now()}` };
        setWorlds(
            worlds.map((w) => {
                if (w.id !== activeWorld.id) return w;
                if (newEntry.scope === 'Book' && activeBook) {
                    return {
                        ...w,
                        books: w.books.map((b) => (b.id === activeBook.id ? { ...b, wiki: [...b.wiki, newEntry] } : b))
                    };
                }
                return { ...w, wiki: [...w.wiki, { ...newEntry, scope: 'World' }] };
            })
        );
        setSelectedWikiId(newEntry.id);
    };

    const updateWikiEntry = (id: string, scope: WikiScope, updates: Partial<WikiEntry>) => {
        if (!activeWorld) return;
        setWorlds(
            worlds.map((w) => {
                if (w.id !== activeWorld.id) return w;
                if (scope === 'Book' && activeBook) {
                    return {
                        ...w,
                        books: w.books.map((b) =>
                            b.id === activeBook.id
                                ? { ...b, wiki: b.wiki.map((item) => (item.id === id ? { ...item, ...updates } : item)) }
                                : b
                        )
                    };
                }
                return {
                    ...w,
                    wiki: w.wiki.map((item) => (item.id === id ? { ...item, ...updates } : item))
                };
            })
        );
    };

    const deleteWikiEntry = (id: string, scope: WikiScope) => {
        if (!activeWorld) return;
        setWorlds(
            worlds.map((w) => {
                if (w.id !== activeWorld.id) return w;
                if (scope === 'Book' && activeBook) {
                    return {
                        ...w,
                        books: w.books.map((b) =>
                            b.id === activeBook.id ? { ...b, wiki: b.wiki.filter((item) => item.id !== id) } : b
                        )
                    };
                }
                return { ...w, wiki: w.wiki.filter((item) => item.id !== id) };
            })
        );
    };

    const exportBackup = () => {
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(worlds, null, 2));
        const downloadAnchor = document.createElement('a');
        downloadAnchor.setAttribute('href', dataStr);
        downloadAnchor.setAttribute('download', `steelstash-backup-${new Date().toISOString().slice(0, 10)}.json`);
        document.body.appendChild(downloadAnchor);
        downloadAnchor.click();
        downloadAnchor.remove();
    };

    return (
        <div style={{ display: 'flex', height: '100vh', fontFamily: 'system-ui, sans-serif', backgroundColor: '#18181b', color: '#f4f4f5' }}>
            {sidebarOpen && (
                <aside style={{ width: '260px', borderRight: '1px solid #27272a', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', backgroundColor: '#121214' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <strong style={{ fontSize: '1.1rem', color: '#a78bfa' }}>SteelStash Writer</strong>
                        <button onClick={exportBackup} style={btnSmallStyle} title="Download JSON Backup">Export</button>
                    </div>

                    <div>
                        <div style={sectionHeaderStyle}>
                            <span>WORLDS</span>
                            <button onClick={addWorld} style={btnSmallStyle}>+ World</button>
                        </div>
                        <select
                            value={activeWorldId}
                            onChange={(e) => {
                                const w = worlds.find((item) => item.id === e.target.value);
                                setActiveWorldId(e.target.value);
                                setActiveBookId(w?.books[0]?.id || '');
                                setActiveSceneId(w?.books[0]?.scenes[0]?.id || '');
                                setSelectedWikiId(null);
                            }}
                            style={selectStyle}
                        >
                            {worlds.map((w) => (
                                <option key={w.id} value={w.id}>{w.name}</option>
                            ))}
                        </select>
                    </div>
                    {activeWorld && (
                        <div>
                            <div style={sectionHeaderStyle}>
                                <span>BOOKS</span>
                                <button onClick={addBook} style={btnSmallStyle}>+ Book</button>
                            </div>
                            {activeWorld.books.length === 0 ? (
                                <p style={{ fontSize: '0.85rem', color: '#71717a' }}>No books yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    {activeWorld.books.map((b) => (
                                        <button
                                            key={b.id}
                                            onClick={() => {
                                                setActiveBookId(b.id);
                                                setActiveSceneId(b.scenes[0]?.id || '');
                                                setSelectedWikiId(null);
                                            }}
                                            style={{
                                                ...listItemStyle,
                                                backgroundColor: b.id === activeBookId ? '#27272a' : 'transparent',
                                                fontWeight: b.id === activeBookId ? 'bold' : 'normal'
                                            }}
                                        >
                                            📖 {b.title}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {activeBook && (
                        <div style={{ flex: 1 }}>
                            <div style={sectionHeaderStyle}>
                                <span>SCENES</span>
                                <button onClick={addScene} style={btnSmallStyle}>+ Scene</button>
                            </div>
                            {activeBook.scenes.length === 0 ? (
                                <p style={{ fontSize: '0.85rem', color: '#71717a' }}>No scenes yet.</p>
                            ) : (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                                    {activeBook.scenes.map((s) => (
                                        <button
                                            key={s.id}
                                            onClick={() => {
                                                setActiveSceneId(s.id);
                                                setViewMode('editor');
                                            }}
                                            style={{
                                                ...listItemStyle,
                                                backgroundColor: s.id === activeSceneId && viewMode === 'editor' ? '#3f3f46' : 'transparent',
                                                borderLeft: `3px solid ${statusColors[s.status]}`
                                            }}
                                        >
                                            <div style={{ fontSize: '0.9rem' }}>{s.title}</div>
                                            <div style={{ fontSize: '0.72rem', color: '#a1a1aa' }}>{s.status}</div>
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </aside>
            )}
            <main style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
                <header style={{ padding: '12px 20px', borderBottom: '1px solid #27272a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', backgroundColor: '#18181b' }}>
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                        <button onClick={() => setSidebarOpen(!sidebarOpen)} style={btnSmallStyle}>
                            {sidebarOpen ? '◀ Sidebar' : '▶ Sidebar'}
                        </button>

                        <div style={{ display: 'flex', background: '#27272a', borderRadius: '6px', padding: '2px' }}>
                            <button
                                onClick={() => setViewMode('editor')}
                                style={{
                                    ...btnSmallStyle,
                                    border: 'none',
                                    background: viewMode === 'editor' ? '#a78bfa' : 'transparent',
                                    color: viewMode === 'editor' ? '#121214' : '#e4e4e7',
                                    fontWeight: viewMode === 'editor' ? 'bold' : 'normal'
                                }}
                            >
                                📝 Editor
                            </button>
                            <button
                                onClick={() => setViewMode('corkboard')}
                                style={{
                                    ...btnSmallStyle,
                                    border: 'none',
                                    background: viewMode === 'corkboard' ? '#a78bfa' : 'transparent',
                                    color: viewMode === 'corkboard' ? '#121214' : '#e4e4e7',
                                    fontWeight: viewMode === 'corkboard' ? 'bold' : 'normal'
                                }}
                            >
                                🗂️ Corkboard
                            </button>
                        </div>
                    </div>

                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        {viewMode === 'editor' && activeScene && (
                            <>
                                <select
                                    value={activeScene.status}
                                    onChange={(e) => updateSceneById(activeScene.id, { status: e.target.value as SceneStatus })}
                                    style={{ ...selectStyle, width: 'auto', padding: '4px 8px' }}
                                >
                                    <option value="Idea">Status: Idea</option>
                                    <option value="Draft">Status: Draft</option>
                                    <option value="Revised">Status: Revised</option>
                                    <option value="Final">Status: Final</option>
                                </select>
                                <span style={{ fontSize: '0.85rem', color: '#a1a1aa' }}>
                                    {wordCount} {wordCount === 1 ? 'word' : 'words'}
                                </span>
                            </>
                        )}

                        <button
                            onClick={() => setWikiOpen(!wikiOpen)}
                            style={{
                                ...btnSmallStyle,
                                background: wikiOpen ? '#a78bfa' : '#27272a',
                                color: wikiOpen ? '#121214' : '#e4e4e7',
                                fontWeight: 'bold'
                            }}
                        >
                            📚 Wiki ({combinedWiki.length})
                        </button>
                    </div>
                </header>

                {viewMode === 'corkboard' ? (
                    <Corkboard
                        book={activeBook}
                        onAddScene={addScene}
                        onUpdateScene={updateSceneById}
                        onMoveScene={moveScene}
                        onOpenScene={(id) => {
                            setActiveSceneId(id);
                            setViewMode('editor');
                        }}
                    />
                ) : (
                    <SceneEditor
                        scene={activeScene}
                        wikiEntries={combinedWiki}
                        onUpdateScene={updateSceneById}
                        onOpenWikiEntry={(id) => {
                            setSelectedWikiId(id);
                            setWikiOpen(true);
                        }}
                        onSuggestNewEntry={(name, category) => {
                            setPendingWikiDraft({ name, category });
                            setWikiOpen(true);
                        }}
                    />
                )}
            </main>

            {wikiOpen && (
                <WikiPanel
                    worldWiki={activeWorld?.wiki || []}
                    bookWiki={activeBook?.wiki || []}
                    books={activeWorld?.books || []}
                    hasActiveBook={Boolean(activeBook)}
                    selectedEntryId={selectedWikiId}
                    pendingDraft={pendingWikiDraft}
                    onClearPendingDraft={() => setPendingWikiDraft(null)}
                    onSelectEntry={setSelectedWikiId}
                    onJumpToScene={(bookId, sceneId) => {
                        setActiveBookId(bookId);
                        setActiveSceneId(sceneId);
                        setViewMode('editor');
                    }}
                    onAddEntry={addWikiEntry}
                    onUpdateEntry={updateWikiEntry}
                    onDeleteEntry={deleteWikiEntry}
                    onClose={() => setWikiOpen(false)}
                />
            )}

        </div>
    );
}

const sectionHeaderStyle: React.CSSProperties = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    fontSize: '0.75rem',
    fontWeight: 'bold',
    letterSpacing: '0.05em',
    color: '#a1a1aa',
    marginBottom: '6px'
};

const btnSmallStyle: React.CSSProperties = {
    background: '#27272a',
    border: '1px solid #3f3f46',
    color: '#e4e4e7',
    borderRadius: '4px',
    padding: '4px 8px',
    fontSize: '0.8rem',
    cursor: 'pointer'
};

const selectStyle: React.CSSProperties = {
    width: '100%',
    background: '#27272a',
    border: '1px solid #3f3f46',
    color: '#f4f4f5',
    borderRadius: '6px',
    padding: '6px 8px',
    fontSize: '0.9rem'
};

const listItemStyle: React.CSSProperties = {
    textAlign: 'left',
    border: 'none',
    color: '#f4f4f5',
    padding: '8px 10px',
    borderRadius: '6px',
    cursor: 'pointer'
};
