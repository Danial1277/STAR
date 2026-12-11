'use client';

import React, { useEffect, useState } from 'react';
import Navbar from '@/components/Navbar';
import { Calendar, Sparkles, Compass, Star, MapPin } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const DATE_STORAGE_KEY = 'astro_date_slots_v1';
const CUSTOM_CATALOG_KEY = 'astro_date_custom_catalog_v1';

const MONTHS = [
	'Январь',
	'Февраль',
	'Март',
	'Апрель',
	'Май',
	'Июнь',
	'Июль',
	'Август',
	'Сентябрь',
	'Октябрь',
	'Ноябрь',
	'Декабрь',
];

interface StarDetail {
	id?: string | number;
	name: string;
	latin: string;
	magnitude: number | string;
	spectralClass: string;
	distanceLy: string;
	description: string;
}

interface ConstellationDetail {
	id: number | string;
	name: string;
	latin: string;
	season: 'Зима' | 'Весна' | 'Лето' | 'Осень';
	bestMonths: string;
	areaSqDeg: number;
	mythology: string;
	description: string;
	stars: StarDetail[];
}

interface StoredDateSlot {
	id: string;
	month?: number;
	day?: number;
	date?: string;
	title?: string;
	season?: 'Зима' | 'Весна' | 'Лето' | 'Осень';
	visibilityWindow?: string;
	notes?: string;
	mainConstellationId?: number | string;
	constellationIds?: (number | string)[];
	starNames?: string[];
	dateConstellationOverrides?: Record<string, Partial<ConstellationDetail>>;
	dateStarOverrides?: Record<string, Partial<StarDetail>>;
}

interface DateResultPayload {
	id: number | string;
	matchedSeason: string;
	dateConstellationName: string;
	dateConstellationLatin: string;
	bestMonths: string;
	areaSqDeg: number;
	description: string;
	mythology: string;
	visibilityNotes: string;
	stars: StarDetail[];
	observableConstellations: ConstellationDetail[];
	observableStars: StarDetail[];
}

const JUNK_NAMES = new Set([
	'сато',
	'sato',
	'моргенштерн',
	'morgenstern',
	'morgenshtern',
]);

const isJunkEntry = (name?: unknown): boolean => {
	const s = String(name || '')
		.trim()
		.toLowerCase();
	if (!s) return true;
	if (JUNK_NAMES.has(s)) return true;
	return /^star[\s_-]*\d*$/i.test(s);
};

