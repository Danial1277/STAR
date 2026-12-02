'use client'

import React, { useEffect, useMemo, useState } from 'react'
import {
	Eye,
	Radio,
	RefreshCw,
	MapPin,
	Clock,
	LogIn,
	LogOut,
	Award,
} from 'lucide-react'

interface ActivityLogItem {
	action: string
	detail?: string
	page?: string
	at: string
}

interface SurveillanceUser {
	id: number
	username: string
	role: 'user' | 'admin'
	stage?: string
	level?: number
	rank?: string
	score?: number
	is_online?: boolean
	login_count?: number
	logout_count?: number
	current_page?: string
	last_action?: string
	last_seen?: string | null
	activity_log?: ActivityLogItem[]
}

interface FeedItem {
	user_id: number
	username: string
	role: string
	action: string
	detail: string
	page: string
	at: string
}

interface SurveillanceResponse {
	users: SurveillanceUser[]
	feed: FeedItem[]
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

function formatTime(iso?: string | null): string {
	if (!iso) return '—'
	const d = new Date(iso)
	if (Number.isNaN(d.getTime())) return '—'
	return d.toLocaleString('ru-RU', {
		day: '2-digit',
		month: '2-digit',
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
	})
}

function getLastEventTime(
	u: SurveillanceUser,
	actionType: 'login' | 'logout',
): string | null {
	const found = (u.activity_log || []).find(item => item.action === actionType)
	return found?.at || null
}

export default function SurveillanceTab() {
	const [users, setUsers] = useState<SurveillanceUser[]>([])
	const [feed, setFeed] = useState<FeedItem[]>([])
	const [onlyOnline, setOnlyOnline] = useState(false)
	const [autoRefresh, setAutoRefresh] = useState(true)
	const [loading, setLoading] = useState(false)
	const [errorMsg, setErrorMsg] = useState<string | null>(null)

	const loadSurveillance = async () => {
		setLoading(true)
		setErrorMsg(null)
		try {
			let roleHeader = 'admin'
			try {
				const stored = localStorage.getItem('user')
				if (stored) {
					const parsed = JSON.parse(stored)
					if (parsed?.role) roleHeader = parsed.role
				}
			} catch {}

			const res = await fetch(`${API_BASE}/api/admin/surveillance`, {
				cache: 'no-store',
				headers: {
					'X-User-Role': roleHeader,
				},
			})

			if (!res.ok) {
				setErrorMsg(`Ошибка сервера: ${res.status}`)
				return
			}

			const data: SurveillanceResponse = await res.json()
			setUsers(data.users || [])
			setFeed(data.feed || [])
		} catch {
			setErrorMsg('Не удалось подключиться к бэкенду (127.0.0.1:8000)')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		loadSurveillance()
		if (!autoRefresh) return
		const timer = setInterval(loadSurveillance, 5000)
		return () => clearInterval(timer)
	}, [autoRefresh])

	const visibleUsers = useMemo(
		() => (onlyOnline ? users.filter(u => u.is_online) : users),
		[users, onlyOnline],
	)

	return (
		<div className='space-y-5 text-slate-100'>
			<div className='flex flex-wrap items-center justify-between gap-3'>
				<div className='flex items-center gap-2.5'>
					<Eye className='h-5 w-5 text-cyan-400' />
					<div>
						<h2 className='text-lg font-bold text-white'>
							Слежка за пользователями
						</h2>
						<p className='text-xs text-slate-400'>
							Ранг, время входа и выхода, текущий раздел и лента событий
						</p>
					</div>
				</div>

				<div className='flex flex-wrap items-center gap-2'>
					<button
						type='button'
						onClick={() => setOnlyOnline(prev => !prev)}
						className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
							onlyOnline
								? 'border-emerald-500/50 bg-emerald-500/15 text-emerald-300'
								: 'border-slate-800 bg-[#0b1322] text-slate-300'
						}`}
					>
						{onlyOnline ? 'Только онлайн: ВКЛ' : 'Все пользователи'}
					</button>

					<button
						type='button'
						onClick={() => setAutoRefresh(prev => !prev)}
						className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition ${
							autoRefresh
								? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-300'
								: 'border-slate-800 bg-[#0b1322] text-slate-400'
						}`}
					>
						<Radio className='h-3.5 w-3.5' />
						<span>Авто (5с): {autoRefresh ? 'ВКЛ' : 'ВЫКЛ'}</span>
					</button>

					<button
						type='button'
						onClick={loadSurveillance}
						className='inline-flex items-center gap-1.5 rounded-lg border border-slate-800 bg-[#0b1322] px-3 py-1.5 text-xs text-slate-200 hover:border-cyan-500/50'
					>
						<RefreshCw
							className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
						/>
						<span>Сейчас</span>
					</button>
				</div>
			</div>

