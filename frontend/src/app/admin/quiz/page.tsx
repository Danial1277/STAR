'use client';
import { useState, useEffect, useMemo } from 'react';
import Navbar from '@/components/Navbar';
import { HelpCircle, Plus, Pencil, Trash2, Save, X, CheckCircle2 } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

const QUIZ_STAGES = [
    { id: 'quiz-1', label: 'Этап 1 — Созвездия и мифы' },
    { id: 'quiz-2', label: 'Этап 2 — Звёзды и координаты' },
    { id: 'quiz-3', label: 'Этап 3 — Глубокий космос и схемы' },
    { id: 'quiz-4', label: 'Этап 4 — Блиц: Правда или миф' },
];

const normalizeQuizId = (q: any): string => {
    const raw = String(q?.quiz_id || q?.quizId || q?.stage || q?.pack || 'quiz-1')
        .trim()
        .toLowerCase();
    if (raw === 'quiz-2' || raw === '2' || raw === 'этап 2') return 'quiz-2';
    if (raw === 'quiz-3' || raw === '3' || raw === 'этап 3') return 'quiz-3';
    if (raw === 'quiz-4' || raw === '4' || raw === 'этап 4') return 'quiz-4';
    return 'quiz-1';
};

export default function DashboardQuizAdminPage() {
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [questions, setQuestions] = useState<any[]>([]);
    const [stageFilter, setStageFilter] = useState<string>('all');
    const [statusMsg, setStatusMsg] = useState('');

    const [newQuizId, setNewQuizId] = useState('quiz-1');
    const [newQuestion, setNewQuestion] = useState('');
    const [newOptions, setNewOptions] = useState<string[]>(['', '', '', '']);
    const [newAnswer, setNewAnswer] = useState('');
    const [newExplanation, setNewExplanation] = useState('');

    const [editingId, setEditingId] = useState<number | null>(null);
    const [editQuizId, setEditQuizId] = useState('quiz-1');
    const [editQuestion, setEditQuestion] = useState('');
    const [editOptions, setEditOptions] = useState<string[]>(['', '', '', '']);
    const [editAnswer, setEditAnswer] = useState('');
    const [editExplanation, setEditExplanation] = useState('');

    const fetchQuestions = async () => {
        try {
            const res = await fetch(`${API_BASE}/api/quiz`);
            if (res.ok) {
                const data = await res.json();
                if (Array.isArray(data)) setQuestions(data);
            }
        } catch { }
    };

    useEffect(() => {
        try {
            const stored = localStorage.getItem('user');
            if (stored) setCurrentUser(JSON.parse(stored));
        } catch { }
        fetchQuestions();
    }, []);

    const handleStageSelectNew = (stageId: string) => {
        setNewQuizId(stageId);
        if (stageId === 'quiz-4') {
            setNewOptions(['Правда', 'Миф', '', '']);
            setNewAnswer('Правда');
        }
    };

    const handleAddQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        const cleanOptions = newOptions.filter((o) => o.length > 0);
        if (!newQuestion || cleanOptions.length < 2) {
            setStatusMsg('Введите текст вопроса и минимум 2 варианта ответа');
            return;
        }
        const resolvedAnswer = cleanOptions.includes(newAnswer)
            ? newAnswer
            : cleanOptions[0];

        try {
            const res = await fetch(`${API_BASE}/api/quiz`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': currentUser?.role || 'admin',
                },
                body: JSON.stringify({
                    quiz_id: newQuizId,
                    question: newQuestion,
                    options: cleanOptions,
                    answer: resolvedAnswer,
                    explanation: newExplanation,
                }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setStatusMsg(data?.message || 'Вопрос добавлен');
                setNewQuestion('');
                setNewOptions(newQuizId === 'quiz-4' ? ['Правда', 'Миф', '', ''] : ['', '', '', '']);
                setNewAnswer(newQuizId === 'quiz-4' ? 'Правда' : '');
                setNewExplanation('');
                await fetchQuestions();
            } else {
                setStatusMsg(data?.detail || 'Ошибка при добавлении вопроса');
            }
        } catch {
            setStatusMsg('Нет связи с сервером');
        }
    };

    const startEdit = (q: any) => {
        const opts = Array.isArray(q.options) ? [...q.options] : [];
        while (opts.length < 4) opts.push('');
        setEditingId(Number(q.id));
        setEditQuizId(normalizeQuizId(q));
        setEditQuestion(q.question || '');
        setEditOptions(opts);
        setEditAnswer(q.answer || '');
        setEditExplanation(q.explanation || '');
    };

    const cancelEdit = () => {
        setEditingId(null);
    };

    const handleSaveEdit = async (qId: number) => {
        const cleanOptions = editOptions.filter((o) => o.length > 0);
        if (!editQuestion || cleanOptions.length < 2) {
            setStatusMsg('Вопрос и минимум 2 варианта ответа обязательны');
            return;
        }
        const resolvedAnswer = cleanOptions.includes(editAnswer)
            ? editAnswer
            : cleanOptions[0];

        try {
            const res = await fetch(`${API_BASE}/api/quiz/${qId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': currentUser?.role || 'admin',
                },
                body: JSON.stringify({
                    quiz_id: editQuizId || 'quiz-1',
                    question: editQuestion,
                    options: cleanOptions,
                    answer: resolvedAnswer,
                    explanation: editExplanation,
                }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setStatusMsg(data?.message || 'Вопрос обновлён');
                cancelEdit();
                await fetchQuestions();
            } else {
                setStatusMsg(data?.detail || 'Ошибка обновления');
            }
        } catch {
            setStatusMsg('Нет связи с сервером');
        }
    };

    const handleDelete = async (qId: number) => {
        try {
            const res = await fetch(`${API_BASE}/api/quiz/${qId}`, {
                method: 'DELETE',
                headers: { 'x-user-role': currentUser?.role || 'admin' },
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setStatusMsg(data?.message || 'Вопрос удалён');
                await fetchQuestions();
            } else {
                setStatusMsg(data?.detail || 'Ошибка удаления');
            }
        } catch {
            setStatusMsg('Нет связи с сервером');
        }
    };

    const filteredQuestions = useMemo(() => {
        if (stageFilter === 'all') return questions;
        return questions.filter((q) => normalizeQuizId(q) === stageFilter);
    }, [questions, stageFilter]);

    const getStageBadge = (q: any) => {
        const norm = normalizeQuizId(q);
        const found = QUIZ_STAGES.find((s) => s.id === norm);
        return found ? found.label : norm;
    };

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />

            <div className="flex-1 p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
                {statusMsg && (
                    <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                        {statusMsg}
                    </div>
                )}

                <form
                    onSubmit={handleAddQuestion}
                    className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4"
                >
                    <div className="flex items-center gap-2">
                        <Plus className="w-5 h-5 text-amber-400" />
                        <h1 className="text-lg font-bold text-white">Добавить вопрос в викторину</h1>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Этап викторины</label>
                            <select
                                value={newQuizId}
                                onChange={(e) => handleStageSelectNew(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                            >
                                {QUIZ_STAGES.map((st) => (
                                    <option key={st.id} value={st.id}>
                                        {st.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="md:col-span-2">
                            <label className="text-[11px] text-slate-400 block mb-1">Текст вопроса</label>
                            <input
                                type="text"
                                placeholder="Введите текст вопроса точно как должен сохраниться"
                                value={newQuestion}
                                onChange={(e) => setNewQuestion(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                            />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {newOptions.map((opt, idx) => (
                            <div key={idx}>
                                <label className="text-[11px] text-slate-400 block mb-1">
                                    Вариант {idx + 1}
                                </label>
                                <input
                                    type="text"
                                    placeholder={`Вариант ответа ${idx + 1}`}
                                    value={opt}
                                    onChange={(e) => {
                                        const next = [...newOptions];
                                        next[idx] = e.target.value;
                                        setNewOptions(next);
                                    }}
                                    className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                />
                            </div>
                        ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">Правильный ответ</label>
                            <select
                                value={newAnswer}
                                onChange={(e) => setNewAnswer(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-emerald-500 rounded-xl px-3 py-2.5 text-xs text-white outline-none"
                            >
                                <option value="">Выберите правильный вариант...</option>
                                {newOptions
                                    .filter((o) => o.length > 0)
                                    .map((opt, idx) => (
                                        <option key={idx} value={opt}>
                                            {opt}
                                        </option>
                                    ))}
                            </select>
                        </div>

                        <div>
                            <label className="text-[11px] text-slate-400 block mb-1">
                                Пояснение после ответа (необязательно)
                            </label>
                            <input
                                type="text"
                                placeholder="Краткий факт, который покажется после ответа"
                                value={newExplanation}
                                onChange={(e) => setNewExplanation(e.target.value)}
                                className="w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex justify-end">
                        <button
                            type="submit"
                            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer"
                        >
                            <Plus className="w-4 h-4" />
                            <span>Добавить вопрос</span>
                        </button>
                    </div>
                </form>

                <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2">
                            <HelpCircle className="w-5 h-5 text-cyan-400" />
                            <h2 className="text-lg font-bold text-white">
                                Вопросы викторин ({filteredQuestions.length})
                            </h2>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            <button
                                type="button"
                                onClick={() => setStageFilter('all')}
                                className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${stageFilter === 'all'
                                    ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                                    : 'bg-slate-950 text-slate-300 border-slate-800'
                                    }`}
                            >
                                Все ({questions.length})
                            </button>
                            {QUIZ_STAGES.map((st) => {
                                const count = questions.filter(
                                    (q) => normalizeQuizId(q) === st.id
                                ).length;
                                return (
                                    <button
                                        key={st.id}
                                        type="button"
                                        onClick={() => setStageFilter(st.id)}
                                        className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${stageFilter === st.id
                                            ? 'bg-amber-500 text-slate-950 border-amber-400'
                                            : 'bg-slate-950 text-slate-300 border-slate-800'
                                            }`}
                                    >
                                        {st.id.toUpperCase()} ({count})
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="space-y-3">
                        {filteredQuestions.map((q) => {
                            const isEditing = editingId === Number(q.id);
                            return (
                                <div
                                    key={q.id}
                                    className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3"
                                >
                                    {isEditing ? (
                                        <div className="space-y-3">
                                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                                                <select
                                                    value={editQuizId}
                                                    onChange={(e) => setEditQuizId(e.target.value)}
                                                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                >
                                                    {QUIZ_STAGES.map((st) => (
                                                        <option key={st.id} value={st.id}>
                                                            {st.label}
                                                        </option>
                                                    ))}
                                                </select>
                                                <input
                                                    type="text"
                                                    value={editQuestion}
                                                    onChange={(e) => setEditQuestion(e.target.value)}
                                                    className="md:col-span-2 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                />
                                            </div>

                                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                                                {editOptions.map((opt, idx) => (
                                                    <input
                                                        key={idx}
                                                        type="text"
                                                        value={opt}
                                                        onChange={(e) => {
                                                            const next = [...editOptions];
                                                            next[idx] = e.target.value;
                                                            setEditOptions(next);
                                                        }}
                                                        className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                    />
                                                ))}
                                            </div>

                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                                <select
                                                    value={editAnswer}
                                                    onChange={(e) => setEditAnswer(e.target.value)}
                                                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                >
                                                    {editOptions
                                                        .filter((o) => o.length > 0)
                                                        .map((opt, idx) => (
                                                            <option key={idx} value={opt}>
                                                                {opt}
                                                            </option>
                                                        ))}
                                                </select>
                                                <input
                                                    type="text"
                                                    placeholder="Пояснение после ответа"
                                                    value={editExplanation}
                                                    onChange={(e) => setEditExplanation(e.target.value)}
                                                    className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                />
                                            </div>

                                            <div className="flex justify-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={cancelEdit}
                                                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700 cursor-pointer"
                                                >
                                                    <X className="w-3.5 h-3.5" />
                                                    <span>Отмена</span>
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleSaveEdit(Number(q.id))}
                                                    className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 text-slate-950 cursor-pointer"
                                                >
                                                    <Save className="w-3.5 h-3.5" />
                                                    <span>Сохранить</span>
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex flex-wrap items-start justify-between gap-3">
                                            <div className="space-y-1.5">
                                                <span className="inline-block text-[11px] font-mono px-2 py-0.5 rounded bg-amber-950/70 text-amber-300 border border-amber-800/60">
                                                    {getStageBadge(q)}
                                                </span>
                                                <h3 className="text-sm font-bold text-white">{q.question}</h3>
                                                <div className="flex flex-wrap gap-1.5 pt-1">
                                                    {(q.options || []).map((opt: string, idx: number) => (
                                                        <span
                                                            key={idx}
                                                            className={`text-xs px-2.5 py-1 rounded-lg border inline-flex items-center gap-1 ${opt === q.answer
                                                                ? 'bg-emerald-950/60 text-emerald-300 border-emerald-700/70 font-semibold'
                                                                : 'bg-slate-900 text-slate-300 border-slate-800'
                                                                }`}
                                                        >
                                                            {opt === q.answer && (
                                                                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                                            )}
                                                            {opt}
                                                        </span>
                                                    ))}
                                                </div>
                                                {q.explanation && (
                                                    <p className="text-xs text-slate-400 pt-1">
                                                        Пояснение: {q.explanation}
                                                    </p>
                                                )}
                                            </div>

                                            <div className="flex items-center gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => startEdit(q)}
                                                    className="p-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 cursor-pointer"
                                                    title="Редактировать"
                                                >
                                                    <Pencil className="w-4 h-4" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleDelete(Number(q.id))}
                                                    className="p-2 rounded-xl bg-slate-900 hover:bg-rose-950 text-rose-400 border border-slate-700 cursor-pointer"
                                                    title="Удалить"
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </main>
    );
}