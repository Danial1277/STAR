'use client'
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react'
import Navbar from '@/components/Navbar'
import {
	Plus,
	Minus,
	LocateFixed,
	ChevronUp,
	ChevronDown,
	ChevronLeft,
	ChevronRight,
	Globe,
	Sparkles,
	Star,
	X,
	Calendar,
	Compass,
	Trash2,
} from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'
const DATE_STORAGE_KEY = 'astro_date_slots_v1'
const CUSTOM_CATALOG_KEY = 'astro_date_custom_catalog_v1'
const DELETED_CONSTELLATIONS_KEY = 'astro_deleted_constellations_v1'

interface DateSlot {
	id: string
	date: string
	title: string
	season?: string
	visibilityWindow?: string
	notes?: string
	constellationIds?: (string | number)[]
	starIds?: (string | number)[]
	starNames?: string[]
}

const JUNK_NAMES = new Set([
	'сато',
	'sato',
	'моргенштерн',
	'morgenstern',
	'morgenshtern',
])

const isJunkEntry = (name: unknown): boolean => {
	const s = String(name || '')
		.trim()
		.toLowerCase()
	if (!s) return true
	if (JUNK_NAMES.has(s)) return true
	return /^star[\s_-]*\d*$/i.test(s)
}

const FALLBACK_CONSTELLATIONS: any[] = [
	{
		id: 1,
		name: 'Орион',
		latin: 'Orion',
		season: 'Зима',
		description:
			'Одно из самых ярких созвездий зимнего неба с Поясом Ориона, Бетельгейзе и Ригелем.',
		stars: [
			{
				name: 'Бетельгейзе',
				latin: 'Alpha Orionis',
				x: -75,
				y: -70,
				size: 7,
				color: '#fb923c',
				type: 'Красный сверхгигант',
				distance: '~550 св. лет',
			},
			{
				name: 'Беллатрикс',
				latin: 'Gamma Orionis',
				x: 75,
				y: -65,
				size: 5.5,
				color: '#38bdf8',
				type: 'Голубой гигант',
				distance: '~250 св. лет',
			},
			{
				name: 'Альнилам',
				latin: 'Epsilon Orionis',
				x: 0,
				y: 0,
				size: 5.5,
				color: '#bae6fd',
				type: 'Голубой сверхгигант',
				distance: '~2000 св. лет',
			},
			{
				name: 'Саиф',
				latin: 'Kappa Orionis',
				x: -70,
				y: 75,
				size: 5,
				color: '#38bdf8',
				type: 'Голубой сверхгигант',
				distance: '~650 св. лет',
			},
			{
				name: 'Ригель',
				latin: 'Beta Orionis',
				x: 80,
				y: 80,
				size: 7,
				color: '#38bdf8',
				type: 'Голубой сверхгигант',
				distance: '~860 св. лет',
			},
		],
		lines: [
			[0, 1],
			[0, 2],
			[1, 2],
			[0, 3],
			[1, 4],
			[3, 4],
		],
	},
	{
		id: 2,
		name: 'Большая Медведица',
		latin: 'Ursa Major',
		season: 'Весна',
		description: 'Северное созвездие, знаменитое астеризмом Большой Ковш.',
		stars: [
			{
				name: 'Дубхе',
				latin: 'Alpha Ursae Majoris',
				x: -90,
				y: -40,
				size: 6,
				color: '#fde68a',
				type: 'Оранжевый гигант',
				distance: '~123 св. года',
			},
			{
				name: 'Мерак',
				latin: 'Beta Ursae Majoris',
				x: -85,
				y: 45,
				size: 5.5,
				color: '#ffffff',
				type: 'Белая звезда',
				distance: '~79 св. лет',
			},
			{
				name: 'Фекда',
				latin: 'Gamma Ursae Majoris',
				x: -10,
				y: 50,
				size: 5,
				color: '#ffffff',
				type: 'Белая звезда',
				distance: '~83 св. года',
			},
			{
				name: 'Алиот',
				latin: 'Epsilon Ursae Majoris',
				x: 55,
				y: 10,
				size: 6,
				color: '#bae6fd',
				type: 'Бело-голубая звезда',
				distance: '~82 св. года',
			},
			{
				name: 'Алькаид',
				latin: 'Eta Ursae Majoris',
				x: 125,
				y: -35,
				size: 5.5,
				color: '#38bdf8',
				type: 'Голубовато-белая звезда',
				distance: '~104 св. года',
			},
		],
		lines: [
			[0, 1],
			[1, 2],
			[2, 0],
			[2, 3],
			[3, 4],
		],
	},
	{
		id: 3,
		name: 'Лира',
		latin: 'Lyra',
		season: 'Лето',
		description: 'Компактное летнее созвездие с яркой Вегой.',
		stars: [
			{
				name: 'Вега',
				latin: 'Alpha Lyrae',
				x: -20,
				y: -65,
				size: 7,
				color: '#bae6fd',
				type: 'Белая звезда главной последовательности',
				distance: '~25 св. лет',
			},
			{
				name: 'Шелиак',
				latin: 'Beta Lyrae',
				x: 45,
				y: 40,
				size: 5,
				color: '#38bdf8',
				type: 'Затменно-двойная',
				distance: '~960 св. лет',
			},
			{
				name: 'Сулафат',
				latin: 'Gamma Lyrae',
				x: -35,
				y: 55,
				size: 5,
				color: '#38bdf8',
				type: 'Голубовато-белый гигант',
				distance: '~620 св. лет',
			},
		],
		lines: [
			[0, 1],
			[1, 2],
			[2, 0],
		],
	},
]