const CATALOG_CONSTELLATIONS: ConstellationDetail[] = [
	{
		id: 1,
		name: 'Орион',
		latin: 'Orion',
		season: 'Зима',
		bestMonths: 'Ноябрь — Февраль',
		areaSqDeg: 594,
		mythology:
			'В древнегреческой мифологии Орион — великий охотник, помещённый на небосвод рядом с Большим и Малым Псами.',
		description:
			'Одно из самых ярких и узнаваемых созвездий зимнего неба. В центре выделяется «Пояс Ориона» (Альнитак, Альнилам, Минтака), а по углам — красный сверхгигант Бетельгейзе и бело-голубой Ригель.',
		stars: [
			{
				name: 'Бетельгейзе',
				latin: 'Alpha Orionis',
				magnitude: 0.5,
				spectralClass: 'M1-M2 Ia-ab',
				distanceLy: '~550 св. лет',
				description:
					'Красный сверхгигант в правом плече Ориона с выраженным оранжево-красным оттенком и переменной яркостью.',
			},
			{
				name: 'Ригель',
				latin: 'Beta Orionis',
				magnitude: 0.13,
				spectralClass: 'B8Ia',
				distanceLy: '~860 св. лет',
				description:
					'Ярчайшая звезда Ориона и один из самых мощных по светимости бело-голубых сверхгигантов, видимых невооружённым глазом.',
			},
		],
	},
	{
		id: 6,
		name: 'Телец',
		latin: 'Taurus',
		season: 'Зима',
		bestMonths: 'Декабрь — Февраль',
		areaSqDeg: 797,
		mythology:
			'Зодиакальное созвездие, связанное с мифом о белоснежном быке.',
		description:
			'Зимнее созвездие с оранжевым Альдебараном, рогами, уходящими к Эльнат, и рассеянными скоплениями Гиады и Плеяды.',
		stars: [
			{
				name: 'Альдебаран',
				latin: 'Alpha Tauri',
				magnitude: 0.85,
				spectralClass: 'K5III',
				distanceLy: '~65 св. лет',
				description:
					'Яркий оранжевый гигант («глаз Тельца») на краю рассеянного скопления Гиады.',
			},
		],
	},
	{
		id: 2,
		name: 'Большая Медведица',
		latin: 'Ursa Major',
		season: 'Весна',
		bestMonths: 'Март — Май',
		areaSqDeg: 1280,
		mythology:
			'По греческому мифу нимфа Каллисто была превращена в медведицу и вознесена на небосвод.',
		description:
			'Третье по площади созвездие всего неба. Астеризм «Большой Ковш» помогает ориентироваться и находить Полярную звезду по Дубхе и Мераку.',
		stars: [
			{
				name: 'Дубхе',
				latin: 'Alpha Ursae Majoris',
				magnitude: 1.79,
				spectralClass: 'K0III',
				distanceLy: '~123 св. года',
				description:
					'Оранжевый гигант и звезда-«указатель» Большого Ковша, направляющая к Полярной звезде.',
			},
			{
				name: 'Мерак',
				latin: 'Beta Ursae Majoris',
				magnitude: 2.37,
				spectralClass: 'A1V',
				distanceLy: '~79 св. лет',
				description:
					'Белая звезда главной последовательности, образующая вместе с Дубхе переднюю стенку Ковша.',
			},
		],
	},
	{
		id: 9,
		name: 'Лев',
		latin: 'Leo',
		season: 'Весна',
		bestMonths: 'Март — Май',
		areaSqDeg: 947,
		mythology:
			'Символизирует Немейского льва — первый из двенадцати подвигов Геракла.',
		description:
			'Яркое весеннее зодиакальное созвездие с астеризмом «Серп Льва» и яркой звездой Регул.',
		stars: [
			{
				name: 'Регул',
				latin: 'Alpha Leonis',
				magnitude: 1.35,
				spectralClass: 'B8IVn',
				distanceLy: '~79 св. лет',
				description:
					'Ярчайшая звезда созвездия Льва («Сердце Льва»), лежащая вблизи эклиптики.',
			},
		],
	},
	{
		id: 3,
		name: 'Лира',
		latin: 'Lyra',
		season: 'Лето',
		bestMonths: 'Июнь — Август',
		areaSqDeg: 286,
		mythology:
			'Созвездие символизирует лиру легендарного музыканта и поэта Орфея.',
		description:
			'Компактное летнее созвездие с ослепительной Вегой — одной из трёх вершин Летнего треугольника.',
		stars: [
			{
				name: 'Вега',
				latin: 'Alpha Lyrae',
				magnitude: 0.03,
				spectralClass: 'A0Va',
				distanceLy: '~25 св. лет',
				description:
					'Эталонная звезда блеска в астрономии и одна из ярчайших звёзд летнего неба.',
			},
		],
	},
	{
		id: 4,
		name: 'Лебедь',
		latin: 'Cygnus',
		season: 'Лето',
		bestMonths: 'Июль — Сентябрь',
		areaSqDeg: 804,
		mythology:
			'Связано с мифами о небесной птице, летящей вдоль Млечного Пути.',
		description:
			'Созвездие летнего неба, формирующее «Северный Крест»; сверхгигант Денеб входит в Летний треугольник.',
		stars: [
			{
				name: 'Денеб',
				latin: 'Alpha Cygni',
				magnitude: 1.25,
				spectralClass: 'A2Ia',
				distanceLy: '~2600 св. лет',
				description:
					'Один из самых удалённых и мощных сверхгигантов, видимых невооружённым глазом.',
			},
		],
	},
	{
		id: 5,
		name: 'Кассиопея',
		latin: 'Cassiopeia',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 598,
		mythology:
			'Названа в честь царицы Эфиопии Кассиопеи из мифов о Персее и Андромеде.',
		description:
			'Легко узнаётся по форме буквы «W» или «M» в северной части неба; удобна для наблюдений осенью.',
		stars: [
			{
				name: 'Шедар',
				latin: 'Alpha Cassiopeiae',
				magnitude: 2.24,
				spectralClass: 'K0IIIa',
				distanceLy: '~228 св. лет',
				description: 'Оранжевый гигант, обычно самый яркий в Кассиопее.',
			},
		],
	},
];

