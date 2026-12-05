import { wikiCategoryColors } from './types';
import type { Scene, WikiCategory, WikiEntry } from './types';

interface SceneEditorProps {
    scene: Scene | undefined;
    wikiEntries: WikiEntry[];
    onUpdateScene: (sceneId: string, updates: Partial<Scene>) => void;
    onOpenWikiEntry: (entryId: string) => void;
    onSuggestNewEntry: (name: string, guessedCategory: WikiCategory) => void;
}

const STOP_WORDS = new Set([
    'The', 'A', 'An', 'And', 'But', 'Or', 'If', 'Then', 'When', 'While', 'As',
    'He', 'She', 'They', 'It', 'We', 'You', 'I', 'His', 'Her', 'Their', 'My',
    'In', 'On', 'At', 'To', 'From', 'With', 'By', 'For', 'Of', 'Into', 'Over',
    'This', 'That', 'These', 'Those', 'There', 'Here', 'What', 'Who', 'Where',
    'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
    'January', 'February', 'March', 'April', 'May', 'June', 'July', 'August',
    'September', 'October', 'November', 'December', 'Chapter', 'Scene', 'Part'
]);

function guessCategory(phrase: string): WikiCategory {
    const lower = phrase.toLowerCase();
    if (/\b(city|town|fort|castle|citadel|mount|mountain|forest|valley|sea|ocean|river|bay|harbor|kingdom|empire|realm|temple|tower|gate|outpost|planet|station)\b/.test(lower)) {
        return 'Location';
    }
    if (/\b(guild|order|clan|house|legion|army|guard|council|syndicate|company|fleet|brotherhood|sisterhood|empire|republic)\b/.test(lower)) {
        return 'Faction';
    }
    return 'Character';
}

export function SceneEditor({
    scene,
    wikiEntries,
    onUpdateScene,
    onOpenWikiEntry,
    onSuggestNewEntry
}: SceneEditorProps) {
    if (!scene) {
        return (
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#71717a' }}>
                Select or create a scene in the sidebar to start writing.
            </div>
        );
    }

    const fullText = `${scene.title}\n${scene.synopsis}\n${scene.content}`;
    const lowerContent = fullText.toLowerCase();

    // 1. Existing Wiki entries detected in this scene
    const detectedEntries = wikiEntries.filter((entry) => {
        const terms = [entry.name, ...entry.aliases.split(',')]
            .map((t) => t.trim().toLowerCase())
            .filter((t) => t.length >= 2);
        return terms.some((term) => lowerContent.includes(term));
    });
    // 2. Smart proper-noun detection (ignores single-word sentence starters unless seen mid-sentence)
    const knownTerms = new Set(
        wikiEntries.flatMap((e) =>
            [e.name, ...e.aliases.split(',')].map((t) => t.trim().toLowerCase()).filter(Boolean)
        )
    );

    // Collect words that appear capitalized mid-sentence (not right after . ! ? or line start)
    const midSentenceWords = new Set<string>();
    const midMatches = fullText.match(/(?<=[a-z,;:'"”’]\s+)[A-Z][a-z]{2,}\b/g) || [];
    for (const w of midMatches) {
        if (!STOP_WORDS.has(w)) midSentenceWords.add(w.toLowerCase());
    }

    const rawMatches = fullText.match(/\b[A-Z][a-z]{2,}(?:\s+[A-Z][a-z]{2,})*\b/g) || [];
    const suggestedNames: string[] = [];
    const seenSuggestions = new Set<string>();

    for (const match of rawMatches) {
        const cleaned = match.trim();
        const lower = cleaned.toLowerCase();
        const isMultiWord = cleaned.includes(' ');

        if (STOP_WORDS.has(cleaned) || knownTerms.has(lower) || seenSuggestions.has(lower)) continue;
        // Skip single words that ONLY appeared at the start of sentences
        if (!isMultiWord && !midSentenceWords.has(lower)) continue;

        const isSubPart = Array.from(knownTerms).some((k) => k.includes(lower));
        if (isSubPart) continue;

        seenSuggestions.add(lower);
        suggestedNames.push(cleaned);
        if (suggestedNames.length >= 8) break;
    }


    return (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', maxWidth: '800px', width: '100%', margin: '0 auto', padding: '24px 20px', gap: '12px', overflowY: 'auto' }}>
            <input
                type="text"
                value={scene.title}
                onChange={(e) => onUpdateScene(scene.id, { title: e.target.value })}
                placeholder="Scene Title"
                style={{ background: 'transparent', border: 'none', color: '#f4f4f5', fontSize: '1.75rem', fontWeight: 'bold', outline: 'none' }}
            />

            <input
                type="text"
                value={scene.synopsis}
                onChange={(e) => onUpdateScene(scene.id, { synopsis: e.target.value })}
                placeholder="Brief scene synopsis (displays on Corkboard)..."
                style={{ background: '#27272a', border: '1px solid #3f3f46', borderRadius: '6px', padding: '8px 12px', color: '#d4d4d8', fontSize: '0.9rem', outline: 'none' }}
            />

            <textarea
                value={scene.content}
                onChange={(e) => onUpdateScene(scene.id, { content: e.target.value })}
                placeholder="Write your scene..."
                style={{ flex: 1, background: 'transparent', border: 'none', color: '#e4e4e7', fontSize: '1.1rem', lineHeight: '1.7', resize: 'none', outline: 'none', marginTop: '8px', fontFamily: 'Georgia, serif' }}
            />

            <div style={{ borderTop: '1px solid #27272a', paddingTop: '10px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#a1a1aa' }}>IN THIS SCENE:</span>
                    {detectedEntries.length === 0 ? (
                        <span style={{ fontSize: '0.8rem', color: '#71717a' }}>No linked Wiki entries yet.</span>
                    ) : (
                        detectedEntries.map((entry) => (
                            <button
                                key={entry.id}
                                onClick={() => onOpenWikiEntry(entry.id)}
                                style={{ background: '#27272a', border: `1px solid ${wikiCategoryColors[entry.category]}`, color: '#f4f4f5', borderRadius: '99px', padding: '3px 10px', fontSize: '0.78rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '5px' }}
                            >
                                <span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: wikiCategoryColors[entry.category] }} />
                                {entry.name}
                            </button>
                        ))
                    )}
                </div>

                {suggestedNames.length > 0 && (
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#a78bfa' }}>✨ NEW DETECTED:</span>
                        {suggestedNames.map((name) => (
                            <button
                                key={name}
                                onClick={() => onSuggestNewEntry(name, guessCategory(name))}
                                style={{ background: '#1e1b4b', border: '1px dashed #a78bfa', color: '#e0e7ff', borderRadius: '99px', padding: '2px 9px', fontSize: '0.75rem', cursor: 'pointer' }}
                                title="Add to Story Wiki"
                            >
                                + {name}
                            </button>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
}
