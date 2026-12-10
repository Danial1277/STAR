'use client'
import { useState, useEffect, useMemo } from 'react'
import Navbar from '@/components/Navbar'
import {
	BookOpen,
	Search,
	MapPin,
	Sparkles,
	Star,
	Compass,
	X,
} from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

interface EncyclopediaStar {
	id: string | number
	name: string
	latin: string
	magnitude: number
	season: 'Зима' | 'Весна' | 'Лето' | 'Осень' | string
	constellationName?: string
	spectralClass?: string
	distanceLy?: string
	description: string
}

interface EncyclopediaConstellation {
	id: string | number
	name: string
	latin: string
	season: 'Зима' | 'Весна' | 'Лето' | 'Осень' | string
	location?: string
	bestMonths?: string
	areaSqDeg?: number
	mythology?: string
	description: string
	stars: EncyclopediaStar[]
}

const JUNK_NAMES = new Set([
	'сато',
	'sato',
	'моргенштерн',
	'morgenstern',
	'morgenshtern',
])

const isJunkEntry = (name?: unknown): boolean => {
	const s = String(name || '')
		.trim()
		.toLowerCase()
	if (!s) return true
	if (JUNK_NAMES.has(s)) return true
	return /^star[\s_-]*\d*$/i.test(s)
}

const STAR_DETAILS_LOOKUP: Record<
	string,
	Omit<EncyclopediaStar, 'id' | 'name'>
