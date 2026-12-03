'use client';
import { useState, useEffect } from 'react';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import { Users, Eye, Pencil, Save, X, Heart, CheckCircle2 } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

export default function DashboardUsersPage() {
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<'manage' | 'surveillance'>('manage');
    const [filterMode, setFilterMode] = useState<'all' | 'online'>('all');

    const [usersList, setUsersList] = useState<any[]>([]);
    const [constellationsMap, setConstellationsMap] = useState<Record<number, string>>({});
    const [surveillanceUsers, setSurveillanceUsers] = useState<any[]>([]);
    const [feed, setFeed] = useState<any[]>([]);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [statusMsg, setStatusMsg] = useState('');

    // Редактирование пользователя
    const [editingUserId, setEditingUserId] = useState<number | null>(null);
    const [editUsername, setEditUsername] = useState('');
    const [editEmail, setEditEmail] = useState('');
    const [editPassword, setEditPassword] = useState('');
    const [editRole, setEditRole] = useState<'user' | 'admin'>('user');

    const loadAll = async (role: string) => {
        try {
            const headers: Record<string, string> = { 'x-user-role': role || 'admin' };
            const [usersRes, survRes, constRes] = await Promise.all([
                fetch(`${API_BASE}/api/users`, { headers }),
                fetch(`${API_BASE}/api/admin/surveillance`, { headers }),
                fetch(`${API_BASE}/api/constellations`),
            ]);

            if (constRes.ok) {
                const cData = await constRes.json();
                if (Array.isArray(cData)) {
                    const map: Record<number, string> = {};
                    cData.forEach((c: any) => {
                        const idNum = Number(c?.id);
                        if (!Number.isNaN(idNum)) {
                            map[idNum] = c?.name || `#${idNum}`;
                        }
                    });
                    setConstellationsMap(map);
                }
            }

            if (usersRes.ok) {
                const uData = await usersRes.json();
                if (Array.isArray(uData)) setUsersList(uData);
            }

            if (survRes.ok) {
                const sData = await survRes.json();
                const sUsers = Array.isArray(sData?.users) ? sData.users : [];
                setSurveillanceUsers(sUsers);
                setFeed(Array.isArray(sData?.feed) ? sData.feed : []);

                if (selectedUser?.id) {
                    const fresh = sUsers.find((u: any) => u.id === selectedUser.id);
                    if (fresh) setSelectedUser(fresh);
                }
            }
        } catch { }
    };

    useEffect(() => {
        let role = 'admin';
        try {
            const stored = localStorage.getItem('user');
            if (stored) {
                const parsed = JSON.parse(stored);
                setCurrentUser(parsed);
                if (parsed?.role) role = parsed.role;
            }
        } catch { }
        loadAll(role);
    }, []);

    const startEditUser = (u: any) => {
        setEditingUserId(Number(u.id));
        setEditUsername(u.username || '');
        setEditEmail(u.email || '');
        setEditPassword(u.password || '');
        setEditRole(u.role === 'admin' ? 'admin' : 'user');
    };

    const cancelEditUser = () => {
        setEditingUserId(null);
        setEditUsername('');
        setEditEmail('');
        setEditPassword('');
        setEditRole('user');
    };

    const handleSaveUser = async (userId: number) => {
        if (!editEmail.trim()) {
            setStatusMsg('Email не может быть пустым');
            return;
        }
        const roleHeader = currentUser?.role || 'admin';
        try {
            const res = await fetch(`${API_BASE}/api/users/${userId}`, {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    'x-user-role': roleHeader,
                },
                body: JSON.stringify({
                    username: editUsername.trim(),
                    email: editEmail.trim(),
                    password: editPassword,
                    role: editRole,
                }),
            });
            const data = await res.json().catch(() => null);
            if (res.ok) {
                setStatusMsg(data?.message || 'Данные пользователя обновлены');
                cancelEditUser();
                await loadAll(roleHeader);
            } else {
                setStatusMsg(data?.detail || 'Ошибка сохранения пользователя');
            }
        } catch {
            setStatusMsg('Нет связи с сервером');
        }
    };

    const renderBadgeList = (ids: any[], emptyText: string, badgeClass: string) => {
        const list = Array.isArray(ids) ? ids : [];
        if (list.length === 0) {
            return <span className="text-xs text-slate-500">{emptyText}</span>;
        }
        return (
            <div className="flex flex-wrap gap-1.5">
                {list.map((rawId, idx) => {
                    const numId = Number(rawId);
                    const label = constellationsMap[numId] || `ID #${rawId}`;
                    return (
                        <span
                            key={`${rawId}-${idx}`}
                            className={`text-[11px] px-2 py-0.5 rounded-md border font-medium ${badgeClass}`}
                        >
                            {label}
                        </span>
                    );
                })}
            </div>
        );
    };

    const visibleSurveillanceUsers =
        filterMode === 'online'
            ? surveillanceUsers.filter((u) => Boolean(u.is_online))
            : surveillanceUsers;

    return (
        <main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
            <Navbar />

            <div className="flex-1 p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
                <DashboardTabs role={currentUser?.role || 'admin'} />

                <div className="flex flex-wrap items-center gap-2">
                    <button
                        type="button"
                        onClick={() => setActiveTab('manage')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'manage'
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                            }`}
                    >
                        <Users className="w-4 h-4" />
                        <span>Пользователи и редактор</span>
                    </button>

                    <button
                        type="button"
                        onClick={() => setActiveTab('surveillance')}
                        className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'surveillance'
                            ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                            : 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
                            }`}
                    >
                        <Eye className="w-4 h-4" />
                        <span>Слежка</span>
                    </button>
                </div>

                {statusMsg && (
                    <div className="bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs">
                        {statusMsg}
                    </div>
                )}

                {activeTab === 'manage' ? (
                    <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-4">
                        <div>
                            <h1 className="text-xl font-bold text-white">Пользователи и редактор аккаунтов</h1>
                            <p className="text-xs text-slate-400">
                                Изменение имени, почты, пароля, роли и просмотр избранных/изученных созвездий
                            </p>
                        </div>

                        <div className="space-y-3">
                            {usersList.map((u) => {
                                const isEditing = editingUserId === Number(u.id);
                                return (
                                    <div
                                        key={u.id}
                                        className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-3"
                                    >
                                        {isEditing ? (
                                            <div className="space-y-3">
                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                                    <div>
                                                        <label className="text-[11px] text-slate-400 block mb-1">Имя</label>
                                                        <input
                                                            type="text"
                                                            value={editUsername}
                                                            onChange={(e) => setEditUsername(e.target.value)}
                                                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[11px] text-slate-400 block mb-1">Почта (Email)</label>
                                                        <input
                                                            type="email"
                                                            value={editEmail}
                                                            onChange={(e) => setEditEmail(e.target.value)}
                                                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[11px] text-slate-400 block mb-1">Пароль</label>
                                                        <input
                                                            type="text"
                                                            value={editPassword}
                                                            onChange={(e) => setEditPassword(e.target.value)}
                                                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white font-mono outline-none"
                                                        />
                                                    </div>
                                                    <div>
                                                        <label className="text-[11px] text-slate-400 block mb-1">Роль</label>
                                                        <select
                                                            value={editRole}
                                                            onChange={(e) => setEditRole(e.target.value === 'admin' ? 'admin' : 'user')}
                                                            className="w-full bg-slate-900 border border-slate-700 focus:border-cyan-500 rounded-xl px-3 py-2 text-xs text-white outline-none"
                                                        >
                                                            <option value="user">user</option>
                                                            <option value="admin">admin</option>
                                                        </select>
                                                    </div>
                                                </div>

                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={cancelEditUser}
                                                        className="flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 border border-slate-700 hover:text-white cursor-pointer"
                                                    >
                                                        <X className="w-3.5 h-3.5" />
                                                        <span>Отмена</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleSaveUser(Number(u.id))}
                                                        className="flex items-center gap-1 px-4 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
                                                    >
                                                        <Save className="w-3.5 h-3.5" />
                                                        <span>Сохранить</span>
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <>
                                                <div className="flex flex-wrap items-start justify-between gap-3">
                                                    <div className="space-y-1">
                                                        <div className="flex items-center gap-2">
                                                            <span className="font-bold text-sm text-white">{u.username}</span>
                                                            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800">
                                                                {u.role}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-300 font-mono">
                                                            Почта: <span className="text-cyan-300">{u.email}</span> • Пароль:{' '}
                                                            <span className="text-amber-300">{u.password || '—'}</span>
                                                        </p>
                                                        <p className="text-xs text-slate-400">
                                                            Ранг: {u.rank} (Ур. {u.level}) • Очков: {u.score}
                                                        </p>
                                                    </div>

                                                    <button
                                                        type="button"
                                                        onClick={() => startEditUser(u)}
                                                        className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 hover:bg-slate-800 text-cyan-300 border border-slate-700 transition cursor-pointer"
                                                    >
                                                        <Pencil className="w-3.5 h-3.5" />
                                                        <span>Редактировать</span>
                                                    </button>
                                                </div>

                                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-900">
                                                    <div className="space-y-1">
                                                        <span className="text-[11px] font-semibold text-rose-300 flex items-center gap-1">
                                                            <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
                                                            Избранное ({(u.favorites || []).length}):
                                                        </span>
                                                        {renderBadgeList(
                                                            u.favorites,
                                                            'Нет избранных',
                                                            'bg-rose-950/60 text-rose-200 border-rose-800/70'
                                                        )}
                                                    </div>
                                                    <div className="space-y-1">
                                                        <span className="text-[11px] font-semibold text-emerald-300 flex items-center gap-1">
                                                            <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                                                            Изучено ({(u.studied || []).length}):
                                                        </span>
                                                        {renderBadgeList(
                                                            u.studied,
                                                            'Ничего не отмечено',
                                                            'bg-emerald-950/60 text-emerald-200 border-emerald-800/70'
                                                        )}
                                                    </div>
                                                </div>
                                            </>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                ) : (
                    <div className="bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                                <Eye className="w-5 h-5 text-cyan-400" />
                                <div>
                                    <h1 className="text-xl font-bold text-white">Слежка за пользователями</h1>
                                    <p className="text-xs text-slate-400">
                                        Нажмите на любого пользователя, чтобы открыть карточку его сеансов, избранного и активности
                                    </p>
                                </div>
                            </div>

                            <button
                                type="button"
                                onClick={() => setFilterMode(filterMode === 'all' ? 'online' : 'all')}
                                className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-950 text-slate-200 border border-slate-700 hover:bg-slate-800 transition cursor-pointer"
                            >
                                {filterMode === 'all' ? 'Все пользователи' : 'Только в сети'}
                            </button>
                        </div>

                        {selectedUser && (
                            <div className="bg-slate-950 border border-cyan-500/40 rounded-2xl p-5 space-y-4 shadow-2xl">
                                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
                                    <div>
                                        <div className="flex items-center gap-2">
                                            <h2 className="text-lg font-bold text-white">{selectedUser.username}</h2>
                                            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800">
                                                {selectedUser.role}
                                            </span>
                                            <span
                                                className={`text-xs font-semibold px-2 py-0.5 rounded ${selectedUser.is_online
                                                    ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                                                    : 'bg-slate-900 text-slate-400 border border-slate-800'
                                                    }`}
                                            >
                                                {selectedUser.is_online ? 'В сети' : 'Не в сети'}
                                            </span>
                                        </div>
                                        <p className="text-xs text-slate-400 mt-0.5">
                                            {selectedUser.email} • Ранг: {selectedUser.rank} (Ур. {selectedUser.level}) • {selectedUser.stage}
                                        </p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedUser(null)}
                                        className="flex items-center gap-1 text-xs font-bold px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer"
                                    >
                                        <X className="w-3.5 h-3.5" />
                                        <span>Закрыть</span>
                                    </button>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                                    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                                        <span className="text-slate-400 block">Входов</span>
                                        <span className="text-base font-bold text-white font-mono">
                                            {selectedUser.login_count ?? 0}
                                        </span>
                                    </div>
                                    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                                        <span className="text-slate-400 block">Выходов</span>
                                        <span className="text-base font-bold text-white font-mono">
                                            {selectedUser.logout_count ?? 0}
                                        </span>
                                    </div>
                                    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                                        <span className="text-slate-400 block">Изучено / Избранное</span>
                                        <span className="text-base font-bold text-emerald-300 font-mono">
                                            {(selectedUser.studied || []).length} / {(selectedUser.favorites || []).length}
                                        </span>
                                    </div>
                                    <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
                                        <span className="text-slate-400 block">Текущий раздел</span>
                                        <span className="text-xs font-bold text-cyan-300 font-mono break-all">
                                            {selectedUser.current_page || '/'}
                                        </span>
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 bg-slate-900/60 border border-slate-800 rounded-xl p-3.5">
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-semibold text-rose-300 block">
                                            Избранные созвездия:
                                        </span>
                                        {renderBadgeList(
                                            selectedUser.favorites,
                                            'Нет избранных',
                                            'bg-rose-950/60 text-rose-200 border-rose-800/70'
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <span className="text-[11px] font-semibold text-emerald-300 block">
                                            Изученные созвездия:
                                        </span>
                                        {renderBadgeList(
                                            selectedUser.studied,
                                            'Ничего не отмечено',
                                            'bg-emerald-950/60 text-emerald-200 border-emerald-800/70'
                                        )}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                                    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2.5 max-h-80 overflow-y-auto">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                                            Личные сеансы ({(selectedUser.sessions || []).length})
                                        </h3>
                                        {(selectedUser.sessions || []).length === 0 ? (
                                            <p className="text-xs text-slate-500">Сеансы ещё не зафиксированы</p>
                                        ) : (
                                            (selectedUser.sessions || []).map((sess: any) => (
                                                <div
                                                    key={sess.id}
                                                    className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-3 text-xs space-y-1"
                                                >
                                                    <div className="flex items-center justify-between gap-2">
                                                        <span className="font-mono text-slate-200">
                                                            Старт: {sess.started_at ? new Date(sess.started_at).toLocaleString('ru-RU') : '—'}
                                                        </span>
                                                        <span
                                                            className={`px-2 py-0.5 rounded text-[11px] font-semibold ${sess.status === 'active'
                                                                ? 'bg-emerald-950 text-emerald-300'
                                                                : 'bg-slate-800 text-slate-300'
                                                                }`}
                                                        >
                                                            {sess.status === 'active' ? 'Активен' : 'Завершён'}
                                                        </span>
                                                    </div>
                                                    <p className="text-slate-400">
                                                        Вход: <span className="font-mono text-slate-300">{sess.entry_page || '/'}</span> •
                                                        Последний раздел: <span className="font-mono text-cyan-300">{sess.last_page || '/'}</span>
                                                    </p>
                                                    {sess.ended_at && (
                                                        <p className="text-slate-500 font-mono">
                                                            Выход: {new Date(sess.ended_at).toLocaleString('ru-RU')}
                                                        </p>
                                                    )}
                                                </div>
                                            ))
                                        )}
                                    </div>

                                    <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-2 max-h-80 overflow-y-auto">
                                        <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                                            История активности ({(selectedUser.activity_log || []).length})
                                        </h3>
                                        {(selectedUser.activity_log || []).length === 0 ? (
                                            <p className="text-xs text-slate-500">Активность отсутствует</p>
                                        ) : (
                                            (selectedUser.activity_log || []).map((act: any, i: number) => (
                                                <div
                                                    key={i}
                                                    className="bg-slate-950/90 border border-slate-800/90 rounded-lg p-2.5 text-xs flex items-start justify-between gap-2"
                                                >
                                                    <div>
                                                        <p className="text-slate-200 font-medium">{act.detail}</p>
                                                        <p className="text-[11px] font-mono text-slate-400">
                                                            {act.action} • {act.page}
                                                        </p>
                                                    </div>
                                                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                                                        {act.at ? new Date(act.at).toLocaleTimeString('ru-RU') : ''}
                                                    </span>
                                                </div>
                                            ))
                                        )}
                                    </div>
                                </div>
                            </div>
                        )}

                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                            <div className="lg:col-span-2 space-y-2.5">
                                {visibleSurveillanceUsers.map((u) => {
                                    const isSelected = selectedUser?.id === u.id;
                                    return (
                                        <div
                                            key={u.id}
                                            onClick={() => setSelectedUser(u)}
                                            className={`rounded-xl p-4 border transition cursor-pointer flex flex-wrap items-center justify-between gap-3 ${isSelected
                                                ? 'bg-cyan-950/35 border-cyan-500/60'
                                                : 'bg-slate-950/90 border-slate-800 hover:border-slate-700'
                                                }`}
                                        >
                                            <div className="space-y-1">
                                                <div className="flex items-center gap-2">
                                                    <span
                                                        className={`w-2.5 h-2.5 rounded-full ${u.is_online ? 'bg-emerald-400' : 'bg-slate-600'
                                                            }`}
                                                    />
                                                    <span className="font-bold text-sm text-white">{u.username}</span>
                                                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-900 text-cyan-300 border border-slate-800">
                                                        {u.role}
                                                    </span>
                                                </div>
                                                <p className="text-xs text-slate-400">
                                                    {u.is_online ? 'В сети' : 'Не в сети'} • Раздел:{' '}
                                                    <span className="font-mono text-cyan-300">{u.current_page || '/'}</span>
                                                </p>
                                                <p className="text-xs text-slate-300">{u.last_action || 'Нет активности'}</p>
                                            </div>

                                            <div className="text-right text-xs">
                                                <p className="font-bold text-amber-300">{u.rank}</p>
                                                <p className="text-slate-400 font-mono">
                                                    Ур. {u.level} • {u.score} очков
                                                </p>
                                                <p className="text-slate-500 text-[11px]">{u.stage}</p>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>

                            <div className="bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2.5 max-h-[520px] overflow-y-auto">
                                <h2 className="text-xs font-bold uppercase tracking-wider text-cyan-400">
                                    Лента активности
                                </h2>
                                {feed.length === 0 ? (
                                    <p className="text-xs text-slate-500">Событий пока нет</p>
                                ) : (
                                    feed.map((item, idx) => (
                                        <div
                                            key={idx}
                                            className="bg-slate-900/80 border border-slate-800/80 rounded-lg p-3 text-xs space-y-1"
                                        >
                                            <div className="flex items-center justify-between gap-2">
                                                <span className="font-bold text-white">{item.username}</span>
                                                <span className="text-[11px] font-mono text-slate-400">
                                                    {item.at ? new Date(item.at).toLocaleTimeString('ru-RU') : ''}
                                                </span>
                                            </div>
                                            <p className="text-slate-300">{item.detail}</p>
                                            <p className="text-[11px] font-mono text-cyan-400">{item.page}</p>
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}