'use client';
import React, { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import { NotebookPen, Send, Pencil, Trash2, Save, X } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

interface NoteItem {
    id: string | number;
    title: string;
    content: string;
    email?: string;
    created_at?: string;
}

const getLocalNotesKey = (email: string) =>
    `astro_user_notes_v1_${String(email || '').trim().toLowerCase()}`;

const readLocalNotes = (email: string): NoteItem[] => {
    if (typeof window === 'undefined' || !email) return [];
    try {
        const raw = localStorage.getItem(getLocalNotesKey(email));
        if (!raw) return [];
        const parsed = JSON.parse(raw);
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const writeLocalNotes = (email: string, list: NoteItem[]) => {
    if (typeof window === 'undefined' || !email) return;
    localStorage.setItem(getLocalNotesKey(email), JSON.stringify(list));
};

export default function UserNotesPage() {
    const [user, setUser] = useState<any>(null);
    const [notes, setNotes] = useState<NoteItem[]>([]);
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [status, setStatus] = useState('');
    const [errorMsg, setErrorMsg] = useState('');

    const [editingId, setEditingId] = useState<string | number | null>(null);
    const [editTitle, setEditTitle] = useState('');
    const [editContent, setEditContent] = useState('');
    const [busyId, setBusyId] = useState<string | number | null>(null);

    useEffect(() => {
        const stored = localStorage.getItem('user');
        if (stored) {
            try {
                const parsed = JSON.parse(stored);
                setUser(parsed);
                if (parsed?.email && parsed.email !== 'Не авторизован') {
                    loadNotes(parsed.email);
                }
            } catch {
                setUser(null);
            }
        }
    }, []);

    const loadNotes = async (email: string) => {
        const localBackup = readLocalNotes(email);
        try {
            const res = await fetch(
                `${API_BASE}/api/notes?email=${encodeURIComponent(email)}`
            );
            if (res.ok) {
                const data = await res.json();
                const apiList = Array.isArray(data) ? data : [];
                if (apiList.length > 0 || localBackup.length === 0) {
                    setNotes(apiList);
                    writeLocalNotes(email, apiList);
                    return;
                }
            }
        } catch {
            // Используем локальный кэш при недоступности API
        }
        setNotes(localBackup);
    };

    const canEditNotes = Boolean(user && user.email && user.role !== 'guest');

    const handleAddNote = async (e: React.FormEvent) => {
        e.preventDefault();
        setStatus('');
        setErrorMsg('');

        if (!title.trim() || !content.trim()) {
            setErrorMsg('Заполните заголовок и текст заметки.');
            return;
        }
        if (!canEditNotes) {
            setErrorMsg('Войдите в аккаунт, чтобы сохранять заметки в дневнике.');
            return;
        }

        const payload = {
            email: user.email,
            title: title.trim(),
            content: content.trim(),
        };

        let createdNote: NoteItem = {
            id: `local-${Date.now()}`,
            title: payload.title,
            content: payload.content,
            email: user.email,
        };

        try {
            const res = await fetch(`${API_BASE}/api/notes`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            if (res.ok) {
                const data = await res.json().catch(() => null);
                if (data && (data.id !== undefined || data.title)) {
                    createdNote = {
                        ...createdNote,
                        ...data,
                        id: data.id ?? createdNote.id,
                    };
                }
            }
        } catch {
            // Сохраняем локально, если запрос к бэкенду не прошёл
        }

        const nextList = [createdNote, ...notes];
        setNotes(nextList);
        writeLocalNotes(user.email, nextList);
        setTitle('');
        setContent('');
        setStatus('Заметка добавлена в дневник наблюдений');
    };

    const startEdit = (note: NoteItem) => {
        setErrorMsg('');
        setStatus('');
        setEditingId(note.id);
        setEditTitle(note.title);
        setEditContent(note.content);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditTitle('');
        setEditContent('');
    };

    const handleSaveEdit = async (noteId: string | number) => {
        setErrorMsg('');
        setStatus('');
        if (!editTitle.trim() || !editContent.trim()) {
            setErrorMsg('Заголовок и текст заметки не могут быть пустыми.');
            return;
        }

        setBusyId(noteId);
        const updatedFields = {
            title: editTitle.trim(),
            content: editContent.trim(),
            email: user?.email,
        };

        try {
            const putRes = await fetch(
                `${API_BASE}/api/notes/${encodeURIComponent(String(noteId))}`,
                {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(updatedFields),
                }
            );
            if (!putRes.ok && (putRes.status === 404 || putRes.status === 405)) {
                await fetch(
                    `${API_BASE}/api/notes/${encodeURIComponent(String(noteId))}`,
                    {
                        method: 'PATCH',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(updatedFields),
                    }
                );
            }
        } catch {
            // Обновляем состояние и локальное хранилище даже при офлайне
        }

        const nextList = notes.map((n) =>
            String(n.id) === String(noteId)
                ? { ...n, title: updatedFields.title, content: updatedFields.content }
                : n
        );
        setNotes(nextList);
        if (user?.email) writeLocalNotes(user.email, nextList);
        setEditingId(null);
        setBusyId(null);
        setStatus('Заметка обновлена');
    };

    const handleDeleteNote = async (noteId: string | number) => {
        setErrorMsg('');
        setStatus('');
        setBusyId(noteId);

        try {
            await fetch(
                `${API_BASE}/api/notes/${encodeURIComponent(String(noteId))}`,
                {
                    method: 'DELETE',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email: user?.email }),
                }
            );
        } catch {
            // Удаляем локально при недоступности API
        }

        const nextList = notes.filter((n) => String(n.id) !== String(noteId));
        setNotes(nextList);
        if (user?.email) writeLocalNotes(user.email, nextList);
        if (editingId !== null && String(editingId) === String(noteId)) {
            cancelEdit();
        }
        setBusyId(null);
        setStatus('Заметка удалена');
    };

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />

            <div className="flex-1 p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6">
                <DashboardTabs role={user?.role || 'guest'} />

                <div className="bg-slate-900/75 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                    <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <NotebookPen className="w-5 h-5 text-purple-400" />
                            <h1 className="text-xl font-bold text-white">
                                Дневник наблюдений
                            </h1>
                        </div>
                        <span className="text-xs font-mono text-slate-400">
                            Заметок: {notes.length}
                        </span>
                    </div>

                    {status && (
                        <div className="text-xs bg-purple-500/20 border border-purple-500/40 text-purple-200 p-3 rounded-xl">
                            {status}
                        </div>
                    )}

                    {errorMsg && (
                        <div className="text-xs bg-rose-500/20 border border-rose-500/40 text-rose-200 p-3 rounded-xl">
                            {errorMsg}
                        </div>
                    )}

                    <form onSubmit={handleAddNote} className="space-y-3">
                        <input
                            type="text"
                            placeholder="Заголовок наблюдения"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-purple-500"
                        />
                        <textarea
                            placeholder="Ваши заметки о звёздном небе..."
                            rows={2}
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-sm text-white outline-none focus:border-purple-500"
                        />
                        <button
                            type="submit"
                            className="bg-purple-600 hover:bg-purple-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition flex items-center gap-2 cursor-pointer"
                        >
                            <Send className="w-4 h-4" />
                            <span>Сохранить заметку</span>
                        </button>
                    </form>

                    <div className="space-y-2.5 pt-2">
                        {notes.length === 0 ? (
                            <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl text-xs text-slate-400">
                                Пока нет ни одной записи в дневнике наблюдений.
                            </div>
                        ) : (
                            notes.map((n) => {
                                const isEditing =
                                    editingId !== null && String(editingId) === String(n.id);
                                const isBusy = busyId !== null && String(busyId) === String(n.id);

                                return (
                                    <div
                                        key={n.id}
                                        className="bg-slate-950/90 border border-slate-800 p-4 rounded-xl space-y-2.5"
                                    >
                                        {isEditing ? (
                                            <div className="space-y-2.5">
                                                <input
                                                    type="text"
                                                    value={editTitle}
                                                    onChange={(e) => setEditTitle(e.target.value)}
                                                    placeholder="Заголовок заметки"
                                                    className="w-full bg-slate-900 border border-purple-500/60 rounded-xl px-3.5 py-2 text-sm text-white outline-none"
                                                />
                                                <textarea
                                                    rows={2}
                                                    value={editContent}
                                                    onChange={(e) => setEditContent(e.target.value)}
                                                    placeholder="Текст заметки"
                                                    className="w-full bg-slate-900 border border-slate-700 rounded-xl px-3.5 py-2 text-xs text-white outline-none focus:border-purple-500"
                                                />
                                                <div className="flex items-center gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleSaveEdit(n.id)}
                                                        className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-3.5 py-1.5 rounded-lg text-xs transition cursor-pointer"
                                                    >
                                                        <Save className="w-3.5 h-3.5" />
                                                        <span>Сохранить</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={cancelEdit}
                                                        className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold px-3.5 py-1.5 rounded-lg text-xs transition cursor-pointer"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                        <span>Отмена</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="flex items-start justify-between gap-3">
                                                <div>
                                                    <h2 className="font-bold text-white text-sm">
                                                        {n.title}
                                                    </h2>
                                                    <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                                                        {n.content}
                                                    </p>
                                                </div>

                                                <div className="flex items-center gap-1.5 shrink-0">
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => startEdit(n)}
                                                        title="Редактировать заметку"
                                                        className="p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition cursor-pointer"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isBusy}
                                                        onClick={() => handleDeleteNote(n.id)}
                                                        title="Удалить заметку"
                                                        className="p-2 rounded-lg bg-slate-900 hover:bg-rose-950/80 text-slate-400 hover:text-rose-300 border border-slate-800 transition cursor-pointer"
                                                    >
                                                        <Trash2 className="w-3.5 h-3.5" />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                );
                            })
                        )}
                    </div>
                </div>
            </div>
        </main>
    );
}