> = {
	бетельгейзе: {
		latin: 'Alpha Orionis',
		magnitude: 0.5,
		season: 'Зима',
		spectralClass: 'M1-M2 Ia-ab',
		distanceLy: '~550 св. лет',
		description:
			'Красный сверхгигант в правом плече созвездия Ориона с выраженным оранжево-красным оттенком и переменной яркостью.',
	},
	ригель: {
		latin: 'Beta Orionis',
		magnitude: 0.13,
		season: 'Зима',
		spectralClass: 'B8Ia',
		distanceLy: '~860 св. лет',
		description:
			'Ярчайшая звезда Ориона и один из самых мощных по светимости бело-голубых сверхгигантов, видимых невооружённым глазом.',
	},
	беллатрикс: {
		latin: 'Gamma Orionis',
		magnitude: 1.64,
		season: 'Зима',
		spectralClass: 'B2III',
		distanceLy: '~250 св. лет',
		description:
			'Голубоватый гигант в левом плече созвездия Ориона («Воительница»).',
	},
	альнилам: {
		latin: 'Epsilon Orionis',
		magnitude: 1.69,
		season: 'Зима',
		spectralClass: 'B0Ia',
		distanceLy: '~2000 св. лет',
		description:
			'Центральная и самая яркая звезда Пояса Ориона — удалённый голубой сверхгигант.',
	},
	саиф: {
		latin: 'Kappa Orionis',
		magnitude: 2.09,
		season: 'Зима',
		spectralClass: 'B0.5Ia',
		distanceLy: '~650 св. лет',
		description:
			'Яркая звезда в юго-восточной части созвездия Ориона, близкая по светимости к Ригелю.',
	},
	дубхе: {
		latin: 'Alpha Ursae Majoris',
		magnitude: 1.79,
		season: 'Весна',
		spectralClass: 'K0III',
		distanceLy: '~123 св. года',
		description:
			'Оранжевый гигант и одна из двух звёзд-«указателей» Большого Ковша, направляющих к Полярной звезде.',
	},
	мерак: {
		latin: 'Beta Ursae Majoris',
		magnitude: 2.37,
		season: 'Весна',
		spectralClass: 'A1V',
		distanceLy: '~79 св. лет',
		description:
			'Белая звезда главной последовательности, образующая вместе с Дубхе переднюю стенку Большого Ковша.',
	},
	фекда: {
		latin: 'Gamma Ursae Majoris',
		magnitude: 2.44,
		season: 'Весна',
		spectralClass: 'A0Ve',
		distanceLy: '~83 св. года',
		description: 'Звезда в нижнем углу чаши Большого Ковша.',
	},
	алиот: {
		latin: 'Epsilon Ursae Majoris',
		magnitude: 1.77,
		season: 'Весна',
		spectralClass: 'A1III-IVp',
		distanceLy: '~82 св. года',
		description:
			'Самая яркая звезда Большой Медведицы, расположенная у основания ручки Ковша.',
	},
	алькаид: {
		latin: 'Eta Ursae Majoris',
		magnitude: 1.86,
		season: 'Весна',
		spectralClass: 'B3V',
		distanceLy: '~104 св. года',
		description:
			'Горячая голубовато-белая звезда на самом краю ручки Большого Ковша.',
	},
	вега: {
		latin: 'Alpha Lyrae',
		magnitude: 0.03,
		season: 'Лето',
		spectralClass: 'A0Va',
		distanceLy: '~25 св. лет',
		description:
			'Эталонная звезда блеска в астрономии и одна из ярчайших звёзд летнего неба в созвездии Лиры.',
	},
	шелиак: {
		latin: 'Beta Lyrae',
		magnitude: 3.52,
		season: 'Лето',
		spectralClass: 'B8IIep',
		distanceLy: '~960 св. лет',
		description:
			'Известная затменно-двойная система в созвездии Лиры с периодом изменения блеска около 12,9 дня.',
	},
	сулафат: {
		latin: 'Gamma Lyrae',
		magnitude: 3.24,
		season: 'Лето',
		spectralClass: 'B9III',
		distanceLy: '~620 св. лет',
		description: 'Голубовато-белый гигант в южной части созвездия Лиры.',
	},
	денеб: {
		latin: 'Alpha Cygni',
		magnitude: 1.25,
		season: 'Лето',
		spectralClass: 'A2Ia',
		distanceLy: '~2600 св. лет',
		description:
			'Один из самых удалённых и мощных сверхгигантов летнего неба в созвездии Лебедя.',
	},
	садр: {
		latin: 'Gamma Cygni',
		magnitude: 2.23,
		season: 'Лето',
		spectralClass: 'F8Ib',
		distanceLy: '~1800 св. лет',
		description:
			'Жёлто-белый сверхгигант в центре «Северного Креста» в созвездии Лебедя.',
	},
	альбирео: {
		latin: 'Beta Cygni',
		magnitude: 3.05,
		season: 'Лето',
		spectralClass: 'K3II + B8V',
		distanceLy: '~430 св. лет',
		description:
			'Знаменитая контрастная двойная звезда в «клюве» Лебедя с золотистой и синеватой компонентами.',
	},
	шедар: {
		latin: 'Alpha Cassiopeiae',
		magnitude: 2.24,
		season: 'Осень',
		spectralClass: 'K0IIIa',
		distanceLy: '~228 св. лет',
		description: 'Оранжевый гигант в созвездии Кассиопеи.',
	},
	каф: {
		latin: 'Beta Cassiopeiae',
		magnitude: 2.28,
		season: 'Осень',
		spectralClass: 'F2III-IV',
		distanceLy: '~55 св. лет',
		description: 'Бело-жёлтая звезда на западном краю зигзага «W» в Кассиопее.',
	},
	рукбах: {
		latin: 'Delta Cassiopeiae',
		magnitude: 2.68,
		season: 'Осень',
		spectralClass: 'A5III-IV',
		distanceLy: '~99 св. лет',
		description: 'Белая звезда в средней части созвездия Кассиопеи.',
	},
	альдебаран: {
		latin: 'Alpha Tauri',
		magnitude: 0.85,
		season: 'Зима',
		spectralClass: 'K5III',
		distanceLy: '~65 св. лет',
		description:
			'Яркий оранжевый гигант («глаз Тельца») на краю рассеянного скопления Гиады.',
	},
	эльнат: {
		latin: 'Beta Tauri',
		magnitude: 1.65,
		season: 'Зима',
		spectralClass: 'B7III',
		distanceLy: '~134 св. года',
		description: 'Голубовато-белый гигант на северном роге Тельца.',
	},
	сириус: {
		latin: 'Alpha Canis Majoris',
		magnitude: -1.46,
		season: 'Зима',
		spectralClass: 'A1V + DA2',
		distanceLy: '~8.6 св. лет',
		description:
			'Самая яркая звезда ночного неба Земли. Двойная система, включающая белый карлик Сириус B.',
	},
	арктур: {
		latin: 'Alpha Bootis',
		magnitude: -0.05,
		season: 'Весна',
		spectralClass: 'K1.5IIIpe',
		distanceLy: '~37 св. года',
		description:
			'Яркий оранжевый гигант северного полушария; легко находится продолжением дуги ручки Большого Ковша.',
	},
	альтаир: {
		latin: 'Alpha Aquilae',
		magnitude: 0.77,
		season: 'Лето',
		spectralClass: 'A7V',
		distanceLy: '~16.7 св. лет',
		description:
			'Одна из вершин Летнего треугольника в созвездии Орла, быстро вращающаяся вокруг оси.',
	},
	полярная: {
		latin: 'Alpha Ursae Minoris',
		magnitude: 1.98,
		season: 'Осень',
		spectralClass: 'F7Ib',
		distanceLy: '~433 св. года',
		description:
			'Жёлтый сверхгигант и цефеида в созвездии Малой Медведицы, расположенная близко к северному полюсу мира.',
	},
	фомальгаут: {
		latin: 'Alpha Piscis Austrini',
		magnitude: 1.16,
		season: 'Осень',
		spectralClass: 'A3V',
		distanceLy: '~25 св. лет',
		description:
			'Яркая звезда осеннего неба в созвездии Южной Рыбы, окружённая широким пылевым диском.',
	},
	капелла: {
		latin: 'Alpha Aurigae',
		magnitude: 0.08,
		season: 'Зима',
		spectralClass: 'G8III + G1III',
		distanceLy: '~42.9 св. года',
		description:
			'Яркая жёлтая звезда зимнего неба в созвездии Возничего, сложная кратная система.',
	},
	регул: {
		latin: 'Alpha Leonis',
		magnitude: 1.35,
		season: 'Весна',
		spectralClass: 'B8IVn',
		distanceLy: '~79 св. лет',
		description:
			'Ярчайшая звезда созвездия Льва («Сердце Льва»), лежащая почти точно на эклиптике.',
	},
	спика: {
		latin: 'Alpha Virginis',
		magnitude: 0.97,
		season: 'Весна',
		spectralClass: 'B1III-IV',
		distanceLy: '~250 св. лет',
		description:
			'Яркая голубовато-белая звезда в созвездии Девы, один из главных ориентиров весеннего неба.',
	},
	антарес: {
		latin: 'Alpha Scorpii',
		magnitude: 1.06,
		season: 'Лето',
		spectralClass: 'M1.5Iab-b',
		distanceLy: '~550 св. лет',
		description:
			'Красный сверхгигант в сердце Скорпиона, выделяющийся насыщенным красноватым свечением.',
	},
}