			{errorMsg && (
				<div className='rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2.5 text-xs text-red-200'>
					{errorMsg}
				</div>
			)}

			<div className='grid grid-cols-1 gap-5 xl:grid-cols-3'>
				<div className='overflow-x-auto rounded-xl border border-slate-800 bg-[#0b1322] xl:col-span-2'>
					<table className='w-full text-left text-xs'>
						<thead className='border-b border-slate-800 text-slate-400'>
							<tr>
								<th className='px-4 py-3'>Кто</th>
								<th className='px-4 py-3'>Вход / Выход</th>
								<th className='px-4 py-3'>Где / Действие</th>
								<th className='px-4 py-3'>Ранг / Этап</th>
							</tr>
						</thead>
						<tbody className='divide-y divide-slate-800/70'>
							{visibleUsers.length === 0 ? (
								<tr>
									<td
										colSpan={4}
										className='px-4 py-6 text-center text-slate-500'
									>
										Пользователей пока нет
									</td>
								</tr>
							) : (
								visibleUsers.map(u => {
									const lastLogin = getLastEventTime(u, 'login')
									const lastLogout = getLastEventTime(u, 'logout')
									return (
										<tr key={u.id} className='hover:bg-slate-900/50 align-top'>
											<td className='px-4 py-3'>
												<div className='flex items-center gap-2'>
													<span
														className={`h-2 w-2 rounded-full ${
															u.is_online ? 'bg-emerald-400' : 'bg-slate-600'
														}`}
													/>
													<span className='text-sm font-semibold text-white'>
														{u.username}
													</span>
													<span className='rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[10px] text-purple-300'>
														{u.role}
													</span>
												</div>
												<div className='mt-1 text-[11px] text-slate-400'>
													{u.is_online ? 'В сети' : 'Не в сети'} · Активность:{' '}
													{formatTime(u.last_seen)}
												</div>
											</td>

											<td className='px-4 py-3 space-y-1'>
												<div className='flex items-center gap-1.5 text-emerald-300'>
													<LogIn className='h-3.5 w-3.5 shrink-0' />
													<span>Зашёл: {formatTime(lastLogin)}</span>
													<span className='text-slate-500'>
														({u.login_count ?? 0})
													</span>
												</div>
												<div className='flex items-center gap-1.5 text-amber-300'>
													<LogOut className='h-3.5 w-3.5 shrink-0' />
													<span>Вышел: {formatTime(lastLogout)}</span>
													<span className='text-slate-500'>
														({u.logout_count ?? 0})
													</span>
												</div>
											</td>

											<td className='px-4 py-3 space-y-1.5'>
												<span className='inline-flex items-center gap-1 rounded-md border border-slate-800 bg-slate-900/90 px-2 py-0.5 font-mono text-[11px] text-cyan-300'>
													<MapPin className='h-3 w-3' />
													{u.current_page || '/'}
												</span>
												<div className='text-slate-200'>
													{u.last_action || '—'}
												</div>
											</td>

											<td className='px-4 py-3 space-y-1'>
												<div className='inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-2.5 py-0.5 font-medium text-amber-300'>
													<Award className='h-3 w-3' />
													<span>{u.rank || 'Новичок'}</span>
												</div>
												<div className='text-[11px] text-cyan-300'>
													Ур. {u.level ?? 1} · {u.score ?? 0} очков
												</div>
												<div className='text-[11px] text-slate-400'>
													{u.stage || 'Этап 0: Знакомство'}
												</div>
											</td>
										</tr>
									)
								})
							)}
						</tbody>
					</table>
				</div>

				<div className='rounded-xl border border-slate-800 bg-[#0b1322] p-4'>
					<h3 className='text-sm font-semibold text-white'>Лента активности</h3>
					<div className='mt-3 max-h-[420px] space-y-2 overflow-y-auto pr-1 text-xs'>
						{feed.length === 0 ? (
							<div className='rounded-lg bg-slate-950/60 px-3 py-2 text-slate-500'>
								Событий пока нет
							</div>
						) : (
							feed.map((item, i) => (
								<div
									key={`${item.at}-${item.user_id}-${i}`}
									className='rounded-lg border border-slate-800/80 bg-slate-950/60 p-2.5'
								>
									<div className='flex items-center justify-between gap-2'>
										<span className='font-semibold text-cyan-300'>
											{item.username}
										</span>
										<span className='inline-flex items-center gap-1 text-[11px] text-slate-500'>
											<Clock className='h-3 w-3' />
											{formatTime(item.at)}
										</span>
									</div>
									<div className='mt-1 text-slate-200'>{item.detail}</div>
									<div className='mt-1 font-mono text-[11px] text-slate-500'>
										{item.page}
									</div>
								</div>
							))
						)}
					</div>
				</div>
			</div>
		</div>
	)
}
