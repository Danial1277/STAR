'use client';
import { useState, useEffect, useMemo, useRef } from 'react';
import {
    Search,
    Plus,
    Trash2,
    Save,
    Pencil,
    Move,
    GitBranch,
    Sparkles,
    RotateCcw,
} from 'lucide-react';
import CreateStarModal from './CreateStarModal';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const SEASONS = ['Зима', 'Весна', 'Лето', 'Осень'];

interface BuilderStar {
    starId?: number | string;
    name: string;
    latin?: string;
    magnitude?: number;
    season?: string;
    x: number;
    y: number;
}

interface LinePair {
    from: number;
    to: number;
}

export default function ConstellationBuilder() {
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [starsCatalog, setStarsCatalog] = useState<any[]>([]);
    const [constellations, setConstellations] = useState<any[]>([]);
    const [isStarModalOpen, setIsStarModalOpen] = useState(false);

    // Поиск и фильтрация звёзд
    const [starSearch, setStarSearch] = useState('');
    const [seasonFilter, setSeasonFilter] = useState('all');

    // Редактирование / создание созвездия
    const [editingId, setEditingId] = useState<number | null>(null);
    const [name, setName] = useState('');
    const [latin, setLatin] = useState('');
    const [season, setSeason] = useState('Зима');
    const [description, setDescription] = useState('');
    const [selectedStars, setSelectedStars] = useState<BuilderStar[]>([]);
    const [lines, setLines] = useState<LinePair[]>([]);

    // Мини-окно рисования
    const [drawMode, setDrawMode] = useState<'move' | 'link'>('move');
    const [linkStartIdx, setLinkStartIdx] = useState<number | null>(null);
    const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
    const [statusMsg, setStatusMsg] = useState('');
    const svgRef = useRef<SVGSVGElement | null>(null);

    const loadData = async () => {
        try {
            const [starsRes, constRes] = await Promise.all([
                fetch(`${API_BASE}/api/stars`),
                fetch(`${API_BASE}/api/constellations`),
            ]);
            if (starsRes.ok) {
                const sData = await starsRes.json();
                if (Array.isArray(sData)) setStarsCatalog(sData);
            }
            if (constRes.ok) {
                const cData = await constRes.json();
                if (Array.isArray(cData)) setConstellations(cData);
            }
        } catch { }
    };

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) setCurrentUser(JSON.parse(stored));
        } catch { }
        loadData();
    }, []);

    const filteredStars = useMemo(() => {
        const q = starSearch.trim().toLowerCase();
        return starsCatalog.filter((st) => {
            const matchesSeason =
                seasonFilter === 'all' || (st?.season || 'Зима') === seasonFilter;
            const matchesQuery =
                !q ||
                String(st?.name || '').toLowerCase().includes(q) ||
                String(st?.latin || '').toLowerCase().includes(q);
            return matchesSeason && matchesQuery;
        });
    }, [starsCatalog, starSearch, seasonFilter]);

    const addStarToConstellation = (st: any) => {
        const already = selectedStars.some(
            (item) =>
                (st?.id != null && item.starId === st.id) ||
                item.name.toLowerCase() === String(st?.name || '').toLowerCase()
        );
        if (already) {
            setStatusMsg(`Звезда «${st.name}» уже добавлена в созвездие`);
            return;
        }
        const idx = selectedStars.length;
        const offsetX = 20 + ((idx * 17) % 60);
        const offsetY = 22 + ((idx * 23) % 56);
        setSelectedStars((prev) => [
            ...prev,
            {
                starId: st?.id,
                name: st?.name || `Звезда ${idx + 1}`,
                latin: st?.latin || '',
                magnitude: Number(st?.magnitude ?? 1.0),
                season: st?.season || 'Зима',
                x: offsetX,
                y: offsetY,
            },
        ]);
        setStatusMsg(`Добавлена звезда «${st.name}» — перетащите её в мини-окне или соедините линиями`);
    };

    const removeStarFromConstellation = (idx: number) => {
        setSelectedStars((prev) => prev.filter((_, i) => i !== idx));
        setLines((prev) =>
            prev
                .filter((l) => l.from !== idx && l.to !== idx)
                .map((l) => ({
                    from: l.from > idx ? l.from - 1 : l.from,
                    to: l.to > idx ? l.to - 1 : l.to,
                }))
        );
        if (linkStartIdx === idx) setLinkStartIdx(null);
    };

    const resetForm = () => {
        setEditingId(null);
        setName('');
        setLatin('');
        setSeason('Зима');
        setDescription('');
        setSelectedStars([]);
        setLines([]);
        setLinkStartIdx(null);
    };

    const startEditConstellation = (c: any) => {
        setEditingId(Number(c.id));
        setName(c.name || '');
        setLatin(c.latin || '');
        setSeason(c.season || 'Зима');
        setDescription(c.description || '');
        const rawStars = Array.isArray(c.stars) ? c.stars : [];
        setSelectedStars(
            rawStars.map((s: any, idx: number) => ({
                starId: s?.starId ?? s?.id,
                name: s?.name || `Звезда ${idx + 1}`,
                latin: s?.latin || '',
                magnitude: Number(s?.magnitude ?? 1.0),
                season: s?.season || c.season || 'Зима',
                x: Number(s?.x ?? 20 + ((idx * 17) % 60)),
                y: Number(s?.y ?? 20 + ((idx * 23) % 56)),
            }))
        );
        const rawLines = Array.isArray(c.lines) ? c.lines : [];
        setLines(
            rawLines
                .map((l: any) =>
                    Array.isArray(l)
                        ? { from: Number(l[0]), to: Number(l[1]) }
                        : { from: Number(l?.from), to: Number(l?.to) }
                )
                .filter((l: LinePair) => Number.isInteger(l.from) && Number.isInteger(l.to))
        );
        setLinkStartIdx(null);
        setStatusMsg(`Редактирование созвездия «${c.name}»`);
    };

    const getSvgCoords = (clientX: number, clientY: number) => {
        const rect = svgRef.current?.getBoundingClientRect();
        if (!rect || rect.width === 0 || rect.height === 0) return { x: 50, y: 50 };
        const x = Math.max(5, Math.min(95, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.max(8, Math.min(92, ((clientY - rect.top) / rect.height) * 100));
        return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    };

    const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
        if (draggingIdx === null || drawMode !== 'move') return;
        const pt = getSvgCoords(e.clientX, e.clientY);
        setSelectedStars((prev) =>
            prev.map((st, idx) => (idx === draggingIdx ? { ...st, x: pt.x, y: pt.y } : st))
        );
    };

    const handleStarClickInCanvas = (idx: number) => {
        if (drawMode !== 'link') return;
        if (linkStartIdx === null) {
            setLinkStartIdx(idx);
            return;
        }
        if (linkStartIdx === idx) {
            setLinkStartIdx(null);
            return;
        }
        const a = linkStartIdx;
        const b = idx;
        setLines((prev) => {
            const exists = prev.some(
                (l) => (l.from === a && l.to === b) || (l.from === b && l.to === a)
            );
            if (exists) {
                return prev.filter(
                    (l) => !((l.from === a && l.to === b) || (l.from === b && l.to === a))
                );
            }
            return [...prev, { from: a, to: b }];
        });
        setLinkStartIdx(null);
    };

    const handleSaveConstellation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim() || !latin.trim()) {
            setStatusMsg('Укажите название и латинское название созвездия');
            return;
        }

        const payload = {
            name: name.trim(),
            latin: latin.trim(),
            season,
            description: description.trim() || `Созвездие ${name.trim()} (${latin.trim()})`,
            stars: selectedStars,
            lines: lines.map((l) => [l.from, l.to]),
        };

        try {
            const url =
                editingId != null
                    ? `${API_BASE}/api/constellations/${editingId}`
                    : `${API_BASE}/api/constellations`;
            const method = editingId != null ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': currentUser?.role || 'admin',
                },
                body: JSON.stringify(payload),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setStatusMsg(data?.message || 'Созвездие сохранено');
                resetForm();
                await loadData();
            } else {
                setStatusMsg(data?.detail || 'Ошибка сохранения созвездия');
            }
        } catch {
            setStatusMsg('Нет связи с сервером');
        }
    };

    return (
        <div className="space-y-6">
            <CreateStarModal
                isOpen={isStarModalOpen}
                onClose={() => setIsStarModalOpen(false)}
                userRole={currentUser?.role || 'admin'}
                onCreated={(created) => {
                    if (created) {
                        setStarsCatalog((prev) => [...prev, created]);
                        addStarToConstellation(created);
                    } else {
                        loadData();
                    }
                }}
            />

            {statusMsg && (
                <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                    {statusMsg}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Левая колонка: выбор и фильтрация отдельных звёзд + кнопка модалки */}
                <div className="lg:col-span-5 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-amber-400" />
                            <h2 className="text-sm font-bold text-white">
                                Звёзды каталога ({filteredStars.length})
                            </h2>
                        </div>
                        <button
                            type="button"
                            onClick={() => setIsStarModalOpen(true)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer"
                        >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Новая звезда</span>
                        </button>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2">
                        <div className="relative flex-1">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                placeholder="Поиск по названию или латинице..."
                                value={starSearch}
                                onChange={(e) => setStarSearch(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-8 pr-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <select
                            value={seasonFilter}
                            onChange={(e) => setSeasonFilter(e.target.value)}
                            className="bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                        >
                            <option value="all">Все сезоны</option>
                            {SEASONS.map((s) => (
                                <option key={s} value={s}>
                                    {s}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                        {filteredStars.length === 0 ? (
                            <p className="text-xs text-slate-500 py-4 text-center">
                                Подходящих звёзд не найдено. Создайте новую через кнопку выше.
                            </p>
                        ) : (
                            filteredStars.map((st, idx) => (
                                <div
                                    key={st.id ?? idx}
                                    className="flex items-center justify-between gap-2 bg-slate-950/90 border border-slate-800/90 rounded-xl px-3 py-2 text-xs"
                                >
                                    <div>
                                        <p className="font-semibold text-white">{st.name}</p>
                                        <p className="text-[11px] text-slate-400">
                                            {st.latin ? `${st.latin} • ` : ''}
                                            {st.season || 'Зима'}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => addStarToConstellation(st)}
                                        className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-cyan-950 text-cyan-300 border border-cyan-800/60 font-bold transition cursor-pointer shrink-0"
                                    >
                                        + В созвездие
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* Правая колонка: сборка созвездия и мини-окно рисования */}
                <form
                    onSubmit={handleSaveConstellation}
                    className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-4"
                >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-base font-bold text-white">
                            {editingId != null
                                ? `Редактирование созвездия #${editingId}`
                                : 'Сборка нового созвездия'}
                        </h2>
                        {editingId != null && (
                            <button
                                type="button"
                                onClick={resetForm}
                                className="inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs bg-slate-950 text-slate-300 border border-slate-700 cursor-pointer"
                            >
                                <RotateCcw className="w-3 h-3" />
                                <span>Новое созвездие</span>
                            </button>
                        )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Название *</label>
                            <input
                                type="text"
                                placeholder="Например: Орион"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Латинское *</label>
                            <input
                                type="text"
                                placeholder="Orion"
                                value={latin}
                                onChange={(e) => setLatin(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Сезон</label>
                            <select
                                value={season}
                                onChange={(e) => setSeason(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            >
                                {SEASONS.map((s) => (
                                    <option key={s} value={s}>
                                        {s}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="text-[11px] text-slate-400 block mb-1">Описание</label>
                        <input
                            type="text"
                            placeholder="Краткое описание созвездия..."
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                        />
                    </div>

                    {/* Мини-окно рисования */}
                    <div className="bg-slate-950 border border-slate-800 rounded-2xl p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-xs font-bold text-cyan-400">
                                Мини-окно рисования ({selectedStars.length} звёзд, {lines.length} линий)
                            </span>
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDrawMode('move');
                                        setLinkStartIdx(null);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${drawMode === 'move'
                                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                                        : 'bg-slate-900 text-slate-300 border-slate-700'
                                        }`}
                                >
                                    <Move className="w-3 h-3" />
                                    <span>Перетаскивать</span>
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setDrawMode('link');
                                        setLinkStartIdx(null);
                                    }}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${drawMode === 'link'
                                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                        : 'bg-slate-900 text-slate-300 border-slate-700'
                                        }`}
                                >
                                    <GitBranch className="w-3 h-3" />
                                    <span>Соединять линии</span>
                                </button>
                            </div>
                        </div>

                        <svg
                            ref={svgRef}
                            viewBox="0 0 100 100"
                            onPointerMove={handlePointerMove}
                            onPointerUp={() => setDraggingIdx(null)}
                            className="w-full h-56 bg-[#040a18] border border-slate-800/90 rounded-xl select-none touch-none"
                        >
                            {lines.map((l, i) => {
                                const a = selectedStars[l.from];
                                const b = selectedStars[l.to];
                                if (!a || !b) return null;
                                return (
                                    <line
                                        key={i}
                                        x1={a.x}
                                        y1={a.y}
                                        x2={b.x}
                                        y2={b.y}
                                        stroke="#22d3ee"
                                        strokeWidth="1.1"
                                        strokeOpacity="0.8"
                                    />
                                );
                            })}

                            {selectedStars.map((st, idx) => {
                                const isLinkOrigin = linkStartIdx === idx;
                                return (
                                    <g
                                        key={idx}
                                        onPointerDown={(e) => {
                                            e.stopPropagation();
                                            if (drawMode === 'move') setDraggingIdx(idx);
                                        }}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            handleStarClickInCanvas(idx);
                                        }}
                                        className="cursor-pointer"
                                    >
                                        <circle
                                            cx={st.x}
                                            cy={st.y}
                                            r={isLinkOrigin ? 4.2 : 2.8}
                                            fill={isLinkOrigin ? '#22d3ee' : '#fbbf24'}
                                            stroke="#0f172a"
                                            strokeWidth="0.7"
                                        />
                                        <text
                                            x={st.x}
                                            y={Math.max(5, st.y - 4.2)}
                                            textAnchor="middle"
                                            fontSize="3.4"
                                            fill="#e2e8f0"
                                        >
                                            {st.name}
                                        </text>
                                    </g>
                                );
                            })}
                        </svg>

                        {selectedStars.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 pt-1">
                                {selectedStars.map((st, idx) => (
                                    <span
                                        key={idx}
                                        className="inline-flex items-center gap-1.5 text-[11px] bg-slate-900 border border-slate-800 text-slate-200 px-2.5 py-1 rounded-lg"
                                    >
                                        <span>{st.name}</span>
                                        <button
                                            type="button"
                                            onClick={() => removeStarFromConstellation(idx)}
                                            className="text-rose-400 hover:text-rose-300 cursor-pointer"
                                            title="Убрать из созвездия"
                                        >
                                            ×
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer"
                        >
                            <Save className="w-4 h-4" />
                            <span>
                                {editingId != null ? 'Сохранить изменения' : 'Сохранить созвездие'}
                            </span>
                        </button>
                    </div>
                </form>
            </div>

            {/* Список готовых созвездий для редактирования */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
                <h3 className="text-sm font-bold text-white">
                    Готовые созвездия ({constellations.length})
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                    {constellations.map((c: any) => (
                        <div
                            key={c.id}
                            className="bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3"
                        >
                            <div>
                                <p className="text-xs font-bold text-white">{c.name}</p>
                                <p className="text-[11px] text-slate-400">
                                    {c.latin} • {c.season || 'Зима'} • {(c.stars || []).length} звёзд
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => startEditConstellation(c)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-bold bg-slate-900 hover:bg-slate-800 text-amber-300 border border-amber-700/50 cursor-pointer"
                            >
                                <Pencil className="w-3.5 h-3.5" />
                                <span>Редачить</span>
                            </button>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}