const enrichStar = (
	raw: any,
	fallbackSeason = 'Зима',
	constellationName?: string,
	idx = 1,
): EncyclopediaStar => {
	const name = String(raw?.name || '').trim()
	const extra = STAR_DETAILS_LOOKUP[name.toLowerCase()]
	const mag = Number(raw?.magnitude ?? raw?.mag ?? extra?.magnitude ?? 1.5)
	return {
		id: raw?.id ?? raw?.starId ?? `star-${idx}-${name}`,
		name,
		latin: String(raw?.latin || extra?.latin || 'Латинское обозначение').trim(),
		magnitude: Number.isFinite(mag) ? mag : 1.5,
		season: String(raw?.season || extra?.season || fallbackSeason || 'Зима'),
		constellationName:
			raw?.constellationName || constellationName || 'Одиночная звезда',
		spectralClass: String(
			raw?.spectralClass ||
				extra?.spectralClass ||
				'Главная последовательность',
		),
		distanceLy: String(raw?.distanceLy || extra?.distanceLy || '~150 св. лет'),
		description: String(
			raw?.description ||
				extra?.description ||
				`Подробная карточка звезды ${name} в каталоге энциклопедии.`,
		).trim(),
	}
}

const DEFAULT_CONSTELLATIONS: EncyclopediaConstellation[] = [
	{
		id: 1,
		name: 'Орион',
		latin: 'Orion',
		season: 'Зима',
		location: 'Зимнее небо • Экваториальное созвездие',
		bestMonths: 'Ноябрь — Февраль',
		areaSqDeg: 594,
		mythology:
			'В древнегреческой мифологии Орион — великий охотник, помещённый на небосвод рядом с Большим и Малым Псами.',
		description:
			'Одно из самых ярких и узнаваемых созвездий зимнего неба. В центре выделяется «Пояс Ориона» из трёх звёзд, а по углам — красный сверхгигант Бетельгейзе и бело-голубой Ригель.',
		stars: [
			enrichStar({ name: 'Бетельгейзе' }, 'Зима', 'Орион', 1),
			enrichStar({ name: 'Ригель' }, 'Зима', 'Орион', 2),
			enrichStar({ name: 'Беллатрикс' }, 'Зима', 'Орион', 3),
			enrichStar({ name: 'Альнилам' }, 'Зима', 'Орион', 4),
			enrichStar({ name: 'Саиф' }, 'Зима', 'Орион', 5),
		],
	},
	{
		id: 2,
		name: 'Большая Медведица',
		latin: 'Ursa Major',
		season: 'Весна',
		location: 'Весеннее небо • Северное полушарие',
		bestMonths: 'Март — Май',
		areaSqDeg: 1280,
		mythology:
			'По греческому мифу нимфа Каллисто была превращена в медведицу и вознесена на небосвод.',
		description:
			'Третье по площади созвездие всего неба. Знаменитый астеризм «Большой Ковш» помогает ориентироваться и находить Полярную звезду по двум звёздам передней стенки (Дубхе и Мерак).',
		stars: [
			enrichStar({ name: 'Дубхе' }, 'Весна', 'Большая Медведица', 11),
			enrichStar({ name: 'Мерак' }, 'Весна', 'Большая Медведица', 12),
			enrichStar({ name: 'Фекда' }, 'Весна', 'Большая Медведица', 13),
			enrichStar({ name: 'Алиот' }, 'Весна', 'Большая Медведица', 14),
			enrichStar({ name: 'Алькаид' }, 'Весна', 'Большая Медведица', 15),
		],
	},
	{
		id: 3,
		name: 'Лира',
		latin: 'Lyra',
		season: 'Лето',
		location: 'Летнее небо • Северное полушарие',
		bestMonths: 'Июнь — Август',
		areaSqDeg: 286,
		mythology:
			'Созвездие символизирует лиру легендарного музыканта и поэта Орфея.',
		description:
			'Компактное летнее созвездие, украшенное яркой Вегой — одной из вершин «Летнего треугольника». Внутри границ Лиры также находится знаменитая туманность Кольцо (M57).',
		stars: [
			enrichStar({ name: 'Вега' }, 'Лето', 'Лира', 21),
			enrichStar({ name: 'Шелиак' }, 'Лето', 'Лира', 22),
			enrichStar({ name: 'Сулафат' }, 'Лето', 'Лира', 23),
		],
	},
	{
		id: 4,
		name: 'Лебедь',
		latin: 'Cygnus',
		season: 'Лето',
		location: 'Летнее небо • Вдоль Млечного Пути',
		bestMonths: 'Июль — Сентябрь',
		areaSqDeg: 804,
		mythology:
			'Связано с мифами о небесной птице, летящей вдоль Млечного Пути.',
		description:
			'Созвездие летнего неба, формирующее характерный «Северный Крест». Сверхгигант Денеб образует вершину хвоста и входит в Летний треугольник.',
		stars: [
			enrichStar({ name: 'Денеб' }, 'Лето', 'Лебедь', 31),
			enrichStar({ name: 'Садр' }, 'Лето', 'Лебедь', 32),
			enrichStar({ name: 'Альбирео' }, 'Лето', 'Лебедь', 33),
		],
	},
	{
		id: 5,
		name: 'Кассиопея',
		latin: 'Cassiopeia',
		season: 'Осень',
		location: 'Осеннее небо • Околополюсное созвездие',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 598,
		mythology:
			'Названа в честь царицы Эфиопии Кассиопеи из мифов о Персее и Андромеде.',
		description:
			'Легко узнаётся по форме буквы «W» или «M» в северной части неба; в средних широтах видна круглый год.',
		stars: [
			enrichStar({ name: 'Шедар' }, 'Осень', 'Кассиопея', 41),
			enrichStar({ name: 'Каф' }, 'Осень', 'Кассиопея', 42),
			enrichStar({ name: 'Рукбах' }, 'Осень', 'Кассиопея', 43),
		],
	},
	{
		id: 6,
		name: 'Телец',
		latin: 'Taurus',
		season: 'Зима',
		location: 'Зимнее небо • Зодиакальное созвездие',
		bestMonths: 'Декабрь — Февраль',
		areaSqDeg: 797,
		mythology: 'Зодиакальное созвездие, связанное с мифом о белоснежном быке.',
		description:
			'Зимнее созвездие с оранжевым Альдебараном и звёздными скоплениями Гиады и Плеяды.',
		stars: [
			enrichStar({ name: 'Альдебаран' }, 'Зима', 'Телец', 51),
			enrichStar({ name: 'Эльнат' }, 'Зима', 'Телец', 52),
		],
	},
]