const SEASON_EXTRA_STARS: Record<'Зима' | 'Весна' | 'Лето' | 'Осень', StarDetail[]> = {
	Зима: [
		{
			name: 'Сириус',
			latin: 'Alpha Canis Majoris',
			magnitude: -1.46,
			spectralClass: 'A1V + DA2',
			distanceLy: '~8.6 св. лет',
			description: 'Самая яркая звезда ночного неба в созвездии Большого Пса.',
		},
		{
			name: 'Капелла',
			latin: 'Alpha Aurigae',
			magnitude: 0.08,
			spectralClass: 'G8III + G1III',
			distanceLy: '~42.9 св. года',
			description: 'Яркая жёлтая звезда зимнего неба в созвездии Возничего.',
		},
	],
	Весна: [
		{
			name: 'Арктур',
			latin: 'Alpha Bootis',
			magnitude: -0.05,
			spectralClass: 'K1.5IIIpe',
			distanceLy: '~37 св. года',
			description: 'Яркий оранжевый гигант весеннего неба в созвездии Волопаса.',
		},
		{
			name: 'Спика',
			latin: 'Alpha Virginis',
			magnitude: 0.97,
			spectralClass: 'B1III-IV',
			distanceLy: '~250 св. лет',
			description: 'Яркая голубовато-белая звезда в созвездии Девы.',
		},
	],
	Лето: [
		{
			name: 'Альтаир',
			latin: 'Alpha Aquilae',
			magnitude: 0.77,
			spectralClass: 'A7V',
			distanceLy: '~16.7 св. лет',
			description: 'Вершина Летнего треугольника в созвездии Орла.',
		},
		{
			name: 'Антарес',
			latin: 'Alpha Scorpii',
			magnitude: 1.06,
			spectralClass: 'M1.5Iab-b',
			distanceLy: '~550 св. лет',
			description: 'Красный сверхгигант в созвездии Скорпиона.',
		},
	],
	Осень: [
		{
			name: 'Полярная',
			latin: 'Alpha Ursae Minoris',
			magnitude: 1.98,
			spectralClass: 'F7Ib',
			distanceLy: '~433 св. года',
			description: 'Ориентир северного направления в созвездии Малой Медведицы.',
		},
		{
			name: 'Фомальгаут',
			latin: 'Alpha Piscis Austrini',
			magnitude: 1.16,
			spectralClass: 'A3V',
			distanceLy: '~25 св. лет',
			description: 'Яркая звезда осеннего неба в созвездии Южной Рыбы.',
		},
	],
};

const getSeasonByMonth = (m: number): 'Зима' | 'Весна' | 'Лето' | 'Осень' => {
	if (m === 12 || m === 1 || m === 2) return 'Зима';
	if (m >= 3 && m <= 5) return 'Весна';
	if (m >= 6 && m <= 8) return 'Лето';
	return 'Осень';
};

