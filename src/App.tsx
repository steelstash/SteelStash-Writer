import React, { useState, useEffect } from 'react';
import type { World, Book, Scene, SceneStatus } from './types';

const STORAGE_KEY = 'steelstash_writer_data_v1';

const initialData: World[] = [
  {
    id: 'world-1',
    name: 'My First World',
    books: [
      {
        id: 'book-1',
        title: 'Book One',
        scenes: [
          {
            id: 'scene-1',
            title: 'Scene 1: The Opening',
            status: 'Draft',
            synopsis: 'Introduce the protagonist and the immediate conflict.',
            content: 'Start writing your story here...'
          }
        ]
      }
    ]
  }
];

export default function App() {
  const [worlds, setWorlds] = useState<World[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : initialData;
  });

  const [activeWorldId, setActiveWorldId] = useState<string>(worlds[0]?.id || '');
  const [activeBookId, setActiveBookId] = useState<string>(worlds[0]?.books[0]?.id || '');
  const [activeSceneId, setActiveSceneId] = useState<string>(worlds[0]?.books[0]?.scenes[0]?.id || '');
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(true);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(worlds));
  }, [worlds]);

  const activeWorld = worlds.find((w) => w.id === activeWorldId);
  const activeBook = activeWorld?.books.find((b) => b.id === activeBookId);
  const activeScene = activeBook?.scenes.find((s) => s.id === activeSceneId);

  const wordCount = activeScene?.content
    ? activeScene.content.trim().split(/\s+/).filter(Boolean).length
    : 0;

  // --- Creation Handlers ---
  const addWorld = () => {
    const name = prompt('Enter new World name:');
    if (!name?.trim()) return;
    const newWorld: World = {
      id: `world-${Date.now()}`,
      name: name.trim(),
      books: []
    };
    setWorlds([...worlds, newWorld]);
    setActiveWorldId(newWorld.id);
    setActiveBookId('');
    setActiveSceneId('');
  };

  const addBook = () => {
    if (!activeWorld) return;
    const title = prompt('Enter new Book title:');
    if (!title?.trim()) return;
    const newBook: Book = {
      id: `book-${Date.now()}`,
      title: title.trim(),
      scenes: []
    };
    setWorlds(
      worlds.map((w) =>
        w.id === activeWorld.id ? { ...w, books: [...w.books, newBook] } : w
      )
    );
    setActiveBookId(newBook.id);
    setActiveSceneId('');
  };

  const addScene = () => {
    if (!activeWorld || !activeBook) return;
    const title = prompt('Enter new Scene title:');
    if (!title?.trim()) return;
    const newScene: Scene = {
      id: `scene-${Date.now()}`,
      title: title.trim(),
      status: 'Idea',
      synopsis: '',
      content: ''
    };
    setWorlds(
      worlds.map((w) =>
        w.id === activeWorld.id
          ? {
            ...w,
            books: w.books.map((b) =>
              b.id === activeBook.id ? { ...b, scenes: [...b.scenes, newScene] } : b
            )
          }
          : w
      )
    );
    setActiveSceneId(newScene.id);
  };

  // --- Update Scene Handler ---
  const updateActiveScene = (updates: Partial<Scene>) => {
    if (!activeWorld || !activeBook || !activeScene) return;
    setWorlds(
      worlds.map((w) =>
        w.id === activeWorld.id
          ? {
            ...w,
            books: w.books.map((b) =>
              b.id === activeBook.id
                ? {
                  ...b,
                  scenes: b.scenes.map((s) =>
                    s.id === activeScene.id ? { ...s, ...updates } : s
                  )
                }
                : b
            )
          }
          : w
      )
    );
  };

  // --- Backup Export ---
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
      {/* SIDEBAR */}
      {sidebarOpen && (
        <aside style={{ width: '280px', borderRight: '1px solid #27272a', padding: '16px', display: 'flex', flexDirection: 'column', gap: '16px', overflowY: 'auto', backgroundColor: '#121214' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <strong style={{ fontSize: '1.1rem', color: '#a78bfa' }}>SteelStash Writer</strong>
            <button onClick={exportBackup} style={btnSmallStyle} title="Download JSON Backup">Export</button>
          </div>

          {/* WORLDS */}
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
              }}
              style={selectStyle}
            >
              {worlds.map((w) => (
                <option key={w.id} value={w.id}>{w.name}</option>
              ))}
            </select>
          </div>

          {/* BOOKS */}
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

          {/* SCENES */}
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
                      onClick={() => setActiveSceneId(s.id)}
                      style={{
                        ...listItemStyle,
                        backgroundColor: s.id === activeSceneId ? '#3f3f46' : 'transparent',
                        borderLeft: s.id === activeSceneId ? '3px solid #a78bfa' : '3px solid transparent'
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

      {/* MAIN EDITOR */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
        {/* TOP TOOLBAR */}
        <header style={{ padding: '12px 20px', borderBottom: '1px solid #27272a', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#18181b' }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)} style={btnSmallStyle}>
            {sidebarOpen ? '◀ Hide Sidebar' : '▶ Show Sidebar'}
          </button>

          {activeScene && (
            <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
              <select
                value={activeScene.status}
                onChange={(e) => updateActiveScene({ status: e.target.value as SceneStatus })}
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
            </div>
          )}
        </header>
        {/* WRITING CANVAS */}
        {activeScene ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '800px', width: '100%', margin: '0 auto', padding: '24px 20px', gap: '12px', overflowY: 'auto' }}>
            <input
              type="text"
              value={activeScene.title}
              onChange={(e) => updateActiveScene({ title: e.target.value })}
              placeholder="Scene Title"
              style={{
                background: 'transparent',
                border: 'none',
                color: '#f4f4f5',
                fontSize: '1.75rem',
                fontWeight: 'bold',
                outline: 'none'
              }}
            />

            <input
              type="text"
              value={activeScene.synopsis}
              onChange={(e) => updateActiveScene({ synopsis: e.target.value })}
              placeholder="Brief scene synopsis (displays on Corkboard)..."
              style={{
                background: '#27272a',
                border: '1px solid #3f3f46',
                borderRadius: '6px',
                padding: '8px 12px',
                color: '#d4d4d8',
                fontSize: '0.9rem',
                outline: 'none'
              }}
            />

            <textarea
              value={activeScene.content}
              onChange={(e) => updateActiveScene({ content: e.target.value })}
              placeholder="Write your scene..."
              style={{
                flex: 1,
                background: 'transparent',
                border: 'none',
                color: '#e4e4e7',
                fontSize: '1.1rem',
                lineHeight: '1.7',
                resize: 'none',
                outline: 'none',
                marginTop: '8px',
                fontFamily: 'Georgia, serif'
              }}
            />
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#71717a' }}>
            Select or create a scene in the sidebar to start writing.
          </div>
        )}
      </main>
    </div>
  );
}

// --- Clean Dark Mode Styles ---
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
