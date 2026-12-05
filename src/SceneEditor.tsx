import React from 'react';
import { wikiCategoryColors } from './types';
import type { Scene, WikiEntry } from './types';

interface SceneEditorProps {
    scene: Scene | undefined;
    wikiEntries: WikiEntry[];
    onUpdateScene: (sceneId: string, updates: Partial<Scene>) => void;
    onOpenWikiEntry: (entryId: string) => void;
}

export function SceneEditor({ scene, wikiEntries, onUpdateScene, onOpenWikiEntry }: SceneEditorProps) {
    if (!scene) {
        return (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#71717a' }}>
                Select or create a scene in the sidebar to start writing.
            </div>
        );
    }

    // Scan scene text for matching Wiki names or aliases
    const lowerContent = `${scene.title} ${scene.synopsis} ${scene.content}`.toLowerCase();
    const detectedEntries = wikiEntries.filter((entry) => {
        const terms = [entry.name, ...entry.aliases.split(',')]
            .map((t) => t.trim().toLowerCase())
            .filter((t) => t.length >= 2);
        return terms.some((term) => lowerContent.includes(term));
    });

    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '800px', width: '100%', margin: '0 auto', padding: '24px 20px', gap: '12px', overflowY: 'auto' }}>
            <input
                type="text"
                value={scene.title}
                onChange={(e) => onUpdateScene(scene.id, { title: e.target.value })}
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
                value={scene.synopsis}
                onChange={(e) => onUpdateScene(scene.id, { synopsis: e.target.value })}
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
                value={scene.content}
                onChange={(e) => onUpdateScene(scene.id, { content: e.target.value })}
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

            {/* LIVE DETECTED WIKI ENTITIES BAR */}
            <div style={{ borderTop: '1px solid #27272a', paddingTop: '10px', display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#a1a1aa' }}>DETECTED IN SCENE:</span>
                {detectedEntries.length === 0 ? (
                    <span style={{ fontSize: '0.8rem', color: '#71717a' }}>
                        Type a Wiki character, faction, or location name above to link automatically.
                    </span>
                ) : (
                    detectedEntries.map((entry) => (
                        <button
                            key={entry.id}
                            onClick={() => onOpenWikiEntry(entry.id)}
                            style={{
                                background: '#27272a',
                                border: `1px solid ${wikiCategoryColors[entry.category]}`,
                                color: '#f4f4f5',
                                borderRadius: '99px',
                                padding: '3px 10px',
                                fontSize: '0.78rem',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '5px'
                            }}
                        >
                            <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: wikiCategoryColors[entry.category] }} />
                            {entry.name}
                        </button>
                    ))
                )}
            </div>
        </div>
    );
}
