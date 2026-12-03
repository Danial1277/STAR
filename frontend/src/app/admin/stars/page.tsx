'use client';
import { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import {
    Sparkles,
    Plus,
    Trash2,
    Star,
    Pencil,
    Save,
    X,
    Compass,
    Link2,
    Eraser,
    RotateCcw,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

interface CanvasStar {
    id: number;
    name: string;
    x: number; // 0..100 (%)
    y: number; // 0..100 (%)
    mag?: number;
}

type CanvasLine = [number, number];

export default function AdminSkyEditorPage() {
    const [user, setUser] = useState<any>(null);
    const [mode, setMode] = useState<'constellations' | 'stars'>('constellations');
    const [msg, setMsg] = useState('');

    // --- Созвездия ---
    const [constellations, setConstellations] = useState<any[]>([]);
    const [editingConstId, setEditingConstId] = useState<number | null>(null);
    const [cName, setCName] = useState('');
    const [cLatin, setCLatin] = useState('');
    const [cSeason, setCSeason] = useState('Зима');
    const [cDesc, setCDesc] = useState('');
    const [cStartMonth, setCStartMonth] = useState(1);
    const [cStartDay, setCStartDay] = useState(1);
    const [cEndMonth, setCEndMonth] = useState(12);
    const [cEndDay, setCEndDay] = useState(31);

    // --- Визуальный конструктор схемы ---
    const [starsList, setStarsList] = useState<CanvasStar[]>([]);
    const [linesList, setLinesList] = useState<CanvasLine[]>([]);
    const [tool, setTool] = useState<'add' | 'connect' | 'delete'>('add');
    const [selectedStarIdx, setSelectedStarIdx] = useState<number | null>(null);
    const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
    const [newStarName, setNewStarName] = useState('');
    const [newStarMag, setNewStarMag] = useState('1.5');
    const svgRef = useRef<SVGSVGElement | null>(null);

    // --- Одиночные звёзды ---
    const [standaloneStars, setStandaloneStars] = useState<any[]>([]);
    const [editingStarId, setEditingStarId] = useState<number | null>(null);
    const [sName, setSName] = useState('');
    const [sLatin, setSLatin] = useState('');
    const [sMagnitude, setSMagnitude] = useState('1.0');
    const [sSeason, setSSeason] = useState('Зима');
    const [sDesc, setSDesc] = useState('');

    const loadAll = async () => {
        try {
            const [cRes, sRes] = await Promise.all([
                fetch(`${API_BASE}/api/constellations`),
                fetch(`${API_BASE}/api/stars`),
            ]);
            if (cRes.ok) {
                const cData = await cRes.json();
                if (Array.isArray(cData)) setConstellations(cData);
            }
            if (sRes.ok) {
                const sData = await sRes.json();
                if (Array.isArray(sData)) setStandaloneStars(sData);
            }
        } catch { }
    };

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) setUser(JSON.parse(stored));
        } catch { }
        loadAll();
    }, []);

    // Нормализация координат при загрузке существующего созвездия (поддержка 0..100 и 0..500/800)
    const normalizeIncomingStars = (rawStars: any[]): CanvasStar[] => {
        if (!Array.isArray(rawStars)) return [];
        const maxCoord = rawStars.reduce(
            (acc, st) => Math.max(acc, Number(st?.x) || 0, Number(st?.y) || 0),
            0
        );
        const scale = maxCoord > 100 ? maxCoord : 100;
        return rawStars.map((st, i) => ({
            id: Number(st?.id ?? i + 1),
            name: String(st?.name || `Звезда ${i + 1}`),
            x: Math.round(((Number(st?.x) || 50) / scale) * 1000) / 10,
            y: Math.round(((Number(st?.y) || 50) / scale) * 1000) / 10,
            mag: Number(st?.mag ?? st?.magnitude ?? 1.5),
        }));
    };

    const normalizeIncomingLines = (rawLines: any[], stars: CanvasStar[]): CanvasLine[] => {
        if (!Array.isArray(rawLines)) return [];
        const res: CanvasLine[] = [];
        for (const pair of rawLines) {
            if (!Array.isArray(pair) || pair.length < 2) continue;
            const a = Number(pair[0]);
            const b = Number(pair[1]);
            if (Number.isNaN(a) || Number.isNaN(b)) continue;
            // Поддерживаем как индексы массива, так и ID звёзд
            const idxA = stars[a] ? a : stars.findIndex((s) => s.id === a);
            const idxB = stars[b] ? b : stars.findIndex((s) => s.id === b);
            if (idxA >= 0 && idxB >= 0 && idxA !== idxB) {
                res.push([idxA, idxB]);
            }
        }
        return res;
    };

    const resetConstForm = () => {
        setEditingConstId(null);
        setCName('');
        setCLatin('');
        setCSeason('Зима');
        setCDesc('');
        setCStartMonth(1);
        setCStartDay(1);
        setCEndMonth(12);
        setCEndDay(31);
        setStarsList([]);
        setLinesList([]);
        setSelectedStarIdx(null);
        setTool('add');
    };

    const startEditConstellation = (c: any) => {
        setEditingConstId(Number(c.id));
        setCName(c.name || '');
        setCLatin(c.latin || '');
        setCSeason(c.season || 'Зима');
        setCDesc(c.description || '');
        setCStartMonth(Number(c.startMonth) || 1);
        setCStartDay(Number(c.startDay) || 1);
        setCEndMonth(Number(c.endMonth) || 12);
        setCEndDay(Number(c.endDay) || 31);

        const normStars = normalizeIncomingStars(c.stars || []);
        const normLines = normalizeIncomingLines(c.lines || [], normStars);
        setStarsList(normStars);
        setLinesList(normLines);
        setSelectedStarIdx(null);
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const getSvgPercentCoords = (clientX: number, clientY: number) => {
        const svg = svgRef.current;
        if (!svg) return { x: 50, y: 50 };
        const rect = svg.getBoundingClientRect();
        const x = Math.min(97, Math.max(3, ((clientX - rect.left) / rect.width) * 100));
        const y = Math.min(97, Math.max(3, ((clientY - rect.top) / rect.height) * 100));
        return {
            x: Math.round(x * 10) / 10,
            y: Math.round(y * 10) / 10,
        };
    };

    const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
        if (tool !== 'add' || draggingIdx !== null) return;
        const { x, y } = getSvgPercentCoords(e.clientX, e.clientY);
        const nextId = starsList.reduce((m, s) => Math.max(m, s.id), 0) + 1;
        const label = newStarName.trim() || `Звезда ${nextId}`;
        setStarsList((prev) => [
            ...prev,
            {
                id: nextId,
                name: label,
                x,
                y,
                mag: Number(newStarMag) || 1.5,
            },
        ]);
        setNewStarName('');
    };

    const handleStarClick = (e: React.MouseEvent, idx: number) => {
        e.stopPropagation();
        if (tool === 'delete') {
            setStarsList((prev) => prev.filter((_, i) => i !== idx));
            setLinesList((prev) =>
                prev
                    .filter(([a, b]) => a !== idx && b !== idx)
                    .map(([a, b]) => [a > idx ? a - 1 : a, b > idx ? b - 1 : b] as CanvasLine)
            );
            if (selectedStarIdx === idx) setSelectedStarIdx(null);
            return;
        }

        if (tool === 'connect') {
            if (selectedStarIdx === null) {
                setSelectedStarIdx(idx);
            } else if (selectedStarIdx === idx) {
                setSelectedStarIdx(null);
            } else {
                const a = selectedStarIdx;
                const b = idx;
                const exists = linesList.some(
                    ([x, y]) => (x === a && y === b) || (x === b && y === a)
                );
                if (exists) {
                    setLinesList((prev) =>
                        prev.filter(([x, y]) => !((x === a && y === b) || (x === b && y === a)))
                    );
                } else {
                    setLinesList((prev) => [...prev, [a, b]]);
                }
                setSelectedStarIdx(null);
            }
        }
    };

    const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
        if (draggingIdx === null) return;
        const { x, y } = getSvgPercentCoords(e.clientX, e.clientY);
        setStarsList((prev) =>
            prev.map((st, idx) => (idx === draggingIdx ? { ...st, x, y } : st))
        );
    };

    const handlePointerUp = () => {
        if (draggingIdx !== null) {
            setDraggingIdx(null);
        }
    };

    const handleSaveConstellation = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!cName.trim() || !cLatin.trim()) return;

        const role = user?.role || 'admin';
        const url = editingConstId
            ? `${API_BASE}/api/constellations/${editingConstId}`
            : `${API_BASE}/api/constellations`;
        const method = editingConstId ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': role,
                },
                body: JSON.stringify({
                    name: cName.trim(),
                    latin: cLatin.trim(),
                    season: cSeason,
                    description: cDesc.trim() || 'Описание созвездия',
                    startMonth: Number(cStartMonth) || 1,
                    startDay: Number(cStartDay) || 1,
                    endMonth: Number(cEndMonth) || 12,
                    endDay: Number(cEndDay) || 31,
                    stars: starsList,
                    lines: linesList,
                }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setMsg(data?.message || (editingConstId ? 'Созвездие обновлено' : 'Созвездие добавлено'));
                resetConstForm();
                await loadAll();
            } else {
                setMsg(data?.detail || 'Ошибка сохранения созвездия');
            }
        } catch {
            setMsg('Нет связи с сервером');
        }
    };

    const handleDeleteConstellation = async (id: number) => {
        const role = user?.role || 'admin';
        try {
            const res = await fetch(`${API_BASE}/api/constellations/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-role': role },
            });
            if (res.ok) {
                if (editingConstId === id) resetConstForm();
                setMsg('Созвездие удалено');
                await loadAll();
            }
        } catch { }
    };

    // --- Одиночные звёзды ---
    const resetStarForm = () => {
        setEditingStarId(null);
        setSName('');
        setSLatin('');
        setSMagnitude('1.0');
        setSSeason('Зима');
        setSDesc('');
    };

    const startEditStar = (s: any) => {
        setEditingStarId(Number(s.id));
        setSName(s.name || '');
        setSLatin(s.latin || '');
        setSMagnitude(String(s.magnitude ?? '1.0'));
        setSSeason(s.season || 'Зима');
        setSDesc(s.description || '');
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleSaveStar = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!sName.trim()) return;

        const role = user?.role || 'admin';
        const url = editingStarId
            ? `${API_BASE}/api/stars/${editingStarId}`
            : `${API_BASE}/api/stars`;
        const method = editingStarId ? 'PUT' : 'POST';

        try {
            const res = await fetch(url, {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': role,
                },
                body: JSON.stringify({
                    name: sName.trim(),
                    latin: sLatin.trim(),
                    magnitude: Number(sMagnitude) || 1.0,
                    season: sSeason,
                    description: sDesc.trim(),
                }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setMsg(data?.message || (editingStarId ? 'Звезда обновлена' : 'Звезда добавлена'));
                resetStarForm();
                await loadAll();
            } else {
                setMsg(data?.detail || 'Ошибка сохранения звезды');
            }
        } catch {
            setMsg('Нет связи с сервером');
        }
    };

    const handleDeleteStar = async (id: number) => {
        const role = user?.role || 'admin';
        try {
            const res = await fetch(`${API_BASE}/api/stars/${id}`, {
                method: 'DELETE',
                headers: { 'x-user-role': role },
            });
            if (res.ok) {
                if (editingStarId === id) resetStarForm();
                setMsg('Звезда удалена');
                await loadAll();
            }
        } catch { }
    };

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />

            <div className="flex-1 p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
                <DashboardTabs role={user?.role || 'guest'} />

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setMode('constellations')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${mode === 'constellations'
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                            }`}
                    >
                        <Compass className="w-4 h-4" />
                        <span>Созвездия ({constellations.length})</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => setMode('stars')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${mode === 'stars'
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                            }`}
                    >
                        <Sparkles className="w-4 h-4" />
                        <span>Одиночные звёзды без созвездий ({standaloneStars.length})</span>
                    </button>
                </div>

                {msg && (
                    <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                        {msg}
                    </div>
                )}

                {mode === 'constellations' ? (
                    <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <Compass className="w-5 h-5 text-cyan-400" />
                                <div>
                                    <h1 className="text-xl font-bold text-white">
                                        {editingConstId
                                            ? `Редактирование созвездия #${editingConstId}`
                                            : 'Создание созвездия'}
                                    </h1>
                                    <p className="text-xs text-slate-400">
                                        Расставьте звёзды кликами на схеме неба и соедините их линиями
                                    </p>
                                </div>
                            </div>
                            {editingConstId && (
                                <button
                                    type="button"
                                    onClick={resetConstForm}
                                    className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Отменить</span>
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSaveConstellation} className="space-y-4">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                <input
                                    type="text"
                                    required
                                    placeholder="Название (например, Орион)"
                                    value={cName}
                                    onChange={(e) => setCName(e.target.value)}
                                    className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                                />
                                <input
                                    type="text"
                                    required
                                    placeholder="Латинское (например, Orion)"
                                    value={cLatin}
                                    onChange={(e) => setCLatin(e.target.value)}
                                    className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                                />
                                <select
                                    value={cSeason}
                                    onChange={(e) => setCSeason(e.target.value)}
                                    className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                                >
                                    <option value="Зима">Зима</option>
                                    <option value="Весна">Весна</option>
                                    <option value="Лето">Лето</option>
                                    <option value="Осень">Осень</option>
                                </select>
                            </div>

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div>
                                    <label className="text-[11px] text-slate-400 block mb-1">Месяц начала</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={12}
                                        value={cStartMonth}
                                        onChange={(e) => setCStartMonth(Number(e.target.value))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-[11px] text-slate-400 block mb-1">День начала</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={31}
                                        value={cStartDay}
                                        onChange={(e) => setCStartDay(Number(e.target.value))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-[11px] text-slate-400 block mb-1">Месяц конца</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={12}
                                        value={cEndMonth}
                                        onChange={(e) => setCEndMonth(Number(e.target.value))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                                    />
                                </div>
                                <div>
                                    <label className="text-[11px] text-slate-400 block mb-1">День конца</label>
                                    <input
                                        type="number"
                                        min={1}
                                        max={31}
                                        value={cEndDay}
                                        onChange={(e) => setCEndDay(Number(e.target.value))}
                                        className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white"
                                    />
                                </div>
                            </div>

                            <textarea
                                rows={2}
                                placeholder="Описание созвездия..."
                                value={cDesc}
                                onChange={(e) => setCDesc(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            />

                            {/* Визуальный редактор схемы созвездия */}
                            <div className="bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex flex-wrap items-center gap-1.5">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setTool('add');
                                                setSelectedStarIdx(null);
                                            }}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'add'
                                                ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                                : 'bg-slate-900 text-slate-300 border-slate-800'
                                                }`}
                                        >
                                            <Plus className="w-3.5 h-3.5" />
                                            <span>Поставить звезду</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setTool('connect');
                                                setSelectedStarIdx(null);
                                            }}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'connect'
                                                ? 'bg-amber-400 text-slate-950 border-amber-300'
                                                : 'bg-slate-900 text-slate-300 border-slate-800'
                                                }`}
                                        >
                                            <Link2 className="w-3.5 h-3.5" />
                                            <span>Соединить линией</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setTool('delete');
                                                setSelectedStarIdx(null);
                                            }}
                                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'delete'
                                                ? 'bg-rose-500 text-white border-rose-400'
                                                : 'bg-slate-900 text-slate-300 border-slate-800'
                                                }`}
                                        >
                                            <Eraser className="w-3.5 h-3.5" />
                                            <span>Удалить точку</span>
                                        </button>
                                    </div>

                                    <div className="flex items-center gap-2">
                                        <input
                                            type="text"
                                            placeholder="Имя следующей звезды"
                                            value={newStarName}
                                            onChange={(e) => setNewStarName(e.target.value)}
                                            className="bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white outline-none w-44"
                                        />
                                        <input
                                            type="number"
                                            step="0.5"
                                            min="-1.5"
                                            max="6"
                                            title="Звёздная величина (яркоcть)"
                                            value={newStarMag}
                                            onChange={(e) => setNewStarMag(e.target.value)}
                                            className="bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none w-16"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStarsList([]);
                                                setLinesList([]);
                                                setSelectedStarIdx(null);
                                            }}
                                            className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>Очистить</span>
                                        </button>
                                    </div>
                                </div>

                                <p className="text-[11px] text-slate-400">
                                    {tool === 'add' &&
                                        'Кликните по полю ниже, чтобы поставить звезду. Любую звезду можно перетащить мышкой.'}
                                    {tool === 'connect' &&
                                        (selectedStarIdx !== null
                                            ? `Выбрана звезда #${selectedStarIdx + 1} — кликните по второй звезде, чтобы провести/убрать линию.`
                                            : 'Кликните по первой звезде, затем по второй, чтобы соединить их линией.')}
                                    {tool === 'delete' && 'Кликните по звезде на схеме, чтобы удалить её.'}
                                </p>

                                <div className="relative rounded-xl overflow-hidden border border-slate-800 bg-[#020617]">
                                    <svg
                                        ref={svgRef}
                                        viewBox="0 0 100 100"
                                        preserveAspectRatio="none"
                                        onClick={handleCanvasClick}
                                        onPointerMove={handlePointerMove}
                                        onPointerUp={handlePointerUp}
                                        onPointerLeave={handlePointerUp}
                                        className="w-full h-80 select-none cursor-crosshair block"
                                    >
                                        {/* Координатная сетка */}
                                        {[20, 40, 60, 80].map((pos) => (
                                            <g key={pos}>
                                                <line
                                                    x1={pos}
                                                    y1={0}
                                                    x2={pos}
                                                    y2={100}
                                                    stroke="#0f172a"
                                                    strokeWidth="0.3"
                                                />
                                                <line
                                                    x1={0}
                                                    y1={pos}
                                                    x2={100}
                                                    y2={pos}
                                                    stroke="#0f172a"
                                                    strokeWidth="0.3"
                                                />
                                            </g>
                                        ))}

                                        {/* Линии созвездия */}
                                        {linesList.map(([a, b], idx) => {
                                            const starA = starsList[a];
                                            const starB = starsList[b];
                                            if (!starA || !starB) return null;
                                            return (
                                                <line
                                                    key={`line-${idx}`}
                                                    x1={starA.x}
                                                    y1={starA.y}
                                                    x2={starB.x}
                                                    y2={starB.y}
                                                    stroke="#38bdf8"
                                                    strokeWidth="0.55"
                                                    strokeOpacity="0.85"
                                                />
                                            );
                                        })}

                                        {/* Звёзды */}
                                        {starsList.map((st, idx) => {
                                            const isSelected = selectedStarIdx === idx;
                                            const radius = Math.max(1.1, 2.2 - (Number(st.mag ?? 1.5) * 0.2));
                                            return (
                                                <g
                                                    key={`star-${st.id}-${idx}`}
                                                    onPointerDown={(e) => {
                                                        e.stopPropagation();
                                                        if (tool === 'add') setDraggingIdx(idx);
                                                    }}
                                                    onClick={(e) => handleStarClick(e, idx)}
                                                    className="cursor-pointer"
                                                >
                                                    {isSelected && (
                                                        <circle
                                                            cx={st.x}
                                                            cy={st.y}
                                                            r={radius + 1.4}
                                                            fill="none"
                                                            stroke="#fbbf24"
                                                            strokeWidth="0.45"
                                                        />
                                                    )}
                                                    <circle
                                                        cx={st.x}
                                                        cy={st.y}
                                                        r={radius}
                                                        fill={isSelected ? '#fbbf24' : '#f8fafc'}
                                                    />
                                                    <text
                                                        x={st.x + 1.8}
                                                        y={st.y - 1.2}
                                                        fill="#94a3b8"
                                                        fontSize="2.7"
                                                        fontFamily="monospace"
                                                    >
                                                        {st.name}
                                                    </text>
                                                </g>
                                            );
                                        })}
                                    </svg>
                                </div>

                                <div className="flex flex-wrap items-center justify-between text-xs text-slate-400">
                                    <span>
                                        Звёзд на схеме: <strong className="text-white">{starsList.length}</strong> • Линий:{' '}
                                        <strong className="text-cyan-300">{linesList.length}</strong>
                                    </span>
                                </div>
                            </div>

                            <div className="flex justify-end">
                                <button
                                    type="submit"
                                    className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-5 py-2.5 rounded-xl transition cursor-pointer"
                                >
                                    {editingConstId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                    <span>{editingConstId ? 'Сохранить созвездие' : 'Создать созвездие'}</span>
                                </button>
                            </div>
                        </form>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            {constellations.map((c) => (
                                <div
                                    key={c.id}
                                    className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-3"
                                >
                                    <div className="space-y-1">
                                        <p className="font-bold text-sm text-white">
                                            #{c.id} {c.name}{' '}
                                            <span className="text-xs font-mono text-cyan-300">({c.latin})</span>
                                        </p>
                                        <p className="text-xs text-slate-400 font-mono">
                                            {c.season} • Звёзд: {(c.stars || []).length} • Линий: {(c.lines || []).length}
                                        </p>
                                        <p className="text-xs text-slate-300 line-clamp-2">{c.description}</p>
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => startEditConstellation(c)}
                                            title="Редактировать"
                                            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition cursor-pointer"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteConstellation(Number(c.id))}
                                            title="Удалить"
                                            className="p-2 rounded-lg bg-slate-900 hover:bg-red-950/70 text-slate-400 hover:text-red-300 border border-slate-800 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ) : (
                    <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                                <Sparkles className="w-5 h-5 text-cyan-400" />
                                <div>
                                    <h1 className="text-xl font-bold text-white">
                                        {editingStarId
                                            ? `Редактирование звезды #${editingStarId}`
                                            : 'Одиночные звёзды без созвездий'}
                                    </h1>
                                    <p className="text-xs text-slate-400">
                                        Добавление отдельных звёзд в каталог без привязки к созвездию
                                    </p>
                                </div>
                            </div>
                            {editingStarId && (
                                <button
                                    type="button"
                                    onClick={resetStarForm}
                                    className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
                                >
                                    <X className="w-3.5 h-3.5" />
                                    <span>Отменить</span>
                                </button>
                            )}
                        </div>

                        <form onSubmit={handleSaveStar} className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <input
                                type="text"
                                required
                                placeholder="Название звезды (например, Сириус)"
                                value={sName}
                                onChange={(e) => setSName(e.target.value)}
                                className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            />
                            <input
                                type="text"
                                placeholder="Латинское / обозначение (например, Alpha CMa)"
                                value={sLatin}
                                onChange={(e) => setSLatin(e.target.value)}
                                className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            />
                            <input
                                type="number"
                                step="0.1"
                                placeholder="Звёздная величина (mag)"
                                value={sMagnitude}
                                onChange={(e) => setSMagnitude(e.target.value)}
                                className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            />
                            <select
                                value={sSeason}
                                onChange={(e) => setSSeason(e.target.value)}
                                className="bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            >
                                <option value="Зима">Зима</option>
                                <option value="Весна">Весна</option>
                                <option value="Лето">Лето</option>
                                <option value="Осень">Осень</option>
                            </select>
                            <textarea
                                rows={2}
                                placeholder="Описание или заметки о звезде..."
                                value={sDesc}
                                onChange={(e) => setSDesc(e.target.value)}
                                className="md:col-span-2 bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-4 py-2.5 text-sm text-white outline-none"
                            />
                            <div className="md:col-span-2 flex justify-end">
                                <button
                                    type="submit"
                                    className="flex items-center gap-1.5 bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-xs px-4 py-2.5 rounded-xl transition cursor-pointer"
                                >
                                    {editingStarId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                                    <span>{editingStarId ? 'Сохранить звезду' : 'Добавить звезду'}</span>
                                </button>
                            </div>
                        </form>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
                            {standaloneStars.map((s) => (
                                <div
                                    key={s.id}
                                    className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-3"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <Star className="w-4 h-4 text-amber-400 shrink-0" />
                                            <span className="font-bold text-sm text-white">{s.name}</span>
                                            {s.latin && (
                                                <span className="text-xs font-mono text-cyan-300">({s.latin})</span>
                                            )}
                                        </div>
                                        <p className="text-xs text-slate-400 font-mono">
                                            mag: {s.magnitude ?? 1.0} • {s.season || 'Зима'}
                                        </p>
                                        {s.description && (
                                            <p className="text-xs text-slate-300">{s.description}</p>
                                        )}
                                    </div>
                                    <div className="flex items-center gap-1.5 shrink-0">
                                        <button
                                            type="button"
                                            onClick={() => startEditStar(s)}
                                            title="Редактировать"
                                            className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition cursor-pointer"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleDeleteStar(Number(s.id))}
                                            title="Удалить"
                                            className="p-2 rounded-lg bg-slate-900 hover:bg-red-950/70 text-slate-400 hover:text-red-300 border border-slate-800 transition cursor-pointer"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}