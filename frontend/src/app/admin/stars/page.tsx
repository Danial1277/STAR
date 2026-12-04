'use client'
import { useState, useEffect, useMemo, useRef } from 'react'
import Navbar from '@/components/Navbar'
import {
	Sparkles,
	Plus,
	Trash2,
	Star,
	Pencil,
	Save,
	X,
	Compass,
	Link2,
	Eraser,
	RotateCcw,
	Search,
	Move,
	UserPlus,
	List,
	PenTool,
	ZoomIn,
	ZoomOut,
	ArrowUp,
	ArrowDown,
	ArrowLeft,
	ArrowRight,
} from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'
const SEASONS = ['Зима', 'Весна', 'Лето', 'Осень']

const KNOWN_STAR_PROFILES: Record<
	string,
	{
		latin: string
		magnitude: number
		season: string
		description: string
	}
> = {
	сириус: {
		latin: 'Alpha Canis Majoris',
		magnitude: -1.46,
		season: 'Зима',
		description: 'Самая яркая звезда ночного неба в созвездии Большого Пса.',
	},
	вега: {
		latin: 'Alpha Lyrae',
		magnitude: 0.03,
		season: 'Лето',
		description:
			'Яркая голубоватая звезда созвездия Лиры из астеризма Летний треугольник.',
	},
	арктур: {
		latin: 'Alpha Bootis',
		magnitude: -0.05,
		season: 'Весна',
		description: 'Яркий оранжевый гигант в созвездии Волопаса.',
	},
	дубхе: {
		latin: 'Alpha Ursae Majoris',
		magnitude: 1.79,
		season: 'Весна',
		description:
			'Одна из двух «указательных» звёзд Большого Ковша, ведущих к Полярной.',
	},
	мерак: {
		latin: 'Beta Ursae Majoris',
		magnitude: 2.37,
		season: 'Весна',
		description: 'Звезда Большого Ковша в созвездии Большой Медведицы.',
	},
	алиот: {
		latin: 'Epsilon Ursae Majoris',
		magnitude: 1.77,
		season: 'Весна',
		description:
			'Самая яркая звезда созвездия Большой Медведицы в ручке Ковша.',
	},
	алькаид: {
		latin: 'Eta Ursae Majoris',
		magnitude: 1.86,
		season: 'Весна',
		description: 'Крайняя звезда ручки Ковша в созвездии Большой Медведицы.',
	},
	бетельгейзе: {
		latin: 'Alpha Orionis',
		magnitude: 0.5,
		season: 'Зима',
		description: 'Красный сверхгигант в правом плече созвездия Ориона.',
	},
	ригель: {
		latin: 'Beta Orionis',
		magnitude: 0.13,
		season: 'Зима',
		description: 'Яркий бело-голубой сверхгигант в созвездии Ориона.',
	},
	альтаир: {
		latin: 'Alpha Aquilae',
		magnitude: 0.77,
		season: 'Лето',
		description: 'Яркая звезда созвездия Орла, вершина Летнего треугольника.',
	},
	денеб: {
		latin: 'Alpha Cygni',
		magnitude: 1.25,
		season: 'Лето',
		description: 'Сверхгигант в хвосте Лебедя, вершина Летнего треугольника.',
	},
	альдебаран: {
		latin: 'Alpha Tauri',
		magnitude: 0.85,
		season: 'Зима',
		description: 'Оранжевый гигант в созвездии Тельца.',
	},
	капелла: {
		latin: 'Alpha Aurigae',
		magnitude: 0.08,
		season: 'Зима',
		description: 'Яркая жёлтая звезда в созвездии Возничего.',
	},
	спика: {
		latin: 'Alpha Virginis',
		magnitude: 1.04,
		season: 'Весна',
		description: 'Яркая двойная звезда в созвездии Девы.',
	},
	антарес: {
		latin: 'Alpha Scorpii',
		magnitude: 1.06,
		season: 'Лето',
		description: 'Красный сверхгигант в сердце созвездия Скорпиона.',
	},
	полярная: {
		latin: 'Alpha Ursae Minoris',
		magnitude: 1.98,
		season: 'Осень',
		description:
			'Главный ориентир северного направления в созвездии Малой Медведицы.',
	},
	фомальгаут: {
		latin: 'Alpha Piscis Austrini',
		magnitude: 1.16,
		season: 'Осень',
		description: 'Яркая звезда осеннего неба в созвездии Южной Рыбы.',
	},
	регул: {
		latin: 'Alpha Leonis',
		magnitude: 1.35,
		season: 'Весна',
		description: 'Яркая голубовато-белая звезда в созвездии Льва.',
	},
}

const DEFAULT_CATALOG_STARS = Object.entries(KNOWN_STAR_PROFILES).map(
	([key, profile], idx) => ({
		id: 200 + idx,
		name: key.charAt(0).toUpperCase() + key.slice(1),
		latin: profile.latin,
		magnitude: profile.magnitude,
		season: profile.season,
		description: profile.description,
	}),
)

const isPlaceholderStarName = (val: unknown): boolean => {
	const s = String(val || '')
		.trim()
		.toLowerCase()
	return /^star[\s_-]*\d*$/i.test(s)
}

const enrichStarRecord = (
	rawStar: any,
	fallbackSeason = 'Зима',
	idSeed = 1,
) => {
	const cleanName = String(rawStar?.name || '').trim()
	const lookup = KNOWN_STAR_PROFILES[cleanName.toLowerCase()]
	return {
		id:
			rawStar?.id ??
			rawStar?.starId ??
			`star-${idSeed}-${cleanName.toLowerCase()}`,
		name: cleanName,
		latin: String(rawStar?.latin || lookup?.latin || '').trim(),
		magnitude: Number(
			rawStar?.magnitude ?? rawStar?.mag ?? lookup?.magnitude ?? 1.5,
		),
		season: String(
			rawStar?.season || lookup?.season || fallbackSeason || 'Зима',
		),
		description: String(
			rawStar?.description ||
			lookup?.description ||
			`Звезда каталога (${cleanName}).`,
		).trim(),
	}
}

const buildMergedStarCatalog = (apiStars: any[], constellations: any[]): any[] => {
	const mapByName = new Map<string, any>()

	for (const st of DEFAULT_CATALOG_STARS) {
		mapByName.set(st.name.toLowerCase(), { ...st })
	}

	if (Array.isArray(constellations)) {
		constellations.forEach((c, cIdx) => {
			const cSeason = c?.season || 'Зима'
			const cStars = Array.isArray(c?.stars) ? c.stars : []
			cStars.forEach((st: any, sIdx: number) => {
				if (!st || isPlaceholderStarName(st.name)) return
				const enriched = enrichStarRecord(
					{
						...st,
						description:
							st?.description ||
							KNOWN_STAR_PROFILES[String(st?.name || '').trim().toLowerCase()]
								?.description ||
							`Входит в созвездие «${c?.name || 'без названия'}».`,
					},
					cSeason,
					300 + cIdx * 50 + sIdx,
				)
				if (!enriched.name) return
				const key = enriched.name.toLowerCase()
				const prev = mapByName.get(key)
				mapByName.set(key, {
					...prev,
					...enriched,
					id: st?.starId ?? st?.id ?? prev?.id ?? enriched.id,
					latin: enriched.latin || prev?.latin || '',
					description:
						st?.description || prev?.description || enriched.description,
				})
			})
		})
	}

	if (Array.isArray(apiStars)) {
		apiStars.forEach((st: any, idx: number) => {
			if (!st || isPlaceholderStarName(st.name)) return
			const enriched = enrichStarRecord(st, st?.season || 'Зима', 600 + idx)
			if (!enriched.name) return
			const key = enriched.name.toLowerCase()
			const prev = mapByName.get(key)
			mapByName.set(key, {
				...prev,
				...enriched,
				id: st?.id ?? prev?.id ?? enriched.id,
				latin: enriched.latin || prev?.latin || '',
				description: enriched.description || prev?.description || '',
			})
		})
	}

	return Array.from(mapByName.values())
}

const getConstellationsForStar = (
	star: any,
	constellations: any[],
): { id: number; name: string; latin?: string }[] => {
	if (!star || !Array.isArray(constellations)) return []
	const targetName = String(star?.name || '')
		.trim()
		.toLowerCase()
	const targetIds = new Set(
		[star?.id, star?.starId]
			.filter(v => v !== undefined && v !== null)
			.map(v => String(v)),
	)

	const matched: { id: number; name: string; latin?: string }[] = []
	for (const c of constellations) {
		const cStars = Array.isArray(c?.stars) ? c.stars : []
		const belongs = cStars.some((cs: any) => {
			const csName = String(cs?.name || '')
				.trim()
				.toLowerCase()
			const csIds = [cs?.id, cs?.starId]
				.filter(v => v !== undefined && v !== null)
				.map(v => String(v))
			const idMatch = csIds.some(id => targetIds.has(id))
			const nameMatch = Boolean(targetName && csName && targetName === csName)
			return idMatch || nameMatch
		})
		if (belongs) {
			matched.push({
				id: Number(c.id),
				name: String(c.name || `Созвездие #${c.id}`),
				latin: c.latin ? String(c.latin) : undefined,
			})
		}
	}
	return matched
}

interface CanvasStar {
	id: number
	starId?: number | string
	name: string
	latin?: string
	magnitude?: number
	season?: string
	description?: string
	x: number
	y: number
	mag?: number
}

type CanvasLine = [number, number]