const FALLBACK_STANDALONE_STARS: any[] = [
	{
		id: 901,
		name: 'Сириус',
		latin: 'Alpha Canis Majoris',
		magnitude: -1.46,
		season: 'Зима',
		description: 'Самая яркая звезда ночного неба Земли.',
		x: -240,
		y: 120,
	},
	{
		id: 902,
		name: 'Арктур',
		latin: 'Alpha Bootis',
		magnitude: -0.05,
		season: 'Весна',
		description: 'Яркий оранжевый гигант весеннего неба.',
		x: 240,
		y: -110,
	},
	{
		id: 903,
		name: 'Альтаир',
		latin: 'Alpha Aquilae',
		magnitude: 0.77,
		season: 'Лето',
		description: 'Вершина Летнего треугольника в созвездии Орла.',
		x: 220,
		y: 150,
	},
	{
		id: 904,
		name: 'Полярная',
		latin: 'Alpha Ursae Minoris',
		magnitude: 1.98,
		season: 'Осень',
		description: 'Ориентир северного направления в Малой Медведице.',
		x: -210,
		y: -150,
	},
]

const normId = (val: unknown) =>
	val !== undefined && val !== null ? String(val).trim().toLowerCase() : ''

const normName = (val: unknown) =>
	val !== undefined && val !== null ? String(val).trim().toLowerCase() : ''

const checkIsAdmin = (): boolean => {
	if (typeof window === 'undefined') return false

	const hasAdminRole = (val: unknown): boolean => {
		const s = String(val || '')
			.trim()
			.toLowerCase()
		return s === 'admin' || s === 'administrator' || s === 'администратор'
	}

	const directKeys = ['astro_role', 'user_role', 'role']
	for (const key of directKeys) {
		if (hasAdminRole(localStorage.getItem(key))) return true
	}

	const objectKeys = [
		'astro_user',
		'user',
		'auth_user',
		'current_user',
		'session_user',
	]
	for (const key of objectKeys) {
		try {
			const raw = localStorage.getItem(key)
			if (!raw) continue
			const parsed = JSON.parse(raw)
			if (
				hasAdminRole(parsed?.role) ||
				hasAdminRole(parsed?.user_role) ||
				String(parsed?.login || parsed?.username || '')
					.trim()
					.toLowerCase() === 'root' ||
				parsed?.is_admin === true ||
				parsed?.isAdmin === true
			) {
				return true
			}
		} catch {}
	}

	return false
}

const readDateSlots = (): DateSlot[] => {
	if (typeof window === 'undefined') return []
	try {
		const raw = localStorage.getItem(DATE_STORAGE_KEY)
		if (!raw) return []
		const parsed = JSON.parse(raw)
		return Array.isArray(parsed) ? parsed : []
	} catch {
		return []
	}
}

const readDeletedConstellations = (): {
	ids: Set<string>
	names: Set<string>
} => {
	const ids = new Set<string>()
	const names = new Set<string>()
	if (typeof window === 'undefined') return { ids, names }
	try {
		const raw = localStorage.getItem(DELETED_CONSTELLATIONS_KEY)
		if (!raw) return { ids, names }
		const parsed = JSON.parse(raw)
		if (Array.isArray(parsed?.ids)) {
			parsed.ids.forEach((id: unknown) => {
				const n = normId(id)
				if (n) ids.add(n)
			})
		}
		if (Array.isArray(parsed?.names)) {
			parsed.names.forEach((name: unknown) => {
				const n = normName(name)
				if (n) names.add(n)
			})
		}
	} catch {}
	return { ids, names }
}

const addDeletedConstellation = (item: any) => {
	if (typeof window === 'undefined' || !item) return
	try {
		const current = readDeletedConstellations()
		const idVal = normId(item.id)
		const nameVal = normName(item.name)
		if (idVal) current.ids.add(idVal)
		if (nameVal) current.names.add(nameVal)
		localStorage.setItem(
			DELETED_CONSTELLATIONS_KEY,
			JSON.stringify({
				ids: Array.from(current.ids),
				names: Array.from(current.names),
			}),
		)
	} catch {}
}

const isDeletedConstellation = (
	item: any,
	deleted: { ids: Set<string>; names: Set<string> },
): boolean => {
	if (!item) return true
	const idVal = normId(item.id)
	const nameVal = normName(item.name)
	if (idVal && deleted.ids.has(idVal)) return true
	return Boolean(nameVal && deleted.names.has(nameVal))
}

const readLocalCatalog = () => {
	const deleted = readDeletedConstellations()
	if (typeof window === 'undefined') {
		return { constellations: [] as any[], stars: [] as any[] }
	}
	try {
		const rawLocal = localStorage.getItem(CUSTOM_CATALOG_KEY)
		if (!rawLocal) {
			return { constellations: [] as any[], stars: [] as any[] }
		}
		const parsed = JSON.parse(rawLocal)
		const rawConstellations = Array.isArray(parsed?.constellations)
			? parsed.constellations
			: []
		return {
			constellations: rawConstellations.filter(
				(c: any) => !isDeletedConstellation(c, deleted),
			),
			stars: Array.isArray(parsed?.stars) ? parsed.stars : [],
		}
	} catch {
		return { constellations: [] as any[], stars: [] as any[] }
	}
}

const mergeWithOverridePriority = (
	baseList: any[],
	overrideList: any[],
): any[] => {
	const deleted = readDeletedConstellations()
	const result: any[] = []
	const usedOverrideIndices = new Set<number>()

	const matchesItem = (a: any, b: any) => {
		const idA = normId(a?.id)
		const idB = normId(b?.id)
		if (idA && idB && idA === idB) return true
		const nameA = normName(a?.name)
		const nameB = normName(b?.name)
		return Boolean(nameA && nameB && nameA === nameB)
	}

	for (const baseItem of baseList) {
		if (
			!baseItem ||
			isJunkEntry(baseItem.name) ||
			isDeletedConstellation(baseItem, deleted)
		) {
			continue
		}
		const ovIdx = overrideList.findIndex(
			(ov, idx) => !usedOverrideIndices.has(idx) && matchesItem(baseItem, ov),
		)
		if (ovIdx !== -1) {
			usedOverrideIndices.add(ovIdx)
			const ov = overrideList[ovIdx]
			if (isDeletedConstellation(ov, deleted)) continue
			const merged: any = { ...baseItem, ...ov }
			if (Array.isArray(ov.stars)) merged.stars = ov.stars
			if (Array.isArray(ov.lines)) merged.lines = ov.lines
			result.push(merged)
		} else {
			result.push(baseItem)
		}
	}

	overrideList.forEach((ov, idx) => {
		if (usedOverrideIndices.has(idx)) return
		if (!ov || isJunkEntry(ov.name) || isDeletedConstellation(ov, deleted))
			return
		result.push(ov)
	})

	return result
}