const findMatchingStoredSlot = (m: number, d: number): StoredDateSlot | null => {
	if (typeof window === 'undefined') return null;
	try {
		const raw = localStorage.getItem(DATE_STORAGE_KEY);
		if (!raw) return null;
		const list = JSON.parse(raw);
		if (!Array.isArray(list)) return null;
		const mm = String(m).padStart(2, '0');
		const dd = String(d).padStart(2, '0');

		return (
			list.find((slot: any) => {
				if (Number(slot?.month) === m && Number(slot?.day) === d) return true;
				return String(slot?.date || '').endsWith(`-${mm}-${dd}`);
			}) ||
			list.find((slot: any) => {
				if (Number(slot?.month) === m) return true;
				return String(slot?.date || '').slice(5, 7) === mm;
			}) ||
			null
		);
	} catch {
		return null;
	}
};

const loadCustomCatalog = () => {
	if (typeof window === 'undefined') {
		return { constellations: CATALOG_CONSTELLATIONS, stars: [] as StarDetail[] };
	}
	try {
		const raw = localStorage.getItem(CUSTOM_CATALOG_KEY);
		if (!raw) {
			return { constellations: CATALOG_CONSTELLATIONS, stars: [] as StarDetail[] };
		}
		const parsed = JSON.parse(raw);
		const extraConstellations: ConstellationDetail[] = Array.isArray(
			parsed?.constellations
		)
			? parsed.constellations
				.filter((c: any) => !isJunkEntry(c?.name))
				.map((c: any, idx: number) => ({
					id: c.id ?? `custom-c-${idx}`,
					name: String(c.name).trim(),
					latin: String(c.latin || 'Constellation').trim(),
					season: (c.season || 'Зима') as
						| 'Зима'
						| 'Весна'
						| 'Лето'
						| 'Осень',
					bestMonths: String(c.bestMonths || 'Круглый год'),
					areaSqDeg: Number(c.areaSqDeg) || 400,
					mythology: String(
						c.mythology || 'Описание созвездия из каталога наблюдений.'
					),
					description: String(
						c.description || 'Подробное описание созвездия.'
					),
					stars: Array.isArray(c.stars)
						? c.stars
							.map((s: any) =>
								typeof s === 'string'
									? {
										name: s,
										latin: 'Звезда',
										magnitude: 1.8,
										spectralClass: 'A0V',
										distanceLy: '~150 св. лет',
										description: `Звезда ${s} в созвездии ${String(c.name).trim()}.`,
									}
									: s
							)
							.filter((s: any) => !isJunkEntry(s?.name))
						: [],
				}))
			: [];

		const mergedConstMap = new Map<string, ConstellationDetail>();
		for (const c of [...CATALOG_CONSTELLATIONS, ...extraConstellations]) {
			const key = String(c.id).toLowerCase();
			const existing = mergedConstMap.get(key);
			if (existing) {
				mergedConstMap.set(key, {
					...existing,
					...c,
					stars: c.stars?.length ? c.stars : existing.stars,
				});
			} else {
				mergedConstMap.set(key, c);
			}
		}

		const extraStars: StarDetail[] = Array.isArray(parsed?.stars)
			? parsed.stars
				.filter((s: any) => !isJunkEntry(s?.name))
				.map((s: any) => ({
					id: s.id,
					name: String(s.name).trim(),
					latin: String(s.latin || 'Alpha Star').trim(),
					magnitude: s.magnitude ?? 1.5,
					spectralClass: String(s.spectralClass || 'A0V'),
					distanceLy: String(s.distanceLy || '~120 св. лет'),
					description: String(
						s.description || `Звезда ${String(s.name).trim()}.`
					),
				}))
			: [];

		return {
			constellations: Array.from(mergedConstMap.values()),
			stars: extraStars,
		};
	} catch {
		return { constellations: CATALOG_CONSTELLATIONS, stars: [] as StarDetail[] };
	}
};