const fitStarsToScheme = (
	rawStars: any[],
	fallbackSeason = 'Зима',
): CanvasStar[] => {
	if (!Array.isArray(rawStars) || rawStars.length === 0) return []
	const parsed = rawStars.map((st, i) => {
		const info = enrichStarRecord(st, fallbackSeason, i + 1)
		const rawX = Number(st?.x)
		const rawY = Number(st?.y)
		return {
			id: Number(st?.id ?? i + 1),
			starId: st?.starId ?? info.id,
			name: info.name || `Звезда ${i + 1}`,
			latin: info.latin,
			magnitude: info.magnitude,
			season: info.season,
			description: info.description,
			rawX: Number.isFinite(rawX) ? rawX : 25 + ((i * 20) % 50),
			rawY: Number.isFinite(rawY) ? rawY : 25 + ((i * 22) % 50),
			mag: Number(st?.mag ?? st?.magnitude ?? info.magnitude ?? 1.5),
		}
	})

	if (parsed.length === 1) {
		return [
			{
				...parsed[0],
				x: 50,
				y: 50,
			},
		]
	}

	const minX = Math.min(...parsed.map(p => p.rawX))
	const maxX = Math.max(...parsed.map(p => p.rawX))
	const minY = Math.min(...parsed.map(p => p.rawY))
	const maxY = Math.max(...parsed.map(p => p.rawY))

	const needsFit =
		minX < 5 ||
		maxX > 95 ||
		minY < 5 ||
		maxY > 95 ||
		maxX - minX < 15 ||
		maxY - minY < 15

	if (!needsFit) {
		return parsed.map(({ rawX, rawY, ...rest }) => ({
			...rest,
			x: Math.round(rawX * 10) / 10,
			y: Math.round(rawY * 10) / 10,
		}))
	}

	const spanX = Math.max(1, maxX - minX)
	const spanY = Math.max(1, maxY - minY)

	return parsed.map(({ rawX, rawY, ...rest }) => {
		const normX = 16 + ((rawX - minX) / spanX) * 68
		const normY = 18 + ((rawY - minY) / spanY) * 64
		return {
			...rest,
			x: Math.round(normX * 10) / 10,
			y: Math.round(normY * 10) / 10,
		}
	})
}

const buildStandaloneStarScheme = (
	star: any,
	catalogStars: any[],
): { stars: CanvasStar[]; lines: CanvasLine[] } => {
	const centerInfo = enrichStarRecord(star)
	const safeCatalog = Array.isArray(catalogStars) ? catalogStars : []
	const neighbors = safeCatalog
		.filter(
			c =>
				String(c?.name || '')
					.trim()
					.toLowerCase() !== centerInfo.name.toLowerCase(),
		)
		.slice(0, 4)

	const ringOffsets = [
		{ dx: -24, dy: -18 },
		{ dx: 25, dy: -15 },
		{ dx: -22, dy: 20 },
		{ dx: 24, dy: 19 },
	]

	const stars: CanvasStar[] = [
		{
			id: 1,
			starId: star?.id,
			name: centerInfo.name || 'Звезда',
			latin: centerInfo.latin,
			magnitude: centerInfo.magnitude,
			season: centerInfo.season,
			description: centerInfo.description,
			x: 50,
			y: 50,
			mag: centerInfo.magnitude,
		},
	]

	neighbors.forEach((nb, idx) => {
		const info = enrichStarRecord(nb, centerInfo.season, 10 + idx)
		const off = ringOffsets[idx % ringOffsets.length]
		stars.push({
			id: 2 + idx,
			starId: nb?.id,
			name: info.name,
			latin: info.latin,
			magnitude: info.magnitude,
			season: info.season,
			description: info.description,
			x: Math.round((50 + off.dx) * 10) / 10,
			y: Math.round((50 + off.dy) * 10) / 10,
			mag: info.magnitude,
		})
	})

	const lines: CanvasLine[] = []
	for (let i = 1; i < stars.length; i++) {
		lines.push([0, i])
	}
	if (stars.length >= 3) lines.push([1, 2])
	if (stars.length >= 4) lines.push([2, 3])
	if (stars.length >= 5) lines.push([3, 4])

	return { stars, lines }
}

interface StarSchemeModalProps {
	star: any | null
	constellations: any[]
	catalogStars: any[]
	onClose: () => void
	onAttachToConstellation: (star: any, constellationId: number) => Promise<void>
}

function StarSchemeModal({
	star,
	constellations,
	catalogStars,
	onClose,
	onAttachToConstellation,
}: StarSchemeModalProps) {
	const safeConstellations = useMemo(
		() => (Array.isArray(constellations) ? constellations : []),
		[constellations],
	)

	const memberConstellations = useMemo(() => {
		if (!star) return []
		const targetName = String(star?.name || '')
			.trim()
			.toLowerCase()
		const targetIds = new Set(
			[star?.id, star?.starId]
				.filter(v => v !== undefined && v !== null)
				.map(v => String(v)),
		)
		return safeConstellations.filter(c => {
			const cStars = Array.isArray(c?.stars) ? c.stars : []
			return cStars.some((cs: any) => {
				const csName = String(cs?.name || '')
					.trim()
					.toLowerCase()
				const csIds = [cs?.id, cs?.starId]
					.filter(v => v !== undefined && v !== null)
					.map(v => String(v))
				return (
					csIds.some(id => targetIds.has(id)) ||
					Boolean(targetName && csName && targetName === csName)
				)
			})
		})
	}, [star, safeConstellations])

	const [selectedConstId, setSelectedConstId] = useState<string>('own')
	const [attaching, setAttaching] = useState(false)
	const [zoom, setZoom] = useState(1)
	const [panX, setPanX] = useState(0)
	const [panY, setPanY] = useState(0)

	useEffect(() => {
		if (!star) return
		setZoom(1)
		setPanX(0)
		setPanY(0)
		if (memberConstellations.length > 0) {
			setSelectedConstId(String(memberConstellations[0].id))
		} else {
			setSelectedConstId('own')
		}
	}, [star, memberConstellations])

	useEffect(() => {
		if (!star) return
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', handleKey)
		return () => window.removeEventListener('keydown', handleKey)
	}, [star, onClose])

	const activeConstellation = useMemo(() => {
		if (!star || selectedConstId === 'own') return null
		return (
			safeConstellations.find(
				c => String(c.id) === String(selectedConstId),
			) || null
		)
	}, [star, safeConstellations, selectedConstId])

	const schemeData = useMemo(() => {
		if (!star) {
			return {
				stars: [] as CanvasStar[],
				lines: [] as CanvasLine[],
			}
		}
		if (!activeConstellation) {
			return buildStandaloneStarScheme(star, catalogStars)
		}
		const fittedStars = fitStarsToScheme(
			activeConstellation.stars || [],
			activeConstellation.season || 'Зима',
		)
		const lines: CanvasLine[] = []
		if (Array.isArray(activeConstellation.lines)) {
			for (const pair of activeConstellation.lines) {
				if (!Array.isArray(pair) || pair.length < 2) continue
				const a = Number(pair[0])
				const b = Number(pair[1])
				if (
					!Number.isNaN(a) &&
					!Number.isNaN(b) &&
					fittedStars[a] &&
					fittedStars[b] &&
					a !== b
				) {
					lines.push([a, b])
				}
			}
		}
		return { stars: fittedStars, lines }
	}, [star, activeConstellation, catalogStars])

	const schemeStars = Array.isArray(schemeData?.stars) ? schemeData.stars : []
	const schemeLines = Array.isArray(schemeData?.lines) ? schemeData.lines : []

	if (!star) return null

	const isTargetStar = (st: CanvasStar) => {
		const targetName = String(star?.name || '')
			.trim()
			.toLowerCase()
		const targetIds = new Set(
			[star?.id, star?.starId]
				.filter(v => v !== undefined && v !== null)
				.map(v => String(v)),
		)
		const stIds = [st?.id, st?.starId]
			.filter(v => v !== undefined && v !== null)
			.map(v => String(v))
		return (
			stIds.some(id => targetIds.has(id)) ||
			Boolean(
				targetName &&
				String(st?.name || '')
					.trim()
					.toLowerCase() === targetName,
			)
		)
	}

	const alreadyInSelected = activeConstellation
		? schemeStars.some(isTargetStar)
		: false

	const stepPan = 10
	const handleZoomIn = () =>
		setZoom(z => Math.min(2.5, Math.round((z + 0.25) * 100) / 100))
	const handleZoomOut = () =>
		setZoom(z => Math.max(0.6, Math.round((z - 0.25) * 100) / 100))
	const handleResetView = () => {
		setZoom(1)
		setPanX(0)
		setPanY(0)
	}

	const handleAttach = async () => {
		if (!activeConstellation) return
		setAttaching(true)
		await onAttachToConstellation(star, Number(activeConstellation.id))
		setAttaching(false)
	}

	return (
		<div
			className='fixed inset-0 z-[70] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'
			onClick={onClose}
		>
			<div
				className='w-full max-w-2xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl p-6 space-y-4'
				onClick={e => e.stopPropagation()}
			>
				<div className='flex items-center justify-between border-b border-slate-800 pb-3'>
					<div className='space-y-0.5'>
						<h2 className='text-base font-bold text-white flex items-center gap-2'>
							<Star className='w-4 h-4 text-amber-400' />
							<span>Схема звезды: {star.name}</span>
						</h2>
						<p className='text-xs text-slate-400'>
							{memberConstellations.length > 0
								? `Участвует в созвездиях: ${memberConstellations.map(c => c.name).join(', ')}`
								: 'Показана собственная схема окрестности звезды'}
						</p>
					</div>
					<button
						type='button'
						onClick={onClose}
						className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer'
					>
						<X className='w-4 h-4' />
					</button>
				</div>

				<div className='flex flex-wrap items-center justify-between gap-2'>
					<div className='flex items-center gap-2'>
						<label className='text-xs text-slate-400'>Режим схемы:</label>
						<select
							value={selectedConstId}
							onChange={e => {
								setSelectedConstId(e.target.value)
								handleResetView()
							}}
							className='bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3 py-1.5 text-xs text-white outline-none'
						>
							<option value='own'>Схема звезды ({star.name})</option>
							{safeConstellations.map(c => (
								<option key={c.id} value={String(c.id)}>
									#{c.id} {c.name} ({c.latin})
								</option>
							))}
						</select>
					</div>

					{activeConstellation && !alreadyInSelected && (
						<button
							type='button'
							disabled={attaching}
							onClick={handleAttach}
							className='inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer disabled:opacity-60'
						>
							<Plus className='w-3.5 h-3.5' />
							<span>
								{attaching ? 'Добавление...' : 'Добавить звезду в созвездие'}
							</span>
						</button>
					)}
				</div>

				<div className='flex flex-wrap items-center justify-between gap-2 bg-slate-950/90 border border-slate-800 px-3 py-2 rounded-xl'>
					<div className='flex items-center gap-1'>
						<button
							type='button'
							onClick={handleZoomIn}
							title='Приблизить'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ZoomIn className='w-3.5 h-3.5' />
						</button>
						<button
							type='button'
							onClick={handleZoomOut}
							title='Отдалить'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ZoomOut className='w-3.5 h-3.5' />
						</button>
						<span className='text-[11px] font-mono text-cyan-300 px-1.5'>
							{Math.round(zoom * 100)}%
						</span>
					</div>

					<div className='flex items-center gap-1'>
						<button
							type='button'
							onClick={() => setPanX(x => x - stepPan)}
							title='Влево'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ArrowLeft className='w-3.5 h-3.5' />
						</button>
						<button
							type='button'
							onClick={() => setPanY(y => y - stepPan)}
							title='Вверх'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ArrowUp className='w-3.5 h-3.5' />
						</button>
						<button
							type='button'
							onClick={() => setPanY(y => y + stepPan)}
							title='Вниз'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ArrowDown className='w-3.5 h-3.5' />
						</button>
						<button
							type='button'
							onClick={() => setPanX(x => x + stepPan)}
							title='Вправо'
							className='p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-800 cursor-pointer'
						>
							<ArrowRight className='w-3.5 h-3.5' />
						</button>
						<button
							type='button'
							onClick={handleResetView}
							title='Сбросить вид'
							className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-[11px] font-semibold text-slate-300 border border-slate-800 cursor-pointer ml-1'
						>
							<RotateCcw className='w-3 h-3' />
							<span>Центр</span>
						</button>
					</div>
				</div>

				<div className='relative rounded-xl overflow-hidden border border-slate-800 bg-[#020617]'>
					<svg viewBox='0 0 100 100' className='w-full h-72 select-none block'>
						{[20, 40, 60, 80].map(pos => (
							<g key={pos}>
								<line
									x1={pos}
									y1={0}
									x2={pos}
									y2={100}
									stroke='#0f172a'
									strokeWidth='0.3'
								/>
								<line
									x1={0}
									y1={pos}
									x2={100}
									y2={pos}
									stroke='#0f172a'
									strokeWidth='0.3'
								/>
							</g>
						))}

						<g
							transform={`translate(${50 + panX}, ${50 + panY}) scale(${zoom}) translate(-50, -50)`}
						>
							{schemeLines.map(([a, b], idx) => {
								const starA = schemeStars[a]
								const starB = schemeStars[b]
								if (!starA || !starB) return null
								return (
									<line
										key={`scheme-line-${idx}`}
										x1={starA.x}
										y1={starA.y}
										x2={starB.x}
										y2={starB.y}
										stroke='#38bdf8'
										strokeWidth='0.6'
										strokeOpacity='0.85'
									/>
								)
							})}

							{schemeStars.map((st, idx) => {
								const highlighted = isTargetStar(st)
								const radius = Math.max(
									1.3,
									2.3 - Number(st.mag ?? 1.5) * 0.2,
								)
								return (
									<g key={`scheme-star-${st.id}-${idx}`}>
										{highlighted && (
											<circle
												cx={st.x}
												cy={st.y}
												r={radius + 1.8}
												fill='none'
												stroke='#fbbf24'
												strokeWidth='0.6'
											/>
										)}
										<circle
											cx={st.x}
											cy={st.y}
											r={highlighted ? radius + 0.5 : radius}
											fill={highlighted ? '#fbbf24' : '#f8fafc'}
										/>
										<text
											x={st.x + 1.8}
											y={st.y - 1.2}
											fill={highlighted ? '#fde68a' : '#cbd5e1'}
											fontSize={highlighted ? '3.1' : '2.6'}
											fontFamily='monospace'
										>
											{st.name}
										</text>
									</g>
								)
							})}
						</g>
					</svg>
				</div>

				<div className='flex items-center justify-between text-xs text-slate-400'>
					<span>
						Схема:{' '}
						<strong className='text-white'>
							{activeConstellation
								? `${activeConstellation.name} (${activeConstellation.latin})`
								: `Окрестность звезды «${star.name}»`}
						</strong>
					</span>
					<span>
						Звёзд: <strong className='text-white'>{schemeStars.length}</strong> •
						Линий: <strong className='text-cyan-300'>{schemeLines.length}</strong>
					</span>
				</div>
			</div>
		</div>
	)
}

