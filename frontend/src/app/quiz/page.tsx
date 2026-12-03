'use client';
import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import { Lock, CheckCircle2, Trophy, Sparkles } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

interface QuizPack {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
}

const QUIZ_PACKS: QuizPack[] = [
    {
        id: 'quiz-1',
        title: 'Викторина I: Созвездия и мифы',
        subtitle: 'Базовый маршрут по созвездиям, сезонам и легендам неба',
        badge: 'Этап 1',
    },
    {
        id: 'quiz-2',
        title: 'Викторина II: Звёзды и координаты',
        subtitle: 'Яркость, типы звёзд и ориентирование по звёздному небу',
        badge: 'Этап 2',
    },
    {
        id: 'quiz-3',
        title: 'Викторина III: Глубокий космос',
        subtitle: 'Продвинутая проверка знаний астрономии и навигации',
        badge: 'Этап 3',
    },
];

const getStorageKeyForEmail = (email?: string | null) => {
    const clean = (email || '').trim().toLowerCase();
    return clean ? `completed_quizzes_${clean}` : 'completed_quizzes_guest';
};

export default function QuizPage() {
    const [allQuestions, setAllQuestions] = useState<any[]>([]);
    const [activeQuizId, setActiveQuizId] = useState<string>('quiz-1');
    const [questions, setQuestions] = useState<any[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [user, setUser] = useState<any>(null);
    const [completedQuizzes, setCompletedQuizzes] = useState<Record<string, number>>({});
    const [statusNote, setStatusNote] = useState<string>('');

    const loadCompletedForUser = (u: any) => {
        const storageKey = getStorageKeyForEmail(u?.email);
        let fromStorage: Record<string, number> = {};
        try {
            const raw = localStorage.getItem(storageKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') fromStorage = parsed;
            }
        } catch { }

        const fromServer =
            u?.completed_quizzes && typeof u.completed_quizzes === 'object'
                ? u.completed_quizzes
                : {};

        // Для авторизованного пользователя приоритет у серверного списка его аккаунта
        const resolved = u?.email ? { ...fromStorage, ...fromServer } : fromStorage;
        setCompletedQuizzes(resolved);
        try {
            localStorage.setItem(storageKey, JSON.stringify(resolved));
        } catch { }
    };

    const pickQuestionsForPack = (list: any[], packId: string) => {
        if (!Array.isArray(list) || list.length === 0) return [];
        const tagged = list.filter(
            (q) => q?.quiz_id === packId || q?.quizId === packId || q?.pack === packId
        );
        if (tagged.length > 0) return tagged;

        const packIdx = QUIZ_PACKS.findIndex((p) => p.id === packId);
        const chunkSize = Math.max(1, Math.ceil(list.length / QUIZ_PACKS.length));
        const start = (packIdx >= 0 ? packIdx : 0) * chunkSize;
        const slice = list.slice(start, start + chunkSize);
        return slice.length > 0 ? slice : list;
    };

    useEffect(() => {
        // Удаляем старый общий ключ, чтобы он не загрязнял другие аккаунты
        try {
            localStorage.removeItem('completed_quizzes_v1');
        } catch { }

        let parsedUser: any = null;
        try {
            const stored = localStorage.getItem('user');
            if (stored) {
                parsedUser = JSON.parse(stored);
                setUser(parsedUser);
                loadCompletedForUser(parsedUser);
            } else {
                loadCompletedForUser(null);
            }
        } catch {
            loadCompletedForUser(null);
        }

        if (parsedUser?.email) {
            fetch(`${API_BASE}/api/users/me?email=${encodeURIComponent(parsedUser.email)}`)
                .then((res) => (res.ok ? res.json() : null))
                .then((freshUser) => {
                    if (freshUser) {
                        setUser(freshUser);
                        try {
                            localStorage.setItem('user', JSON.stringify(freshUser));
                        } catch { }
                        loadCompletedForUser(freshUser);
                    }
                })
                .catch(() => { });
        }

        fetch(`${API_BASE}/api/quiz`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                const list = Array.isArray(data) ? data : [];
                setAllQuestions(list);
                setQuestions(pickQuestionsForPack(list, 'quiz-1'));
            })
            .catch(() => { });

        fetchLeaderboard();
    }, []);

    const fetchLeaderboard = () => {
        fetch(`${API_BASE}/api/quiz/leaderboard`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setLeaderboard(data);
            })
            .catch(() => { });
    };

    const selectQuizPack = (packId: string) => {
        setActiveQuizId(packId);
        setQuestions(pickQuestionsForPack(allQuestions, packId));
        setCurrentIndex(0);
        setScore(0);
        setGameOver(false);
        setStatusNote('');
    };

    const isCurrentPackCompleted = Object.prototype.hasOwnProperty.call(
        completedQuizzes,
        activeQuizId
    );

    const handleAnswer = async (selected: string) => {
        if (isCurrentPackCompleted || gameOver) return;

        const currentQ = questions[currentIndex];
        let newScore = score;
        if (selected === currentQ?.answer) {
            newScore += 10;
            setScore(newScore);
        }

        if (currentIndex + 1 < questions.length) {
            setCurrentIndex(currentIndex + 1);
            return;
        }

        setGameOver(true);

        const updatedCompleted = {
            ...completedQuizzes,
            [activeQuizId]: newScore,
        };
        setCompletedQuizzes(updatedCompleted);
        try {
            localStorage.setItem(getStorageKeyForEmail(user?.email), JSON.stringify(updatedCompleted));
        } catch { }

        if (user?.email) {
            try {
                const res = await fetch(`${API_BASE}/api/quiz/score`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: user.email,
                        score: newScore,
                        quiz_id: activeQuizId,
                    }),
                });
                const data = await res.json().catch(() => null);
                if (res.ok && data?.user) {
                    setUser(data.user);
                    try {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    } catch { }
                    loadCompletedForUser(data.user);
                    setStatusNote('Результат зафиксирован. Повторное прохождение этой викторины закрыто.');
                } else if (data?.detail) {
                    setStatusNote(data.detail);
                }
                fetchLeaderboard();
            } catch {
                setStatusNote('Результат сохранён локально.');
            }
        } else {
            setStatusNote('Войдите в аккаунт, чтобы прогресс одноразовых викторин сохранялся на сервере.');
        }
    };

    const activePackObj = QUIZ_PACKS.find((p) => p.id === activeQuizId) || QUIZ_PACKS[0];

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />
            <div className="flex-1 p-6 max-w-5xl mx-auto w-full space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {QUIZ_PACKS.map((pack) => {
                        const done = Object.prototype.hasOwnProperty.call(completedQuizzes, pack.id);
                        const isSelected = activeQuizId === pack.id;
                        const savedScore = completedQuizzes[pack.id];

                        return (
                            <button
                                key={pack.id}
                                type="button"
                                onClick={() => selectQuizPack(pack.id)}
                                className={`text-left p-4 rounded-2xl border transition cursor-pointer flex flex-col justify-between gap-2 ${isSelected
                                    ? 'bg-slate-900 border-amber-400 shadow-lg'
                                    : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                                    }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="text-[11px] font-mono text-cyan-400">{pack.badge}</span>
                                    {done ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                                            <CheckCircle2 className="w-3 h-3" />
                                            Пройдено ({savedScore} очков)
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/60">
                                            <Sparkles className="w-3 h-3" />
                                            1 попытка
                                        </span>
                                    )}
                                </div>
                                <div>
                                    <h2 className="font-bold text-sm text-white">{pack.title}</h2>
                                    <p className="text-xs text-slate-400 mt-1">{pack.subtitle}</p>
                                </div>
                            </button>
                        );
                    })}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
                    <div className="md:col-span-2 bg-slate-900/80 border border-slate-800 p-8 rounded-2xl shadow-xl space-y-5">
                        <div>
                            <h1 className="text-2xl font-bold text-amber-400">{activePackObj.title}</h1>
                            <p className="text-xs text-slate-400 mt-1">{activePackObj.subtitle}</p>
                        </div>

                        {statusNote && (
                            <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                                {statusNote}
                            </div>
                        )}

                        {isCurrentPackCompleted && !gameOver ? (
                            <div className="bg-slate-950/90 border border-emerald-800/70 rounded-2xl p-6 text-center space-y-3">
                                <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                                    <Lock className="w-5 h-5" />
                                </div>
                                <h2 className="text-xl font-bold text-white">Викторина уже пройдена</h2>
                                <p className="text-sm text-slate-400">
                                    Каждую из трёх викторин можно пройти только один раз. Ваш результат:{' '}
                                    <span className="text-emerald-300 font-bold font-mono">
                                        {completedQuizzes[activeQuizId]} очков
                                    </span>
                                    .
                                </p>
                            </div>
                        ) : questions.length === 0 ? (
                            <p className="text-slate-500">Загрузка вопросов...</p>
                        ) : !gameOver ? (
                            <div>
                                <div className="flex justify-between items-center text-xs text-slate-400 mb-3 font-mono">
                                    <span>
                                        Вопрос {currentIndex + 1} из {questions.length}
                                    </span>
                                    <span className="text-amber-300">Текущие очки: {score}</span>
                                </div>
                                <h2 className="text-lg font-semibold text-white mb-6">
                                    {questions[currentIndex].question}
                                </h2>
                                <div className="space-y-3">
                                    {(questions[currentIndex].options || []).map((opt: string, idx: number) => (
                                        <button
                                            key={idx}
                                            type="button"
                                            onClick={() => handleAnswer(opt)}
                                            className="w-full text-left bg-slate-950 border border-slate-800 hover:border-amber-500/50 p-4 rounded-xl text-slate-200 transition cursor-pointer"
                                        >
                                            {opt}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        ) : (
                            <div className="text-center py-6 space-y-3">
                                <h2 className="text-3xl font-bold text-white">🎉 Викторина завершена!</h2>
                                <p className="text-slate-400">
                                    Ваш результат: <span className="text-amber-400 font-bold">{score} очков</span>
                                </p>
                                <p className="text-xs text-emerald-300">
                                    Эта викторина отмечена как пройденная — повторный запуск заблокирован.
                                </p>
                            </div>
                        )}
                    </div>

                    <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl">
                        <h3 className="text-lg font-bold text-cyan-400 mb-4 flex items-center gap-2">
                            <Trophy className="w-5 h-5 text-amber-400" />
                            <span>Топ игроков</span>
                        </h3>
                        <div className="space-y-3">
                            {leaderboard.map((item, idx) => (
                                <div
                                    key={idx}
                                    className="flex justify-between items-center bg-slate-950/80 border border-slate-800/80 p-3 rounded-xl text-sm"
                                >
                                    <span className="font-semibold text-white">
                                        {idx + 1}. {item.username}
                                    </span>
                                    <span className="text-amber-400 font-mono font-bold">{item.score} очков</span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}