const buildDetailedResult = (
	apiData: any,
	m: number,
	d: number
): DateResultPayload => {
	const slot = findMatchingStoredSlot(m, d);
	const customCatalog = loadCustomCatalog();
	const allConstellations = customCatalog.constellations;

	const seasonName = (slot?.season ||
		apiData?.matchedSeason ||
		apiData?.season ||
		getSeasonByMonth(m)) as 'Зима' | 'Весна' | 'Лето' | 'Осень';

	const seasonConstellations = allConstellations.filter(
		(c) => c.season === seasonName
	);

	const applyConstOverride = (c: ConstellationDetail): ConstellationDetail => {
		const ov = slot?.dateConstellationOverrides?.[String(c.id)];
		if (!ov) return c;
		return {
			...c,
			name: ov.name ?? c.name,
			latin: ov.latin ?? c.latin,
			season: (ov.season ?? c.season) as 'Зима' | 'Весна' | 'Лето' | 'Осень',
			description: ov.description ?? c.description,
			mythology: ov.mythology ?? c.mythology,
		};
	};

	const slotMainConst = slot?.mainConstellationId
		? allConstellations.find(
			(c) => String(c.id) === String(slot.mainConstellationId)
		)
		: null;

	const rawMainName =
		slotMainConst?.name ||
		apiData?.dateConstellationName ||
		apiData?.name ||
		seasonConstellations[0]?.name ||
		'Орион';

	const cleanMainName = isJunkEntry(rawMainName)
		? seasonConstellations[0]?.name || 'Орион'
		: String(rawMainName).trim();

	const matchedFromCatalog = applyConstOverride(
		slotMainConst ||
		allConstellations.find(
			(c) => c.name.toLowerCase() === cleanMainName.toLowerCase()
		) ||
		seasonConstellations[0] ||
		allConstellations[0]
	);

	const extraConstellations =
		slot?.constellationIds && Array.isArray(slot.constellationIds)
			? allConstellations
				.filter((c) =>
					slot.constellationIds!.some((id: any) => String(id) === String(c.id))
				)
				.map(applyConstOverride)
			: [];

	const combinedConstMap = new Map<string, ConstellationDetail>();
	for (const c of [
		matchedFromCatalog,
		...extraConstellations,
		...seasonConstellations.map(applyConstOverride),
	]) {
		const k = String(c.id);
		if (!combinedConstMap.has(k)) combinedConstMap.set(k, c);
	}
	const observableConstellations = Array.from(combinedConstMap.values());

	const allKnownStars: StarDetail[] = [
		...customCatalog.stars,
		...(SEASON_EXTRA_STARS[seasonName] || []),
		...observableConstellations.flatMap((c) => c.stars || []),
	];

	const applyStarOverride = (st: StarDetail): StarDetail => {
		const ov = slot?.dateStarOverrides?.[st.name];
		if (!ov) return st;
		return {
			...st,
			name: ov.name ?? st.name,
			latin: ov.latin ?? st.latin,
			magnitude: ov.magnitude ?? st.magnitude,
			spectralClass: ov.spectralClass ?? st.spectralClass,
			distanceLy: ov.distanceLy ?? st.distanceLy,
			description: ov.description ?? st.description,
		};
	};

	const apiStars = Array.isArray(apiData?.stars)
		? apiData.stars
			.filter((s: any) => !isJunkEntry(s?.name))
			.map((s: any) =>
				applyStarOverride({
					name: String(s.name).trim(),
					latin: String(s.latin || 'Звезда').trim(),
					magnitude: s.magnitude ?? 1.5,
					spectralClass: String(
						s.spectralClass || 'Главная последовательность'
					),
					distanceLy: String(s.distanceLy || '~150 св. лет'),
					description: String(
						s.description ||
						`Яркая звезда ${String(s.name).trim()}, доступная для наблюдения в сезон «${seasonName}».`
					).trim(),
				})
			)
		: [];

	const mainStars = (
		apiStars.length > 0 ? apiStars : matchedFromCatalog.stars || []
	).map(applyStarOverride);

	const slotStars =
		slot?.starNames && Array.isArray(slot.starNames)
			? slot.starNames
				.filter((n) => !isJunkEntry(n))
				.map((n) => {
					const found = allKnownStars.find(
						(x) => x.name.toLowerCase() === String(n).toLowerCase()
					);
					return applyStarOverride(
						found || {
							name: String(n).trim(),
							latin: 'Alpha Star',
							magnitude: 1.5,
							spectralClass: 'A0V',
							distanceLy: '~120 св. лет',
							description: `Звезда ${String(n).trim()}, отмеченная для наблюдения на выбранную дату.`,
						}
					);
				})
			: [];

	const observableStars = [
		...slotStars,
		...(SEASON_EXTRA_STARS[seasonName] || []).map(applyStarOverride),
		...observableConstellations.flatMap((c) =>
			(c.stars || []).slice(0, 1).map(applyStarOverride)
		),
	].filter(
		(st, index, arr) =>
			arr.findIndex((x) => x.name.toLowerCase() === st.name.toLowerCase()) === index
	);

	const visibilityText = slot
		? [
			slot.title,
			slot.visibilityWindow ? `(${slot.visibilityWindow})` : '',
			slot.notes ? `— ${slot.notes}` : '',
		]
			.filter(Boolean)
			.join(' ')
		: `На ${d} ${MONTHS[m - 1]} (${seasonName}) наилучшие условия для наблюдения объектов сезонного неба в тёмное время суток без засветки.`;

	return {
		id: matchedFromCatalog.id,
		matchedSeason: seasonName,
		dateConstellationName: matchedFromCatalog.name,
		dateConstellationLatin: matchedFromCatalog.latin,
		bestMonths: matchedFromCatalog.bestMonths,
		areaSqDeg: matchedFromCatalog.areaSqDeg,
		description: matchedFromCatalog.description,
		mythology: matchedFromCatalog.mythology,
		visibilityNotes: visibilityText,
		stars: mainStars,
		observableConstellations,
		observableStars,
	};
};