interface StarFormModalProps {
	isOpen: boolean
	editingStar: any | null
	memberConstellations: { id: number; name: string; latin?: string }[]
	onClose: () => void
	onSaved: (savedStar: any, isEdit: boolean) => void
	userRole?: string
}

function StarFormModal({
	isOpen,
	editingStar,
	memberConstellations,
	onClose,
	onSaved,
	userRole = 'admin',
}: StarFormModalProps) {
	const [name, setName] = useState('')
	const [latin, setLatin] = useState('')
	const [magnitude, setMagnitude] = useState('1.0')
	const [season, setSeason] = useState('Зима')
	const [description, setDescription] = useState('')
	const [submitting, setSubmitting] = useState(false)
	const [errorMsg, setErrorMsg] = useState('')

	useEffect(() => {
		if (!isOpen) return
		if (editingStar) {
			const enriched = enrichStarRecord(editingStar)
			setName(enriched.name)
			setLatin(enriched.latin)
			setMagnitude(String(enriched.magnitude))
			setSeason(enriched.season)
			setDescription(enriched.description)
		} else {
			setName('')
			setLatin('')
			setMagnitude('1.0')
			setSeason('Зима')
			setDescription('')
		}
		setErrorMsg('')
	}, [isOpen, editingStar])

	useEffect(() => {
		if (!isOpen) return
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', handleKey)
		return () => window.removeEventListener('keydown', handleKey)
	}, [isOpen, onClose])

	if (!isOpen) return null

	const hasBackendId =
		editingStar &&
		editingStar.id != null &&
		!String(editingStar.id).startsWith('star-')

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!name.trim()) {
			setErrorMsg('Введите название звезды')
			return
		}
		setSubmitting(true)
		setErrorMsg('')

		const payload = {
			name: name.trim(),
			latin: latin.trim(),
			magnitude: Number(magnitude) || 1.0,
			season,
			description: description.trim(),
		}

		const url = hasBackendId
			? `${API_BASE}/api/stars/${editingStar.id}`
			: `${API_BASE}/api/stars`
		const method = hasBackendId ? 'PUT' : 'POST'

		try {
			const res = await fetch(url, {
				method,
				headers: {
					'Content-Type': 'application/json',
					'x-user-role': userRole || 'admin',
				},
				body: JSON.stringify(payload),
			})
			const data = await res.json().catch(() => null)
			if (!res.ok) {
				setErrorMsg(data?.detail || 'Не удалось сохранить звезду')
				setSubmitting(false)
				return
			}

			setSubmitting(false)
			onSaved(
				data?.item || {
					...(editingStar || {}),
					...payload,
					id: data?.item?.id ?? editingStar?.id ?? `star-${Date.now()}`,
				},
				Boolean(editingStar),
			)
			onClose()
		} catch {
			setErrorMsg('Нет связи с сервером')
			setSubmitting(false)
		}
	}

	return (
		<div
			className='fixed inset-0 z-[60] bg-black/75 backdrop-blur-xs flex items-center justify-center p-4'
			onClick={onClose}
		>
			<div
				className='w-full max-w-lg bg-slate-900 border border-amber-500/40 rounded-2xl shadow-2xl p-6 space-y-4'
				onClick={e => e.stopPropagation()}
			>
				<div className='flex items-center justify-between border-b border-slate-800 pb-3'>
					<div className='flex items-center gap-2'>
						<Sparkles className='w-5 h-5 text-amber-400' />
						<h2 className='text-base font-bold text-white'>
							{editingStar
								? `Редактирование звезды: ${editingStar.name}`
								: 'Создание звезды'}
						</h2>
					</div>
					<button
						type='button'
						onClick={onClose}
						className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer'
					>
						<X className='w-4 h-4' />
					</button>
				</div>

				{editingStar && (
					<div className='bg-slate-950/90 border border-slate-800 rounded-xl px-3.5 py-2 text-xs'>
						<span className='text-slate-400 mr-2'>Созвездия:</span>
						{memberConstellations.length > 0 ? (
							<span className='text-cyan-300 font-medium'>
								{memberConstellations
									.map(c => `#${c.id} ${c.name}`)
									.join(', ')}
							</span>
						) : (
							<span className='text-slate-500'>
								Не состоит ни в одном созвездии
							</span>
						)}
					</div>
				)}

				{errorMsg && (
					<div className='bg-rose-500/15 border border-rose-500/40 text-rose-200 px-3.5 py-2 rounded-xl text-xs'>
						{errorMsg}
					</div>
				)}

				<form onSubmit={handleSubmit} className='space-y-3'>
					<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Название звезды *
							</label>
							<input
								type='text'
								autoFocus
								required
								placeholder='Например: Сириус'
								value={name}
								onChange={e => setName(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Латинское название
							</label>
							<input
								type='text'
								placeholder='Alpha Canis Majoris'
								value={latin}
								onChange={e => setLatin(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							/>
						</div>
					</div>

					<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Звёздная величина (mag)
							</label>
							<input
								type='number'
								step='0.1'
								value={magnitude}
								onChange={e => setMagnitude(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Сезон
							</label>
							<select
								value={season}
								onChange={e => setSeason(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							>
								{SEASONS.map(s => (
									<option key={s} value={s}>
										{s}
									</option>
								))}
							</select>
						</div>
					</div>

					<div>
						<label className='text-[11px] text-slate-400 block mb-1'>
							Описание или заметки
						</label>
						<textarea
							rows={2}
							placeholder='Описание или заметки о звезде...'
							value={description}
							onChange={e => setDescription(e.target.value)}
							className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
						/>
					</div>

					<div className='flex justify-end gap-2 pt-2'>
						<button
							type='button'
							onClick={onClose}
							className='px-4 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer'
						>
							Отмена
						</button>
						<button
							type='submit'
							disabled={submitting}
							className='inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer disabled:opacity-60'
						>
							<Save className='w-4 h-4' />
							<span>
								{submitting
									? 'Сохранение...'
									: editingStar
										? 'Сохранить изменения'
										: 'Создать звезду'}
							</span>
						</button>
					</div>
				</form>
			</div>
		</div>
	)
}

interface ConstellationModalProps {
	isOpen: boolean
	editingId: number | null
	initialData: {
		name: string
		latin: string
		season: string
		description: string
		startMonth: number
		startDay: number
		endMonth: number
		endDay: number
	}
	onClose: () => void
	onSaved: (message: string) => void
	starsList: CanvasStar[]
	linesList: CanvasLine[]
	onAddStar: (star: any) => void
	onRemoveStar: (idx: number) => void
	onEditStarInConstellation: (star: CanvasStar, idx: number) => void
	catalogStars: any[]
	allConstellations: any[]
	userRole?: string
}

function ConstellationModal({
	isOpen,
	editingId,
	initialData,
	onClose,
	onSaved,
	starsList,
	linesList,
	onAddStar,
	onRemoveStar,
	onEditStarInConstellation,
	catalogStars,
	allConstellations,
	userRole = 'admin',
}: ConstellationModalProps) {
	const [name, setName] = useState(initialData.name)
	const [latin, setLatin] = useState(initialData.latin)
	const [season, setSeason] = useState(initialData.season)
	const [description, setDescription] = useState(initialData.description)
	const [startMonth, setStartMonth] = useState(initialData.startMonth)
	const [startDay, setStartDay] = useState(initialData.startDay)
	const [endMonth, setEndMonth] = useState(initialData.endMonth)
	const [endDay, setEndDay] = useState(initialData.endDay)
	const [selectedCatalogStarId, setSelectedCatalogStarId] = useState<string>('')
	const [submitting, setSubmitting] = useState(false)
	const [errorMsg, setErrorMsg] = useState('')

	useEffect(() => {
		if (!isOpen) return
		setName(initialData.name)
		setLatin(initialData.latin)
		setSeason(initialData.season || 'Зима')
		setDescription(initialData.description)
		setStartMonth(initialData.startMonth || 1)
		setStartDay(initialData.startDay || 1)
		setEndMonth(initialData.endMonth || 12)
		setEndDay(initialData.endDay || 31)
		setSelectedCatalogStarId(
			catalogStars[0]?.id != null ? String(catalogStars[0].id) : '',
		)
		setErrorMsg('')
	}, [isOpen, initialData, catalogStars])

	useEffect(() => {
		if (!isOpen) return
		const handleKey = (e: KeyboardEvent) => {
			if (e.key === 'Escape') onClose()
		}
		window.addEventListener('keydown', handleKey)
		return () => window.removeEventListener('keydown', handleKey)
	}, [isOpen, onClose])

	if (!isOpen) return null

	const handleAttachStar = () => {
		const found = catalogStars.find(
			st => String(st.id) === String(selectedCatalogStarId),
		)
		if (found) onAddStar(found)
	}

	const handleSubmit = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!name.trim() || !latin.trim()) {
			setErrorMsg('Укажите название и латинское название созвездия')
			return
		}
		setSubmitting(true)
		setErrorMsg('')

		const url = editingId
			? `${API_BASE}/api/constellations/${editingId}`
			: `${API_BASE}/api/constellations`
		const method = editingId ? 'PUT' : 'POST'

		try {
			const res = await fetch(url, {
				method,
				headers: {
					'Content-Type': 'application/json',
					'x-user-role': userRole || 'admin',
				},
				body: JSON.stringify({
					name: name.trim(),
					latin: latin.trim(),
					season,
					description: description.trim() || 'Описание созвездия',
					startMonth: Number(startMonth) || 1,
					startDay: Number(startDay) || 1,
					endMonth: Number(endMonth) || 12,
					endDay: Number(endDay) || 31,
					stars: starsList,
					lines: linesList,
				}),
			})
			const data = await res.json().catch(() => null)
			if (!res.ok) {
				setErrorMsg(data?.detail || 'Ошибка сохранения созвездия')
				setSubmitting(false)
				return
			}

			setSubmitting(false)
			onSaved(
				data?.message ||
				(editingId ? 'Созвездие обновлено' : 'Созвездие добавлено'),
			)
			onClose()
		} catch {
			setErrorMsg('Нет связи с сервером')
			setSubmitting(false)
		}
	}

	return (
		<div
			className='fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4'
			onClick={onClose}
		>
			<div
				className='w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-6 space-y-4'
				onClick={e => e.stopPropagation()}
			>
				<div className='flex items-center justify-between border-b border-slate-800 pb-3'>
					<div className='flex items-center gap-2'>
						<Compass className='w-5 h-5 text-cyan-400' />
						<h2 className='text-base font-bold text-white'>
							{editingId
								? `Редактирование созвездия #${editingId}`
								: 'Создание созвездия'}
						</h2>
					</div>
					<button
						type='button'
						onClick={onClose}
						className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer'
					>
						<X className='w-4 h-4' />
					</button>
				</div>

				{errorMsg && (
					<div className='bg-rose-500/15 border border-rose-500/40 text-rose-200 px-3.5 py-2 rounded-xl text-xs'>
						{errorMsg}
					</div>
				)}

				<form onSubmit={handleSubmit} className='space-y-3.5'>
					<div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Название *
							</label>
							<input
								type='text'
								autoFocus
								required
								placeholder='Орион'
								value={name}
								onChange={e => setName(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Латинское *
							</label>
							<input
								type='text'
								required
								placeholder='Orion'
								value={latin}
								onChange={e => setLatin(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Сезон
							</label>
							<select
								value={season}
								onChange={e => setSeason(e.target.value)}
								className='w-full bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							>
								{SEASONS.map(s => (
									<option key={s} value={s}>
										{s}
									</option>
								))}
							</select>
						</div>
					</div>

					<div className='grid grid-cols-2 sm:grid-cols-4 gap-3'>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Месяц начала
							</label>
							<input
								type='number'
								min={1}
								max={12}
								value={startMonth}
								onChange={e => setStartMonth(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								День начала
							</label>
							<input
								type='number'
								min={1}
								max={31}
								value={startDay}
								onChange={e => setStartDay(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								Месяц конца
							</label>
							<input
								type='number'
								min={1}
								max={12}
								value={endMonth}
								onChange={e => setEndMonth(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white'
							/>
						</div>
						<div>
							<label className='text-[11px] text-slate-400 block mb-1'>
								День конца
							</label>
							<input
								type='number'
								min={1}
								max={31}
								value={endDay}
								onChange={e => setEndDay(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white'
							/>
						</div>
					</div>

					<div>
						<label className='text-[11px] text-slate-400 block mb-1'>
							Описание
						</label>
						<textarea
							rows={2}
							placeholder='Описание созвездия...'
							value={description}
							onChange={e => setDescription(e.target.value)}
							className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
						/>
					</div>

					<div className='bg-slate-950/90 border border-slate-800 rounded-xl p-3.5 space-y-3'>
						<div className='flex flex-wrap items-center justify-between gap-2'>
							<span className='text-xs font-bold text-amber-300'>
								Звёзды созвездия ({starsList.length}) • Линий: {linesList.length}
							</span>

							<div className='flex items-center gap-2'>
								<select
									value={selectedCatalogStarId}
									onChange={e => setSelectedCatalogStarId(e.target.value)}
									className='bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none max-w-56'
								>
									{catalogStars.map((st, idx) => (
										<option key={st.id ?? idx} value={String(st.id ?? idx)}>
											{st.name} {st.latin ? `(${st.latin})` : ''}
										</option>
									))}
								</select>
								<button
									type='button'
									onClick={handleAttachStar}
									className='inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 cursor-pointer'
								>
									<Plus className='w-3.5 h-3.5' />
									<span>Добавить</span>
								</button>
							</div>
						</div>

						{starsList.length === 0 ? (
							<p className='text-xs text-slate-500 py-2'>
								В этом созвездии пока нет звёзд. Выберите звезду из каталога и
								нажмите «Добавить».
							</p>
						) : (
							<div className='max-h-60 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-2.5 pr-1'>
								{starsList.map((st, idx) => {
									const catalogMatch = catalogStars.find(
										c =>
											(st?.starId != null &&
												String(c.id) === String(st.starId)) ||
											String(c.name || '')
												.trim()
												.toLowerCase() ===
											String(st?.name || '')
												.trim()
												.toLowerCase(),
									)
									const mergedInfo = enrichStarRecord(
										{ ...catalogMatch, ...st },
										season,
										idx + 1,
									)
									const inConstellations = getConstellationsForStar(
										mergedInfo,
										allConstellations,
									)
									return (
										<div
											key={`modal-star-${st.id}-${idx}`}
											className='bg-slate-900 border border-slate-800 rounded-xl p-3 text-xs flex items-start justify-between gap-2'
										>
											<div className='min-w-0 space-y-1'>
												<div className='flex items-center gap-1.5 flex-wrap'>
													<Star className='w-3.5 h-3.5 text-amber-400 shrink-0' />
													<span className='font-bold text-white truncate'>
														{mergedInfo.name}
													</span>
													{mergedInfo.latin && (
														<span className='text-[11px] font-mono text-cyan-300 truncate'>
															({mergedInfo.latin})
														</span>
													)}
												</div>
												<p className='text-[11px] text-slate-400 font-mono'>
													mag: {mergedInfo.magnitude} • {mergedInfo.season} • x:{' '}
													{st.x}%, y: {st.y}%
												</p>
												{inConstellations.length > 0 && (
													<p className='text-[11px] text-cyan-300/90'>
														Созвездия:{' '}
														{inConstellations
															.map(item => `#${item.id} ${item.name}`)
															.join(', ')}
													</p>
												)}
												{mergedInfo.description && (
													<p className='text-[11px] text-slate-300 line-clamp-2'>
														{mergedInfo.description}
													</p>
												)}
											</div>

											<div className='flex items-center gap-1 shrink-0'>
												<button
													type='button'
													onClick={() => onEditStarInConstellation(st, idx)}
													title='Редактировать звезду'
													className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 cursor-pointer'
												>
													<Pencil className='w-3.5 h-3.5' />
												</button>
												<button
													type='button'
													onClick={() => onRemoveStar(idx)}
													title='Убрать звезду из созвездия'
													className='p-1.5 rounded-lg bg-slate-950 hover:bg-rose-950/70 text-slate-400 hover:text-rose-300 border border-slate-800 cursor-pointer'
												>
													<Trash2 className='w-3.5 h-3.5' />
												</button>
											</div>
										</div>
									)
								})}
							</div>
						)}
					</div>

					<div className='flex justify-end gap-2 pt-1'>
						<button
							type='button'
							onClick={onClose}
							className='px-4 py-2 rounded-xl text-xs font-bold bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-700 cursor-pointer'
						>
							Отмена
						</button>
						<button
							type='submit'
							disabled={submitting}
							className='inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer disabled:opacity-60'
						>
							<Save className='w-4 h-4' />
							<span>
								{submitting
									? 'Сохранение...'
									: editingId
										? 'Сохранить изменения'
										: 'Сохранить созвездие'}
							</span>
						</button>
					</div>
				</form>
			</div>
		</div>
	)
}

export default function AdminSkyEditorPage() {
	const [user, setUser] = useState<any>(null)
	const [activeTab, setActiveTab] = useState<'constellations' | 'stars'>(
		'constellations',
	)
	const [constSubTab, setConstSubTab] = useState<'list' | 'catalog' | 'canvas'>(
		'list',
	)
	const [msg, setMsg] = useState('')

	const [starModalOpen, setStarModalOpen] = useState(false)
	const [editingStar, setEditingStar] = useState<any | null>(null)
	const [editingStarCanvasIdx, setEditingStarCanvasIdx] = useState<number | null>(
		null,
	)
	const [schemeModalStar, setSchemeModalStar] = useState<any | null>(null)
	const [isConstModalOpen, setIsConstModalOpen] = useState(false)

	const [constellations, setConstellations] = useState<any[]>([])
	const [constSearch, setConstSearch] = useState('')
	const [constSeasonFilter, setConstSeasonFilter] = useState('all')
	const [editingConstId, setEditingConstId] = useState<number | null>(null)
	const [constFormData, setConstFormData] = useState({
		name: '',
		latin: '',
		season: 'Зима',
		description: '',
		startMonth: 1,
		startDay: 1,
		endMonth: 12,
		endDay: 31,
	})

	const [starsList, setStarsList] = useState<CanvasStar[]>([])
	const [linesList, setLinesList] = useState<CanvasLine[]>([])
	const [tool, setTool] = useState<'move' | 'connect' | 'add' | 'delete'>('move')
	const [selectedStarIdx, setSelectedStarIdx] = useState<number | null>(null)
	const [draggingIdx, setDraggingIdx] = useState<number | null>(null)
	const [newStarName, setNewStarName] = useState('')
	const [newStarMag, setNewStarMag] = useState('1.5')
	const svgRef = useRef<SVGSVGElement | null>(null)

	const [rawApiStars, setRawApiStars] = useState<any[]>([])
	const [standaloneStars, setStandaloneStars] = useState<any[]>(
		DEFAULT_CATALOG_STARS,
	)
	const [starSearch, setStarSearch] = useState('')
	const [starSeasonFilter, setStarSeasonFilter] = useState('all')

	const loadAll = async () => {
		try {
			const [cRes, sRes] = await Promise.all([
				fetch(`${API_BASE}/api/constellations`),
				fetch(`${API_BASE}/api/stars`),
			])
			const cData = cRes.ok ? await cRes.json() : null
			const sData = sRes.ok ? await sRes.json() : null

			const nextConstellations = Array.isArray(cData) ? cData : constellations
			const nextApiStars = Array.isArray(sData) ? sData : rawApiStars

			if (Array.isArray(cData)) setConstellations(cData)
			if (Array.isArray(sData)) setRawApiStars(sData)

			setStandaloneStars(buildMergedStarCatalog(nextApiStars, nextConstellations))
		} catch { }
	}

	useEffect(() => {
		try {
			const stored = localStorage.getItem('user')
			if (stored) setUser(JSON.parse(stored))
		} catch { }
		loadAll()
	}, [])

	useEffect(() => {
		setStandaloneStars(buildMergedStarCatalog(rawApiStars, constellations))
	}, [rawApiStars, constellations])

	const filteredConstellations = useMemo(() => {
		const q = constSearch.trim().toLowerCase()
		return constellations.filter(c => {
			const matchesSeason =
				constSeasonFilter === 'all' || (c?.season || 'Зима') === constSeasonFilter
			const matchesQuery =
				!q ||
				String(c?.name || '')
					.toLowerCase()
					.includes(q) ||
				String(c?.latin || '')
					.toLowerCase()
					.includes(q) ||
				String(c?.description || '')
					.toLowerCase()
					.includes(q)
			return matchesSeason && matchesQuery
		})
	}, [constellations, constSearch, constSeasonFilter])

	const filteredStandaloneStars = useMemo(() => {
		const q = starSearch.trim().toLowerCase()
		return standaloneStars.filter(st => {
			const matchesSeason =
				starSeasonFilter === 'all' || (st?.season || 'Зима') === starSeasonFilter
			const inConsts = getConstellationsForStar(st, constellations)
			const constNames = inConsts.map(c => c.name.toLowerCase()).join(' ')
			const matchesQuery =
				!q ||
				String(st?.name || '')
					.toLowerCase()
					.includes(q) ||
				String(st?.latin || '')
					.toLowerCase()
					.includes(q) ||
				String(st?.description || '')
					.toLowerCase()
					.includes(q) ||
				constNames.includes(q)
			return matchesSeason && matchesQuery
		})
	}, [standaloneStars, starSearch, starSeasonFilter, constellations])

	const normalizeIncomingStars = (
		rawStars: any[],
		fallbackSeason = 'Зима',
	): CanvasStar[] => {
		if (!Array.isArray(rawStars)) return []
		const maxCoord = rawStars.reduce(
			(acc, st) => Math.max(acc, Number(st?.x) || 0, Number(st?.y) || 0),
			0,
		)
		const scale = maxCoord > 100 ? maxCoord : 100
		return rawStars.map((st, i) => {
			const info = enrichStarRecord(st, fallbackSeason, i + 1)
			const magVal = Number(st?.mag ?? st?.magnitude ?? info.magnitude ?? 1.5)
			return {
				id: Number(st?.id ?? i + 1),
				starId: st?.starId ?? info.id,
				name: info.name || `Звезда ${i + 1}`,
				latin: info.latin,
				magnitude: info.magnitude,
				season: info.season,
				description: info.description,
				x: Math.round(((Number(st?.x) || 50) / scale) * 1000) / 10,
				y: Math.round(((Number(st?.y) || 50) / scale) * 1000) / 10,
				mag: magVal,
			}
		})
	}

	const normalizeIncomingLines = (
		rawLines: any[],
		stars: CanvasStar[],
	): CanvasLine[] => {
		if (!Array.isArray(rawLines)) return []
		const res: CanvasLine[] = []
		for (const pair of rawLines) {
			if (!Array.isArray(pair) || pair.length < 2) continue
			const a = Number(pair[0])
			const b = Number(pair[1])
			if (Number.isNaN(a) || Number.isNaN(b)) continue
			const idxA = stars[a] ? a : stars.findIndex(s => s.id === a)
			const idxB = stars[b] ? b : stars.findIndex(s => s.id === b)
			if (idxA >= 0 && idxB >= 0 && idxA !== idxB) {
				res.push([idxA, idxB])
			}
		}
		return res
	}

	const openCreateStarModal = () => {
		setEditingStar(null)
		setEditingStarCanvasIdx(null)
		setStarModalOpen(true)
	}

	const openEditStarModal = (st: any, canvasIdx: number | null = null) => {
		const catalogMatch = standaloneStars.find(
			item =>
				(st?.starId != null && String(item.id) === String(st.starId)) ||
				(st?.id != null && String(item.id) === String(st.id)) ||
				String(item.name || '')
					.trim()
					.toLowerCase() ===
				String(st?.name || '')
					.trim()
					.toLowerCase(),
		)
		setEditingStar(enrichStarRecord({ ...catalogMatch, ...st }))
		setEditingStarCanvasIdx(canvasIdx)
		setStarModalOpen(true)
	}

	const openCreateConstellationModal = () => {
		setEditingConstId(null)
		setConstFormData({
			name: '',
			latin: '',
			season: 'Зима',
			description: '',
			startMonth: 1,
			startDay: 1,
			endMonth: 12,
			endDay: 31,
		})
		setIsConstModalOpen(true)
	}

	const openEditConstellationModal = (c: any) => {
		setEditingConstId(Number(c.id))
		const seasonVal = c.season || 'Зима'
		setConstFormData({
			name: c.name || '',
			latin: c.latin || '',
			season: seasonVal,
			description: c.description || '',
			startMonth: Number(c.startMonth) || 1,
			startDay: Number(c.startDay) || 1,
			endMonth: Number(c.endMonth) || 12,
			endDay: Number(c.endDay) || 31,
		})
		const normStars = normalizeIncomingStars(c.stars || [], seasonVal)
		const normLines = normalizeIncomingLines(c.lines || [], normStars)
		setStarsList(normStars)
		setLinesList(normLines)
		setSelectedStarIdx(null)
		setIsConstModalOpen(true)
	}

	const addExistingStarToCanvas = (st: any) => {
		const alreadyInCanvas = starsList.some(
			item =>
				(st?.id != null && String(item.starId) === String(st.id)) ||
				item.name.trim().toLowerCase() ===
				String(st?.name || '')
					.trim()
					.toLowerCase(),
		)
		if (alreadyInCanvas) {
			setMsg(`Звезда «${st.name}» уже есть в созвездии`)
			return
		}
		const idx = starsList.length
		const nextId = starsList.reduce((m, s) => Math.max(m, s.id), 0) + 1
		const x = Math.round((20 + ((idx * 17) % 60)) * 10) / 10
		const y = Math.round((22 + ((idx * 21) % 56)) * 10) / 10
		const enriched = enrichStarRecord(st, constFormData.season || 'Зима', nextId)
		setStarsList(prev => [
			...prev,
			{
				id: nextId,
				starId: st?.id,
				name: enriched.name || `Звезда ${nextId}`,
				latin: enriched.latin,
				magnitude: enriched.magnitude,
				season: enriched.season,
				description: enriched.description,
				x,
				y,
				mag: enriched.magnitude,
			},
		])
		setMsg(`Звезда «${st.name}» добавлена в созвездие`)
	}

	const handleAttachStarToConstellation = async (
		st: any,
		constellationId: number,
	) => {
		const target = constellations.find(
			c => Number(c.id) === Number(constellationId),
		)
		if (!target) return
		const enriched = enrichStarRecord(st, target.season || 'Зима')
		const existingStars: CanvasStar[] = normalizeIncomingStars(
			target.stars || [],
			target.season || 'Зима',
		)
		const alreadyExists = existingStars.some(
			item =>
				(st?.id != null && String(item.starId) === String(st.id)) ||
				item.name.trim().toLowerCase() === enriched.name.toLowerCase(),
		)
		const nextStars = alreadyExists
			? existingStars
			: [
				...existingStars,
				{
					id:
						existingStars.reduce((m, s) => Math.max(m, s.id), 0) + 1,
					starId: st?.id,
					name: enriched.name,
					latin: enriched.latin,
					magnitude: enriched.magnitude,
					season: enriched.season,
					description: enriched.description,
					x: Math.round(
						(22 + ((existingStars.length * 19) % 56)) * 10,
					) / 10,
					y: Math.round(
						(24 + ((existingStars.length * 23) % 52)) * 10,
					) / 10,
					mag: enriched.magnitude,
				},
			]

		try {
			const res = await fetch(`${API_BASE}/api/constellations/${constellationId}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json',
					'x-user-role': user?.role || 'admin',
				},
				body: JSON.stringify({
					name: target.name,
					latin: target.latin,
					season: target.season || 'Зима',
					description: target.description || 'Описание созвездия',
					startMonth: Number(target.startMonth) || 1,
					startDay: Number(target.startDay) || 1,
					endMonth: Number(target.endMonth) || 12,
					endDay: Number(target.endDay) || 31,
					stars: nextStars,
					lines: Array.isArray(target.lines) ? target.lines : [],
				}),
			})
			if (res.ok) {
				setConstellations(prev =>
					prev.map(c =>
						Number(c.id) === Number(constellationId)
							? { ...c, stars: nextStars }
							: c,
					),
				)
				setMsg(`Звезда «${enriched.name}» добавлена в созвездие «${target.name}»`)
			}
		} catch { }
	}

	const removeStarAtIndex = (idx: number) => {
		const target = starsList[idx]
		setStarsList(prev => prev.filter((_, i) => i !== idx))
		setLinesList(prev =>
			prev
				.filter(([a, b]) => a !== idx && b !== idx)
				.map(
					([a, b]) =>
						[a > idx ? a - 1 : a, b > idx ? b - 1 : b] as CanvasLine,
				),
		)
		if (selectedStarIdx === idx) setSelectedStarIdx(null)
		if (target) setMsg(`Звезда «${target.name}» убрана из созвездия`)
	}

	const getSvgPercentCoords = (clientX: number, clientY: number) => {
		const svg = svgRef.current
		if (!svg) return { x: 50, y: 50 }
		const rect = svg.getBoundingClientRect()
		const x = Math.min(
			97,
			Math.max(3, ((clientX - rect.left) / rect.width) * 100),
		)
		const y = Math.min(
			97,
			Math.max(3, ((clientY - rect.top) / rect.height) * 100),
		)
		return {
			x: Math.round(x * 10) / 10,
			y: Math.round(y * 10) / 10,
		}
	}

	const handleCanvasClick = (e: React.MouseEvent<SVGSVGElement>) => {
		if (tool !== 'add' || draggingIdx !== null) return
		const { x, y } = getSvgPercentCoords(e.clientX, e.clientY)
		const nextId = starsList.reduce((m, s) => Math.max(m, s.id), 0) + 1
		const label = newStarName.trim() || `Звезда ${nextId}`
		const enriched = enrichStarRecord(
			{ name: label, magnitude: Number(newStarMag) || 1.5 },
			constFormData.season || 'Зима',
			nextId,
		)
		setStarsList(prev => [
			...prev,
			{
				id: nextId,
				name: enriched.name,
				latin: enriched.latin,
				magnitude: enriched.magnitude,
				season: enriched.season,
				description: enriched.description,
				x,
				y,
				mag: enriched.magnitude,
			},
		])
		setNewStarName('')
	}

	const handleStarClick = (e: React.MouseEvent, idx: number) => {
		e.stopPropagation()
		if (tool === 'delete') {
			removeStarAtIndex(idx)
			return
		}

		if (tool === 'connect') {
			if (selectedStarIdx === null) {
				setSelectedStarIdx(idx)
			} else if (selectedStarIdx === idx) {
				setSelectedStarIdx(null)
			} else {
				const a = selectedStarIdx
				const b = idx
				const exists = linesList.some(
					([x, y]) => (x === a && y === b) || (x === b && y === a),
				)
				if (exists) {
					setLinesList(prev =>
						prev.filter(
							([x, y]) => !((x === a && y === b) || (x === b && y === a)),
						),
					)
				} else {
					setLinesList(prev => [...prev, [a, b]])
				}
				setSelectedStarIdx(null)
			}
		}
	}

	const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
		if (draggingIdx === null || tool !== 'move') return
		const { x, y } = getSvgPercentCoords(e.clientX, e.clientY)
		setStarsList(prev =>
			prev.map((st, idx) => (idx === draggingIdx ? { ...st, x, y } : st)),
		)
	}

	const handlePointerUp = () => {
		if (draggingIdx !== null) {
			setDraggingIdx(null)
		}
	}

	const handleDeleteConstellation = async (id: number) => {
		const role = user?.role || 'admin'
		try {
			const res = await fetch(`${API_BASE}/api/constellations/${id}`, {
				method: 'DELETE',
				headers: { 'x-user-role': role },
			})
			if (res.ok) {
				setMsg('Созвездие удалено')
				await loadAll()
			}
		} catch { }
	}

	const handleDeleteStar = async (id: number | string) => {
		const role = user?.role || 'admin'
		try {
			await fetch(`${API_BASE}/api/stars/${id}`, {
				method: 'DELETE',
				headers: { 'x-user-role': role },
			})
		} catch { }
		setRawApiStars(prev => prev.filter(s => String(s.id) !== String(id)))
		setStandaloneStars(prev => prev.filter(s => String(s.id) !== String(id)))
		setMsg('Звезда удалена из каталога')
	}

	const editingStarConstellations = useMemo(
		() =>
			editingStar ? getConstellationsForStar(editingStar, constellations) : [],
		[editingStar, constellations],
	)

	return (
		<main className='min-h-screen bg-[#030712] text-slate-100 flex flex-col'>
			<Navbar />

			<StarSchemeModal
				star={schemeModalStar}
				constellations={constellations}
				catalogStars={standaloneStars}
				onClose={() => setSchemeModalStar(null)}
				onAttachToConstellation={handleAttachStarToConstellation}
			/>

			<StarFormModal
				isOpen={starModalOpen}
				editingStar={editingStar}
				memberConstellations={editingStarConstellations}
				onClose={() => {
					setStarModalOpen(false)
					setEditingStar(null)
					setEditingStarCanvasIdx(null)
				}}
				userRole={user?.role || 'admin'}
				onSaved={(savedStar, isEdit) => {
					const normalized = enrichStarRecord(savedStar)
					if (isEdit) {
						setRawApiStars(prev => {
							const exists = prev.some(
								item =>
									String(item.id) === String(normalized.id) ||
									String(item.name || '').toLowerCase() ===
									normalized.name.toLowerCase(),
							)
							if (exists) {
								return prev.map(item =>
									String(item.id) === String(normalized.id) ||
										String(item.name || '').toLowerCase() ===
										normalized.name.toLowerCase()
										? { ...item, ...normalized }
										: item,
								)
							}
							return [...prev, normalized]
						})

						if (editingStarCanvasIdx !== null) {
							setStarsList(prev =>
								prev.map((st, idx) =>
									idx === editingStarCanvasIdx
										? {
											...st,
											starId: normalized.id,
											name: normalized.name,
											latin: normalized.latin,
											magnitude: normalized.magnitude,
											season: normalized.season,
											description: normalized.description,
											mag: normalized.magnitude,
										}
										: st,
								),
							)
						} else {
							setStarsList(prev =>
								prev.map(st =>
									String(st.starId) === String(normalized.id) ||
										st.name.toLowerCase() === normalized.name.toLowerCase()
										? {
											...st,
											name: normalized.name,
											latin: normalized.latin,
											magnitude: normalized.magnitude,
											season: normalized.season,
											description: normalized.description,
											mag: normalized.magnitude,
										}
										: st,
								),
							)
						}
						setMsg(`Звезда «${normalized.name}» обновлена`)
					} else if (normalized.name) {
						setRawApiStars(prev => [...prev, normalized])
						setMsg(`Звезда «${normalized.name}» создана и добавлена в каталог`)
						if (activeTab === 'constellations') {
							addExistingStarToCanvas(normalized)
						}
					} else {
						loadAll()
					}
				}}
			/>

			<ConstellationModal
				isOpen={isConstModalOpen}
				editingId={editingConstId}
				initialData={constFormData}
				onClose={() => setIsConstModalOpen(false)}
				onSaved={async savedMsg => {
					setMsg(savedMsg)
					await loadAll()
				}}
				starsList={starsList}
				linesList={linesList}
				onAddStar={addExistingStarToCanvas}
				onRemoveStar={removeStarAtIndex}
				onEditStarInConstellation={(st, idx) => openEditStarModal(st, idx)}
				catalogStars={standaloneStars}
				allConstellations={constellations}
				userRole={user?.role || 'admin'}
			/>

			<div className='flex-1 p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6'>
				<div className='flex flex-wrap items-center gap-2'>
					<button
						type='button'
						onClick={() => setActiveTab('constellations')}
						className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'constellations'
							? 'bg-cyan-500 text-slate-950 border-cyan-400'
							: 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
							}`}
					>
						<Compass className='w-4 h-4' />
						<span>Созвездия ({constellations.length})</span>
					</button>
					<button
						type='button'
						onClick={() => setActiveTab('stars')}
						className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'stars'
							? 'bg-cyan-500 text-slate-950 border-cyan-400'
							: 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
							}`}
					>
						<Sparkles className='w-4 h-4' />
						<span>Одиночные звёзды ({standaloneStars.length})</span>
					</button>
				</div>

				{msg && (
					<div className='bg-cyan-500/15 border border-cyan-500/35 text-cyan-200 px-4 py-2.5 rounded-xl text-xs'>
						{msg}
					</div>
				)}

				{activeTab === 'constellations' ? (
					<div className='bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5'>
						<div className='flex flex-wrap items-center justify-between gap-3'>
							<h1 className='text-lg font-bold text-white flex items-center gap-2'>
								<Compass className='w-5 h-5 text-cyan-400' />
								<span>Созвездия ({filteredConstellations.length})</span>
							</h1>

							<button
								type='button'
								onClick={openCreateConstellationModal}
								className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 transition cursor-pointer'
							>
								<Plus className='w-4 h-4' />
								<span>+ Создать созвездие</span>
							</button>
						</div>

						<div className='flex flex-wrap items-center gap-2 bg-slate-950/80 border border-slate-800 p-1.5 rounded-xl'>
							<button
								type='button'
								onClick={() => setConstSubTab('list')}
								className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${constSubTab === 'list'
									? 'bg-cyan-500 text-slate-950'
									: 'text-slate-300 hover:text-white'
									}`}
							>
								<List className='w-3.5 h-3.5' />
								<span>Список созвездий ({filteredConstellations.length})</span>
							</button>
							<button
								type='button'
								onClick={() => setConstSubTab('catalog')}
								className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${constSubTab === 'catalog'
									? 'bg-amber-400 text-slate-950'
									: 'text-slate-300 hover:text-white'
									}`}
							>
								<Star className='w-3.5 h-3.5' />
								<span>Каталог звёзд ({filteredStandaloneStars.length})</span>
							</button>
							<button
								type='button'
								onClick={() => setConstSubTab('canvas')}
								className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-bold transition cursor-pointer ${constSubTab === 'canvas'
									? 'bg-emerald-400 text-slate-950'
									: 'text-slate-300 hover:text-white'
									}`}
							>
								<PenTool className='w-3.5 h-3.5' />
								<span>
									Рисование схемы ({starsList.length} зв. / {linesList.length} л.)
								</span>
							</button>
						</div>

						{constSubTab === 'list' && (
							<>
								<div className='flex flex-col sm:flex-row gap-2.5'>
									<div className='relative flex-1'>
										<Search className='w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2' />
										<input
											type='text'
											placeholder='Поиск созвездия по названию, латинице или описанию...'
											value={constSearch}
											onChange={e => setConstSearch(e.target.value)}
											className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white outline-none'
										/>
									</div>
									<select
										value={constSeasonFilter}
										onChange={e => setConstSeasonFilter(e.target.value)}
										className='bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
									>
										<option value='all'>Все сезоны</option>
										{SEASONS.map(s => (
											<option key={s} value={s}>
												{s}
											</option>
										))}
									</select>
								</div>

								{filteredConstellations.length === 0 ? (
									<p className='text-xs text-slate-500 text-center py-4'>
										Созвездия по запросу не найдены.
									</p>
								) : (
									<div className='grid grid-cols-1 md:grid-cols-2 gap-3 pt-1'>
										{filteredConstellations.map(c => (
											<div
												key={c.id}
												className='bg-slate-950/90 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-3'
											>
												<div className='space-y-1'>
													<p className='font-bold text-sm text-white'>
														#{c.id} {c.name}{' '}
														<span className='text-xs font-mono text-cyan-300'>
															({c.latin})
														</span>
													</p>
													<p className='text-xs text-slate-400 font-mono'>
														{c.season} • Звёзд: {(c.stars || []).length} • Линий:{' '}
														{(c.lines || []).length}
													</p>
													<p className='text-xs text-slate-300 line-clamp-2'>
														{c.description}
													</p>
												</div>
												<div className='flex items-center gap-1.5 shrink-0'>
													<button
														type='button'
														onClick={() => openEditConstellationModal(c)}
														title='Редактировать'
														className='p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition cursor-pointer'
													>
														<Pencil className='w-4 h-4' />
													</button>
													<button
														type='button'
														onClick={() => handleDeleteConstellation(Number(c.id))}
														title='Удалить'
														className='p-2 rounded-lg bg-slate-900 hover:bg-red-950/70 text-slate-400 hover:text-red-300 border border-slate-800 transition cursor-pointer'
													>
														<Trash2 className='w-4 h-4' />
													</button>
												</div>
											</div>
										))}
									</div>
								)}
							</>
						)}

						{constSubTab === 'catalog' && (
							<div className='bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3'>
								<div className='flex items-center justify-between gap-2'>
									<span className='text-xs font-bold text-amber-300'>
										Каталог звёзд ({filteredStandaloneStars.length})
									</span>
									<button
										type='button'
										onClick={openCreateStarModal}
										className='inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/40 cursor-pointer'
									>
										<Plus className='w-3 h-3' />
										<span>+ Новая звезда</span>
									</button>
								</div>

								<div className='flex flex-col sm:flex-row gap-2'>
									<div className='relative flex-1'>
										<Search className='w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2' />
										<input
											type='text'
											placeholder='Поиск звезды или созвездия...'
											value={starSearch}
											onChange={e => setStarSearch(e.target.value)}
											className='w-full bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded-xl pl-8 pr-2.5 py-1.5 text-xs text-white outline-none'
										/>
									</div>
									<select
										value={starSeasonFilter}
										onChange={e => setStarSeasonFilter(e.target.value)}
										className='bg-slate-900 border border-slate-800 focus:border-amber-500 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none'
									>
										<option value='all'>Все сезоны</option>
										{SEASONS.map(s => (
											<option key={s} value={s}>
												{s}
											</option>
										))}
									</select>
								</div>

								<div className='grid grid-cols-1 md:grid-cols-2 gap-2.5 pt-1'>
									{filteredStandaloneStars.length === 0 ? (
										<p className='text-xs text-slate-500 text-center py-6 md:col-span-2'>
											Звёзд по фильтру не найдено.
										</p>
									) : (
										filteredStandaloneStars.map((st, idx) => {
											const inConsts = getConstellationsForStar(
												st,
												constellations,
											)
											return (
												<div
													key={st.id ?? idx}
													className='flex items-start justify-between gap-2 bg-slate-900/90 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs'
												>
													<div className='min-w-0 space-y-1'>
														<p className='font-semibold text-white truncate'>
															<Star className='w-3.5 h-3.5 text-amber-400 inline mr-1' />
															{st.name}
														</p>
														<p className='text-[11px] text-slate-400 truncate'>
															{st.latin ? `${st.latin} • ` : ''}
															mag {st.magnitude ?? 1.0} • {st.season || 'Зима'}
														</p>
														{inConsts.length > 0 && (
															<p className='text-[11px] text-cyan-300'>
																Созвездия:{' '}
																{inConsts
																	.map(c => `#${c.id} ${c.name}`)
																	.join(', ')}
															</p>
														)}
														{st.description && (
															<p className='text-[11px] text-slate-300 line-clamp-2'>
																{st.description}
															</p>
														)}
													</div>
													<div className='flex items-center gap-1 shrink-0'>
														<button
															type='button'
															onClick={() => openEditStarModal(st)}
															title='Редактировать звезду'
															className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 cursor-pointer'
														>
															<Pencil className='w-3.5 h-3.5' />
														</button>
														<button
															type='button'
															onClick={() => setSchemeModalStar(st)}
															className='inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-300 border border-cyan-500/40 font-bold text-[11px] transition cursor-pointer'
														>
															<UserPlus className='w-3 h-3' />
															<span>На схему</span>
														</button>
													</div>
												</div>
											)
										})
									)}
								</div>
							</div>
						)}

						{constSubTab === 'canvas' && (
							<div className='bg-slate-950 border border-slate-800 rounded-2xl p-4 space-y-3'>
								<div className='flex flex-wrap items-center justify-between gap-2'>
									<div className='flex flex-wrap items-center gap-1.5'>
										<button
											type='button'
											onClick={() => {
												setTool('move')
												setSelectedStarIdx(null)
											}}
											className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'move'
												? 'bg-amber-400 text-slate-950 border-amber-300'
												: 'bg-slate-900 text-slate-300 border-slate-800'
												}`}
										>
											<Move className='w-3.5 h-3.5' />
											<span>Двигать</span>
										</button>
										<button
											type='button'
											onClick={() => {
												setTool('connect')
												setSelectedStarIdx(null)
											}}
											className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'connect'
												? 'bg-cyan-500 text-slate-950 border-cyan-400'
												: 'bg-slate-900 text-slate-300 border-slate-800'
												}`}
										>
											<Link2 className='w-3.5 h-3.5' />
											<span>Соединять</span>
										</button>
										<button
											type='button'
											onClick={() => {
												setTool('add')
												setSelectedStarIdx(null)
											}}
											className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'add'
												? 'bg-emerald-400 text-slate-950 border-emerald-300'
												: 'bg-slate-900 text-slate-300 border-slate-800'
												}`}
										>
											<Plus className='w-3.5 h-3.5' />
											<span>Точка</span>
										</button>
										<button
											type='button'
											onClick={() => {
												setTool('delete')
												setSelectedStarIdx(null)
											}}
											className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition cursor-pointer ${tool === 'delete'
												? 'bg-rose-500 text-white border-rose-400'
												: 'bg-slate-900 text-slate-300 border-slate-800'
												}`}
										>
											<Eraser className='w-3.5 h-3.5' />
											<span>Удалить</span>
										</button>
									</div>

									<button
										type='button'
										onClick={() => {
											setStarsList([])
											setLinesList([])
											setSelectedStarIdx(null)
										}}
										className='flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer'
									>
										<RotateCcw className='w-3.5 h-3.5' />
										<span>Очистить</span>
									</button>
								</div>

								{tool === 'add' && (
									<div className='flex flex-wrap items-center gap-2'>
										<input
											type='text'
											placeholder='Имя новой точки'
											value={newStarName}
											onChange={e => setNewStarName(e.target.value)}
											className='bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 text-xs text-white outline-none w-44'
										/>
										<input
											type='number'
											step='0.5'
											min='-1.5'
											max='6'
											title='Звёздная величина'
											value={newStarMag}
											onChange={e => setNewStarMag(e.target.value)}
											className='bg-slate-900 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none w-16'
										/>
									</div>
								)}

								<div className='relative rounded-xl overflow-hidden border border-slate-800 bg-[#020617]'>
									<svg
										ref={svgRef}
										viewBox='0 0 100 100'
										preserveAspectRatio='none'
										onClick={handleCanvasClick}
										onPointerMove={handlePointerMove}
										onPointerUp={handlePointerUp}
										onPointerLeave={handlePointerUp}
										className='w-full h-72 select-none cursor-crosshair block'
									>
										{[20, 40, 60, 80].map(pos => (
											<g key={pos}>
												<line
													x1={pos}
													y1={0}
													x2={pos}
													y2={100}
													stroke='#0f172a'
													strokeWidth='0.3'
												/>
												<line
													x1={0}
													y1={pos}
													x2={100}
													y2={pos}
													stroke='#0f172a'
													strokeWidth='0.3'
												/>
											</g>
										))}

										{linesList.map(([a, b], idx) => {
											const starA = starsList[a]
											const starB = starsList[b]
											if (!starA || !starB) return null
											return (
												<line
													key={`line-${idx}`}
													x1={starA.x}
													y1={starA.y}
													x2={starB.x}
													y2={starB.y}
													stroke='#38bdf8'
													strokeWidth='0.6'
													strokeOpacity='0.85'
												/>
											)
										})}

										{starsList.map((st, idx) => {
											const isSelected = selectedStarIdx === idx
											const radius = Math.max(
												1.2,
												2.3 - Number(st.mag ?? 1.5) * 0.2,
											)
											return (
												<g
													key={`star-${st.id}-${idx}`}
													onPointerDown={e => {
														e.stopPropagation()
														if (tool === 'move') setDraggingIdx(idx)
													}}
													onClick={e => handleStarClick(e, idx)}
													className='cursor-pointer'
												>
													{isSelected && (
														<circle
															cx={st.x}
															cy={st.y}
															r={radius + 1.5}
															fill='none'
															stroke='#fbbf24'
															strokeWidth='0.5'
														/>
													)}
													<circle
														cx={st.x}
														cy={st.y}
														r={radius}
														fill={isSelected ? '#fbbf24' : '#f8fafc'}
													/>
													<text
														x={st.x + 1.8}
														y={st.y - 1.2}
														fill='#cbd5e1'
														fontSize='2.8'
														fontFamily='monospace'
													>
														{st.name}
													</text>
												</g>
											)
										})}
									</svg>
								</div>

								<div className='flex items-center justify-between text-xs text-slate-400'>
									<span>
										Звёзд на схеме:{' '}
										<strong className='text-white'>{starsList.length}</strong> •
										Линий:{' '}
										<strong className='text-cyan-300'>
											{linesList.length}
										</strong>
									</span>
								</div>
							</div>
						)}
					</div>
				) : (
					<div className='bg-slate-900/80 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5'>
						<div className='flex flex-wrap items-center justify-between gap-3'>
							<h1 className='text-lg font-bold text-white flex items-center gap-2'>
								<Sparkles className='w-5 h-5 text-amber-400' />
								<span>Одиночные звёзды ({filteredStandaloneStars.length})</span>
							</h1>

							<button
								type='button'
								onClick={openCreateStarModal}
								className='inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 transition cursor-pointer'
							>
								<Plus className='w-4 h-4' />
								<span>+ Новая звезда</span>
							</button>
						</div>

						<div className='flex flex-col sm:flex-row gap-2.5'>
							<div className='relative flex-1'>
								<Search className='w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2' />
								<input
									type='text'
									placeholder='Поиск звезды по названию, латинице, созвездию или описанию...'
									value={starSearch}
									onChange={e => setStarSearch(e.target.value)}
									className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-9 pr-4 py-2 text-xs text-white outline-none'
								/>
							</div>
							<select
								value={starSeasonFilter}
								onChange={e => setStarSeasonFilter(e.target.value)}
								className='bg-slate-950 border border-slate-800 focus:border-amber-500 rounded-xl px-3.5 py-2 text-xs text-white outline-none'
							>
								<option value='all'>Все сезоны</option>
								{SEASONS.map(s => (
									<option key={s} value={s}>
										{s}
									</option>
								))}
							</select>
						</div>

						{filteredStandaloneStars.length === 0 ? (
							<p className='text-xs text-slate-500 text-center py-4'>
								Звёзды по запросу не найдены.
							</p>
						) : (
							<div className='grid grid-cols-1 md:grid-cols-2 gap-3 pt-1'>
								{filteredStandaloneStars.map((s, idx) => {
									const inConsts = getConstellationsForStar(s, constellations)
									return (
										<div
											key={s.id ?? idx}
											className='bg-slate-950/90 border border-slate-800 p-4 rounded-xl flex items-start justify-between gap-3'
										>
											<div className='space-y-1'>
												<div className='flex items-center gap-2'>
													<Star className='w-4 h-4 text-amber-400 shrink-0' />
													<span className='font-bold text-sm text-white'>
														{s.name}
													</span>
													{s.latin && (
														<span className='text-xs font-mono text-cyan-300'>
															({s.latin})
														</span>
													)}
												</div>
												<p className='text-xs text-slate-400 font-mono'>
													mag: {s.magnitude ?? 1.0} • {s.season || 'Зима'}
												</p>
												<p className='text-xs text-cyan-300'>
													Созвездия:{' '}
													{inConsts.length > 0
														? inConsts
															.map(c => `#${c.id} ${c.name}`)
															.join(', ')
														: 'не состоит в созвездиях'}
												</p>
												{s.description && (
													<p className='text-xs text-slate-300'>{s.description}</p>
												)}
											</div>
											<div className='flex items-center gap-1.5 shrink-0'>
												<button
													type='button'
													onClick={() => setSchemeModalStar(s)}
													title='Показать схему звезды'
													className='p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-amber-300 border border-slate-800 transition cursor-pointer'
												>
													<Compass className='w-4 h-4' />
												</button>
												<button
													type='button'
													onClick={() => openEditStarModal(s)}
													title='Редактировать'
													className='p-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-cyan-300 border border-slate-800 transition cursor-pointer'
												>
													<Pencil className='w-4 h-4' />
												</button>
												{s.id != null && (
													<button
														type='button'
														onClick={() => handleDeleteStar(s.id)}
														title='Удалить'
														className='p-2 rounded-lg bg-slate-900 hover:bg-red-950/70 text-slate-400 hover:text-red-300 border border-slate-800 transition cursor-pointer'
													>
														<Trash2 className='w-4 h-4' />
													</button>
												)}
											</div>
										</div>
									)
								})}
							</div>
						)}
					</div>
				)}
			</div>
		</main>
	)
}