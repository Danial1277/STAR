'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Navbar from '@/components/Navbar';
import {
	Calendar,
	Compass,
	Star,
	Plus,
	Trash2,
	Save,
	Link2,
	MousePointer,
	Eraser,
} from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';
const DATE_STORAGE_KEY = 'astro_date_slots_v1';
const CUSTOM_CATALOG_KEY = 'astro_date_custom_catalog_v1';

type MainSection = 'constellations' | 'stars' | 'dates';

interface SchemeStar {
	name: string;
	latin?: string;
	x: number;
	y: number;
	size?: number;
	color?: string;
	type?: string;
	distance?: string;
}

interface ConstellationRecord {
	id: string | number;
	name: string;
	latin: string;
	season: string;
	description: string;
	stars: SchemeStar[];
	lines: [number, number][];
}

interface StandaloneStarRecord {
	id: string | number;
	name: string;
	latin: string;
	magnitude: string;
	spectralClass: string;
	distanceLy: string;
	season: string;
	description: string;
	x: number;
	y: number;
}

interface DateSlotRecord {
	id: string;
	date: string;
	title: string;
	season: string;
	visibilityWindow: string;
	notes: string;
	constellationIds: (string | number)[];
	starNames: string[];
}

const INITIAL_CONSTELLATIONS: ConstellationRecord[] = [
	{
		id: 1,
		name: 'Орион',
		latin: 'Orion',
		season: 'Зима',
		description:
			'Яркое зимнее созвездие с Поясом Ориона, Бетельгейзе и Ригелем.',
		stars: [
			{ name: 'Бетельгейзе', latin: 'Alpha Orionis', x: -70, y: -65, size: 7, color: '#fb923c', type: 'Красный сверхгигант', distance: '~550 св. лет' },
			{ name: 'Беллатрикс', latin: 'Gamma Orionis', x: 70, y: -60, size: 5.5, color: '#38bdf8', type: 'Голубой гигант', distance: '~250 св. лет' },
			{ name: 'Альнилам', latin: 'Epsilon Orionis', x: 0, y: 0, size: 5.5, color: '#bae6fd', type: 'Голубой сверхгигант', distance: '~2000 св. лет' },
			{ name: 'Саиф', latin: 'Kappa Orionis', x: -65, y: 70, size: 5, color: '#38bdf8', type: 'Голубой сверхгигант', distance: '~650 св. лет' },
			{ name: 'Ригель', latin: 'Beta Orionis', x: 75, y: 75, size: 7, color: '#38bdf8', type: 'Голубой сверхгигант', distance: '~860 св. лет' },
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
		description:
			'Северное созвездие, знаменитое астеризмом Большой Ковш.',
		stars: [
			{ name: 'Дубхе', latin: 'Alpha Ursae Majoris', x: -85, y: -35, size: 6, color: '#fde68a', type: 'Оранжевый гигант', distance: '~123 св. года' },
			{ name: 'Мерак', latin: 'Beta Ursae Majoris', x: -80, y: 40, size: 5.5, color: '#ffffff', type: 'Белая звезда', distance: '~79 св. лет' },
			{ name: 'Фекда', latin: 'Gamma Ursae Majoris', x: -10, y: 45, size: 5, color: '#ffffff', type: 'Белая звезда', distance: '~83 св. года' },
			{ name: 'Алиот', latin: 'Epsilon Ursae Majoris', x: 50, y: 10, size: 6, color: '#bae6fd', type: 'Бело-голубая звезда', distance: '~82 св. года' },
			{ name: 'Алькаид', latin: 'Eta Ursae Majoris', x: 115, y: -30, size: 5.5, color: '#38bdf8', type: 'Голубовато-белая звезда', distance: '~104 св. года' },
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
		name: 'Кассиопея',
		latin: 'Cassiopeia',
		season: 'Осень',
		description: 'Северное созвездие в форме буквы W или M.',
		stars: [
			{ name: 'Шедар', latin: 'Alpha Cassiopeiae', x: -90, y: -25, size: 6, color: '#fb923c', type: 'Оранжевый гигант', distance: '~228 св. лет' },
			{ name: 'Каф', latin: 'Beta Cassiopeiae', x: -35, y: 35, size: 5.5, color: '#ffffff', type: 'Бело-жёлтая звезда', distance: '~55 св. лет' },
			{ name: 'Гамма Кассиопеи', latin: 'Gamma Cassiopeiae', x: 15, y: -20, size: 5.5, color: '#38bdf8', type: 'Переменная звезда', distance: '~550 св. лет' },
			{ name: 'Рукбах', latin: 'Delta Cassiopeiae', x: 85, y: 30, size: 5, color: '#ffffff', type: 'Белая звезда', distance: '~99 св. лет' },
		],
		lines: [
			[0, 1],
			[1, 2],
			[2, 3],
		],
	},
];

const INITIAL_STARS: StandaloneStarRecord[] = [
	{
		id: 'sirius',
		name: 'Сириус',
		latin: 'Alpha Canis Majoris',
		magnitude: '-1.46',
		spectralClass: 'A1V + DA2',
		distanceLy: '~8.6 св. лет',
		season: 'Зима',
		description: 'Самая яркая звезда ночного неба Земли.',
		x: -110,
		y: 45,
	},
	{
		id: 'arcturus',
		name: 'Арктур',
		latin: 'Alpha Bootis',
		magnitude: '-0.05',
		spectralClass: 'K1.5IIIpe',
		distanceLy: '~37 св. года',
		season: 'Весна',
		description: 'Яркий оранжевый гигант весеннего неба.',
		x: 110,
		y: -45,
	},
	{
		id: 'vega',
		name: 'Вега',
		latin: 'Alpha Lyrae',
		magnitude: '0.03',
		spectralClass: 'A0Va',
		distanceLy: '~25 св. лет',
		season: 'Лето',
		description: 'Яркая звезда летнего неба в созвездии Лиры.',
		x: 0,
		y: -70,
	},
	{
		id: 'polaris',
		name: 'Полярная',
		latin: 'Alpha Ursae Minoris',
		magnitude: '1.98',
		spectralClass: 'F7Ib',
		distanceLy: '~433 св. года',
		season: 'Осень',
		description: 'Ориентир северного направления.',
		x: -10,
		y: 65,
	},
];

const INITIAL_SLOTS: DateSlotRecord[] = [
	{
		id: 'slot-2026-12-14',
		date: '2026-12-14',
		title: 'Зимний небесный смотр — Орион',
		season: 'Зима',
		visibilityWindow: '20:00 — 02:30',
		notes: 'Ясное зимнее небо, отличная видимость Ориона и Сириуса.',
		constellationIds: [1],
		starNames: ['Сириус'],
	},
	{
		id: 'slot-2026-04-18',
		date: '2026-04-18',
		title: 'Весеннее небо — Большая Медведица и Арктур',
		season: 'Весна',
		visibilityWindow: '21:30 — 01:30',
		notes: 'Большой Ковш высоко над горизонтом.',
		constellationIds: [2],
		starNames: ['Арктур'],
	},
];

export default function AdminStarsPage() {
	const [section, setSection] = useState<MainSection>('constellations');
	const [statusMsg, setStatusMsg] = useState<string>('');

	const [constellations, setConstellations] =
		useState<ConstellationRecord[]>(INITIAL_CONSTELLATIONS);
	const [stars, setStars] = useState<StandaloneStarRecord[]>(INITIAL_STARS);
	const [slots, setSlots] = useState<DateSlotRecord[]>(INITIAL_SLOTS);

	// Редактирование/создание созвездия + мини-схема
	const [selectedConstId, setSelectedConstId] = useState<string>('1');
	const [isCreatingConst, setIsCreatingConst] = useState<boolean>(false);
	const [cName, setCName] = useState<string>('');
	const [cLatin, setCLatin] = useState<string>('');
	const [cSeason, setCSeason] = useState<string>('Зима');
	const [cDesc, setCDesc] = useState<string>('');
	const [cStars, setCStars] = useState<SchemeStar[]>([]);
	const [cLines, setCLines] = useState<[number, number][]>([]);
	const [newStarLabel, setNewStarLabel] = useState<string>('');
	const [schemeMode, setSchemeMode] = useState<'draw' | 'connect'>('draw');
	const [connectFromIdx, setConnectFromIdx] = useState<number | null>(null);
	const [draggingStarIdx, setDraggingStarIdx] = useState<number | null>(null);
	const constCanvasRef = useRef<HTMLCanvasElement | null>(null);

	// Редактирование/создание одиночной звезды + мини-схема
	const [selectedStarId, setSelectedStarId] = useState<string>('sirius');
	const [isCreatingStar, setIsCreatingStar] = useState<boolean>(false);
	const [sName, setSName] = useState<string>('');
	const [sLatin, setSLatin] = useState<string>('');
	const [sMag, setSMag] = useState<string>('1.0');
	const [sSpec, setSSpec] = useState<string>('A0V');
	const [sDist, setSDist] = useState<string>('~100 св. лет');
	const [sSeason, setSSeason] = useState<string>('Зима');
	const [sDesc, setSDesc] = useState<string>('');
	const [sX, setSX] = useState<number>(0);
	const [sY, setSY] = useState<number>(0);
	const starCanvasRef = useRef<HTMLCanvasElement | null>(null);

	// Управление датами
	const [newDateStr, setNewDateStr] = useState<string>('2026-12-25');
	const [newDateTitle, setNewDateTitle] = useState<string>('');
	const [newDateSeason, setNewDateSeason] = useState<string>('Зима');
	const [newDateWindow, setNewDateWindow] = useState<string>('21:00 — 02:00');
	const [newDateNotes, setNewDateNotes] = useState<string>('');
	const [newDateConstIds, setNewDateConstIds] = useState<(string | number)[]>([1]);
	const [newDateStarNames, setNewDateStarNames] = useState<string[]>(['Сириус']);

	const loadConstellationIntoForm = (c: ConstellationRecord) => {
		setIsCreatingConst(false);
		setSelectedConstId(String(c.id));
		setCName(c.name);
		setCLatin(c.latin);
		setCSeason(c.season);
		setCDesc(c.description);
		setCStars(Array.isArray(c.stars) ? c.stars.map((x) => ({ ...x })) : []);
		setCLines(
			Array.isArray(c.lines)
				? c.lines.map(([a, b]) => [a, b] as [number, number])
				: []
		);
		setConnectFromIdx(null);
	};

	const startNewConstellation = () => {
		setIsCreatingConst(true);
		setCName('');
		setCLatin('');
		setCSeason('Зима');
		setCDesc('');
		setCStars([]);
		setCLines([]);
		setConnectFromIdx(null);
	};

	const loadStarIntoForm = (st: StandaloneStarRecord) => {
		setIsCreatingStar(false);
		setSelectedStarId(String(st.id));
		setSName(st.name);
		setSLatin(st.latin);
		setSMag(st.magnitude);
		setSSpec(st.spectralClass);
		setSDist(st.distanceLy);
		setSSeason(st.season);
		setSDesc(st.description);
		setSX(st.x ?? 0);
		setSY(st.y ?? 0);
	};

	const startNewStar = () => {
		setIsCreatingStar(true);
		setSName('');
		setSLatin('');
		setSMag('1.2');
		setSSpec('A0V');
		setSDist('~150 св. лет');
		setSSeason('Зима');
		setSDesc('');
		setSX(0);
		setSY(0);
	};

	useEffect(() => {
		let cList = INITIAL_CONSTELLATIONS;
		let sList = INITIAL_STARS;
		let slotList = INITIAL_SLOTS;

		try {
			const rawCat = localStorage.getItem(CUSTOM_CATALOG_KEY);
			if (rawCat) {
				const parsed = JSON.parse(rawCat);
				if (Array.isArray(parsed.constellations) && parsed.constellations.length) {
					cList = parsed.constellations;
				}
				if (Array.isArray(parsed.stars) && parsed.stars.length) {
					sList = parsed.stars;
				}
			}
		} catch { }

		try {
			const rawSlots = localStorage.getItem(DATE_STORAGE_KEY);
			if (rawSlots) {
				const parsedSlots = JSON.parse(rawSlots);
				if (Array.isArray(parsedSlots) && parsedSlots.length) {
					slotList = parsedSlots;
				}
			}
		} catch { }

		setConstellations(cList);
		setStars(sList);
		setSlots(slotList);

		if (cList[0]) loadConstellationIntoForm(cList[0]);
		if (sList[0]) loadStarIntoForm(sList[0]);
	}, []);

	const persistCatalogAndSlots = (
		nextC: ConstellationRecord[],
		nextS: StandaloneStarRecord[],
		nextSlots: DateSlotRecord[]
	) => {
		setConstellations(nextC);
		setStars(nextS);
		setSlots(nextSlots);
		if (typeof window !== 'undefined') {
			localStorage.setItem(
				CUSTOM_CATALOG_KEY,
				JSON.stringify({ constellations: nextC, stars: nextS })
			);
			localStorage.setItem(DATE_STORAGE_KEY, JSON.stringify(nextSlots));
		}
	};

	const addStandaloneStarToConstellation = (st: StandaloneStarRecord) => {
		const alreadyIdx = cStars.findIndex(
			(cs) => cs.name.trim().toLowerCase() === st.name.trim().toLowerCase()
		);
		if (alreadyIdx !== -1) {
			setStatusMsg(`Звезда «${st.name}» уже добавлена в схему созвездия.`);
			return;
		}

		const idx = cStars.length;
		const angle = (idx * 1.15) % (Math.PI * 2);
		const radius = 55 + (idx % 2) * 28;
		const schemeStar: SchemeStar = {
			name: st.name,
			latin: st.latin,
			x: typeof st.x === 'number' && st.x !== 0 ? st.x : Math.round(Math.cos(angle) * radius),
			y: typeof st.y === 'number' && st.y !== 0 ? st.y : Math.round(Math.sin(angle) * radius),
			size: 6,
			color: '#fbbf24',
			type: st.spectralClass,
			distance: st.distanceLy,
		};

		const nextStars = [...cStars, schemeStar];
		setCStars(nextStars);
		if (nextStars.length > 1) {
			setCLines((prev) => [...prev, [nextStars.length - 2, nextStars.length - 1]]);
		}
		setStatusMsg(`Звезда «${st.name}» добавлена в созвездие.`);
	};

	const toggleLineBetweenIndices = (a: number, b: number) => {
		if (a === b) return;
		const existingIdx = cLines.findIndex(
			([x, y]) => (x === a && y === b) || (x === b && y === a)
		);
		if (existingIdx !== -1) {
			setCLines((prev) => prev.filter((_, idx) => idx !== existingIdx));
		} else {
			setCLines((prev) => [...prev, [a, b]]);
		}
	};

	// Отрисовка мини-схемы созвездия
	useEffect(() => {
		if (section !== 'constellations') return;
		const canvas = constCanvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		canvas.width = canvas.parentElement?.clientWidth || 560;
		canvas.height = 300;

		ctx.fillStyle = '#040916';
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		ctx.save();
		ctx.translate(canvas.width / 2, canvas.height / 2);

		ctx.strokeStyle = 'rgba(56, 189, 248, 0.1)';
		ctx.lineWidth = 1;
		for (let x = -280; x <= 280; x += 40) {
			ctx.beginPath();
			ctx.moveTo(x, -150);
			ctx.lineTo(x, 150);
			ctx.stroke();
		}
		for (let y = -150; y <= 150; y += 40) {
			ctx.beginPath();
			ctx.moveTo(-280, y);
			ctx.lineTo(280, y);
			ctx.stroke();
		}

		ctx.strokeStyle = '#38bdf8';
		ctx.lineWidth = 2.2;
		cLines.forEach(([i, j]) => {
			if (cStars[i] && cStars[j]) {
				ctx.beginPath();
				ctx.moveTo(cStars[i].x, cStars[i].y);
				ctx.lineTo(cStars[j].x, cStars[j].y);
				ctx.stroke();
			}
		});

		cStars.forEach((st, idx) => {
			const isSelectedToConnect = connectFromIdx === idx;
			ctx.beginPath();
			ctx.arc(st.x, st.y, isSelectedToConnect ? 9 : 6, 0, Math.PI * 2);
			ctx.fillStyle = isSelectedToConnect ? '#facc15' : st.color || '#ffffff';
			ctx.fill();

			if (isSelectedToConnect) {
				ctx.strokeStyle = '#facc15';
				ctx.lineWidth = 2;
				ctx.stroke();
			}

			ctx.font = '12px sans-serif';
			ctx.fillStyle = '#e2e8f0';
			ctx.fillText(st.name || `Звезда ${idx + 1}`, st.x + 10, st.y + 4);
		});

		ctx.restore();
	}, [section, cStars, cLines, connectFromIdx]);

	// Отрисовка мини-схемы одиночной звезды
	useEffect(() => {
		if (section !== 'stars') return;
		const canvas = starCanvasRef.current;
		if (!canvas) return;
		const ctx = canvas.getContext('2d');
		if (!ctx) return;

		canvas.width = canvas.parentElement?.clientWidth || 560;
		canvas.height = 240;

		ctx.fillStyle = '#040916';
		ctx.fillRect(0, 0, canvas.width, canvas.height);

		ctx.save();
		ctx.translate(canvas.width / 2, canvas.height / 2);

		ctx.strokeStyle = 'rgba(251, 191, 36, 0.1)';
		ctx.lineWidth = 1;
		for (let x = -280; x <= 280; x += 40) {
			ctx.beginPath();
			ctx.moveTo(x, -120);
			ctx.lineTo(x, 120);
			ctx.stroke();
		}
		for (let y = -120; y <= 120; y += 40) {
			ctx.beginPath();
			ctx.moveTo(-280, y);
			ctx.lineTo(280, y);
			ctx.stroke();
		}

		const glow = ctx.createRadialGradient(sX, sY, 0, sX, sY, 34);
		glow.addColorStop(0, '#fbbf24');
		glow.addColorStop(0.5, 'rgba(251, 191, 36, 0.35)');
		glow.addColorStop(1, 'transparent');
		ctx.beginPath();
		ctx.arc(sX, sY, 34, 0, Math.PI * 2);
		ctx.fillStyle = glow;
		ctx.fill();

		ctx.beginPath();
		ctx.arc(sX, sY, 7, 0, Math.PI * 2);
		ctx.fillStyle = '#fef08a';
		ctx.fill();

		ctx.font = 'bold 13px sans-serif';
		ctx.fillStyle = '#fde68a';
		ctx.fillText(
			`★ ${sName || 'Новая звезда'} (${Math.round(sX)}, ${Math.round(sY)})`,
			sX + 12,
			sY + 4
		);

		ctx.restore();
	}, [section, sX, sY, sName]);

	const getConstCanvasPoint = (e: React.MouseEvent<HTMLCanvasElement>) => {
		const canvas = constCanvasRef.current;
		if (!canvas) return { x: 0, y: 0 };
		const rect = canvas.getBoundingClientRect();
		return {
			x: Math.round(e.clientX - rect.left - canvas.width / 2),
			y: Math.round(e.clientY - rect.top - canvas.height / 2),
		};
	};

	const handleConstCanvasDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
		const pt = getConstCanvasPoint(e);
		const hitIdx = cStars.findIndex(
			(st) => Math.hypot(pt.x - st.x, pt.y - st.y) <= 14
		);

		if (schemeMode === 'connect') {
			if (hitIdx === -1) return;
			if (connectFromIdx === null) {
				setConnectFromIdx(hitIdx);
			} else if (connectFromIdx !== hitIdx) {
				toggleLineBetweenIndices(connectFromIdx, hitIdx);
				setConnectFromIdx(null);
			}
			return;
		}

		if (hitIdx !== -1) {
			setDraggingStarIdx(hitIdx);
		} else {
			const label = newStarLabel.trim() || `Звезда ${cStars.length + 1}`;
			const nextStars: SchemeStar[] = [
				...cStars,
				{
					name: label,
					latin: 'Star',
					x: pt.x,
					y: pt.y,
					size: 5.5,
					color: '#38bdf8',
					type: 'Главная последовательность',
					distance: '~150 св. лет',
				},
			];
			const newIdx = nextStars.length - 1;
			setCStars(nextStars);
			if (newIdx > 0) {
				setCLines((prev) => [...prev, [newIdx - 1, newIdx]]);
			}
			setNewStarLabel('');
		}
	};

	const handleConstCanvasMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
		if (draggingStarIdx === null) return;
		const pt = getConstCanvasPoint(e);
		setCStars((prev) =>
			prev.map((st, idx) =>
				idx === draggingStarIdx ? { ...st, x: pt.x, y: pt.y } : st
			)
		);
	};

	const handleSaveConstellation = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!cName.trim()) return;

		const record: ConstellationRecord = isCreatingConst
			? {
				id: Date.now(),
				name: cName.trim(),
				latin: cLatin.trim() || 'Constellation',
				season: cSeason,
				description: cDesc.trim() || 'Описание созвездия.',
				stars: cStars,
				lines: cLines,
			}
			: {
				id: selectedConstId,
				name: cName.trim(),
				latin: cLatin.trim() || 'Constellation',
				season: cSeason,
				description: cDesc.trim(),
				stars: cStars,
				lines: cLines,
			};

		try {
			await fetch(
				isCreatingConst
					? `${API_BASE}/api/constellations`
					: `${API_BASE}/api/constellations/${encodeURIComponent(String(record.id))}`,
				{
					method: isCreatingConst ? 'POST' : 'PUT',
					headers: {
						'Content-Type': 'application/json',
						'X-User-Role': 'admin',
					},
					body: JSON.stringify(record),
				}
			);
		} catch { }

		const nextList = isCreatingConst
			? [...constellations, record]
			: constellations.map((item) =>
				String(item.id) === String(record.id) ? record : item
			);

		persistCatalogAndSlots(nextList, stars, slots);
		setSelectedConstId(String(record.id));
		setIsCreatingConst(false);
		setStatusMsg(`Созвездие «${record.name}» и схема сохранены.`);
	};

	const handleDeleteConstellation = async (id: string | number) => {
		try {
			await fetch(
				`${API_BASE}/api/constellations/${encodeURIComponent(String(id))}`,
				{
					method: 'DELETE',
					headers: { 'X-User-Role': 'admin' },
				}
			);
		} catch { }

		const nextList = constellations.filter((c) => String(c.id) !== String(id));
		persistCatalogAndSlots(nextList, stars, slots);
		if (nextList[0]) {
			loadConstellationIntoForm(nextList[0]);
		} else {
			startNewConstellation();
		}
		setStatusMsg('Созвездие удалено.');
	};

	const handleSaveStar = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!sName.trim()) return;

		const record: StandaloneStarRecord = isCreatingStar
			? {
				id: `star-${Date.now()}`,
				name: sName.trim(),
				latin: sLatin.trim() || 'Alpha Star',
				magnitude: sMag.trim() || '1.0',
				spectralClass: sSpec.trim() || 'A0V',
				distanceLy: sDist.trim() || '~120 св. лет',
				season: sSeason,
				description: sDesc.trim() || 'Одиночная звезда.',
				x: sX,
				y: sY,
			}
			: {
				id: selectedStarId,
				name: sName.trim(),
				latin: sLatin.trim() || 'Alpha Star',
				magnitude: sMag.trim() || '1.0',
				spectralClass: sSpec.trim() || 'A0V',
				distanceLy: sDist.trim() || '~120 св. лет',
				season: sSeason,
				description: sDesc.trim(),
				x: sX,
				y: sY,
			};

		try {
			await fetch(
				isCreatingStar
					? `${API_BASE}/api/stars`
					: `${API_BASE}/api/stars/${encodeURIComponent(String(record.id))}`,
				{
					method: isCreatingStar ? 'POST' : 'PUT',
					headers: {
						'Content-Type': 'application/json',
						'X-User-Role': 'admin',
					},
					body: JSON.stringify(record),
				}
			);
		} catch { }

		const nextStars = isCreatingStar
			? [...stars, record]
			: stars.map((st) =>
				String(st.id) === String(record.id) ? record : st
			);

		persistCatalogAndSlots(constellations, nextStars, slots);
		setSelectedStarId(String(record.id));
		setIsCreatingStar(false);
		setStatusMsg(`Звезда «${record.name}» сохранена.`);
	};

	const handleDeleteStar = async (id: string | number) => {
		try {
			await fetch(`${API_BASE}/api/stars/${encodeURIComponent(String(id))}`, {
				method: 'DELETE',
				headers: { 'X-User-Role': 'admin' },
			});
		} catch { }

		const nextStars = stars.filter((st) => String(st.id) !== String(id));
		persistCatalogAndSlots(constellations, nextStars, slots);
		if (nextStars[0]) {
			loadStarIntoForm(nextStars[0]);
		} else {
			startNewStar();
		}
		setStatusMsg('Звезда удалена.');
	};

	const handleAddDateSlot = async (e: React.FormEvent) => {
		e.preventDefault();
		if (!newDateStr) return;

		const created: DateSlotRecord = {
			id: `slot-${newDateStr}-${Date.now()}`,
			date: newDateStr,
			title: newDateTitle.trim() || `Наблюдения ${newDateStr}`,
			season: newDateSeason,
			visibilityWindow: newDateWindow.trim() || '21:00 — 02:00',
			notes: newDateNotes.trim(),
			constellationIds: newDateConstIds,
			starNames: newDateStarNames,
		};

		try {
			await fetch(`${API_BASE}/api/date-slots`, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/json',
					'X-User-Role': 'admin',
				},
				body: JSON.stringify(created),
			});
		} catch { }

		const nextSlots = [
			...slots.filter((s) => s.date !== created.date),
			created,
		];
		persistCatalogAndSlots(constellations, stars, nextSlots);
		setNewDateTitle('');
		setNewDateNotes('');
		setStatusMsg(`Дата ${created.date} добавлена.`);
	};

	const handleDeleteDateSlot = async (id: string) => {
		try {
			await fetch(`${API_BASE}/api/date-slots/${encodeURIComponent(id)}`, {
				method: 'DELETE',
				headers: { 'X-User-Role': 'admin' },
			});
		} catch { }

		const nextSlots = slots.filter((s) => s.id !== id);
		persistCatalogAndSlots(constellations, stars, nextSlots);
		setStatusMsg('Дата удалена.');
	};

	const activeConstellation = useMemo(
		() => constellations.find((c) => String(c.id) === selectedConstId) || null,
		[constellations, selectedConstId]
	);

	return (
		<main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
			<Navbar />

			<div className="flex-1 p-6 md:p-8 max-w-6xl mx-auto w-full space-y-6">
				{statusMsg && (
					<div className="bg-cyan-500/15 border border-cyan-500/40 text-cyan-200 px-4 py-3 rounded-xl text-xs">
						{statusMsg}
					</div>
				)}

				<div className="flex flex-wrap gap-2.5 bg-slate-900/85 border border-slate-800 p-3 rounded-2xl">
					<button
						type="button"
						onClick={() => setSection('constellations')}
						className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${section === 'constellations'
							? 'bg-cyan-500 text-slate-950 border-cyan-400'
							: 'bg-slate-950 text-cyan-300 border-slate-800 hover:border-slate-700'
							}`}
					>
						<Compass className="w-4 h-4" />
						<span>Созвездия и мини-схема ({constellations.length})</span>
					</button>

					<button
						type="button"
						onClick={() => setSection('stars')}
						className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${section === 'stars'
							? 'bg-amber-400 text-slate-950 border-amber-300'
							: 'bg-slate-950 text-amber-300 border-slate-800 hover:border-slate-700'
							}`}
					>
						<Star className="w-4 h-4" />
						<span>Звёзды ({stars.length})</span>
					</button>

					<button
						type="button"
						onClick={() => setSection('dates')}
						className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer ${section === 'dates'
							? 'bg-purple-500 text-white border-purple-400'
							: 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
							}`}
					>
						<Calendar className="w-4 h-4" />
						<span>По дате ({slots.length})</span>
					</button>
				</div>

				{/* ВКЛАДКА 1: СОЗВЕЗДИЯ И МИНИ-СХЕМА */}
				{section === 'constellations' && (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
						<aside className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
							<div className="flex items-center justify-between">
								<h1 className="text-base font-bold text-white">Созвездия</h1>
								<button
									type="button"
									onClick={startNewConstellation}
									className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer"
								>
									<Plus className="w-3.5 h-3.5" />
									<span>Создать</span>
								</button>
							</div>

							<div className="space-y-2">
								{constellations.map((c) => {
									const isCurrent =
										!isCreatingConst && String(c.id) === selectedConstId;
									return (
										<div
											key={c.id}
											className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs ${isCurrent
												? 'bg-cyan-500/15 border-cyan-500/50 text-white'
												: 'bg-slate-950 border-slate-800 text-slate-300'
												}`}
										>
											<button
												type="button"
												onClick={() => loadConstellationIntoForm(c)}
												className="text-left flex-1 cursor-pointer"
											>
												<p className="font-bold text-sm">{c.name}</p>
												<p className="font-mono text-[11px] text-slate-400">
													{c.latin} • {c.season} • звёзд: {c.stars?.length || 0}
												</p>
											</button>
											<button
												type="button"
												onClick={() => handleDeleteConstellation(c.id)}
												title="Удалить созвездие"
												className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-200 cursor-pointer"
											>
												<Trash2 className="w-3.5 h-3.5" />
											</button>
										</div>
									);
								})}
							</div>
						</aside>

						<form
							onSubmit={handleSaveConstellation}
							className="lg:col-span-8 bg-slate-900/85 border border-slate-800 rounded-2xl p-6 space-y-4"
						>
							<h2 className="text-lg font-bold text-white">
								{isCreatingConst
									? 'Создание нового созвездия'
									: `Редактирование: ${activeConstellation?.name || cName}`}
							</h2>

							<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
								<input
									type="text"
									required
									value={cName}
									onChange={(e) => setCName(e.target.value)}
									placeholder="Название созвездия"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<input
									type="text"
									value={cLatin}
									onChange={(e) => setCLatin(e.target.value)}
									placeholder="Латинское название"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<select
									value={cSeason}
									onChange={(e) => setCSeason(e.target.value)}
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								>
									<option value="Зима">Зима</option>
									<option value="Весна">Весна</option>
									<option value="Лето">Лето</option>
									<option value="Осень">Осень</option>
								</select>
							</div>

							<textarea
								rows={2}
								value={cDesc}
								onChange={(e) => setCDesc(e.target.value)}
								placeholder="Описание созвездия..."
								className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
							/>

							{/* Сборка созвездия из одиночных звёзд каталога */}
							<div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="text-xs font-bold text-amber-300">
										Одиночные звёзды для созвездия ({cStars.length} в схеме)
									</span>
									<span className="text-[11px] text-slate-400">
										Клик по звезде добавит её и соединит с предыдущей
									</span>
								</div>

								<div className="flex flex-wrap gap-2">
									{stars.map((st) => {
										const inScheme = cStars.some(
											(cs) =>
												cs.name.trim().toLowerCase() ===
												st.name.trim().toLowerCase()
										);
										return (
											<button
												key={String(st.id)}
												type="button"
												onClick={() => addStandaloneStarToConstellation(st)}
												className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition cursor-pointer ${inScheme
													? 'bg-amber-400/20 border-amber-400/50 text-amber-200'
													: 'bg-slate-900 border-slate-700 text-slate-200 hover:border-amber-400'
													}`}
											>
												★ {st.name} {inScheme ? '✓' : '+'}
											</button>
										);
									})}
								</div>

								{cLines.length > 0 && (
									<div className="pt-2 border-t border-slate-800/80 space-y-1.5">
										<span className="text-[11px] font-semibold text-cyan-300 block">
											Связи между звёздами созвездия:
										</span>
										<div className="flex flex-wrap gap-1.5">
											{cLines.map(([a, b], lineIdx) => (
												<span
													key={`${a}-${b}-${lineIdx}`}
													className="inline-flex items-center gap-1.5 bg-cyan-950/70 border border-cyan-500/30 text-cyan-200 px-2.5 py-1 rounded-lg text-xs"
												>
													<span>
														{cStars[a]?.name || `#${a + 1}`} —{' '}
														{cStars[b]?.name || `#${b + 1}`}
													</span>
													<button
														type="button"
														onClick={() =>
															setCLines((prev) =>
																prev.filter((_, idx) => idx !== lineIdx)
															)
														}
														className="text-rose-300 hover:text-rose-100 cursor-pointer"
														title="Удалить связь"
													>
														<Trash2 className="w-3 h-3" />
													</button>
												</span>
											))}
										</div>
									</div>
								)}
							</div>

							{/* Мини-схема созвездия */}
							<div className="space-y-2.5">
								<div className="flex flex-wrap items-center justify-between gap-2">
									<span className="text-xs font-bold text-cyan-300">
										Мини-схема созвездия (клик — добавить звезду, перетаскивание — сдвинуть)
									</span>

									<div className="flex flex-wrap gap-1.5 text-xs">
										<button
											type="button"
											onClick={() => {
												setSchemeMode('draw');
												setConnectFromIdx(null);
											}}
											className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${schemeMode === 'draw'
												? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
												: 'bg-slate-950 text-slate-300 border-slate-800'
												}`}
										>
											<MousePointer className="w-3.5 h-3.5" />
											<span>Точки / Сдвиг</span>
										</button>

										<button
											type="button"
											onClick={() => setSchemeMode('connect')}
											className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border cursor-pointer ${schemeMode === 'connect'
												? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
												: 'bg-slate-950 text-amber-300 border-slate-800'
												}`}
										>
											<Link2 className="w-3.5 h-3.5" />
											<span>Соединить звёзды</span>
										</button>

										<button
											type="button"
											onClick={() => setCLines([])}
											className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-300 border border-slate-800 cursor-pointer"
										>
											<Eraser className="w-3.5 h-3.5" />
											<span>Очистить линии</span>
										</button>

										<button
											type="button"
											onClick={() => {
												const nextLen = cStars.length - 1;
												setCStars((prev) => prev.slice(0, -1));
												setCLines((prev) =>
													prev.filter(([a, b]) => a < nextLen && b < nextLen)
												);
											}}
											className="px-2.5 py-1 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-200 border border-rose-800/60 cursor-pointer"
										>
											Удалить звезду
										</button>
									</div>
								</div>

								<div className="flex flex-wrap gap-2 text-xs">
									<input
										type="text"
										value={newStarLabel}
										onChange={(e) => setNewStarLabel(e.target.value)}
										placeholder="Имя следующей звезды при клике по схеме (необязательно)"
										className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5 text-white flex-1 min-w-[200px]"
									/>
								</div>

								<div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
									<canvas
										ref={constCanvasRef}
										onMouseDown={handleConstCanvasDown}
										onMouseMove={handleConstCanvasMove}
										onMouseUp={() => setDraggingStarIdx(null)}
										onMouseLeave={() => setDraggingStarIdx(null)}
										className="w-full h-[300px] block cursor-crosshair"
									/>
								</div>
							</div>

							<button
								type="submit"
								className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold text-sm cursor-pointer"
							>
								<Save className="w-4 h-4" />
								<span>Сохранить созвездие</span>
							</button>
						</form>
					</div>
				)}

				{/* ВКЛАДКА 2: ЗВЁЗДЫ */}
				{section === 'stars' && (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
						<aside className="lg:col-span-4 bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-3">
							<div className="flex items-center justify-between">
								<h1 className="text-base font-bold text-white">Звёзды</h1>
								<button
									type="button"
									onClick={startNewStar}
									className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-400 hover:bg-amber-300 text-slate-950 cursor-pointer"
								>
									<Plus className="w-3.5 h-3.5" />
									<span>Создать</span>
								</button>
							</div>

							<div className="space-y-2">
								{stars.map((st) => {
									const isCurrent =
										!isCreatingStar && String(st.id) === selectedStarId;
									return (
										<div
											key={st.id}
											className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl border text-xs ${isCurrent
												? 'bg-amber-400/15 border-amber-400/50 text-white'
												: 'bg-slate-950 border-slate-800 text-slate-300'
												}`}
										>
											<button
												type="button"
												onClick={() => loadStarIntoForm(st)}
												className="text-left flex-1 cursor-pointer"
											>
												<p className="font-bold text-sm">{st.name}</p>
												<p className="font-mono text-[11px] text-slate-400">
													{st.latin} • mag {st.magnitude} • {st.season}
												</p>
											</button>
											<button
												type="button"
												onClick={() => handleDeleteStar(st.id)}
												title="Удалить звезду"
												className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-200 cursor-pointer"
											>
												<Trash2 className="w-3.5 h-3.5" />
											</button>
										</div>
									);
								})}
							</div>
						</aside>

						<form
							onSubmit={handleSaveStar}
							className="lg:col-span-8 bg-slate-900/85 border border-slate-800 rounded-2xl p-6 space-y-4"
						>
							<h2 className="text-lg font-bold text-white">
								{isCreatingStar
									? 'Создание одиночной звезды'
									: `Редактирование звезды: ${sName}`}
							</h2>

							<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
								<input
									type="text"
									required
									value={sName}
									onChange={(e) => setSName(e.target.value)}
									placeholder="Название звезды"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<input
									type="text"
									value={sLatin}
									onChange={(e) => setSLatin(e.target.value)}
									placeholder="Латинское обозначение"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<input
									type="text"
									value={sMag}
									onChange={(e) => setSMag(e.target.value)}
									placeholder="Звёздная величина (mag)"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
							</div>

							<div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
								<input
									type="text"
									value={sSpec}
									onChange={(e) => setSSpec(e.target.value)}
									placeholder="Спектральный класс"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<input
									type="text"
									value={sDist}
									onChange={(e) => setSDist(e.target.value)}
									placeholder="Расстояние"
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								/>
								<select
									value={sSeason}
									onChange={(e) => setSSeason(e.target.value)}
									className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
								>
									<option value="Зима">Зима</option>
									<option value="Весна">Весна</option>
									<option value="Лето">Лето</option>
									<option value="Осень">Осень</option>
								</select>
							</div>

							<textarea
								rows={2}
								value={sDesc}
								onChange={(e) => setSDesc(e.target.value)}
								placeholder="Описание звезды..."
								className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-xs text-white"
							/>

							<div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
								<canvas
									ref={starCanvasRef}
									onClick={(e) => {
										const rect = e.currentTarget.getBoundingClientRect();
										setSX(Math.round(e.clientX - rect.left - e.currentTarget.width / 2));
										setSY(Math.round(e.clientY - rect.top - e.currentTarget.height / 2));
									}}
									className="w-full h-[240px] block cursor-crosshair"
								/>
							</div>

							<button
								type="submit"
								className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-sm cursor-pointer"
							>
								<Save className="w-4 h-4" />
								<span>Сохранить звезду</span>
							</button>
						</form>
					</div>
				)}

				{/* ВКЛАДКА 3: ПО ДАТЕ */}
				{section === 'dates' && (
					<div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
						<form
							onSubmit={handleAddDateSlot}
							className="lg:col-span-5 bg-slate-900/85 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs"
						>
							<h2 className="text-lg font-bold text-white">
								Добавить слот наблюдения
							</h2>

							<div className="grid grid-cols-2 gap-3">
								<input
									type="date"
									required
									value={newDateStr}
									onChange={(e) => setNewDateStr(e.target.value)}
									className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white"
								/>
								<select
									value={newDateSeason}
									onChange={(e) => setNewDateSeason(e.target.value)}
									className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-white"
								>
									<option value="Зима">Зима</option>
									<option value="Весна">Весна</option>
									<option value="Лето">Лето</option>
									<option value="Осень">Осень</option>
								</select>
							</div>

							<input
								type="text"
								value={newDateTitle}
								onChange={(e) => setNewDateTitle(e.target.value)}
								placeholder="Название события / наблюдения"
								className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
							/>

							<input
								type="text"
								value={newDateWindow}
								onChange={(e) => setNewDateWindow(e.target.value)}
								placeholder="Время видимости (например, 21:00 — 02:00)"
								className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
							/>

							<textarea
								rows={2}
								value={newDateNotes}
								onChange={(e) => setNewDateNotes(e.target.value)}
								placeholder="Заметки..."
								className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-white"
							/>

							<div className="space-y-1.5">
								<span className="text-slate-300 font-semibold block">
									Созвездия:
								</span>
								<div className="flex flex-wrap gap-1.5">
									{constellations.map((c) => {
										const active = newDateConstIds.includes(c.id);
										return (
											<button
												key={c.id}
												type="button"
												onClick={() =>
													setNewDateConstIds((prev) =>
														active
															? prev.filter((x) => x !== c.id)
															: [...prev, c.id]
													)
												}
												className={`px-2.5 py-1 rounded-lg border cursor-pointer ${active
													? 'bg-cyan-500 text-slate-950 border-cyan-400 font-bold'
													: 'bg-slate-950 text-slate-300 border-slate-800'
													}`}
											>
												{c.name}
											</button>
										);
									})}
								</div>
							</div>

							<div className="space-y-1.5">
								<span className="text-slate-300 font-semibold block">
									Звёзды:
								</span>
								<div className="flex flex-wrap gap-1.5">
									{stars.map((st) => {
										const active = newDateStarNames.includes(st.name);
										return (
											<button
												key={st.id}
												type="button"
												onClick={() =>
													setNewDateStarNames((prev) =>
														active
															? prev.filter((x) => x !== st.name)
															: [...prev, st.name]
													)
												}
												className={`px-2.5 py-1 rounded-lg border cursor-pointer ${active
													? 'bg-amber-400 text-slate-950 border-amber-300 font-bold'
													: 'bg-slate-950 text-slate-300 border-slate-800'
													}`}
											>
												{st.name}
											</button>
										);
									})}
								</div>
							</div>

							<button
								type="submit"
								className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold cursor-pointer"
							>
								<Plus className="w-4 h-4" />
								<span>Добавить дату</span>
							</button>
						</form>

						<div className="lg:col-span-7 bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3">
							<h2 className="text-lg font-bold text-white">
								Запланированные даты ({slots.length})
							</h2>

							<div className="space-y-2.5">
								{slots.map((sl) => (
									<div
										key={sl.id}
										className="bg-slate-950 border border-slate-800 rounded-xl p-4 flex items-start justify-between gap-3 text-xs"
									>
										<div className="space-y-1">
											<p className="font-bold text-sm text-white">
												{sl.date} • {sl.title}
											</p>
											<p className="text-slate-400">
												{sl.season} • {sl.visibilityWindow}
											</p>
											{sl.starNames?.length > 0 && (
												<p className="text-amber-300">
													Звёзды: {sl.starNames.join(', ')}
												</p>
											)}
											{sl.notes && <p className="text-slate-300">{sl.notes}</p>}
										</div>
										<button
											type="button"
											onClick={() => handleDeleteDateSlot(sl.id)}
											title="Удалить слот"
											className="p-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900 text-rose-200 cursor-pointer"
										>
											<Trash2 className="w-4 h-4" />
										</button>
									</div>
								))}
							</div>
						</div>
					</div>
				)}
			</div>
		</main>
	);
}