const DEFAULT_STANDALONE_STARS: EncyclopediaStar[] = [
	enrichStar({ name: 'Сириус' }, 'Зима', 'Большой Пёс', 101),
	enrichStar({ name: 'Арктур' }, 'Весна', 'Волопас', 102),
	enrichStar({ name: 'Альтаир' }, 'Лето', 'Орёл', 103),
	enrichStar({ name: 'Полярная' }, 'Осень', 'Малая Медведица', 104),
	enrichStar({ name: 'Фомальгаут' }, 'Осень', 'Южная Рыба', 105),
	enrichStar({ name: 'Капелла' }, 'Зима', 'Возничий', 106),
	enrichStar({ name: 'Регул' }, 'Весна', 'Лев', 107),
	enrichStar({ name: 'Спика' }, 'Весна', 'Дева', 108),
	enrichStar({ name: 'Антарес' }, 'Лето', 'Скорпион', 109),
]

export default function EncyclopediaPage() {
	const [constellations, setConstellations] = useState<
		EncyclopediaConstellation[]
	>(DEFAULT_CONSTELLATIONS)
	const [standaloneStars, setStandaloneStars] = useState<EncyclopediaStar[]>(
		DEFAULT_STANDALONE_STARS,
	)
	const [sectionFilter, setSectionFilter] = useState<
		'all' | 'constellations' | 'stars'
	>('all')
	const [searchQuery, setSearchQuery] = useState('')
	const [selectedSeason, setSelectedSeason] = useState('Все')
	const [loading, setLoading] = useState(true)

	const [activeConstellation, setActiveConstellation] =
		useState<EncyclopediaConstellation | null>(null)
	const [activeStar, setActiveStar] = useState<EncyclopediaStar | null>(null)

	useEffect(() => {
		Promise.all([
			fetch(`${API_BASE}/api/constellations`)
				.then(res => (res.ok ? res.json() : []))
				.catch(() => []),
			fetch(`${API_BASE}/api/stars`)
				.then(res => (res.ok ? res.json() : []))
				.catch(() => []),
		])
			.then(([cData, sData]) => {
				const cleanApiConst = Array.isArray(cData)
					? cData
							.filter((c: any) => !isJunkEntry(c?.name))
							.map((c: any, idx: number) => {
								const season = c?.season || 'Зима'
								const cStars = Array.isArray(c?.stars)
									? c.stars
											.filter((s: any) => !isJunkEntry(s?.name))
											.map((s: any, sIdx: number) =>
												enrichStar(s, season, c?.name, idx * 20 + sIdx + 1),
											)
									: []
								return {
									id: c?.id ?? `const-${idx + 1}`,
									name: String(c?.name || '').trim(),
									latin: String(c?.latin || '').trim(),
									season,
									location: c?.location || `${season} • Северное полушарие`,
									bestMonths: c?.bestMonths || 'Сезонная видимость',
									areaSqDeg: Number(c?.areaSqDeg) || 450,
									mythology:
										c?.mythology ||
										'Классическая астрономическая и мифологическая традиция созвездия.',
									description: String(c?.description || '').trim(),
									stars: cStars,
								}
							})
					: []

				const constMap = new Map<string, EncyclopediaConstellation>()
				for (const item of [...cleanApiConst, ...DEFAULT_CONSTELLATIONS]) {
					const key = item.name.toLowerCase()
					if (key && !constMap.has(key)) constMap.set(key, item)
				}
				const mergedConst = Array.from(constMap.values())
				setConstellations(mergedConst)

				const cleanApiStars = Array.isArray(sData)
					? sData
							.filter((st: any) => !isJunkEntry(st?.name))
							.map((st: any, idx: number) =>
								enrichStar(
									st,
									st?.season || 'Зима',
									st?.constellationName,
									200 + idx,
								),
							)
					: []

				const starMap = new Map<string, EncyclopediaStar>()
				for (const st of [...cleanApiStars, ...DEFAULT_STANDALONE_STARS]) {
					const key = st.name.toLowerCase()
					if (key && !starMap.has(key)) starMap.set(key, st)
				}
				setStandaloneStars(Array.from(starMap.values()))
				setLoading(false)
			})
			.catch(() => setLoading(false))
	}, [])

	const allCatalogStars = useMemo(() => {
		const fromConst = constellations.flatMap(c =>
			(c.stars || []).map(st => ({
				...st,
				constellationName: st.constellationName || c.name,
			})),
		)
		const map = new Map<string, EncyclopediaStar>()
		for (const st of [...fromConst, ...standaloneStars]) {
			const key = st.name.trim().toLowerCase()
			if (key && !map.has(key)) map.set(key, st)
		}
		return Array.from(map.values())
	}, [constellations, standaloneStars])

	const q = searchQuery.trim().toLowerCase()

	const filteredConstellations = useMemo(() => {
		if (sectionFilter === 'stars') return []
		return constellations.filter(item => {
			if (isJunkEntry(item.name)) return false
			const matchesQuery =
				!q ||
				item.name.toLowerCase().includes(q) ||
				item.latin.toLowerCase().includes(q) ||
				item.description.toLowerCase().includes(q) ||
				(item.mythology || '').toLowerCase().includes(q)
			const matchesSeason =
				selectedSeason === 'Все' || item.season === selectedSeason
			return matchesQuery && matchesSeason
		})
	}, [constellations, sectionFilter, q, selectedSeason])

	const filteredStars = useMemo(() => {
		if (sectionFilter === 'constellations') return []
		return allCatalogStars.filter(st => {
			if (isJunkEntry(st.name)) return false
			const matchesQuery =
				!q ||
				st.name.toLowerCase().includes(q) ||
				st.latin.toLowerCase().includes(q) ||
				st.description.toLowerCase().includes(q) ||
				(st.constellationName || '').toLowerCase().includes(q)
			const matchesSeason =
				selectedSeason === 'Все' || st.season === selectedSeason
			return matchesQuery && matchesSeason
		})
	}, [allCatalogStars, sectionFilter, q, selectedSeason])

	const seasons = ['Все', 'Зима', 'Весна', 'Лето', 'Осень']

	return (
		<main className='min-h-screen bg-[#030712] text-slate-100 flex flex-col'>
			<Navbar />

			<div className='flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full space-y-6'>
				{/* Заголовок и фильтры по сезонам */}
				<div className='flex flex-col md:flex-row md:items-center justify-between gap-4'>
					<div className='flex items-center gap-3'>
						<div className='p-3 rounded-2xl bg-cyan-950/80 border border-cyan-800/60 text-cyan-400'>
							<BookOpen className='w-7 h-7' />
						</div>
						<div>
							<h1 className='text-3xl font-bold text-cyan-400'>
								Энциклопедия звёзд и созвездий
							</h1>
							<p className='text-sm text-slate-400 mt-0.5'>
								Единый каталог для гостей, пользователей и администраторов.
								Нажмите на карточку для подробного описания.
							</p>
						</div>
					</div>

					<div className='flex flex-wrap items-center gap-2'>
						{seasons.map(season => (
							<button
								key={season}
								type='button'
								onClick={() => setSelectedSeason(season)}
								className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
									selectedSeason === season
										? 'bg-cyan-500 text-slate-950 border-cyan-400'
										: 'bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white'
								}`}
							>
								{season}
							</button>
						))}
					</div>
				</div>

				{/* Переключатель раздела каталога */}
				<div className='flex flex-wrap items-center gap-2'>
					<button
						type='button'
						onClick={() => setSectionFilter('all')}
						className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
							sectionFilter === 'all'
								? 'bg-cyan-500 text-slate-950 border-cyan-400'
								: 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
						}`}
					>
						Всё ({constellations.length + allCatalogStars.length})
					</button>
					<button
						type='button'
						onClick={() => setSectionFilter('constellations')}
						className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
							sectionFilter === 'constellations'
								? 'bg-cyan-500 text-slate-950 border-cyan-400'
								: 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
						}`}
					>
						<Compass className='w-3.5 h-3.5' />
						<span>Созвездия ({constellations.length})</span>
					</button>
					<button
						type='button'
						onClick={() => setSectionFilter('stars')}
						className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
							sectionFilter === 'stars'
								? 'bg-amber-400 text-slate-950 border-amber-300'
								: 'bg-slate-900 text-slate-300 border-slate-800 hover:text-white'
						}`}
					>
						<Star className='w-3.5 h-3.5' />
						<span>Каталог звёзд ({allCatalogStars.length})</span>
					</button>
				</div>

				{/* Поиск */}
				<div className='relative'>
					<Search className='w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2' />
					<input
						type='text'
						placeholder='Поиск по названию созвездия или звезды...'
						value={searchQuery}
						onChange={e => setSearchQuery(e.target.value)}
						className='w-full bg-slate-900/90 border border-slate-800 focus:border-cyan-500 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white outline-none transition'
					/>
				</div>

				{loading ? (
					<div className='text-center py-16 text-cyan-400 font-mono text-sm'>
						Загрузка энциклопедии...
					</div>
				) : filteredConstellations.length === 0 &&
				  filteredStars.length === 0 ? (
					<div className='bg-slate-900/70 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm'>
						Объекты по вашему запросу не найдены
					</div>
				) : (
					<div className='space-y-8'>
						{filteredConstellations.length > 0 && (
							<div className='space-y-4'>
								<h2 className='text-base font-bold text-cyan-300 flex items-center gap-2'>
									<Compass className='w-4 h-4' />
									<span>Созвездия ({filteredConstellations.length})</span>
								</h2>
								<div className='grid grid-cols-1 md:grid-cols-2 gap-6'>
									{filteredConstellations.map(item => (
										<article
											key={item.id}
											onClick={() => setActiveConstellation(item)}
											className='bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-xl transition cursor-pointer'
										>
											<div className='space-y-3'>
												<div className='flex items-start justify-between gap-3'>
													<h3 className='text-xl font-bold text-white'>
														{item.name}
													</h3>
													<span className='text-xs font-mono bg-cyan-950/90 text-cyan-300 border border-cyan-800/70 px-3 py-1 rounded-full shrink-0'>
														{item.latin}
													</span>
												</div>

												<p className='text-sm text-slate-300 leading-relaxed line-clamp-3'>
													{item.description}
												</p>
											</div>

											<div className='space-y-1.5 pt-3 border-t border-slate-800/80 text-xs text-slate-400'>
												<p className='flex items-center gap-2'>
													<MapPin className='w-3.5 h-3.5 text-rose-400 shrink-0' />
													<span>
														<strong className='text-slate-200'>
															Расположение / сезон:
														</strong>{' '}
														{item.location || item.season}
													</span>
												</p>

												{item.mythology && (
													<p className='flex items-start gap-2'>
														<Sparkles className='w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5' />
														<span className='line-clamp-2'>
															<strong className='text-slate-200'>
																Мифология:
															</strong>{' '}
															{item.mythology}
														</span>
													</p>
												)}

												<p className='flex items-center gap-2'>
													<Star className='w-3.5 h-3.5 text-cyan-400 shrink-0' />
													<span>
														<strong className='text-slate-200'>
															Звёзд в схеме:
														</strong>{' '}
														{item.stars?.length || 0} • Нажмите для подробностей
													</span>
												</p>
											</div>
										</article>
									))}
								</div>
							</div>
						)}

						{filteredStars.length > 0 && (
							<div className='space-y-4'>
								<h2 className='text-base font-bold text-amber-300 flex items-center gap-2'>
									<Star className='w-4 h-4 text-amber-400' />
									<span>Каталог звёзд ({filteredStars.length})</span>
								</h2>
								<div className='grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5'>
									{filteredStars.map((st, idx) => (
										<article
											key={`${st.id}-${st.name}-${idx}`}
											onClick={() => setActiveStar(st)}
											className='bg-slate-900/80 border border-slate-800 hover:border-amber-400/50 rounded-2xl p-5 flex flex-col justify-between gap-3 shadow-xl transition cursor-pointer'
										>
											<div className='space-y-2'>
												<div className='flex items-start justify-between gap-2'>
													<h3 className='text-lg font-bold text-white flex items-center gap-1.5'>
														<Star className='w-4 h-4 text-amber-400 shrink-0' />
														<span>{st.name}</span>
													</h3>
													<span className='text-xs font-mono bg-amber-950/60 text-amber-300 border border-amber-700/50 px-2.5 py-0.5 rounded-full shrink-0'>
														mag {st.magnitude}
													</span>
												</div>
												<p className='text-xs font-mono text-cyan-300'>
													{st.latin} • {st.constellationName}
												</p>
												<p className='text-xs text-slate-300 leading-relaxed line-clamp-3'>
													{st.description}
												</p>
											</div>

											<div className='pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400'>
												<span>Сезон: {st.season}</span>
												<span>{st.distanceLy}</span>
											</div>
										</article>
									))}
								</div>
							</div>
						)}
					</div>
				)}
			</div>

			{/* Модальное окно подробного описания созвездия */}
			{activeConstellation && (
				<div
					className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'
					onClick={() => setActiveConstellation(null)}
				>
					<div
						className='w-full max-w-xl bg-slate-900 border border-cyan-500/40 rounded-2xl shadow-2xl p-6 space-y-4'
						onClick={e => e.stopPropagation()}
					>
						<div className='flex items-start justify-between border-b border-slate-800 pb-3'>
							<div>
								<h2 className='text-xl font-bold text-white'>
									{activeConstellation.name}{' '}
									<span className='text-sm font-mono text-cyan-300'>
										({activeConstellation.latin})
									</span>
								</h2>
								<p className='text-xs text-slate-400 font-mono mt-1'>
									Сезон: {activeConstellation.season}
									{activeConstellation.bestMonths
										? ` • Видимость: ${activeConstellation.bestMonths}`
										: ''}
									{activeConstellation.areaSqDeg
										? ` • Площадь: ${activeConstellation.areaSqDeg} кв.°`
										: ''}
								</p>
							</div>
							<button
								type='button'
								onClick={() => setActiveConstellation(null)}
								className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer'
							>
								<X className='w-4 h-4' />
							</button>
						</div>

						<div className='space-y-3 text-xs text-slate-200'>
							<p className='leading-relaxed text-sm'>
								{activeConstellation.description}
							</p>

							{activeConstellation.location && (
								<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
									<span className='font-bold text-rose-300 block mb-1'>
										Расположение:
									</span>
									<span className='text-slate-300'>
										{activeConstellation.location}
									</span>
								</div>
							)}

							{activeConstellation.mythology && (
								<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
									<span className='font-bold text-amber-300 block mb-1'>
										Мифология и история:
									</span>
									<p className='text-slate-300 leading-relaxed'>
										{activeConstellation.mythology}
									</p>
								</div>
							)}

							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3 space-y-2'>
								<span className='font-bold text-cyan-300 block'>
									Звёзды созвездия ({activeConstellation.stars?.length || 0}):
								</span>
								<div className='flex flex-wrap gap-1.5'>
									{(activeConstellation.stars || []).map((st, idx) => (
										<button
											key={`${st.name}-${idx}`}
											type='button'
											onClick={() => {
												setActiveConstellation(null)
												setActiveStar(st)
											}}
											className='px-2.5 py-1 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-mono text-amber-300 cursor-pointer'
										>
											★ {st.name} (mag {st.magnitude})
										</button>
									))}
								</div>
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Модальное окно подробного описания звезды */}
			{activeStar && (
				<div
					className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'
					onClick={() => setActiveStar(null)}
				>
					<div
						className='w-full max-w-lg bg-slate-900 border border-amber-400/40 rounded-2xl shadow-2xl p-6 space-y-4'
						onClick={e => e.stopPropagation()}
					>
						<div className='flex items-start justify-between border-b border-slate-800 pb-3'>
							<div>
								<h2 className='text-xl font-bold text-white flex items-center gap-2'>
									<Star className='w-5 h-5 text-amber-400 fill-amber-400' />
									<span>{activeStar.name}</span>
								</h2>
								<p className='text-xs font-mono text-cyan-300 mt-1'>
									{activeStar.latin} • {activeStar.constellationName}
								</p>
							</div>
							<button
								type='button'
								onClick={() => setActiveStar(null)}
								className='p-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer'
							>
								<X className='w-4 h-4' />
							</button>
						</div>

						<div className='grid grid-cols-2 gap-2.5 text-xs font-mono'>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>
									Блеск (mag)
								</span>
								<span className='text-amber-300 font-bold'>
									{activeStar.magnitude}
								</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>Сезон</span>
								<span className='text-white font-bold'>
									{activeStar.season}
								</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>
									Спектральный класс
								</span>
								<span className='text-cyan-300 font-bold'>
									{activeStar.spectralClass || '—'}
								</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>
									Расстояние
								</span>
								<span className='text-white font-bold'>
									{activeStar.distanceLy || '—'}
								</span>
							</div>
						</div>

						<p className='text-sm text-slate-200 leading-relaxed'>
							{activeStar.description}
						</p>
					</div>
				</div>
			)}
		</main>
	)
}
