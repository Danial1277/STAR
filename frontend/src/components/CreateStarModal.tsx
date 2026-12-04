'use client';
import { useState, useEffect } from 'react';
import { X, Sparkles } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const SEASONS = ['Зима', 'Весна', 'Лето', 'Осень'];

interface CreateStarModalProps {
    isOpen: boolean;
    onClose: () => void;
    onCreated: (createdStar: any) => void;
    userRole?: string;
}

export default function CreateStarModal({
    isOpen,
    onClose,
    onCreated,
    userRole = 'admin',
}: CreateStarModalProps) {
    const [name, setName] = useState('');
    const [latin, setLatin] = useState('');
    const [magnitude, setMagnitude] = useState('1.0');
    const [ra, setRa] = useState('');
    const [dec, setDec] = useState('');
    const [season, setSeason] = useState('Зима');
    const [description, setDescription] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (!isOpen) return;
        const onKeyDown = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose();
        };
        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!name.trim()) {
            setErrorMsg('Укажите название звезды');
            return;
        }
        setSubmitting(true);
        setErrorMsg('');

        try {
            const parsedMag = Number.parseFloat(magnitude);
            const res = await fetch(`${API_BASE}/api/stars`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': userRole || 'admin',
                },
                body: JSON.stringify({
                    name: name.trim(),
                    latin: latin.trim(),
                    magnitude: Number.isFinite(parsedMag) ? parsedMag : 1.0,
                    ra: ra.trim(),
                    dec: dec.trim(),
                    season,
                    description: description.trim(),
                }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) {
                setErrorMsg(data?.detail || 'Не удалось создать звезду');
                setSubmitting(false);
                return;
            }

            setName('');
            setLatin('');
            setMagnitude('1.0');
            setRa('');
            setDec('');
            setSeason('Зима');
            setDescription('');
            setSubmitting(false);
            onCreated(data?.item);
            onClose();
        } catch {
            setErrorMsg('Нет связи с сервером');
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
            onClick={onClose}
        >
            <div
                className="w-full max-w-lg bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4"
                onClick={(e) => e.stopPropagation()}
            >
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div className="flex items-center gap-2">
                        <Sparkles className="w-5 h-5 text-amber-400" />
                        <h2 className="text-base font-bold text-white">Создание отдельной звезды</h2>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                        aria-label="Закрыть окно"
                    >
                        <X className="w-4 h-4" />
                    </button>
                </div>

                {errorMsg && (
                    <div className="bg-rose-500/15 border border-rose-500/40 text-rose-200 px-3.5 py-2 rounded-xl text-xs">
                        {errorMsg}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Название *</label>
                            <input
                                type="text"
                                autoFocus
                                placeholder="Например: Сириус"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Латинское название</label>
                            <input
                                type="text"
                                placeholder="Sirius"
                                value={latin}
                                onChange={(e) => setLatin(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Звёздная величина</label>
                            <input
                                type="number"
                                step="0.1"
                                value={magnitude}
                                onChange={(e) => setMagnitude(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Прямое восхождение (RA)</label>
                            <input
                                type="text"
                                placeholder="06h 45m"
                                value={ra}
                                onChange={(e) => setRa(e.target.value)}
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

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Склонение (Dec)</label>
                            <input
                                type="text"
                                placeholder="-16° 42'"
                                value={dec}
                                onChange={(e) => setDec(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Описание</label>
                            <input
                                type="text"
                                placeholder="Краткая справка о звезде"
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="px-4 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
                        >
                            Отмена
                        </button>
                        <button
                            type="submit"
                            disabled={submitting}
                            className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer disabled:opacity-60"
                        >
                            {submitting ? 'Сохранение...' : 'Создать звезду'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}