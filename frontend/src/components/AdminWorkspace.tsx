'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
	ShieldCheck,
	Edit3,
	BarChart3,
	Eye,
	RefreshCw,
	Save,
	MapPin,
	Clock,
	Search,
} from 'lucide-react'

interface ActivityEntry {
	action: 'login' | 'logout' | 'track' | 'progress'
	detail?: string
	page?: string
	at: string
}

interface AdminUserRecord {
	id: number
	username: string
	email: string
	role: 'user' | 'admin'
	score: number
	level: number
	rank: string
	stage: string
	is_online: boolean
	login_count: number
	logout_count: number
	last_seen: string | null
	current_page?: string
	last_action?: string
	activity_log: ActivityEntry[]
}

interface RankInfo {
	min_level: number
	name: string
}

interface AdminStatsPayload {
	summary: {
		total_users: number
		online_count: number
		avg_level: number
		total_logins: number
		total_logouts: number
	}
	ranks: RankInfo[]
	users: AdminUserRecord[]
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'

const RANK_STYLES: Record<string, string> = {
	Новичок: 'border-slate-700 bg-slate-800/80 text-slate-300',
	Исследователь: 'border-cyan-500/30 bg-cyan-500/10 text-cyan-300',
	Навигатор: 'border-sky-500/30 bg-sky-500/10 text-sky-300',
	Астроном: 'border-indigo-500/30 bg-indigo-500/10 text-indigo-300',
	'Магистр звёзд': 'border-amber-500/30 bg-amber-500/10 text-amber-300',
}

export default function AdminWorkspace({
	adminUsername = 'teddy',
}: {
	adminUsername?: string
}) {
	const [activeTab, setActiveTab] = useState<'stats' | 'surveillance'>('stats')
	const [data, setData] = useState<AdminStatsPayload | null>(null)
	const [loading, setLoading] = useState(false)
	const [saving, setSaving] = useState(false)
	const [statusMsg, setStatusMsg] = useState<string | null>(null)

	const [query, setQuery] = useState('')
	const [onlyOnline, setOnlyOnline] = useState(false)
	const [selectedUserId, setSelectedUserId] = useState<number | null>(null)

	// Поля быстрого редактирования выбранного пользователя
	const [editRole, setEditRole] = useState<'user' | 'admin'>('user')
	const [addScoreDelta, setAddScoreDelta] = useState<number>(10)
	const [studiedInput, setStudiedInput] = useState<string>('')
	const [completedInput, setCompletedInput] = useState<string>('')

	const loadData = async () => {
		setLoading(true)
		try {
			const res = await fetch(`${API_BASE}/admin/stats`, { cache: 'no-store' })
			if (!res.ok) return
			const json: AdminStatsPayload = await res.json()
			setData(json)
			if (json.users.length > 0 && selectedUserId === null) {
				setSelectedUserId(json.users[0].id)
			}
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		loadData()
		const interval = setInterval(loadData, 5000)
		return () => clearInterval(interval)
	}, [])

	const users = data?.users ?? []

	const selectedUser = useMemo(
		() => users.find(u => u.id === selectedUserId) ?? users[0] ?? null,
		[users, selectedUserId],
	)

	useEffect(() => {
		if (selectedUser) {
			setEditRole(selectedUser.role)
		}
	}, [selectedUser])

	const filteredUsers = useMemo(() => {
		return users.filter(u => {
			if (onlyOnline && !u.is_online) return false
			const q = query.trim().toLowerCase()
			if (!q) return true
			return (
				u.username.toLowerCase().includes(q) ||
				u.email.toLowerCase().includes(q) ||
				u.stage.toLowerCase().includes(q) ||
				u.rank.toLowerCase().includes(q)
			)
		})
	}, [users, query, onlyOnline])

	const handleApplyProgress = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!selectedUser) return
		setSaving(true)
		setStatusMsg(null)
		try {
			const res = await fetch(`${API_BASE}/progress/update`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({
					user_id: selectedUser.id,
					add_score: Number(addScoreDelta) || 0,
					studied_item: studiedInput.trim() || null,
					completed_item: completedInput.trim() || null,
					page: '/admin',
				}),
			})
			if (!res.ok) throw new Error('Ошибка сохранения')
			setStudiedInput('')
			setCompletedInput('')
			setStatusMsg(`Прогресс для ${selectedUser.username} обновлён`)
			await loadData()
		} catch {
			setStatusMsg('Не удалось сохранить изменения')
		} finally {
			setSaving(false)
		}
	}

	return (
		<div className='space-y-6 text-slate-100'>
			{/* Шапка аккаунта админа и переключатель вкладок */}
			<div className='flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-800 bg-[#0b1322] p-4'>
				<div className='flex items-center gap-3'>
					<div className='flex h-10 w-10 items-center justify-center rounded-xl border border-cyan-500/30 bg-cyan-500/10 text-cyan-400'>
						<ShieldCheck className='h-5 w-5' />
					</div>
					<div>
						<div className='flex items-center gap-2'>
							<span className='font-bold text-white'>{adminUsername}</span>
							<span className='rounded bg-cyan-500/15 px-2 py-0.5 text-xs font-medium text-cyan-300'>
								admin
							</span>
						</div>
						<p className='text-xs text-slate-400'>
							Управление пользователями, статистика, ранги и слежка
						</p>
					</div>
				</div>

				<div className='flex flex-wrap items-center gap-2'>
					<button
						type='button'
						onClick={() => setActiveTab('stats')}
						className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
							activeTab === 'stats'
								? 'bg-cyan-500 text-slate-950'
								: 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
						}`}
					>
						<BarChart3 className='h-4 w-4' />
						<span>Статистика и ранги</span>
					</button>

					<button
						type='button'
						onClick={() => setActiveTab('surveillance')}
						className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition ${
							activeTab === 'surveillance'
								? 'bg-cyan-500 text-slate-950'
								: 'border border-slate-800 bg-slate-900 text-slate-300 hover:text-white'
						}`}
					>
						<Eye className='h-4 w-4' />
						<span>Слежка</span>
					</button>

					<button
						type='button'
						onClick={loadData}
						className='inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-slate-300 hover:border-slate-700'
					>
						<RefreshCw
							className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
						/>
						<span>Обновить</span>
					</button>
				</div>
			</div>

			{/* Мини-метрики */}
			<div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
				<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-3.5'>
					<div className='text-xs text-slate-400'>Онлайн</div>
					<div className='mt-1 text-xl font-bold text-emerald-400'>
						{data?.summary.online_count ?? 0}{' '}
						<span className='text-xs font-normal text-slate-500'>
							/ {data?.summary.total_users ?? 0}
						</span>
					</div>
				</div>
				<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-3.5'>
					<div className='text-xs text-slate-400'>Средний уровень</div>
					<div className='mt-1 text-xl font-bold text-cyan-300'>
						Ур. {data?.summary.avg_level ?? 1}
					</div>
				</div>
				<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-3.5'>
					<div className='text-xs text-slate-400'>Всего входов</div>
					<div className='mt-1 text-xl font-bold text-sky-300'>
						{data?.summary.total_logins ?? 0}
					</div>
				</div>
				<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-3.5'>
					<div className='text-xs text-slate-400'>Всего выходов</div>
					<div className='mt-1 text-xl font-bold text-amber-300'>
						{data?.summary.total_logouts ?? 0}
					</div>
				</div>
			</div>

			{/* Поиск и фильтр онлайн */}
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div className='relative w-full sm:max-w-xs'>
					<Search className='pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500' />
					<input
						type='text'
						value={query}
						onChange={e => setQuery(e.target.value)}
						placeholder='Поиск пользователя, этапа, ранга...'
						className='w-full rounded-lg border border-slate-800 bg-[#0b1322] py-2 pr-3 pl-9 text-sm text-white placeholder-slate-500 outline-none focus:border-cyan-500/60'
					/>
				</div>

				{activeTab === 'surveillance' && (
					<button
						type='button'
						onClick={() => setOnlyOnline(v => !v)}
						className={`rounded-lg border px-3 py-1.5 text-xs font-medium ${
							onlyOnline
								? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
								: 'border-slate-800 bg-[#0b1322] text-slate-300'
						}`}
					>
						{onlyOnline ? 'Только онлайн: ВКЛ' : 'Показать всех'}
					</button>
				)}
			</div>

			{/* Основная сетка: таблица слева + редактирование / активность справа */}
			<div className='grid grid-cols-1 gap-5 xl:grid-cols-3'>
				<div className='overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1322] xl:col-span-2'>
					{activeTab === 'stats' ? (
						<table className='w-full text-left text-sm'>
							<thead className='border-b border-slate-800 text-xs text-slate-400'>
								<tr>
									<th className='px-4 py-3'>Пользователь</th>
									<th className='px-4 py-3'>Этап / Уровень</th>
									<th className='px-4 py-3'>Ранг</th>
									<th className='px-4 py-3'>Вход / Выход</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-slate-800/70'>
								{filteredUsers.map(u => (
									<tr
										key={u.id}
										onClick={() => setSelectedUserId(u.id)}
										className={`cursor-pointer transition ${
											selectedUser?.id === u.id
												? 'bg-cyan-500/10'
												: 'hover:bg-slate-900/60'
										}`}
									>
										<td className='px-4 py-3'>
											<div className='flex items-center gap-2'>
												<span
													className={`h-2 w-2 rounded-full ${
														u.is_online ? 'bg-emerald-400' : 'bg-slate-600'
													}`}
												/>
												<span className='font-medium text-white'>
													{u.username}
												</span>
												<span className='text-xs text-slate-500'>
													({u.role})
												</span>
											</div>
											<div className='text-xs text-slate-400'>
												Очки: {u.score}
											</div>
										</td>
										<td className='px-4 py-3 text-xs'>
											<div className='font-medium text-slate-200'>
												{u.stage}
											</div>
											<div className='text-cyan-300'>Уровень {u.level}</div>
										</td>
										<td className='px-4 py-3'>
											<span
												className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
													RANK_STYLES[u.rank] || RANK_STYLES['Новичок']
												}`}
											>
												{u.rank}
											</span>
										</td>
										<td className='px-4 py-3 text-xs'>
											<span className='text-sky-300'>{u.login_count}</span>
											<span className='mx-1 text-slate-600'>/</span>
											<span className='text-amber-300'>{u.logout_count}</span>
										</td>
									</tr>
								))}
							</tbody>
						</table>
					) : (
						<table className='w-full text-left text-sm'>
							<thead className='border-b border-slate-800 text-xs text-slate-400'>
								<tr>
									<th className='px-4 py-3'>Кто в сети</th>
									<th className='px-4 py-3'>Текущая страница</th>
									<th className='px-4 py-3'>Последнее действие</th>
									<th className='px-4 py-3'>Активность</th>
								</tr>
							</thead>
							<tbody className='divide-y divide-slate-800/70'>
								{filteredUsers.map(u => (
									<tr
										key={u.id}
										onClick={() => setSelectedUserId(u.id)}
										className={`cursor-pointer transition ${
											selectedUser?.id === u.id
												? 'bg-cyan-500/10'
												: 'hover:bg-slate-900/60'
										}`}
									>
										<td className='px-4 py-3'>
											<div className='flex items-center gap-2'>
												<span
													className={`h-2 w-2 rounded-full ${
														u.is_online ? 'bg-emerald-400' : 'bg-slate-600'
													}`}
												/>
												<span className='font-medium text-white'>
													{u.username}
												</span>
											</div>
											<div className='text-xs text-slate-400'>
												Ур. {u.level} · {u.rank}
											</div>
										</td>
										<td className='px-4 py-3 text-xs'>
											<span className='inline-flex items-center gap-1 rounded border border-slate-800 bg-slate-900 px-2 py-1 font-mono text-cyan-300'>
												<MapPin className='h-3 w-3' />
												{u.current_page || '/'}
											</span>
										</td>
										<td className='px-4 py-3 text-xs text-slate-200'>
											{u.last_action || 'Нет действий'}
										</td>
										<td className='px-4 py-3 text-xs text-slate-400'>
											{u.last_seen
												? new Date(u.last_seen).toLocaleTimeString('ru-RU')
												: '—'}
										</td>
									</tr>
								))}
							</tbody>
						</table>
					)}
				</div>

				{/* Правая колонка: редактирование выбранного пользователя + история входов/выходов */}
				<div className='space-y-4'>
					{selectedUser && (
						<form
							onSubmit={handleApplyProgress}
							className='space-y-3 rounded-xl border border-slate-800 bg-[#0b1322] p-4'
						>
							<div className='flex items-center justify-between'>
								<h3 className='text-sm font-semibold text-white'>
									Редактирование: {selectedUser.username}
								</h3>
								<Edit3 className='h-4 w-4 text-cyan-400' />
							</div>

							<div className='grid grid-cols-2 gap-2 text-xs'>
								<div>
									<label className='mb-1 block text-slate-400'>Роль</label>
									<select
										value={editRole}
										onChange={e =>
											setEditRole(e.target.value as 'user' | 'admin')
										}
										className='w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white outline-none'
									>
										<option value='user'>user</option>
										<option value='admin'>admin</option>
									</select>
								</div>

								<div>
									<label className='mb-1 block text-slate-400'>
										Добавить очков
									</label>
									<input
										type='number'
										value={addScoreDelta}
										onChange={e => setAddScoreDelta(Number(e.target.value))}
										className='w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white outline-none'
									/>
								</div>
							</div>

							<div className='text-xs'>
								<label className='mb-1 block text-slate-400'>
									Отметить изученное созвездие
								</label>
								<input
									type='text'
									value={studiedInput}
									onChange={e => setStudiedInput(e.target.value)}
									placeholder='Например: Орион'
									className='w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white placeholder-slate-500 outline-none'
								/>
							</div>

							<div className='text-xs'>
								<label className='mb-1 block text-slate-400'>
									Отметить завершённый тест/этап
								</label>
								<input
									type='text'
									value={completedInput}
									onChange={e => setCompletedInput(e.target.value)}
									placeholder='Например: Квиз по созвездиям'
									className='w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-white placeholder-slate-500 outline-none'
								/>
							</div>

							<button
								type='submit'
								disabled={saving}
								className='inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-cyan-500 px-3 py-2 text-xs font-semibold text-slate-950 transition hover:bg-cyan-400 disabled:opacity-60'
							>
								<Save className='h-3.5 w-3.5' />
								<span>
									{saving ? 'Сохранение...' : 'Применить к пользователю'}
								</span>
							</button>

							{statusMsg && (
								<div className='rounded-lg bg-cyan-500/10 px-3 py-1.5 text-xs text-cyan-300'>
									{statusMsg}
								</div>
							)}
						</form>
					)}

					{selectedUser && (
						<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-4'>
							<h3 className='text-sm font-semibold text-white'>
								Журнал: {selectedUser.username}
							</h3>
							<div className='mt-2.5 max-h-52 space-y-1.5 overflow-y-auto text-xs'>
								{(selectedUser.activity_log || []).length === 0 ? (
									<div className='rounded-lg bg-slate-950/60 px-3 py-2 text-slate-500'>
										Записей пока нет
									</div>
								) : (
									selectedUser.activity_log.map((item, idx) => (
										<div
											key={`${item.at}-${idx}`}
											className='rounded-lg border border-slate-800/80 bg-slate-950/60 px-3 py-2'
										>
											<div className='flex items-center justify-between'>
												<span className='font-medium text-slate-200'>
													{item.detail || item.action}
												</span>
												<span className='inline-flex items-center gap-1 text-[11px] text-slate-500'>
													<Clock className='h-3 w-3' />
													{new Date(item.at).toLocaleTimeString('ru-RU')}
												</span>
											</div>
											{item.page && (
												<div className='mt-0.5 font-mono text-[11px] text-cyan-400/80'>
													{item.page}
												</div>
											)}
										</div>
									))
								)}
							</div>
						</div>
					)}
				</div>
			</div>
		</div>
	)
}