export default function DateFinderPage() {
	const [month, setMonth] = useState(11);
	const [day, setDay] = useState(25);
	const [result, setResult] = useState<DateResultPayload | null>(null);
	const [loading, setLoading] = useState(false);
	const [configuredSlots, setConfiguredSlots] = useState<StoredDateSlot[]>([]);

	useEffect(() => {
		try {
			const raw = localStorage.getItem(DATE_STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (Array.isArray(parsed)) setConfiguredSlots(parsed);
			}
		} catch { }
	}, []);

	const triggerSearch = async (m: number, d: number) => {
		setLoading(true);
		try {
			const res = await fetch(
				`${API_BASE}/api/constellations/by-date?month=${m}&day=${d}`
			);
			const data = res.ok ? await res.json() : null;
			setResult(buildDetailedResult(data, m, d));
		} catch (err) {
			console.error(err);
			setResult(buildDetailedResult(null, m, d));
		} finally {
			setLoading(false);
		}
	};

	const findConstellation = async (e: React.FormEvent) => {
		e.preventDefault();
		await triggerSearch(month, day);
	};

	return (
		<main className='min-h-screen bg-[#030712] text-slate-100 flex flex-col'>
			<Navbar />
			<div className='flex-1 flex flex-col items-center justify-center p-6 max-w-4xl mx-auto w-full'>
				<div className='flex items-center gap-2.5 text-cyan-400 mb-6'>
					<Calendar className='w-7 h-7' />
					<h1 className='text-3xl font-bold text-white'>
						Созвездие по дате в любое время года
					</h1>
				</div>

				{configuredSlots.length > 0 && (
					<div className='flex flex-wrap items-center justify-center gap-2 mb-5 max-w-3xl'>
						{configuredSlots.map((slot) => {
							const parts = String(slot.date || '').split('-');
							const sm = Number(slot.month) || Number(parts[1]) || 1;
							const sd = Number(slot.day) || Number(parts[2]) || 1;
							const isCurrent = month === sm && day === sd;
							return (
								<button
									key={slot.id}
									type='button'
									onClick={() => {
										setMonth(sm);
										setDay(sd);
										triggerSearch(sm, sd);
									}}
									className={`px-3 py-1.5 rounded-xl text-xs font-mono border transition cursor-pointer ${isCurrent
										? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
										: 'bg-slate-900/90 text-slate-300 border-slate-800 hover:border-cyan-500/50'
										}`}
								>
									{sd} {MONTHS[sm - 1]} • {slot.season || getSeasonByMonth(sm)}
								</button>
							);
						})}
					</div>
				)}

				<form
					onSubmit={findConstellation}
					className='bg-slate-900/85 border border-slate-800 p-6 rounded-2xl w-full max-w-2xl space-y-5 shadow-2xl backdrop-blur-xl'
				>
					<div className='grid grid-cols-1 sm:grid-cols-2 gap-4'>
						<div>
							<label className='block text-sm text-slate-400 mb-1.5'>
								Месяц
							</label>
							<select
								value={month}
								onChange={(e) => setMonth(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-base outline-none focus:border-cyan-500'
							>
								{MONTHS.map((m, idx) => (
									<option key={m} value={idx + 1}>
										{m}
									</option>
								))}
							</select>
						</div>
						<div>
							<label className='block text-sm text-slate-400 mb-1.5'>
								День месяца
							</label>
							<input
								type='number'
								min='1'
								max='31'
								value={day}
								onChange={(e) => setDay(Number(e.target.value))}
								className='w-full bg-slate-950 border border-slate-700 rounded-xl px-4 py-3 text-white text-base outline-none focus:border-cyan-500'
							/>
						</div>
					</div>

					<button
						type='submit'
						className='w-full bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold py-3.5 rounded-xl transition shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 text-base cursor-pointer'
					>
						<Sparkles className='w-5 h-5' />
						<span>
							{loading
								? 'Подбираем созвездие...'
								: 'Найти созвездие для этой даты'}
						</span>
					</button>
				</form>

				{result && (
					<div className='mt-8 bg-slate-900/90 border border-cyan-500/40 p-6 rounded-2xl w-full shadow-2xl space-y-6'>
						<div className='flex flex-wrap justify-between items-start gap-2'>
							<div>
								<span className='text-xs font-mono uppercase text-purple-400 bg-purple-950/60 border border-purple-800/50 px-3 py-1 rounded-full'>
									Время года: {result.matchedSeason}
								</span>
								<h2 className='text-2xl font-bold text-white mt-2'>
									{result.dateConstellationName}
								</h2>
								<p className='text-xs font-mono text-slate-400 mt-1'>
									Лучший период: {result.bestMonths} • Площадь:{' '}
									{result.areaSqDeg} кв.°
								</p>
							</div>
							<span className='text-xs bg-cyan-950 text-cyan-400 px-3 py-1.5 rounded-full font-mono border border-cyan-800'>
								{result.dateConstellationLatin}
							</span>
						</div>

						<p className='text-slate-300 text-sm leading-relaxed'>
							{result.description}
						</p>

						<div className='bg-slate-950/90 border border-slate-800 rounded-xl p-4 space-y-2 text-xs text-slate-300'>
							<p className='flex items-start gap-2 leading-relaxed'>
								<Sparkles className='w-4 h-4 text-amber-400 shrink-0 mt-0.5' />
								<span>
									<strong className='text-white'>Мифология:</strong>{' '}
									{result.mythology}
								</span>
							</p>
							<p className='flex items-start gap-2 leading-relaxed'>
								<MapPin className='w-4 h-4 text-cyan-400 shrink-0 mt-0.5' />
								<span>
									<strong className='text-white'>Условия наблюдения:</strong>{' '}
									{result.visibilityNotes}
								</span>
							</p>
						</div>

						<div className='space-y-3'>
							<h3 className='text-sm font-bold text-cyan-300 flex items-center gap-2'>
								<Star className='w-4 h-4 text-amber-400' />
								<span>
									Ключевые звёзды созвездия {result.dateConstellationName} (
									{result.stars.length})
								</span>
							</h3>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
								{result.stars.map((st, idx) => (
									<div
										key={`${st.name}-${idx}`}
										className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1.5 text-xs'
									>
										<div className='flex items-center justify-between gap-2'>
											<span className='font-bold text-white text-sm'>
												{st.name}
											</span>
											<span className='font-mono text-amber-300'>
												mag {st.magnitude}
											</span>
										</div>
										<p className='font-mono text-cyan-300 text-[11px]'>
											{st.latin} • {st.spectralClass} • {st.distanceLy}
										</p>
										<p className='text-slate-300 leading-relaxed'>
											{st.description}
										</p>
									</div>
								))}
							</div>
						</div>

						<div className='space-y-3 pt-2 border-t border-slate-800'>
							<h3 className='text-sm font-bold text-purple-300 flex items-center gap-2'>
								<Compass className='w-4 h-4 text-purple-400' />
								<span>
									Созвездия, доступные для наблюдения в выбранную дату (
									{result.observableConstellations.length})
								</span>
							</h3>
							<div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
								{result.observableConstellations.map((c) => (
									<div
										key={c.id}
										className='bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-1.5 text-xs'
									>
										<div className='flex items-center justify-between gap-2'>
											<span className='font-bold text-white text-sm'>
												{c.name}{' '}
												<span className='font-mono text-cyan-300 text-xs'>
													({c.latin})
												</span>
											</span>
											<span className='font-mono text-slate-400'>
												{c.bestMonths}
											</span>
										</div>
										<p className='text-slate-300 leading-relaxed'>
											{c.description}
										</p>
										{c.stars?.length > 0 && (
											<p className='text-[11px] font-mono text-amber-300'>
												Звёзды: {c.stars.map((s) => s.name).join(', ')}
											</p>
										)}
									</div>
								))}
							</div>
						</div>

						<div className='space-y-3 pt-2 border-t border-slate-800'>
							<h3 className='text-sm font-bold text-amber-300 flex items-center gap-2'>
								<Star className='w-4 h-4 text-amber-400 fill-amber-400' />
								<span>
									Яркие звёзды сезона для наблюдения (
									{result.observableStars.length})
								</span>
							</h3>
							<div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
								{result.observableStars.map((st, idx) => (
									<div
										key={`${st.name}-obs-${idx}`}
										className='bg-slate-950 border border-slate-800 rounded-xl p-3.5 space-y-1 text-xs'
									>
										<div className='flex items-center justify-between'>
											<span className='font-bold text-amber-200'>
												★ {st.name}
											</span>
											<span className='font-mono text-amber-400'>
												mag {st.magnitude}
											</span>
										</div>
										<p className='font-mono text-[11px] text-slate-400'>
											{st.latin} • {st.distanceLy}
										</p>
										<p className='text-slate-300 leading-relaxed'>
											{st.description}
										</p>
									</div>
								))}
							</div>
						</div>

						<div className='flex justify-between items-center pt-3 border-t border-slate-800'>
							<span className='text-xs text-slate-400 font-mono'>
								Дата: {day} {MONTHS[month - 1]}
							</span>
							{result.id && (
								<a
									href='/map'
									className='bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5'
								>
									<Compass className='w-4 h-4' />
									<span>Открыть на карте</span>
								</a>
							)}
						</div>
					</div>
				)}
			</div>
		</main>
	);
}