export default function MapPage() {
	const canvasRef = useRef<HTMLCanvasElement | null>(null)
	const [isAdmin, setIsAdmin] = useState(false)
	const [constellations, setConstellations] = useState<any[]>([])
	const [standaloneStars, setStandaloneStars] = useState<any[]>([])
	const [mapScope, setMapScope] = useState<'all' | 'constellations' | 'stars'>(
		'all',
	)
	const [selectedConstellation, setSelectedConstellation] = useState<any>(null)
	const [viewAll, setViewAll] = useState(false)

	const [dateSlots, setDateSlots] = useState<DateSlot[]>([])
	const [selectedDate, setSelectedDate] = useState<string>('all')

	const [selectedStar, setSelectedStar] = useState<any>(null)
	const [hoveredStar, setHoveredStar] = useState<any>(null)

	const [scale, setScale] = useState(1)
	const [offset, setOffset] = useState({ x: 0, y: 0 })
	const [isDragging, setIsDragging] = useState(false)
	const [dragMoved, setDragMoved] = useState(false)
	const [startPos, setStartPos] = useState({ x: 0, y: 0 })

	const bgStarsRef = useRef<any[]>([])

	const syncCatalog = useCallback(() => {
		setIsAdmin(checkIsAdmin())
		const slots = readDateSlots()
		setDateSlots(slots)

		const localCatalog = readLocalCatalog()

		const applyData = (data: any[], starsData: any[]) => {
			const withApiConstellations = mergeWithOverridePriority(
				FALLBACK_CONSTELLATIONS,
				Array.isArray(data) ? data : [],
			)
			const mergedConstellations = mergeWithOverridePriority(
				withApiConstellations,
				localCatalog.constellations,
			)

			const processed = mergedConstellations.map((c: any) => {
				const cleanStars = Array.isArray(c?.stars)
					? c.stars
							.map((s: any, i: number) =>
								typeof s === 'string'
									? {
											name: s,
											x: Math.round(Math.cos(i * 1.3) * 70),
											y: Math.round(Math.sin(i * 1.3) * 70),
											size: 5.5,
											color: '#38bdf8',
											type: 'Главная последовательность',
											distance: '~150 св. лет',
										}
									: s,
							)
							.filter((s: any) => !isJunkEntry(s?.name))
					: []

				if (cleanStars.length === 0) {
					return {
						...c,
						stars: [],
						lines: [],
					}
				}

				const rawLines =
					Array.isArray(c?.lines) && c.lines.length > 0
						? c.lines
						: cleanStars.map((_: any, i: number) => [
								i,
								(i + 1) % cleanStars.length,
							])

				const validLines = rawLines.filter(
					([i, j]: [number, number]) =>
						typeof i === 'number' &&
						typeof j === 'number' &&
						i >= 0 &&
						j >= 0 &&
						i < cleanStars.length &&
						j < cleanStars.length &&
						i !== j,
				)

				return { ...c, stars: cleanStars, lines: validLines }
			})

			setConstellations(processed)
			setSelectedConstellation((prev: any) => {
				if (!processed.length) return null
				if (prev) {
					const updatedPrev = processed.find(
						item => normId(item.id) === normId(prev.id),
					)
					if (updatedPrev) return updatedPrev
				}
				return processed[0]
			})

			const withApiStars = mergeWithOverridePriority(
				FALLBACK_STANDALONE_STARS,
				Array.isArray(starsData) ? starsData : [],
			)
			const mergedStars = mergeWithOverridePriority(
				withApiStars,
				localCatalog.stars,
			)

			const positionedStars = mergedStars.map((st: any, idx: number) => {
				const angle = (idx * 2.39996) % (Math.PI * 2)
				const ringRadius = 190 + (idx % 4) * 95
				const defaultX = Math.round(Math.cos(angle) * ringRadius)
				const defaultY = Math.round(Math.sin(angle) * ringRadius)
				return {
					...st,
					isStandalone: true,
					x: typeof st?.x === 'number' ? st.x : defaultX,
					y: typeof st?.y === 'number' ? st.y : defaultY,
					size: Math.max(5, 7.5 - Number(st?.magnitude ?? 1.5) * 0.5),
					color: '#fbbf24',
					type: `Одиночная звезда (mag ${st?.magnitude ?? 1.0})`,
					distance: st?.season ? `Сезон: ${st.season}` : 'Вне созвездия',
					constellationName: 'Одиночная звезда (без созвездия)',
					constellationLatin: st?.latin || 'Standalone Star',
				}
			})
			setStandaloneStars(positionedStars)
		}

		Promise.all([
			fetch(`${API_BASE}/api/constellations`)
				.then(res => (res.ok ? res.json() : []))
				.catch(() => []),
			fetch(`${API_BASE}/api/stars`)
				.then(res => (res.ok ? res.json() : []))
				.catch(() => []),
		]).then(([data, starsData]) => applyData(data, starsData))
	}, [])

	useEffect(() => {
		const colors = ['#ffffff', '#bae6fd', '#fde68a', '#ddd6fe', '#fbcfe8']
		bgStarsRef.current = Array.from({ length: 240 }, () => ({
			x: (Math.random() - 0.5) * 3000,
			y: (Math.random() - 0.5) * 3000,
			radius: Math.random() * 1.8 + 0.4,
			alpha: Math.random(),
			speed: (Math.random() - 0.5) * 0.03,
			color: colors[Math.floor(Math.random() * colors.length)],
		}))

		syncCatalog()

		const onFocus = () => syncCatalog()
		const onStorage = () => syncCatalog()

		window.addEventListener('focus', onFocus)
		window.addEventListener('storage', onStorage)
		return () => {
			window.removeEventListener('focus', onFocus)
			window.removeEventListener('storage', onStorage)
		}
	}, [syncCatalog])

	const handleDeleteConstellationFromMap = async (targetConstellation: any) => {
		if (!isAdmin || !targetConstellation) return

		addDeletedConstellation(targetConstellation)

		const targetId = normId(targetConstellation.id)
		const targetName = normName(targetConstellation.name)

		const nextConstellations = constellations.filter((c: any) => {
			const cId = normId(c?.id)
			const cName = normName(c?.name)
			if (targetId && cId && targetId === cId) return false
			return !(targetName && cName && targetName === cName)
		})
		setConstellations(nextConstellations)

		if (
			selectedConstellation &&
			((targetId && normId(selectedConstellation.id) === targetId) ||
				(targetName && normName(selectedConstellation.name) === targetName))
		) {
			setSelectedConstellation(nextConstellations[0] || null)
		}

		if (typeof window !== 'undefined') {
			try {
				localStorage.setItem(
					CUSTOM_CATALOG_KEY,
					JSON.stringify({
						constellations: nextConstellations,
						stars: standaloneStars.map((st: any) => {
							const copy = { ...st }
							delete copy.isStandalone
							delete copy.type
							delete copy.distance
							delete copy.constellationName
							delete copy.constellationLatin
							return copy
						}),
					}),
				)
			} catch {}
		}

		if (
			targetConstellation.id !== undefined &&
			targetConstellation.id !== null
		) {
			try {
				await fetch(
					`${API_BASE}/api/constellations/${encodeURIComponent(String(targetConstellation.id))}`,
					{
						method: 'DELETE',
						headers: { 'X-User-Role': 'admin' },
					},
				)
			} catch {}
		}

		setSelectedStar(null)
	}

	const handleDeleteStarFromMap = async (targetStar: any) => {
		if (!isAdmin || !targetStar) return

		const targetId = normId(targetStar.id)
		const targetName = normName(targetStar.name)

		const isSameStar = (st: any) => {
			const sId = normId(st?.id)
			const sName = normName(st?.name)
			if (targetId && sId && targetId === sId) return true
			return Boolean(targetName && sName && targetName === sName)
		}

		const nextStandalone = standaloneStars.filter(st => !isSameStar(st))
		setStandaloneStars(nextStandalone)

		const nextConstellations = constellations.map((c: any) => {
			const oldStars = Array.isArray(c.stars) ? c.stars : []
			const keptIndices: number[] = []
			const indexMap = new Map<number, number>()

			const nextStars = oldStars.filter((st: any, oldIdx: number) => {
				const remove =
					(!targetStar.constellationName ||
						normName(c.name) === normName(targetStar.constellationName)) &&
					isSameStar(st)
				if (!remove) {
					indexMap.set(oldIdx, keptIndices.length)
					keptIndices.push(oldIdx)
					return true
				}
				return false
			})

			const nextLines = (Array.isArray(c.lines) ? c.lines : [])
				.map((pair: [number, number]) => [
					indexMap.get(pair[0]),
					indexMap.get(pair[1]),
				])
				.filter(
					(pair: [number | undefined, number | undefined]) =>
						typeof pair[0] === 'number' &&
						typeof pair[1] === 'number' &&
						pair[0] !== pair[1],
				)

			return { ...c, stars: nextStars, lines: nextLines }
		})
		setConstellations(nextConstellations)

		if (typeof window !== 'undefined') {
			try {
				localStorage.setItem(
					CUSTOM_CATALOG_KEY,
					JSON.stringify({
						constellations: nextConstellations,
						stars: nextStandalone.map((st: any) => {
							const copy = { ...st }
							delete copy.isStandalone
							delete copy.type
							delete copy.distance
							delete copy.constellationName
							delete copy.constellationLatin
							return copy
						}),
					}),
				)
			} catch {}
		}

		if (targetStar.id !== undefined && targetStar.id !== null) {
			try {
				await fetch(
					`${API_BASE}/api/stars/${encodeURIComponent(String(targetStar.id))}`,
					{
						method: 'DELETE',
						headers: { 'X-User-Role': 'admin' },
					},
				)
			} catch {}
		}

		setSelectedStar(null)
		setHoveredStar(null)
	}

	const activeDateSlot = useMemo(() => {
		if (selectedDate === 'all') return null
		return dateSlots.find(s => s.date === selectedDate) || null
	}, [dateSlots, selectedDate])

	const filteredConstellations = useMemo(() => {
		if (mapScope === 'stars') return []
		if (!activeDateSlot || !activeDateSlot.constellationIds?.length) {
			return constellations
		}
		const allowed = new Set(
			activeDateSlot.constellationIds.map(id => normId(id)),
		)
		const matched = constellations.filter(c => allowed.has(normId(c.id)))
		return matched.length > 0 ? matched : constellations
	}, [constellations, mapScope, activeDateSlot])

	const filteredStandaloneStars = useMemo(() => {
		if (mapScope === 'constellations') return []
		if (!activeDateSlot) return standaloneStars

		const allowedIds = new Set(
			(activeDateSlot.starIds || []).map(id => normId(id)),
		)
		const allowedNames = new Set(
			(activeDateSlot.starNames || []).map(n => normName(n)),
		)

		if (allowedIds.size === 0 && allowedNames.size === 0) {
			return standaloneStars
		}

		const matched = standaloneStars.filter(
			st =>
				allowedIds.has(normId(st.id)) || allowedNames.has(normName(st.name)),
		)
		return matched.length > 0 ? matched : standaloneStars
	}, [standaloneStars, mapScope, activeDateSlot])

	const currentConstellation = useMemo(() => {
		if (!filteredConstellations.length) return null
		if (
			selectedConstellation &&
			filteredConstellations.some(
				c => normId(c.id) === normId(selectedConstellation.id),
			)
		) {
			return (
				filteredConstellations.find(
					c => normId(c.id) === normId(selectedConstellation.id),
				) || filteredConstellations[0]
			)
		}
		return filteredConstellations[0]
	}, [filteredConstellations, selectedConstellation])

	const showConstellationsOnCanvas =
		mapScope === 'all' || mapScope === 'constellations'
	const showStandaloneOnCanvas = mapScope === 'all' || mapScope === 'stars'

	const zoomIn = () =>
		setScale(prev => Math.min(Number((prev + 0.25).toFixed(2)), 4))
	const zoomOut = () =>
		setScale(prev => Math.max(Number((prev - 0.25).toFixed(2)), 0.5))
	const resetView = () => {
		setScale(1)
		setOffset({ x: 0, y: 0 })
	}
	const panBy = (dx: number, dy: number) => {
		setOffset(prev => ({ x: prev.x + dx, y: prev.y + dy }))
	}

	const stepConstellation = (dir: number) => {
		if (!filteredConstellations.length || !currentConstellation) return
		const idx = filteredConstellations.findIndex(
			c => normId(c.id) === normId(currentConstellation.id),
		)
		const nextIdx =
			(idx + dir + filteredConstellations.length) %
			filteredConstellations.length
		setSelectedConstellation(filteredConstellations[nextIdx])
		setSelectedStar(null)
		resetView()
	}

	const getWorldCoords = (clientX: number, clientY: number) => {
		const canvas = canvasRef.current
		if (!canvas) return { x: 0, y: 0 }
		const rect = canvas.getBoundingClientRect()
		return {
			x: (clientX - rect.left - canvas.width / 2 - offset.x) / scale,
			y: (clientY - rect.top - canvas.height / 2 - offset.y) / scale,
		}
	}

	const findStarAt = (worldX: number, worldY: number) => {
		const list = showConstellationsOnCanvas
			? viewAll
				? filteredConstellations
				: currentConstellation
					? [currentConstellation]
					: []
			: []
		const hitRadius = 22 / scale

		if (showStandaloneOnCanvas) {
			for (const star of filteredStandaloneStars) {
				const dist = Math.hypot(worldX - star.x, worldY - star.y)
				if (dist <= hitRadius) {
					return star
				}
			}
		}

		for (let cIndex = 0; cIndex < list.length; cIndex++) {
			const c = list[cIndex]
			const shiftX = viewAll ? ((cIndex % 3) - 1) * 450 : 0
			const shiftY = viewAll ? (Math.floor(cIndex / 3) - 0.5) * 350 : 0

			for (const star of c.stars || []) {
				const dist = Math.hypot(
					worldX - (star.x + shiftX),
					worldY - (star.y + shiftY),
				)
				if (dist <= hitRadius) {
					return {
						...star,
						constellationName: c.name,
						constellationLatin: c.latin,
					}
				}
			}
		}
		return null
	}

	useEffect(() => {
		const canvas = canvasRef.current
		if (!canvas) return
		const ctx = canvas.getContext('2d')
		if (!ctx) return

		let animId: number

		const render = () => {
			canvas.width = canvas.parentElement?.clientWidth || window.innerWidth
			canvas.height = 640

			const bgGrad = ctx.createRadialGradient(
				canvas.width * 0.4,
				canvas.height * 0.4,
				50,
				canvas.width * 0.5,
				canvas.height * 0.5,
				canvas.width * 0.9,
			)
			bgGrad.addColorStop(0, '#0f172a')
			bgGrad.addColorStop(0.5, '#060b19')
			bgGrad.addColorStop(1, '#02040a')
			ctx.fillStyle = bgGrad
			ctx.fillRect(0, 0, canvas.width, canvas.height)

			const nebula = ctx.createRadialGradient(
				canvas.width * 0.35 + offset.x * 0.2,
				canvas.height * 0.45 + offset.y * 0.2,
				20,
				canvas.width * 0.35 + offset.x * 0.2,
				canvas.height * 0.45 + offset.y * 0.2,
				420,
			)
			nebula.addColorStop(0, 'rgba(56, 189, 248, 0.16)')
			nebula.addColorStop(0.5, 'rgba(139, 92, 246, 0.09)')
			nebula.addColorStop(1, 'transparent')
			ctx.fillStyle = nebula
			ctx.fillRect(0, 0, canvas.width, canvas.height)

			ctx.save()
			ctx.translate(canvas.width / 2 + offset.x, canvas.height / 2 + offset.y)
			ctx.scale(scale, scale)

			ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)'
			ctx.lineWidth = 1 / scale
			for (let x = -1500; x <= 1500; x += 120) {
				ctx.beginPath()
				ctx.moveTo(x, -1500)
				ctx.lineTo(x, 1500)
				ctx.stroke()
			}
			for (let y = -1500; y <= 1500; y += 120) {
				ctx.beginPath()
				ctx.moveTo(-1500, y)
				ctx.lineTo(1500, y)
				ctx.stroke()
			}

			bgStarsRef.current.forEach(s => {
				s.alpha += s.speed
				if (s.alpha <= 0.2 || s.alpha >= 1) s.speed *= -1
				ctx.beginPath()
				ctx.arc(s.x, s.y, s.radius / Math.sqrt(scale), 0, Math.PI * 2)
				ctx.fillStyle = s.color
				ctx.globalAlpha = s.alpha
				ctx.fill()
			})
			ctx.globalAlpha = 1

			const listToDraw = showConstellationsOnCanvas
				? viewAll
					? filteredConstellations
					: currentConstellation
						? [currentConstellation]
						: []
				: []

			listToDraw.forEach((c, cIndex) => {
				const stars = c.stars || []
				const lines = c.lines || []
				const shiftX = viewAll ? ((cIndex % 3) - 1) * 450 : 0
				const shiftY = viewAll ? (Math.floor(cIndex / 3) - 0.5) * 350 : 0

				ctx.save()
				ctx.shadowBlur = 14
				ctx.shadowColor = '#38bdf8'
				ctx.strokeStyle = 'rgba(56, 189, 248, 0.8)'
				ctx.lineWidth = 2.6 / scale
				lines.forEach(([i, j]: [number, number]) => {
					if (stars[i] && stars[j]) {
						ctx.beginPath()
						ctx.moveTo(stars[i].x + shiftX, stars[i].y + shiftY)
						ctx.lineTo(stars[j].x + shiftX, stars[j].y + shiftY)
						ctx.stroke()
					}
				})
				ctx.restore()

				if (stars.length > 0) {
					ctx.font = `bold ${15 / scale}px sans-serif`
					ctx.fillStyle = 'rgba(125, 211, 252, 0.7)'
					ctx.fillText(
						c.name.toUpperCase(),
						stars[0].x + shiftX - 25,
						stars[0].y + shiftY - 32 / scale,
					)
				}

				stars.forEach((star: any) => {
					const sx = star.x + shiftX
					const sy = star.y + shiftY
					const isHovered =
						hoveredStar?.name === star.name &&
						hoveredStar?.constellationName === c.name
					const isSelected =
						selectedStar?.name === star.name &&
						selectedStar?.constellationName === c.name

					const baseRadius = (star.size || 5.5) / scale
					const radius = isHovered || isSelected ? baseRadius * 1.5 : baseRadius
					const starColor = star.color || '#38bdf8'

					const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 5)
					glow.addColorStop(0, starColor)
					glow.addColorStop(0.4, 'rgba(56, 189, 248, 0.45)')
					glow.addColorStop(1, 'transparent')
					ctx.beginPath()
					ctx.arc(sx, sy, radius * 5, 0, Math.PI * 2)
					ctx.fillStyle = glow
					ctx.fill()

					if (isHovered || isSelected) {
						ctx.beginPath()
						ctx.arc(sx, sy, radius * 2.5, 0, Math.PI * 2)
						ctx.strokeStyle = isSelected ? '#facc15' : '#38bdf8'
						ctx.lineWidth = 2 / scale
						ctx.stroke()
					}

					ctx.beginPath()
					ctx.arc(sx, sy, radius, 0, Math.PI * 2)
					ctx.fillStyle = '#ffffff'
					ctx.fill()

					ctx.font = `${isHovered || isSelected ? 'bold ' : ''}${14 / scale}px sans-serif`
					ctx.fillStyle = isSelected ? '#fde047' : '#f8fafc'
					ctx.fillText(
						star.name || 'Звезда',
						sx + radius + 8 / scale,
						sy + 4 / scale,
					)
				})
			})

			if (showStandaloneOnCanvas) {
				filteredStandaloneStars.forEach((star: any, idx: number) => {
					const sx = star.x
					const sy = star.y
					const isHovered =
						hoveredStar?.isStandalone &&
						normId(hoveredStar?.id) === normId(star.id) &&
						normName(hoveredStar?.name) === normName(star.name)
					const isSelected =
						selectedStar?.isStandalone &&
						normId(selectedStar?.id) === normId(star.id) &&
						normName(selectedStar?.name) === normName(star.name)

					const baseRadius = (star.size || 6) / scale
					const radius = isHovered || isSelected ? baseRadius * 1.5 : baseRadius

					const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 5.5)
					glow.addColorStop(0, '#fbbf24')
					glow.addColorStop(0.45, 'rgba(251, 191, 36, 0.45)')
					glow.addColorStop(1, 'transparent')
					ctx.beginPath()
					ctx.arc(sx, sy, radius * 5.5, 0, Math.PI * 2)
					ctx.fillStyle = glow
					ctx.fill()

					if (isHovered || isSelected) {
						ctx.beginPath()
						ctx.arc(sx, sy, radius * 2.5, 0, Math.PI * 2)
						ctx.strokeStyle = '#fde047'
						ctx.lineWidth = 2 / scale
						ctx.stroke()
					}

					ctx.beginPath()
					ctx.arc(sx, sy, radius, 0, Math.PI * 2)
					ctx.fillStyle = '#fef08a'
					ctx.fill()

					ctx.font = `${isHovered || isSelected ? 'bold ' : ''}${13.5 / scale}px sans-serif`
					ctx.fillStyle = '#fde68a'
					ctx.fillText(
						`★ ${star.name || `Звезда #${idx + 1}`}`,
						sx + radius + 8 / scale,
						sy + 4 / scale,
					)
				})
			}

			ctx.restore()
			animId = requestAnimationFrame(render)
		}

		render()
		return () => cancelAnimationFrame(animId)
	}, [
		filteredConstellations,
		filteredStandaloneStars,
		showConstellationsOnCanvas,
		showStandaloneOnCanvas,
		currentConstellation,
		viewAll,
		scale,
		offset,
		hoveredStar,
		selectedStar,
	])

	const handleMouseDown = (e: React.MouseEvent) => {
		setIsDragging(true)
		setDragMoved(false)
		setStartPos({ x: e.clientX - offset.x, y: e.clientY - offset.y })
	}

	const handleMouseMove = (e: React.MouseEvent) => {
		const coords = getWorldCoords(e.clientX, e.clientY)
		setHoveredStar(findStarAt(coords.x, coords.y))
		if (!isDragging) return
		setDragMoved(true)
		setOffset({ x: e.clientX - startPos.x, y: e.clientY - startPos.y })
	}

	const handleMouseUp = (e: React.MouseEvent) => {
		setIsDragging(false)
		if (!dragMoved) {
			const coords = getWorldCoords(e.clientX, e.clientY)
			const clicked = findStarAt(coords.x, coords.y)
			if (clicked) setSelectedStar(clicked)
		}
	}

	return (
		<main className='min-h-screen bg-[#030712] text-slate-100 flex flex-col'>
			<Navbar />

			<div className='flex-1 p-4 md:p-6 max-w-7xl mx-auto w-full flex flex-col gap-4'>
				<div className='flex flex-wrap justify-between items-center bg-slate-900/90 border border-slate-800 p-4 rounded-2xl gap-3 backdrop-blur-xl shadow-xl'>
					<div className='flex flex-wrap items-center gap-2.5'>
						<button
							type='button'
							onClick={() => stepConstellation(-1)}
							disabled={viewAll || !showConstellationsOnCanvas}
							title='Предыдущее созвездие'
							className='p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 transition cursor-pointer'
						>
							<ChevronLeft className='w-5 h-5' />
						</button>

						<select
							disabled={viewAll || !showConstellationsOnCanvas}
							value={currentConstellation?.id || ''}
							onChange={e => {
								const found = filteredConstellations.find(
									c => String(c.id) === e.target.value,
								)
								if (found) setSelectedConstellation(found)
								setSelectedStar(null)
								resetView()
							}}
							className='bg-slate-950 border border-slate-700 text-white rounded-xl px-4 py-2.5 text-sm font-semibold outline-none focus:border-cyan-500 disabled:opacity-40'
						>
							{filteredConstellations.map(c => (
								<option key={c.id} value={c.id}>
									{c.name} ({c.latin})
								</option>
							))}
						</select>

						<button
							type='button'
							onClick={() => stepConstellation(1)}
							disabled={viewAll || !showConstellationsOnCanvas}
							title='Следующее созвездие'
							className='p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 border border-slate-700 transition cursor-pointer'
						>
							<ChevronRight className='w-5 h-5' />
						</button>

						{isAdmin &&
							currentConstellation &&
							!viewAll &&
							showConstellationsOnCanvas && (
								<button
									type='button'
									onClick={() =>
										handleDeleteConstellationFromMap(currentConstellation)
									}
									title='Удалить текущее созвездие'
									className='flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-800/70 transition cursor-pointer'
								>
									<Trash2 className='w-4 h-4' />
									<span>Удалить созвездие</span>
								</button>
							)}

						<button
							type='button'
							onClick={() => {
								setMapScope('all')
								const nextAll = !viewAll
								setViewAll(nextAll)
								setScale(nextAll ? 0.65 : 1)
								setOffset({ x: 0, y: 0 })
							}}
							className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
								mapScope === 'all' && viewAll
									? 'bg-cyan-500 text-slate-950 border-cyan-400'
									: mapScope === 'all'
										? 'bg-slate-950 text-cyan-300 border-cyan-500/40 hover:bg-cyan-950/60'
										: 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
							}`}
						>
							{viewAll ? (
								<Sparkles className='w-4 h-4' />
							) : (
								<Globe className='w-4 h-4' />
							)}
							<span>
								{mapScope === 'all' && viewAll
									? 'Показано всё небо'
									: 'Общая карта'}
							</span>
						</button>

						<button
							type='button'
							onClick={() => {
								setMapScope('constellations')
								setViewAll(true)
								setScale(0.65)
								setOffset({ x: 0, y: 0 })
							}}
							className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
								mapScope === 'constellations'
									? 'bg-cyan-500 text-slate-950 border-cyan-400'
									: 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
							}`}
						>
							<Compass className='w-4 h-4' />
							<span>Карта созвездий ({filteredConstellations.length})</span>
						</button>

						<button
							type='button'
							onClick={() => {
								setMapScope('stars')
								setViewAll(false)
								resetView()
							}}
							className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition border cursor-pointer ${
								mapScope === 'stars'
									? 'bg-amber-400 text-slate-950 border-amber-300'
									: 'bg-slate-950 text-amber-300 border-amber-400/40 hover:bg-amber-400/15'
							}`}
						>
							<Star className='w-4 h-4 fill-amber-400 text-amber-400' />
							<span>
								Карта одиночных звёзд ({filteredStandaloneStars.length})
							</span>
						</button>

						<div className='flex items-center gap-1.5 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5'>
							<Calendar className='w-4 h-4 text-cyan-400 shrink-0' />
							<select
								value={selectedDate}
								onChange={e => setSelectedDate(e.target.value)}
								className='bg-transparent text-xs text-white outline-none cursor-pointer'
							>
								<option value='all' className='bg-slate-900'>
									Все даты
								</option>
								{dateSlots.map(slot => (
									<option
										key={slot.id}
										value={slot.date}
										className='bg-slate-900'
									>
										{slot.date} — {slot.title}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className='text-xs font-mono text-slate-400 bg-slate-950 px-3.5 py-2 rounded-xl border border-slate-800'>
						Масштаб:{' '}
						<span className='text-cyan-400 font-bold'>
							{Math.round(scale * 100)}%
						</span>
					</div>
				</div>

				{activeDateSlot && (
					<div className='bg-slate-900/80 border border-cyan-500/30 px-4 py-2.5 rounded-xl text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2'>
						<span>
							<strong className='text-cyan-300 font-mono'>
								{activeDateSlot.date}
							</strong>{' '}
							- {activeDateSlot.title}
							{activeDateSlot.visibilityWindow
								? ` (${activeDateSlot.visibilityWindow})`
								: ''}
						</span>
						<button
							type='button'
							onClick={() => setSelectedDate('all')}
							className='text-cyan-300 hover:underline font-semibold cursor-pointer'
						>
							Сбросить дату
						</button>
					</div>
				)}

				<div className='relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow-2xl'>
					<canvas
						ref={canvasRef}
						onMouseDown={handleMouseDown}
						onMouseMove={handleMouseMove}
						onMouseUp={handleMouseUp}
						onMouseLeave={() => setIsDragging(false)}
						onWheel={e => {
							e.preventDefault()
							e.deltaY < 0 ? zoomIn() : zoomOut()
						}}
						style={{
							cursor: hoveredStar
								? 'pointer'
								: isDragging
									? 'grabbing'
									: 'grab',
						}}
						className='w-full h-[640px] block'
					/>

					<div className='absolute bottom-5 right-5 flex flex-col gap-2.5 z-20'>
						<div className='flex flex-col bg-slate-900/95 border border-slate-700 rounded-2xl overflow-hidden shadow-2xl backdrop-blur-xl'>
							<button
								type='button'
								onClick={zoomIn}
								title='Приблизить'
								className='p-3.5 hover:bg-cyan-500/20 text-white hover:text-cyan-300 border-b border-slate-800 transition flex items-center justify-center cursor-pointer'
							>
								<Plus className='w-6 h-6' />
							</button>
							<button
								type='button'
								onClick={resetView}
								title='Вернуть в центр'
								className='p-3.5 hover:bg-cyan-500/20 text-cyan-400 border-b border-slate-800 transition flex items-center justify-center cursor-pointer'
							>
								<LocateFixed className='w-6 h-6' />
							</button>
							<button
								type='button'
								onClick={zoomOut}
								title='Отдалить'
								className='p-3.5 hover:bg-cyan-500/20 text-white hover:text-cyan-300 transition flex items-center justify-center cursor-pointer'
							>
								<Minus className='w-6 h-6' />
							</button>
						</div>

						<div className='grid grid-cols-3 gap-1 bg-slate-900/95 border border-slate-700 p-2 rounded-2xl shadow-2xl backdrop-blur-xl'>
							<div />
							<button
								type='button'
								onClick={() => panBy(0, 90)}
								title='Сдвинуть вверх'
								className='p-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500/25 text-white flex items-center justify-center cursor-pointer'
							>
								<ChevronUp className='w-5 h-5' />
							</button>
							<div />
							<button
								type='button'
								onClick={() => panBy(90, 0)}
								title='Сдвинуть влево'
								className='p-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500/25 text-white flex items-center justify-center cursor-pointer'
							>
								<ChevronLeft className='w-5 h-5' />
							</button>
							<button
								type='button'
								onClick={resetView}
								title='Центр'
								className='p-2.5 rounded-xl bg-slate-950 text-[11px] font-mono text-cyan-400 flex items-center justify-center cursor-pointer'
							>
								0,0
							</button>
							<button
								type='button'
								onClick={() => panBy(-90, 0)}
								title='Сдвинуть вправо'
								className='p-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500/25 text-white flex items-center justify-center cursor-pointer'
							>
								<ChevronRight className='w-5 h-5' />
							</button>
							<div />
							<button
								type='button'
								onClick={() => panBy(0, -90)}
								title='Сдвинуть вниз'
								className='p-2.5 rounded-xl bg-slate-800 hover:bg-cyan-500/25 text-white flex items-center justify-center cursor-pointer'
							>
								<ChevronDown className='w-5 h-5' />
							</button>
							<div />
						</div>
					</div>

					{selectedStar && (
						<div className='absolute top-5 right-5 w-80 bg-slate-900/95 border border-cyan-500/50 p-5 rounded-2xl shadow-2xl backdrop-blur-xl z-20'>
							<div className='flex justify-between items-start mb-3'>
								<div>
									<span className='text-[11px] uppercase tracking-wider font-mono text-cyan-400 block mb-0.5'>
										{selectedStar.constellationName}
									</span>
									<h3 className='text-xl font-extrabold text-white flex items-center gap-2'>
										<Star className='w-5 h-5 text-amber-400 fill-amber-400' />
										<span>{selectedStar.name}</span>
									</h3>
								</div>
								<button
									type='button'
									onClick={() => setSelectedStar(null)}
									className='text-slate-400 hover:text-white bg-slate-800 p-1.5 rounded-lg cursor-pointer'
								>
									<X className='w-4 h-4' />
								</button>
							</div>

							<div className='space-y-2 text-xs border-t border-slate-800 pt-3'>
								<div className='flex justify-between'>
									<span className='text-slate-400'>Обозначение:</span>
									<span className='text-cyan-300 font-mono'>
										{selectedStar.latin ||
											selectedStar.constellationLatin ||
											'—'}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-slate-400'>Тип звезды:</span>
									<span className='text-amber-300 font-semibold'>
										{selectedStar.type || 'Главная последовательность'}
									</span>
								</div>
								<div className='flex justify-between'>
									<span className='text-slate-400'>Параметр:</span>
									<span className='text-cyan-300 font-mono'>
										{selectedStar.distance || '~150 св. лет'}
									</span>
								</div>
							</div>

							<p className='text-slate-300 text-xs leading-relaxed mt-3 pt-3 border-t border-slate-800/80'>
								{selectedStar.description ||
									selectedStar.info ||
									`${selectedStar.name} — звезда на карте ночного неба. Нажмите на другую звезду, чтобы сравнить.`}
							</p>

							{isAdmin && (
								<button
									type='button'
									onClick={() => handleDeleteStarFromMap(selectedStar)}
									className='mt-4 w-full py-2 px-3 rounded-xl bg-rose-950/70 hover:bg-rose-900 text-rose-200 border border-rose-800/70 text-xs font-bold flex items-center justify-center gap-1.5 transition cursor-pointer'
								>
									<Trash2 className='w-3.5 h-3.5' />
									<span>Удалить звезду с карты</span>
								</button>
							)}
						</div>
					)}

					<div className='hidden sm:block absolute bottom-5 left-5 bg-slate-900/90 border border-slate-800 px-4 py-2.5 rounded-xl text-xs text-slate-300 pointer-events-none backdrop-blur-md'>
						Нажмите на звезду для справки • Золотистые метки «★» — одиночные
						звёзды вне созвездий
					</div>
				</div>
			</div>
		</main>
	)
}
