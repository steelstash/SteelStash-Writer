import React, { useState, useRef } from 'react';
import { statusColors } from './types';
import type { Book, Scene, SceneStatus } from './types';

interface CorkboardProps {
    book: Book | undefined;
    onAddScene: () => void;
    onUpdateScene: (sceneId: string, updates: Partial<Scene>) => void;
    onMoveScene: (index: number, direction: -1 | 1) => void;
    onOpenScene: (sceneId: string) => void;
}

export function Corkboard({ book, onAddScene, onUpdateScene, onMoveScene, onOpenScene }: CorkboardProps) {
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);
    const [hoverIndex, setHoverIndex] = useState<number | null>(null);
    const holdTimerRef = useRef<number | null>(null);

    if (!book) {
        return (
            <div style={{ flex: 1, padding: '24px 20px', color: '#71717a' }}>
                Select or create a book in the sidebar to view its Corkboard.
            </div>
        );
    }

    const clearHoldTimer = () => {
        if (holdTimerRef.current !== null) {
            window.clearTimeout(holdTimerRef.current);
            holdTimerRef.current = null;
        }
    };

    const handlePointerDown = (e: React.PointerEvent, index: number) => {
        e.stopPropagation();
        const target = e.currentTarget as HTMLElement;

        if (e.pointerType === 'mouse') {
            target.setPointerCapture(e.pointerId);
            setDraggedIndex(index);
            setHoverIndex(index);
        } else {
            // Short touch-and-hold (180ms) on touchscreen prevents accidental drags while scrolling
            holdTimerRef.current = window.setTimeout(() => {
                try {
                    target.setPointerCapture(e.pointerId);
                } catch {
                    // Ignore if pointer already released
                }
                setDraggedIndex(index);
                setHoverIndex(index);
            }, 180);
        }
    };

    const handlePointerMove = (e: React.PointerEvent) => {
        if (draggedIndex === null) return;
        e.preventDefault();

        const elementUnderPointer = document.elementFromPoint(e.clientX, e.clientY);
        const cardElement = elementUnderPointer?.closest('[data-card-index]') as HTMLElement | null;

        if (cardElement) {
            const targetIdx = Number(cardElement.getAttribute('data-card-index'));
            if (!Number.isNaN(targetIdx) && targetIdx !== hoverIndex) {
                setHoverIndex(targetIdx);
            }
        }
    };

    const handlePointerUp = () => {
        clearHoldTimer();

        if (draggedIndex !== null && hoverIndex !== null && draggedIndex !== hoverIndex) {
            const steps = hoverIndex - draggedIndex;
            const direction = steps > 0 ? 1 : -1;
            for (let i = 0; i < Math.abs(steps); i++) {
                onMoveScene(draggedIndex + i * direction, direction);
            }
        }

        setDraggedIndex(null);
        setHoverIndex(null);
    };

    return (
        <div style={{ flex: 1, padding: '24px 20px', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: '1.3rem' }}>{book.title} — Corkboard</h2>
                    <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#a1a1aa' }}>
                        Drag the <strong>⠿</strong> handle (or hold & drag on touch) to reorder cards.
                    </p>
                </div>
                <button
                    onClick={onAddScene}
                    style={{
                        background: '#a78bfa',
                        border: 'none',
                        color: '#121214',
                        borderRadius: '4px',
                        padding: '8px 12px',
                        fontSize: '0.85rem',
                        fontWeight: 'bold',
                        cursor: 'pointer'
                    }}
                >
                    + New Card
                </button>
            </div>

            {book.scenes.length === 0 ? (
                <p style={{ color: '#71717a' }}>No scenes in this book yet. Tap "+ New Card" to add one.</p>
            ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: '16px' }}>
                    {book.scenes.map((scene, index) => {
                        const sceneWords = scene.content.trim().split(/\s+/).filter(Boolean).length;
                        const isDragging = draggedIndex === index;
                        const isDropTarget = hoverIndex === index && draggedIndex !== null && draggedIndex !== index;

                        return (
                            <div
                                key={scene.id}
                                data-card-index={index}
                                style={{
                                    backgroundColor: isDragging ? '#3f3f46' : '#27272a',
                                    border: isDropTarget ? '2px dashed #a78bfa' : '1px solid #3f3f46',
                                    borderTop: `4px solid ${statusColors[scene.status]}`,
                                    borderRadius: '8px',
                                    padding: '14px',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '10px',
                                    opacity: isDragging ? 0.75 : 1,
                                    transform: isDropTarget ? 'scale(1.02)' : 'scale(1)',
                                    transition: 'transform 0.12s ease, border 0.12s ease',
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.25)'
                                }}
                            >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                        <span
                                            onPointerDown={(e) => handlePointerDown(e, index)}
                                            onPointerMove={handlePointerMove}
                                            onPointerUp={handlePointerUp}
                                            onPointerCancel={handlePointerUp}
                                            title="Drag to reorder"
                                            style={{
                                                cursor: 'grab',
                                                touchAction: 'none',
                                                userSelect: 'none',
                                                padding: '2px 6px',
                                                borderRadius: '4px',
                                                background: '#18181b',
                                                color: '#a78bfa',
                                                fontWeight: 'bold',
                                                fontSize: '0.9rem'
                                            }}
                                        >
                                            ⠿
                                        </span>
                                        <span style={{ fontSize: '0.75rem', fontWeight: 'bold', color: '#a1a1aa' }}>#{index + 1}</span>
                                    </div>

                                    <select
                                        value={scene.status}
                                        onChange={(e) => onUpdateScene(scene.id, { status: e.target.value as SceneStatus })}
                                        style={{
                                            background: '#18181b',
                                            border: '1px solid #3f3f46',
                                            color: '#f4f4f5',
                                            borderRadius: '4px',
                                            padding: '2px 6px',
                                            fontSize: '0.75rem'
                                        }}
                                    >
                                        <option value="Idea">Idea</option>
                                        <option value="Draft">Draft</option>
                                        <option value="Revised">Revised</option>
                                        <option value="Final">Final</option>
                                    </select>
                                </div>

                                <input
                                    type="text"
                                    value={scene.title}
                                    onChange={(e) => onUpdateScene(scene.id, { title: e.target.value })}
                                    style={{
                                        background: 'transparent',
                                        border: 'none',
                                        borderBottom: '1px solid #3f3f46',
                                        color: '#f4f4f5',
                                        fontSize: '1rem',
                                        fontWeight: 'bold',
                                        paddingBottom: '4px',
                                        outline: 'none'
                                    }}
                                />

                                <textarea
                                    value={scene.synopsis}
                                    onChange={(e) => onUpdateScene(scene.id, { synopsis: e.target.value })}
                                    placeholder="Write scene summary..."
                                    rows={4}
                                    style={{
                                        background: '#18181b',
                                        border: '1px solid #3f3f46',
                                        borderRadius: '6px',
                                        padding: '8px',
                                        color: '#d4d4d8',
                                        fontSize: '0.85rem',
                                        resize: 'vertical',
                                        outline: 'none',
                                        fontFamily: 'inherit'
                                    }}
                                />

                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto', paddingTop: '6px' }}>
                                    <div style={{ display: 'flex', gap: '4px' }}>
                                        <button
                                            onClick={() => onMoveScene(index, -1)}
                                            disabled={index === 0}
                                            style={{ ...cardBtnStyle, opacity: index === 0 ? 0.4 : 1 }}
                                            title="Move Earlier"
                                        >
                                            ◀
                                        </button>
                                        <button
                                            onClick={() => onMoveScene(index, 1)}
                                            disabled={index === book.scenes.length - 1}
                                            style={{ ...cardBtnStyle, opacity: index === book.scenes.length - 1 ? 0.4 : 1 }}
                                            title="Move Later"
                                        >
                                            ▶
                                        </button>
                                    </div>

                                    <span style={{ fontSize: '0.75rem', color: '#a1a1aa' }}>{sceneWords}w</span>

                                    <button onClick={() => onOpenScene(scene.id)} style={{ ...cardBtnStyle, background: '#3f3f46' }}>
                                        Open ↗
                                    </button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

const cardBtnStyle: React.CSSProperties = {
    background: '#18181b',
    border: '1px solid #3f3f46',
    color: '#e4e4e7',
    borderRadius: '4px',
    padding: '4px 8px',
    fontSize: '0.8rem',
    cursor: 'pointer'
};

