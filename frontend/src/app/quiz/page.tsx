'use client';
import { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import {
    Lock,
    CheckCircle2,
    XCircle,
    Trophy,
    Sparkles,
    Flame,
    RotateCcw,
    ArrowRight,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

interface QuizPack {
    id: string;
    title: string;
    subtitle: string;
    badge: string;
}

interface AnsweredRecord {
    question: string;
    selected: string;
    correctAnswer: string;
    isCorrect: boolean;
    explanation?: string;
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
        title: 'Викторина III: Глубокий космос и схемы',
        subtitle: 'Узнавание по схеме созвездий и вопросы о космосе',
        badge: 'Этап 3',
    },
    {
        id: 'quiz-4',
        title: 'Блиц IV: Правда или миф',
        subtitle: 'Быстрый раунд на две кнопки с разбором популярных мифов',
        badge: 'Этап 4',
    },
];

const getCompletedStorageKey = (email?: string | null) => {
    const clean = (email || '').trim().toLowerCase();
    return clean ? `completed_quizzes_${clean}` : 'completed_quizzes_guest';
};

const getHistoryStorageKey = (email?: string | null) => {
    const clean = (email || '').trim().toLowerCase();
    return clean ? `quiz_history_${clean}` : 'quiz_history_guest';
};

function ConstellationSchemeBox({ constellation }: { constellation: any }) {
    const stars = Array.isArray(constellation?.stars) ? constellation.stars : [];
    const lines = Array.isArray(constellation?.lines) ? constellation.lines : [];

    if (stars.length === 0) return null;

    const coords = stars.map((s: any, idx: number) => ({
        x: Number(s?.x ?? idx * 25 + 20),
        y: Number(s?.y ?? idx * 20 + 20),
    }));

    const xs = coords.map((p: { x: number; y: number }) => p.x);
    const ys = coords.map((p: { x: number; y: number }) => p.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const spanX = Math.max(maxX - minX, 1);
    const spanY = Math.max(maxY - minY, 1);

    const normalizePoint = (pt: { x: number; y: number }) => ({
        px: 26 + ((pt.x - minX) / spanX) * 168,
        py: 22 + ((pt.y - minY) / spanY) * 96,
    });

    const points = coords.map(normalizePoint);

    return (
        <div className="bg-slate-950 border border-cyan-900/60 rounded-xl p-3 flex flex-col items-center">
            <span className="text-[11px] font-mono text-cyan-400 mb-1.5">
                Схема звёздного рисунка
            </span>
            <svg viewBox="0 0 220 140" className="w-full max-w-[260px] h-36">
                {lines.map((line: any, i: number) => {
                    const aIdx = Array.isArray(line) ? Number(line[0]) : Number(line?.from ?? line?.a);
                    const bIdx = Array.isArray(line) ? Number(line[1]) : Number(line?.to ?? line?.b);
                    const p1 = points[aIdx];
                    const p2 = points[bIdx];
                    if (!p1 || !p2) return null;
                    return (
                        <line
                            key={i}
                            x1={p1.px}
                            y1={p1.py}
                            x2={p2.px}
                            y2={p2.py}
                            stroke="#22d3ee"
                            strokeWidth="1.5"
                            strokeOpacity="0.65"
                        />
                    );
                })}
                {points.map((pt: { px: number; py: number }, idx: number) => (
                    <circle
                        key={idx}
                        cx={pt.px}
                        cy={pt.py}
                        r="3.6"
                        fill="#fbbf24"
                    />
                ))}
            </svg>
        </div>
    );
}

export default function QuizPage() {
    const [allQuestions, setAllQuestions] = useState<any[]>([]);
    const [constellations, setConstellations] = useState<any[]>([]);
    const [activeQuizId, setActiveQuizId] = useState<string>('quiz-1');
    const [questions, setQuestions] = useState<any[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [score, setScore] = useState(0);
    const [streak, setStreak] = useState(0);
    const [gameOver, setGameOver] = useState(false);
    const [practiceMode, setPracticeMode] = useState(false);

    const [selectedOption, setSelectedOption] = useState<string | null>(null);
    const [isAnswered, setIsAnswered] = useState(false);
    const [answeredList, setAnsweredList] = useState<AnsweredRecord[]>([]);

    const [leaderboard, setLeaderboard] = useState<any[]>([]);
    const [user, setUser] = useState<any>(null);
    const [completedQuizzes, setCompletedQuizzes] = useState<Record<string, number>>({});
    const [quizHistory, setQuizHistory] = useState<Record<string, AnsweredRecord[]>>({});
    const [statusNote, setStatusNote] = useState<string>('');

    const loadUserQuizState = (u: any) => {
        const compKey = getCompletedStorageKey(u?.email);
        const histKey = getHistoryStorageKey(u?.email);

        let fromStorage: Record<string, number> = {};
        try {
            const raw = localStorage.getItem(compKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed && typeof parsed === 'object') fromStorage = parsed;
            }
        } catch { }

        const fromServer =
            u?.completed_quizzes && typeof u.completed_quizzes === 'object'
                ? u.completed_quizzes
                : {};

        const resolvedCompleted = u?.email ? { ...fromStorage, ...fromServer } : fromStorage;
        setCompletedQuizzes(resolvedCompleted);
        try {
            localStorage.setItem(compKey, JSON.stringify(resolvedCompleted));
        } catch { }

        try {
            const rawHist = localStorage.getItem(histKey);
            if (rawHist) {
                const parsedHist = JSON.parse(rawHist);
                if (parsedHist && typeof parsedHist === 'object') {
                    setQuizHistory(parsedHist);
                }
            } else {
                setQuizHistory({});
            }
        } catch {
            setQuizHistory({});
        }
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
        try {
            localStorage.removeItem('completed_quizzes_v1');
        } catch { }

        let parsedUser: any = null;
        try {
            const stored = localStorage.getItem('user');
            if (stored) {
                parsedUser = JSON.parse(stored);
                setUser(parsedUser);
                loadUserQuizState(parsedUser);
            } else {
                loadUserQuizState(null);
            }
        } catch {
            loadUserQuizState(null);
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
                        loadUserQuizState(freshUser);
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

        fetch(`${API_BASE}/api/constellations`)
            .then((res) => (res.ok ? res.json() : []))
            .then((data) => {
                if (Array.isArray(data)) setConstellations(data);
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

    const resetRoundState = (packId: string, isPractice = false) => {
        setActiveQuizId(packId);
        setQuestions(pickQuestionsForPack(allQuestions, packId));
        setCurrentIndex(0);
        setScore(0);
        setStreak(0);
        setGameOver(false);
        setPracticeMode(isPractice);
        setSelectedOption(null);
        setIsAnswered(false);
        setAnsweredList([]);
        setStatusNote(
            isPractice
                ? 'Тренировочный режим: ответы проверяются, но очки не начисляются.'
                : ''
        );
    };

    const isCurrentPackCompleted = Object.prototype.hasOwnProperty.call(
        completedQuizzes,
        activeQuizId
    );
    const isLockedForScoring = isCurrentPackCompleted && !practiceMode;

    const handleSelectOption = (option: string) => {
        if (isLockedForScoring || isAnswered || gameOver) return;

        const currentQ = questions[currentIndex];
        const correct = option === currentQ?.answer;
        const nextStreak = correct ? streak + 1 : 0;
        const bonus = correct && nextStreak >= 3 ? 5 : 0;
        const pointsEarned = correct ? 10 + bonus : 0;

        setSelectedOption(option);
        setIsAnswered(true);
        setStreak(nextStreak);
        if (pointsEarned > 0) {
            setScore((prev) => prev + pointsEarned);
        }

        const record: AnsweredRecord = {
            question: currentQ?.question || `Вопрос ${currentIndex + 1}`,
            selected: option,
            correctAnswer: currentQ?.answer || '',
            isCorrect: correct,
            explanation: currentQ?.explanation || currentQ?.hint || '',
        };
        setAnsweredList((prev) => [...prev, record]);
    };

    const finishQuizRound = async (finalRecords: AnsweredRecord[], finalScore: number) => {
        setGameOver(true);

        if (practiceMode) {
            setStatusNote('Тренировка завершена. Очки за повторное прохождение не добавлены.');
            return;
        }

        const histKey = getHistoryStorageKey(user?.email);
        const updatedHistory = {
            ...quizHistory,
            [activeQuizId]: finalRecords,
        };
        setQuizHistory(updatedHistory);
        try {
            localStorage.setItem(histKey, JSON.stringify(updatedHistory));
        } catch { }

        const compKey = getCompletedStorageKey(user?.email);
        const updatedCompleted = {
            ...completedQuizzes,
            [activeQuizId]: finalScore,
        };
        setCompletedQuizzes(updatedCompleted);
        try {
            localStorage.setItem(compKey, JSON.stringify(updatedCompleted));
        } catch { }

        if (user?.email) {
            try {
                const res = await fetch(`${API_BASE}/api/quiz/score`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        email: user.email,
                        score: finalScore,
                        quiz_id: activeQuizId,
                    }),
                });
                const data = await res.json().catch(() => null);
                if (res.ok && data?.user) {
                    setUser(data.user);
                    try {
                        localStorage.setItem('user', JSON.stringify(data.user));
                    } catch { }
                    loadUserQuizState(data.user);
                    setStatusNote(
                        'Результат зафиксирован. Повторное зачётное прохождение этой викторины закрыто.'
                    );
                } else if (data?.detail) {
                    setStatusNote(data.detail);
                }
                fetchLeaderboard();
            } catch {
                setStatusNote('Результат сохранён локально.');
            }
        } else {
            setStatusNote(
                'Войдите в аккаунт, чтобы прогресс одноразовых викторин сохранялся на сервере.'
            );
        }
    };

    const handleNextQuestion = async () => {
        if (!isAnswered) return;

        if (currentIndex + 1 < questions.length) {
            setCurrentIndex((prev) => prev + 1);
            setSelectedOption(null);
            setIsAnswered(false);
        } else {
            await finishQuizRound(answeredList, score);
        }
    };

    const activePackObj = QUIZ_PACKS.find((p) => p.id === activeQuizId) || QUIZ_PACKS[0];
    const currentQ = questions[currentIndex];
    const isBlitzPack = activeQuizId === 'quiz-4';

    const matchedConstellation = useMemo(() => {
        if (!currentQ) return null;
        if (currentQ.constellation_id != null) {
            const byId = constellations.find(
                (c) => Number(c?.id) === Number(currentQ.constellation_id)
            );
            if (byId) return byId;
        }
        const targetName = String(currentQ.constellation_name || '').trim().toLowerCase();
        if (targetName) {
            const byName = constellations.find(
                (c) => String(c?.name || '').trim().toLowerCase() === targetName
            );
            if (byName) return byName;
        }
        return null;
    }, [currentQ, constellations]);

    const progressPercent =
        questions.length > 0
            ? Math.round(((currentIndex + (isAnswered ? 1 : 0)) / questions.length) * 100)
            : 0;
    const savedHistoryForPack = quizHistory[activeQuizId] || [];

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />
            <div className="flex-1 p-6 max-w-6xl mx-auto w-full space-y-6">
                {/* Выбор одной из 4 игр */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {QUIZ_PACKS.map((pack) => {
                        const done = Object.prototype.hasOwnProperty.call(completedQuizzes, pack.id);
                        const isSelected = activeQuizId === pack.id;
                        const savedScore = completedQuizzes[pack.id];

                        return (
                            <button
                                key={pack.id}
                                type="button"
                                onClick={() => resetRoundState(pack.id, false)}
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
                                            Пройдено ({savedScore})
                                        </span>
                                    ) : (
                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-950/70 text-amber-300 border border-amber-700/60">
                                            <Sparkles className="w-3 h-3" />1 попытка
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
                    {/* Карточка активной игры */}
                    <div className="md:col-span-2 bg-slate-900/80 border border-slate-800 p-8 rounded-2xl shadow-xl space-y-5">
                        <div className="flex flex-wrap items-start justify-between gap-3">
                            <div>
                                <h1 className="text-2xl font-bold text-amber-400">{activePackObj.title}</h1>
                                <p className="text-xs text-slate-400 mt-1">{activePackObj.subtitle}</p>
                            </div>
                            {practiceMode && !gameOver && (
                                <span className="text-[11px] font-mono px-2.5 py-1 rounded-lg bg-cyan-950 text-cyan-300 border border-cyan-800">
                                    Тренировка
                                </span>
                            )}
                        </div>

                        {statusNote && (
                            <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                                {statusNote}
                            </div>
                        )}

                        {isLockedForScoring && !gameOver ? (
                            <div className="space-y-5">
                                <div className="bg-slate-950/90 border border-emerald-800/70 rounded-2xl p-6 text-center space-y-3">
                                    <div className="inline-flex items-center justify-center w-11 h-11 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-700">
                                        <Lock className="w-5 h-5" />
                                    </div>
                                    <h2 className="text-xl font-bold text-white">Этап уже пройден</h2>
                                    <p className="text-sm text-slate-400">
                                        Зачётное прохождение доступно один раз. Ваш результат:{' '}
                                        <span className="text-emerald-300 font-bold font-mono">
                                            {completedQuizzes[activeQuizId]} очков
                                        </span>
                                        .
                                    </p>
                                    {questions.length > 0 && (
                                        <button
                                            type="button"
                                            onClick={() => resetRoundState(activeQuizId, true)}
                                            className="inline-flex items-center gap-1.5 mt-2 px-4 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-cyan-700/60 transition cursor-pointer"
                                        >
                                            <RotateCcw className="w-3.5 h-3.5" />
                                            <span>Потренироваться без очков</span>
                                        </button>
                                    )}
                                </div>

                                {savedHistoryForPack.length > 0 && (
                                    <div className="space-y-2.5">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                            Разбор вашего прохождения
                                        </h3>
                                        {savedHistoryForPack.map((item, idx) => (
                                            <div
                                                key={idx}
                                                className={`rounded-xl p-3.5 border text-xs space-y-1 ${item.isCorrect
                                                    ? 'bg-emerald-950/25 border-emerald-800/60'
                                                    : 'bg-rose-950/25 border-rose-800/60'
                                                    }`}
                                            >
                                                <div className="flex items-start justify-between gap-2">
                                                    <p className="font-semibold text-white">
                                                        {idx + 1}. {item.question}
                                                    </p>
                                                    {item.isCorrect ? (
                                                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                    ) : (
                                                        <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                                    )}
                                                </div>
                                                <p className="text-slate-300">
                                                    Ваш ответ: <span className="font-medium">{item.selected}</span>
                                                </p>
                                                {!item.isCorrect && (
                                                    <p className="text-emerald-300">
                                                        Правильный ответ:{' '}
                                                        <span className="font-semibold">{item.correctAnswer}</span>
                                                    </p>
                                                )}
                                                {item.explanation && (
                                                    <p className="text-slate-400 pt-0.5">{item.explanation}</p>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        ) : questions.length === 0 ? (
                            <p className="text-slate-500">Вопросы для этого этапа пока не добавлены.</p>
                        ) : !gameOver && currentQ ? (
                            <div className="space-y-4">
                                <div className="flex flex-wrap justify-between items-center gap-2 text-xs text-slate-400 font-mono">
                                    <span>
                                        Вопрос {currentIndex + 1} из {questions.length}
                                    </span>
                                    <div className="flex items-center gap-3">
                                        {streak >= 2 && (
                                            <span className="inline-flex items-center gap-1 text-orange-300">
                                                <Flame className="w-3.5 h-3.5 text-orange-400" />
                                                Серия: {streak}
                                            </span>
                                        )}
                                        <span className="text-amber-300">
                                            {practiceMode ? `Тренировка: ${score}` : `Очки: ${score}`}
                                        </span>
                                    </div>
                                </div>

                                <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800/80">
                                    <div
                                        className="h-full bg-amber-400 transition-all duration-300"
                                        style={{ width: `${progressPercent}%` }}
                                    />
                                </div>

                                <h2 className="text-lg font-semibold text-white pt-1">{currentQ.question}</h2>

                                {matchedConstellation && (
                                    <ConstellationSchemeBox constellation={matchedConstellation} />
                                )}

                                <div
                                    className={
                                        isBlitzPack
                                            ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                                            : 'space-y-2.5'
                                    }
                                >
                                    {(currentQ.options || []).map((opt: string, idx: number) => {
                                        const isPicked = selectedOption === opt;
                                        const isRightAnswer = opt === currentQ.answer;

                                        let btnStyle =
                                            'bg-slate-950 border-slate-800 hover:border-amber-500/50 text-slate-200';
                                        if (isAnswered) {
                                            if (isRightAnswer) {
                                                btnStyle =
                                                    'bg-emerald-950/50 border-emerald-500 text-emerald-200';
                                            } else if (isPicked && !isRightAnswer) {
                                                btnStyle = 'bg-rose-950/50 border-rose-500 text-rose-200';
                                            } else {
                                                btnStyle =
                                                    'bg-slate-950/60 border-slate-800/60 text-slate-500';
                                            }
                                        }

                                        return (
                                            <button
                                                key={idx}
                                                type="button"
                                                disabled={isAnswered}
                                                onClick={() => handleSelectOption(opt)}
                                                className={`w-full text-left border p-4 rounded-xl transition flex items-center justify-between gap-3 ${btnStyle} ${isAnswered ? 'cursor-default' : 'cursor-pointer'
                                                    }`}
                                            >
                                                <span className={isBlitzPack ? 'font-bold text-center w-full' : ''}>
                                                    {opt}
                                                </span>
                                                {!isBlitzPack && isAnswered && isRightAnswer && (
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                )}
                                                {!isBlitzPack && isAnswered && isPicked && !isRightAnswer && (
                                                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                                )}
                                            </button>
                                        );
                                    })}
                                </div>

                                {isAnswered && (
                                    <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/90 border border-slate-800 rounded-xl p-4">
                                        <div className="text-xs space-y-1">
                                            {selectedOption === currentQ.answer ? (
                                                <p className="font-bold text-emerald-300">
                                                    Верно! {streak >= 3 ? '(+10 очков и +5 бонус за серию)' : '(+10 очков)'}
                                                </p>
                                            ) : (
                                                <p className="font-bold text-rose-300">
                                                    Неверно. Правильный ответ:{' '}
                                                    <span className="text-emerald-300">{currentQ.answer}</span>
                                                </p>
                                            )}
                                            {(currentQ.explanation || currentQ.hint) && (
                                                <p className="text-slate-400">
                                                    {currentQ.explanation || currentQ.hint}
                                                </p>
                                            )}
                                        </div>

                                        <button
                                            type="button"
                                            onClick={handleNextQuestion}
                                            className="inline-flex items-center justify-center gap-1.5 bg-amber-600 hover:bg-amber-500 text-white font-bold px-5 py-2.5 rounded-xl text-xs transition shrink-0 cursor-pointer"
                                        >
                                            <span>
                                                {currentIndex + 1 < questions.length
                                                    ? 'Дальше'
                                                    : 'Завершить этап'}
                                            </span>
                                            <ArrowRight className="w-4 h-4" />
                                        </button>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="space-y-6">
                                <div className="text-center py-4 space-y-2">
                                    <h2 className="text-3xl font-bold text-white">🎉 Этап завершён!</h2>
                                    <p className="text-slate-400">
                                        Ваш результат:{' '}
                                        <span className="text-amber-400 font-bold">{score} очков</span> • Верно:{' '}
                                        <span className="text-emerald-300 font-bold">
                                            {answeredList.filter((r) => r.isCorrect).length} из{' '}
                                            {answeredList.length}
                                        </span>
                                    </p>
                                </div>

                                <div className="space-y-2.5">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                        Итоговый разбор
                                    </h3>
                                    {answeredList.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className={`rounded-xl p-3.5 border text-xs space-y-1 ${item.isCorrect
                                                ? 'bg-emerald-950/25 border-emerald-800/60'
                                                : 'bg-rose-950/25 border-rose-800/60'
                                                }`}
                                        >
                                            <div className="flex items-start justify-between gap-2">
                                                <p className="font-semibold text-white">
                                                    {idx + 1}. {item.question}
                                                </p>
                                                {item.isCorrect ? (
                                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                                ) : (
                                                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                                                )}
                                            </div>
                                            <p className="text-slate-300">
                                                Ваш ответ: <span className="font-medium">{item.selected}</span>
                                            </p>
                                            {!item.isCorrect && (
                                                <p className="text-emerald-300">
                                                    Правильный ответ:{' '}
                                                    <span className="font-semibold">{item.correctAnswer}</span>
                                                </p>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* Таблица лидеров */}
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
                                    <span className="text-amber-400 font-mono font-bold">
                                        {item.score} очков
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </main>
    );
}