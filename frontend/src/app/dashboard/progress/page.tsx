'use client';
import { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import { Award, CheckCircle2, Heart } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

const parseValidIds = (arr: any[]): number[] => {
    if (!Array.isArray(arr)) return [];
    const nums = arr
        .map((x) => Number(x))
        .filter((n) => Number.isInteger(n) && n > 0);
    return Array.from(new Set(nums));
};

const getValidId = (c: any): number | null => {
    const n = Number(c?.id);
    return Number.isInteger(n) && n > 0 ? n : null;
};

export default function UserProgressPage() {
    const [user, setUser] = useState<any>(null);
    const [constellations, setConstellations] = useState<any[]>([]);
    const [favorites, setFavorites] = useState<number[]>([]);
    const [studied, setStudied] = useState<number[]>([]);
    const [statusMsg, setStatusMsg] = useState<string>('');

    const userRef = useRef<any>(null);
    const favsRef = useRef<number[]>([]);
    const studiedRef = useRef<number[]>([]);
    const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const reqSeqRef = useRef<number>(0);

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) {
                const parsed = JSON.parse(stored);
                userRef.current = parsed;
                setUser(parsed);

                const initFavs = parseValidIds(parsed?.favorites);
                const initStudied = parseValidIds(parsed?.studied);

                favsRef.current = initFavs;
                studiedRef.current = initStudied;
                setFavorites(initFavs);
                setStudied(initStudied);
            }
        } catch { }

        fetch(`${API_BASE}/api/constellations`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) {
                    setConstellations(data);
                }
            })
            .catch(() => { });

        return () => {
            if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        };
    }, []);

    const scheduleSave = (nextFavs: number[], nextStudied: number[]) => {
        const cleanFavs = parseValidIds(nextFavs);
        const cleanStudied = parseValidIds(nextStudied);

        favsRef.current = cleanFavs;
        studiedRef.current = cleanStudied;
        setFavorites(cleanFavs);
        setStudied(cleanStudied);

        const currentUser = userRef.current;
        if (currentUser) {
            const updatedLocal = {
                ...currentUser,
                favorites: cleanFavs,
                studied: cleanStudied,
            };
            userRef.current = updatedLocal;
            setUser(updatedLocal);
            try {
                localStorage.setItem('user', JSON.stringify(updatedLocal));
            } catch { }
        }

        if (!currentUser?.email) {
            setStatusMsg('Войдите в аккаунт, чтобы прогресс сохранялся на сервере');
            return;
        }

        if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
        const currentSeq = ++reqSeqRef.current;

        saveTimerRef.current = setTimeout(async () => {
            try {
                const res = await fetch(`${API_BASE}/api/users/progress`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: String(currentUser.email),
                        favorites: favsRef.current,
                        studied: studiedRef.current,
                    }),
                });

                const data = await res.json().catch(() => null);
                if (currentSeq !== reqSeqRef.current) return;

                if (res.ok && data?.user) {
                    const serverFavs = parseValidIds(data.user.favorites);
                    const serverStudied = parseValidIds(data.user.studied);

                    const mergedUser = {
                        ...data.user,
                        favorites: serverFavs,
                        studied: serverStudied,
                    };

                    userRef.current = mergedUser;
                    setUser(mergedUser);
                    try {
                        localStorage.setItem('user', JSON.stringify(mergedUser));
                    } catch { }

                    favsRef.current = serverFavs;
                    studiedRef.current = serverStudied;
                    setFavorites(serverFavs);
                    setStudied(serverStudied);

                    setStatusMsg(
                        `Сохранено • Уровень ${mergedUser.level ?? 1} (${mergedUser.rank ?? 'Новичок'})`
                    );
                } else {
                    setStatusMsg(data?.detail || 'Ошибка сохранения на сервере');
                }
            } catch {
                if (currentSeq === reqSeqRef.current) {
                    setStatusMsg('Нет связи с бэкендом');
                }
            }
        }, 250);
    };

    const handleToggleStudied = (id: number) => {
        if (!Number.isInteger(id) || id <= 0) return;
        const current = studiedRef.current;
        const nextStudied = current.includes(id)
            ? current.filter((x) => x !== id)
            : [...current, id];
        scheduleSave(favsRef.current, nextStudied);
    };

    const handleToggleFavorite = (id: number) => {
        if (!Number.isInteger(id) || id <= 0) return;
        const current = favsRef.current;
        const nextFavs = current.includes(id)
            ? current.filter((x) => x !== id)
            : [...current, id];
        scheduleSave(nextFavs, studiedRef.current);
    };

    const rankTitle = user?.rank || 'Новичок';
    const levelNum = user?.level ?? 1;

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />

            <div className="flex-1 p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
                <DashboardTabs role={user?.role || 'guest'} />

                <div className="bg-slate-900/75 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                    <div className="flex flex-wrap justify-between items-center gap-2">
                        <div className="flex items-center gap-2">
                            <Award className="w-5 h-5 text-cyan-400" />
                            <h1 className="text-xl font-bold text-white">
                                Прогресс исследователя — {rankTitle} (Ур. {levelNum})
                            </h1>
                        </div>
                        <span className="text-xs font-mono text-slate-400">
                            Изучено: {studied.length} / {constellations.length} • Избранное: {favorites.length}
                        </span>
                    </div>

                    {statusMsg && (
                        <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2 rounded-xl text-xs">
                            {statusMsg}
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {constellations.map((c, idx) => {
                            const validId = getValidId(c);
                            const reactKey = validId !== null ? `id-${validId}` : `idx-${idx}`;
                            const isFav = validId !== null && favorites.includes(validId);
                            const isDone = validId !== null && studied.includes(validId);

                            return (
                                <div
                                    key={reactKey}
                                    className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl flex justify-between items-center gap-3"
                                >
                                    <div>
                                        <p className="font-bold text-white text-sm">
                                            {c?.name || `Созвездие #${idx + 1}`}
                                        </p>
                                        <p className="text-xs text-slate-400 font-mono">
                                            {c?.latin || ''} {c?.season ? `• ${c.season}` : ''}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-2">
                                        <button
                                            type="button"
                                            disabled={validId === null}
                                            onClick={() => validId !== null && handleToggleStudied(validId)}
                                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer disabled:opacity-40 ${isDone
                                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                                }`}
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>{isDone ? 'Изучено' : 'Отметить'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            disabled={validId === null}
                                            onClick={() => validId !== null && handleToggleFavorite(validId)}
                                            className={`p-2 rounded-lg border transition cursor-pointer disabled:opacity-40 ${isFav
                                                ? 'bg-rose-950/80 text-rose-400 border-rose-700'
                                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-rose-400'
                                                }`}
                                        >
                                            <Heart className={`w-4 h-4 ${isFav ? 'fill-rose-400' : ''}`} />
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </main>
    );
}