'use client';
import { useState, useEffect, useRef } from 'react';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import { Award, CheckCircle2, Heart } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export default function UserProgressPage() {
    const [user, setUser] = useState<any>(null);
    const [constellations, setConstellations] = useState<any[]>([]);
    const [favorites, setFavorites] = useState<string[]>([]);
    const [studied, setStudied] = useState<string[]>([]);
    const [statusMsg, setStatusMsg] = useState<string>('');

    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestRef = useRef<{ favs: string[]; studied: string[] }>({ favs: [], studied: [] });
    const versionRef = useRef<number>(0);
    const didInitRef = useRef<boolean>(false);

    useEffect(() => {
        if (didInitRef.current) return;
        didInitRef.current = true;

        try {
            const stored = localStorage.getItem('user');
            if (stored) {
                const parsed = JSON.parse(stored);
                setUser(parsed);
                const initFavs = Array.isArray(parsed?.favorites) ? parsed.favorites.map(String) : [];
                const initStudied = Array.isArray(parsed?.studied) ? parsed.studied.map(String) : [];
                setFavorites(initFavs);
                setStudied(initStudied);
                latestRef.current = { favs: initFavs, studied: initStudied };
            }
        } catch { }

        fetch(`${API_BASE}/api/constellations`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setConstellations(data);
            })
            .catch(() => { });

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const queueSave = (nextFavs: string[], nextStudied: string[]) => {
        versionRef.current += 1;
        const currentVersion = versionRef.current;
        latestRef.current = { favs: nextFavs, studied: nextStudied };

        if (!user?.email) {
            setStatusMsg('Войдите в аккаунт, чтобы прогресс сохранялся на сервере');
            return;
        }

        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(async () => {
            const { favs, studied: st } = latestRef.current;
            const favNums = favs.map(Number).filter((n) => !Number.isNaN(n));
            const studiedNums = st.map(Number).filter((n) => !Number.isNaN(n));

            try {
                const res = await fetch(`${API_BASE}/api/users/progress`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: String(user.email),
                        favorites: favNums,
                        studied: studiedNums,
                    }),
                });
                const data = await res.json().catch(() => null);
                if (res.ok && data?.user) {
                    setUser(data.user);
                    try {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    } catch { }

                    // Обновляем массивы из ответа только если пользователь не сделал новый клик позже
                    if (currentVersion === versionRef.current) {
                        const serverFavs = Array.isArray(data.user.favorites)
                            ? data.user.favorites.map(String)
                            : favs;
                        const serverStudied = Array.isArray(data.user.studied)
                            ? data.user.studied.map(String)
                            : st;
                        setFavorites(serverFavs);
                        setStudied(serverStudied);
                        latestRef.current = { favs: serverFavs, studied: serverStudied };
                        setStatusMsg(
                            `Сохранено • Уровень ${data.user.level ?? 1} (${data.user.rank ?? 'Новичок'})`
                        );
                    }
                } else if (currentVersion === versionRef.current) {
                    setStatusMsg('Ошибка сохранения на сервере');
                }
            } catch {
                if (currentVersion === versionRef.current) {
                    setStatusMsg('Нет связи с бэкендом');
                }
            }
        }, 250);
    };

    const handleToggleStudied = (key: string) => {
        setStudied((prev) => {
            const next = prev.includes(key)
                ? prev.filter((x) => x !== key)
                : [...prev, key];
            queueSave(favorites, next);
            return next;
        });
    };

    const handleToggleFavorite = (key: string) => {
        setFavorites((prev) => {
            const next = prev.includes(key)
                ? prev.filter((x) => x !== key)
                : [...prev, key];
            queueSave(next, studied);
            return next;
        });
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
                            const key = c?.id !== undefined && c?.id !== null && String(c.id) !== ''
                                ? String(c.id)
                                : `idx-${idx}`;
                            const isFav = favorites.includes(key);
                            const isDone = studied.includes(key);
                            return (
                                <div
                                    key={key}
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
                                            onClick={() => handleToggleStudied(key)}
                                            className={`flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${isDone
                                                ? 'bg-emerald-950/80 text-emerald-300 border-emerald-700'
                                                : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                                                }`}
                                        >
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            <span>{isDone ? 'Изучено' : 'Отметить'}</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => handleToggleFavorite(key)}
                                            className={`p-2 rounded-lg border transition cursor-pointer ${isFav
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