import React, { useState, useEffect } from 'react';
import { wikiCategoryColors } from './types';
import type { Series, WikiEntry, WikiCategory, WikiScope } from './types';

interface WikiPanelProps {
    worldWiki: WikiEntry[];
    seriesWiki: WikiEntry[];
    bookWiki: WikiEntry[];
    allSeries: Series[];
    hasActiveSeries: boolean;
    hasActiveBook: boolean;
    selectedEntryId: string | null;
    pendingDraft: { name: string; category: WikiCategory } | null;
    onClearPendingDraft: () => void;
    onSelectEntry: (id: string | null) => void;
    onJumpToScene: (seriesId: string, bookId: string, sceneId: string) => void;
    onAddEntry: (entry: Omit<WikiEntry, 'id'>) => void;
    onUpdateEntry: (id: string, scope: WikiScope, updates: Partial<WikiEntry>) => void;
    onDeleteEntry: (id: string, scope: WikiScope) => void;
    onClose: () => void;
}

export function WikiPanel({
    worldWiki,
    seriesWiki,
    bookWiki,
    allSeries,
    hasActiveSeries,
    hasActiveBook,
    selectedEntryId,
    pendingDraft,
    onClearPendingDraft,
    onSelectEntry,
    onJumpToScene,
    onAddEntry,
    onUpdateEntry,
    onDeleteEntry,
    onClose
}: WikiPanelProps) {
    const [filterScope, setFilterScope] = useState<'All' | WikiScope>('All');
    const [searchQuery, setSearchQuery] = useState('');
    const [isCreating, setIsCreating] = useState(false);

    const [newName, setNewName] = useState('');
    const [newAliases, setNewAliases] = useState('');
    const [newCategory, setNewCategory] = useState<WikiCategory>('Character');
    const [newScope, setNewScope] = useState<WikiScope>('World');
    const [newSummary, setNewSummary] = useState('');

    useEffect(() => {
        if (pendingDraft) {
            onSelectEntry(null);
            setNewName(pendingDraft.name);
            setNewCategory(pendingDraft.category);
            setNewAliases('');
            setNewSummary('');
            setIsCreating(true);
            onClearPendingDraft();
        }
    }, [pendingDraft, onSelectEntry, onClearPendingDraft]);
    const allEntries: WikiEntry[] = [
        ...worldWiki.map((e) => ({ ...e, scope: 'World' as WikiScope })),
        ...seriesWiki.map((e) => ({ ...e, scope: 'Series' as WikiScope })),
        ...bookWiki.map((e) => ({ ...e, scope: 'Book' as WikiScope }))
    ];

    const selectedEntry = allEntries.find((e) => e.id === selectedEntryId);

    // Cascading inheritance: World flows into Series, and World + Series flow into Book
    const filteredEntries = allEntries.filter((entry) => {
        const matchesScope =
            filterScope === 'All' ||
            filterScope === 'Book' ||
            (filterScope === 'Series' && (entry.scope === 'World' || entry.scope === 'Series')) ||
            (filterScope === 'World' && entry.scope === 'World');

        const q = searchQuery.toLowerCase();
        return (
            matchesScope &&
            (entry.name.toLowerCase().includes(q) ||
                entry.aliases.toLowerCase().includes(q) ||
                entry.category.toLowerCase().includes(q))
        );
    });

    const sceneAppearances = selectedEntry
        ? allSeries.flatMap((series) =>
            series.books.flatMap((book) =>
                book.scenes
                    .filter((scene) => {
                        const text = `${scene.title} ${scene.synopsis} ${scene.content}`.toLowerCase();
                        const terms = [selectedEntry.name, ...selectedEntry.aliases.split(',')]
                            .map((t) => t.trim().toLowerCase())
                            .filter((t) => t.length >= 2);
                        return terms.some((term) => text.includes(term));
                    })
                    .map((scene) => ({
                        seriesId: series.id,
                        seriesTitle: series.title,
                        bookId: book.id,
                        bookTitle: book.title,
                        scene
                    }))
            )
        )
        : [];

    const handleCreate = (e: React.FormEvent) => {
        e.preventDefault();
        if (!newName.trim()) return;
        let resolvedScope: WikiScope = newScope;
        if (resolvedScope === 'Book' && !hasActiveBook) resolvedScope = hasActiveSeries ? 'Series' : 'World';
        if (resolvedScope === 'Series' && !hasActiveSeries) resolvedScope = 'World';

        onAddEntry({
            name: newName.trim(),
            aliases: newAliases.trim(),
            category: newCategory,
            scope: resolvedScope,
            summary: newSummary.trim(),
            details: ''
        });
        setNewName('');
        setNewAliases('');
        setNewSummary('');
        setIsCreating(false);
    };
    const scopeIcon = (scope: WikiScope) => (scope === 'World' ? '🌍' : scope === 'Series' ? '📚' : '📖');

    return (
        <aside style={{ width: '320px', maxWidth: '100vw', borderLeft: '1px solid #27272a', backgroundColor: '#121214', display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
            <div style={{ padding: '14px 16px', borderBottom: '1px solid #27272a', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong style={{ fontSize: '1rem', color: '#a78bfa' }}>🗂️ Story Wiki</strong>
                <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                        onClick={() => {
                            onSelectEntry(null);
                            setIsCreating(!isCreating);
                        }}
                        style={{ ...wikiBtnStyle, background: '#a78bfa', color: '#121214', fontWeight: 'bold', border: 'none' }}
                    >
                        {isCreating ? 'Cancel' : '+ Entry'}
                    </button>
                    <button onClick={onClose} style={wikiBtnStyle} title="Close Wiki">✕</button>
                </div>
            </div>

            {isCreating ? (
                <form onSubmit={handleCreate} style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px', overflowY: 'auto' }}>
                    <div style={{ fontSize: '0.85rem', fontWeight: 'bold', color: '#e4e4e7' }}>New Wiki Entry</div>
                    <input type="text" placeholder="Name" value={newName} onChange={(e) => setNewName(e.target.value)} required style={wikiInputStyle} />
                    <input type="text" placeholder="Aliases (comma-separated, optional)" value={newAliases} onChange={(e) => setNewAliases(e.target.value)} style={wikiInputStyle} />
                    <div style={{ display: 'flex', gap: '8px' }}>
                        <select value={newCategory} onChange={(e) => setNewCategory(e.target.value as WikiCategory)} style={wikiInputStyle}>
                            <option value="Character">Character</option>
                            <option value="Faction">Faction</option>
                            <option value="Location">Location</option>
                            <option value="Lore">Lore / Item</option>
                        </select>
                        <select value={newScope} onChange={(e) => setNewScope(e.target.value as WikiScope)} style={wikiInputStyle}>
                            <option value="World">🌍 World</option>
                            {hasActiveSeries && <option value="Series">📚 Series</option>}
                            {hasActiveBook && <option value="Book">📖 Book</option>}
                        </select>
                    </div>
                    <textarea placeholder="Quick one-line summary..." rows={3} value={newSummary} onChange={(e) => setNewSummary(e.target.value)} style={{ ...wikiInputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
                    <button type="submit" style={{ ...wikiBtnStyle, background: '#a78bfa', color: '#121214', fontWeight: 'bold', padding: '8px', border: 'none' }}>Save Wiki Card</button>
                </form>
            ) : selectedEntry ? (
                <div style={{ padding: '16px', display: 'flex', flexDirection: 'column', gap: '12px', overflowY: 'auto', flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <button onClick={() => onSelectEntry(null)} style={wikiBtnStyle}>◀ Back to List</button>
                        <button
                            onClick={() => {
                                if (confirm(`Delete "${selectedEntry.name}"?`)) {
                                    onDeleteEntry(selectedEntry.id, selectedEntry.scope);
                                    onSelectEntry(null);
                                }
                            }}
                            style={{ ...wikiBtnStyle, color: '#f43f5e' }}
                        >
                            Delete
                        </button>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.72rem', padding: '2px 8px', borderRadius: '99px', backgroundColor: wikiCategoryColors[selectedEntry.category], color: '#121214', fontWeight: 'bold' }}>
                            {selectedEntry.category}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#a1a1aa' }}>
                            {scopeIcon(selectedEntry.scope)} {selectedEntry.scope} Wiki
                        </span>
                    </div>
                    <input type="text" value={selectedEntry.name} onChange={(e) => onUpdateEntry(selectedEntry.id, selectedEntry.scope, { name: e.target.value })} style={{ ...wikiInputStyle, fontSize: '1.15rem', fontWeight: 'bold' }} />

                    <div>
                        <label style={wikiLabelStyle}>ALIASES / TRIGGERS</label>
                        <input type="text" value={selectedEntry.aliases} onChange={(e) => onUpdateEntry(selectedEntry.id, selectedEntry.scope, { aliases: e.target.value })} placeholder="Comma-separated names..." style={wikiInputStyle} />
                    </div>

                    <div>
                        <label style={wikiLabelStyle}>QUICK SUMMARY</label>
                        <textarea rows={2} value={selectedEntry.summary} onChange={(e) => onUpdateEntry(selectedEntry.id, selectedEntry.scope, { summary: e.target.value })} style={{ ...wikiInputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
                    </div>

                    <div>
                        <label style={wikiLabelStyle}>DETAILED LORE & NOTES</label>
                        <textarea rows={4} value={selectedEntry.details} onChange={(e) => onUpdateEntry(selectedEntry.id, selectedEntry.scope, { details: e.target.value })} placeholder="Backstory, traits, faction ties..." style={{ ...wikiInputStyle, resize: 'vertical', lineHeight: '1.5', fontFamily: 'inherit' }} />
                    </div>

                    <div style={{ borderTop: '1px solid #27272a', paddingTop: '10px' }}>
                        <label style={wikiLabelStyle}>APPEARS IN SCENES ({sceneAppearances.length})</label>
                        {sceneAppearances.length === 0 ? (
                            <div style={{ fontSize: '0.78rem', color: '#71717a' }}>Not mentioned in any scenes yet.</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {sceneAppearances.map(({ seriesId, seriesTitle, bookId, bookTitle, scene }) => (
                                    <button
                                        key={scene.id}
                                        onClick={() => onJumpToScene(seriesId, bookId, scene.id)}
                                        style={{ textAlign: 'left', background: '#18181b', border: '1px solid #27272a', borderRadius: '6px', padding: '6px 8px', color: '#e4e4e7', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                                    >
                                        <div>
                                            <div style={{ fontSize: '0.8rem', fontWeight: 'bold' }}>{scene.title}</div>
                                            <div style={{ fontSize: '0.7rem', color: '#a1a1aa' }}>{seriesTitle} › {bookTitle}</div>
                                        </div>
                                        <span style={{ fontSize: '0.75rem', color: '#a78bfa' }}>Jump ↗</span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                    <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px', borderBottom: '1px solid #27272a' }}>
                        <input type="text" placeholder="Search characters, factions..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} style={wikiInputStyle} />
                        <div style={{ display: 'flex', gap: '4px' }}>
                            {(['All', 'World', 'Series', 'Book'] as const).map((tab) => (
                                <button key={tab} onClick={() => setFilterScope(tab)} style={{ ...wikiBtnStyle, flex: 1, padding: '4px 4px', fontSize: '0.75rem', background: filterScope === tab ? '#3f3f46' : '#18181b', fontWeight: filterScope === tab ? 'bold' : 'normal' }}>
                                    {tab === 'All' ? 'All' : `${scopeIcon(tab)} ${tab}`}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                        {filteredEntries.map((entry) => (
                            <button
                                key={entry.id}
                                onClick={() => onSelectEntry(entry.id)}
                                style={{ textAlign: 'left', background: '#18181b', border: '1px solid #27272a', borderLeft: `4px solid ${wikiCategoryColors[entry.category]}`, borderRadius: '6px', padding: '10px 12px', cursor: 'pointer', color: '#f4f4f5' }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <strong style={{ fontSize: '0.95rem' }}>{entry.name}</strong>
                                    <span style={{ fontSize: '0.7rem', color: '#a1a1aa' }}>{scopeIcon(entry.scope)} {entry.category}</span>
                                </div>
                                {entry.summary && <div style={{ fontSize: '0.8rem', color: '#a1a1aa', marginTop: '4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{entry.summary}</div>}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </aside>
    );
}

const wikiBtnStyle: React.CSSProperties = { background: '#27272a', border: '1px solid #3f3f46', color: '#e4e4e7', borderRadius: '4px', padding: '4px 8px', fontSize: '0.8rem', cursor: 'pointer' };
const wikiInputStyle: React.CSSProperties = { width: '100%', boxSizing: 'border-box', background: '#18181b', border: '1px solid #3f3f46', color: '#f4f4f5', borderRadius: '6px', padding: '7px 10px', fontSize: '0.85rem', outline: 'none' };
const wikiLabelStyle: React.CSSProperties = { display: 'block', fontSize: '0.7rem', fontWeight: 'bold', color: '#a1a1aa', marginBottom: '4px', letterSpacing: '0.04em' };
