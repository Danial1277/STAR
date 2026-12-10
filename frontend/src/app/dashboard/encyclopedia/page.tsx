'use client'
import React, { useState, useEffect, useMemo } from 'react'
import Link from 'next/link'
import Navbar from '@/components/Navbar'
import {
	BookOpen,
	ArrowUpDown,
	Trash2,
	Save,
	Search,
	Compass,
	Star,
	Sparkles,
	X,
} from 'lucide-react'

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'

type ConstellationSort = 'name-asc' | 'name-desc' | 'latin-asc' | 'latin-desc'

interface CatalogStar {
	id: string | number
	name: string
	latin: string
	magnitude: number
	season: 'Зима' | 'Весна' | 'Лето' | 'Осень' | string
	spectralClass?: string
	distanceLy?: string
	constellationName?: string
	description: string
	x?: number
	y?: number
}

interface CatalogConstellation {
	id: number
	name: string
	latin: string
	season: 'Зима' | 'Весна' | 'Лето' | 'Осень' | string
	bestMonths?: string
	areaSqDeg?: number
	mythology?: string
	description: string
	stars: any[]
	lines: [number, number][]
}

const JUNK_NAMES = new Set([
	'сато',
	'sato',
	'моргенштерн',
	'morgenstern',
	'morgenshtern',
])

const isJunkEntry = (name?: unknown): boolean => {
	const clean = String(name || '')
		.trim()
		.toLowerCase()
	if (!clean) return true
	if (JUNK_NAMES.has(clean)) return true
	return /^star[\s_-]*\d*$/i.test(clean)
}

const REAL_30_CONSTELLATIONS: CatalogConstellation[] = [
	{
		id: 1,
		name: 'Орион',
		latin: 'Orion',
		season: 'Зима',
		bestMonths: 'Ноябрь — Февраль',
		areaSqDeg: 594,
		mythology: 'В древнегреческой мифологии Орион — великий охотник на небосводе.',
		description: 'Одно из самых ярких зимних созвездий с Поясом Ориона, Бетельгейзе и Ригелем.',
		stars: [
			{ name: 'Бетельгейзе', latin: 'Alpha Orionis', magnitude: 0.5, x: -75, y: -70, size: 7, color: '#fb923c' },
			{ name: 'Беллатрикс', latin: 'Gamma Orionis', magnitude: 1.64, x: 75, y: -65, size: 5.5, color: '#38bdf8' },
			{ name: 'Альнилам', latin: 'Epsilon Orionis', magnitude: 1.69, x: 0, y: 0, size: 5.5, color: '#bae6fd' },
			{ name: 'Саиф', latin: 'Kappa Orionis', magnitude: 2.09, x: -70, y: 75, size: 5, color: '#38bdf8' },
			{ name: 'Ригель', latin: 'Beta Orionis', magnitude: 0.13, x: 80, y: 80, size: 7, color: '#38bdf8' },
		],
		lines: [[0, 1], [0, 2], [1, 2], [0, 3], [1, 4], [3, 4]],
	},
	{
		id: 2,
		name: 'Большая Медведица',
		latin: 'Ursa Major',
		season: 'Весна',
		bestMonths: 'Март — Май',
		areaSqDeg: 1280,
		mythology: 'По греческому мифу нимфа Каллисто, вознесённая на небо.',
		description: 'Третье по площади созвездие неба; включает астеризм Большой Ковш.',
		stars: [
			{ name: 'Дубхе', latin: 'Alpha Ursae Majoris', magnitude: 1.79, x: -90, y: -40, size: 6, color: '#fde68a' },
			{ name: 'Мерак', latin: 'Beta Ursae Majoris', magnitude: 2.37, x: -85, y: 45, size: 5.5, color: '#ffffff' },
			{ name: 'Фекда', latin: 'Gamma Ursae Majoris', magnitude: 2.44, x: -10, y: 50, size: 5, color: '#ffffff' },
			{ name: 'Алиот', latin: 'Epsilon Ursae Majoris', magnitude: 1.77, x: 55, y: 10, size: 6, color: '#bae6fd' },
			{ name: 'Алькаид', latin: 'Eta Ursae Majoris', magnitude: 1.86, x: 125, y: -35, size: 5.5, color: '#38bdf8' },
		],
		lines: [[0, 1], [1, 2], [2, 0], [2, 3], [3, 4]],
	},
	{
		id: 3,
		name: 'Лира',
		latin: 'Lyra',
		season: 'Лето',
		bestMonths: 'Июнь — Август',
		areaSqDeg: 286,
		mythology: 'Символизирует лиру музыканта Орфея.',
		description: 'Летнее созвездие с яркой Вегой и туманностью Кольцо (M57).',
		stars: [
			{ name: 'Вега', latin: 'Alpha Lyrae', magnitude: 0.03, x: -20, y: -65, size: 7, color: '#bae6fd' },
			{ name: 'Шелиак', latin: 'Beta Lyrae', magnitude: 3.52, x: 45, y: 40, size: 5, color: '#38bdf8' },
			{ name: 'Сулафат', latin: 'Gamma Lyrae', magnitude: 3.24, x: -35, y: 55, size: 5, color: '#38bdf8' },
		],
		lines: [[0, 1], [1, 2], [2, 0]],
	},
	{
		id: 4,
		name: 'Лебедь',
		latin: 'Cygnus',
		season: 'Лето',
		bestMonths: 'Июль — Сентябрь',
		areaSqDeg: 804,
		mythology: 'Небесная птица, летящая вдоль Млечного Пути.',
		description: 'Созвездие летнего неба в форме Северного Креста с ярким Денебом.',
		stars: [
			{ name: 'Денеб', latin: 'Alpha Cygni', magnitude: 1.25, x: 95, y: -75, size: 6.5, color: '#f8fafc' },
			{ name: 'Садр', latin: 'Gamma Cygni', magnitude: 2.23, x: 0, y: 0, size: 5.5, color: '#fde68a' },
			{ name: 'Альбирео', latin: 'Beta Cygni', magnitude: 3.05, x: -95, y: 75, size: 5, color: '#fbbf24' },
		],
		lines: [[0, 1], [1, 2]],
	},
	{
		id: 5,
		name: 'Кассиопея',
		latin: 'Cassiopeia',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 598,
		mythology: 'Эфиопская царица Кассиопея из мифов о Персее.',
		description: 'Северное созвездие в форме буквы W или M, удобное для поиска ориентиров.',
		stars: [
			{ name: 'Шедар', latin: 'Alpha Cassiopeiae', magnitude: 2.24, x: -90, y: 35, size: 5.5, color: '#fb923c' },
			{ name: 'Каф', latin: 'Beta Cassiopeiae', magnitude: 2.28, x: -45, y: -45, size: 5.5, color: '#ffffff' },
			{ name: 'Рукбах', latin: 'Delta Cassiopeiae', magnitude: 2.68, x: 85, y: -35, size: 5, color: '#ffffff' },
		],
		lines: [[0, 1], [1, 2]],
	},
	{
		id: 6,
		name: 'Телец',
		latin: 'Taurus',
		season: 'Зима',
		bestMonths: 'Декабрь — Февраль',
		areaSqDeg: 797,
		mythology: 'Зодиакальный образ белоснежного быка.',
		description: 'Зимнее созвездие с оранжевым Альдебараном и скоплениями Гиады и Плеяды.',
		stars: [
			{ name: 'Альдебаран', latin: 'Alpha Tauri', magnitude: 0.85, x: 10, y: 20, size: 6.5, color: '#fb923c' },
			{ name: 'Эльнат', latin: 'Beta Tauri', magnitude: 1.65, x: 95, y: -65, size: 5.5, color: '#bae6fd' },
		],
		lines: [[0, 1]],
	},
	{
		id: 7,
		name: 'Персей',
		latin: 'Perseus',
		season: 'Осень',
		bestMonths: 'Октябрь — Январь',
		areaSqDeg: 615,
		mythology: 'Герой Персей, победивший Медузу Горгону.',
		description: 'Богатое звёздными скоплениями созвездие с переменной звездой Алголь.',
		stars: [
			{ name: 'Мирфак', latin: 'Alpha Persei', magnitude: 1.79, x: 0, y: -35, size: 6, color: '#fde68a' },
			{ name: 'Алголь', latin: 'Beta Persei', magnitude: 2.12, x: -55, y: 55, size: 5.5, color: '#38bdf8' },
		],
		lines: [[0, 1]],
	},
	{
		id: 8,
		name: 'Андромеда',
		latin: 'Andromeda',
		season: 'Осень',
		bestMonths: 'Сентябрь — Декабрь',
		areaSqDeg: 722,
		mythology: 'Эфиопская царевна Андромеда в древнегреческом мифе.',
		description: 'Осеннее созвездие, рядом с которым находится спиральная галактика M31.',
		stars: [
			{ name: 'Альферац', latin: 'Alpha Andromedae', magnitude: 2.07, x: -95, y: -55, size: 5.5, color: '#bae6fd' },
			{ name: 'Мирах', latin: 'Beta Andromedae', magnitude: 2.06, x: 0, y: 0, size: 5.5, color: '#fb923c' },
			{ name: 'Аламак', latin: 'Gamma Andromedae', magnitude: 2.1, x: 95, y: 55, size: 5.5, color: '#fde68a' },
		],
		lines: [[0, 1], [1, 2]],
	},
	{
		id: 9,
		name: 'Лев',
		latin: 'Leo',
		season: 'Весна',
		bestMonths: 'Март — Май',
		areaSqDeg: 947,
		mythology: 'Немейский лев из мифов о подвигах Геракла.',
		description: 'Весеннее зодиакальное созвездие с астеризмом Серп Льва и звездой Регул.',
		stars: [
			{ name: 'Регул', latin: 'Alpha Leonis', magnitude: 1.35, x: -75, y: 45, size: 6.5, color: '#bae6fd' },
			{ name: 'Денебола', latin: 'Beta Leonis', magnitude: 2.14, x: 90, y: 5, size: 5.5, color: '#ffffff' },
		],
		lines: [[0, 1]],
	},
	{
		id: 10,
		name: 'Скорпион',
		latin: 'Scorpius',
		season: 'Лето',
		bestMonths: 'Июнь — Август',
		areaSqDeg: 497,
		mythology: 'Скорпион из мифа об охотнике Орионе.',
		description: 'Выразительное летнее созвездие с красноватым сверхгигантом Антарес.',
		stars: [
			{ name: 'Антарес', latin: 'Alpha Scorpii', magnitude: 1.06, x: -10, y: -25, size: 7, color: '#fb923c' },
			{ name: 'Шаула', latin: 'Lambda Scorpii', magnitude: 1.62, x: 85, y: 70, size: 5.5, color: '#38bdf8' },
		],
		lines: [[0, 1]],
	},
	{
		id: 11,
		name: 'Большой Пёс',
		latin: 'Canis Major',
		season: 'Зима',
		bestMonths: 'Декабрь — Март',
		areaSqDeg: 380,
		mythology: 'Охотничий пёс Ориона.',
		description: 'Зимнее созвездие, в котором сияет ярчайшая звезда ночного неба Сириус.',
		stars: [
			{ name: 'Сириус', latin: 'Alpha Canis Majoris', magnitude: -1.46, x: 0, y: -45, size: 8, color: '#bae6fd' },
			{ name: 'Адара', latin: 'Epsilon Canis Majoris', magnitude: 1.5, x: 35, y: 55, size: 5.5, color: '#38bdf8' },
		],
		lines: [[0, 1]],
	},
	{
		id: 12,
		name: 'Малый Пёс',
		latin: 'Canis Minor',
		season: 'Зима',
		bestMonths: 'Декабрь — Март',
		areaSqDeg: 183,
		mythology: 'Второй пёс Ориона на небосводе.',
		description: 'Небольшое зимнее созвездие с ярким Проционом.',
		stars: [
			{ name: 'Процион', latin: 'Alpha Canis Minoris', magnitude: 0.34, x: -20, y: -25, size: 7, color: '#fef08a' },
			{ name: 'Гомейса', latin: 'Beta Canis Minoris', magnitude: 2.89, x: 45, y: 35, size: 4.8, color: '#bae6fd' },
		],
		lines: [[0, 1]],
	},
	{
		id: 13,
		name: 'Возничий',
		latin: 'Auriga',
		season: 'Зима',
		bestMonths: 'Ноябрь — Февраль',
		areaSqDeg: 657,
		mythology: 'Колесничий из древнегреческих легенд.',
		description: 'Зимнее созвездие северного неба с жёлтой Капеллой.',
		stars: [
			{ name: 'Капелла', latin: 'Alpha Aurigae', magnitude: 0.08, x: 0, y: -65, size: 7, color: '#fef08a' },
			{ name: 'Менкалинан', latin: 'Beta Aurigae', magnitude: 1.9, x: 75, y: -15, size: 5.5, color: '#ffffff' },
		],
		lines: [[0, 1]],
	},
	{
		id: 14,
		name: 'Близнецы',
		latin: 'Gemini',
		season: 'Зима',
		bestMonths: 'Декабрь — Март',
		areaSqDeg: 514,
		mythology: 'Братья-близнецы Кастор и Поллукс.',
		description: 'Зодиакальное созвездие зимнего неба с двумя яркими звёздами в головах близнецов.',
		stars: [
			{ name: 'Кастор', latin: 'Alpha Geminorum', magnitude: 1.58, x: -35, y: -65, size: 5.8, color: '#ffffff' },
			{ name: 'Поллукс', latin: 'Beta Geminorum', magnitude: 1.14, x: 35, y: -55, size: 6.5, color: '#fbbf24' },
		],
		lines: [[0, 1]],
	},
	{
		id: 15,
		name: 'Волопас',
		latin: 'Bootes',
		season: 'Весна',
		bestMonths: 'Апрель — Июнь',
		areaSqDeg: 907,
		mythology: 'Пастух или пахарь северного неба.',
		description: 'Весеннее созвездие с оранжевым гигантом Арктур.',
		stars: [
			{ name: 'Арктур', latin: 'Alpha Bootis', magnitude: -0.05, x: 0, y: 55, size: 7.5, color: '#fb923c' },
			{ name: 'Ицар', latin: 'Epsilon Bootis', magnitude: 2.35, x: 25, y: -25, size: 5, color: '#fde68a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 16,
		name: 'Дева',
		latin: 'Virgo',
		season: 'Весна',
		bestMonths: 'Апрель — Июнь',
		areaSqDeg: 1294,
		mythology: 'Ассоциируется с богиней справедливости и урожая.',
		description: 'Второе по площади созвездие неба с голубовато-белой звездой Спика.',
		stars: [
			{ name: 'Спика', latin: 'Alpha Virginis', magnitude: 0.97, x: 55, y: 65, size: 6.8, color: '#bae6fd' },
			{ name: 'Виндемиатрикс', latin: 'Epsilon Virginis', magnitude: 2.85, x: -45, y: -45, size: 5, color: '#fef08a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 17,
		name: 'Малая Медведица',
		latin: 'Ursa Minor',
		season: 'Осень',
		bestMonths: 'Круглый год (север)',
		areaSqDeg: 256,
		mythology: 'Связана с мифами о нимфах-воспитательницах Зевса.',
		description: 'Северное созвездие, на конце которого находится Полярная звезда.',
		stars: [
			{ name: 'Полярная', latin: 'Alpha Ursae Minoris', magnitude: 1.98, x: 0, y: -75, size: 6.2, color: '#fef08a' },
			{ name: 'Кохаб', latin: 'Beta Ursae Minoris', magnitude: 2.08, x: 55, y: 55, size: 5.5, color: '#fb923c' },
		],
		lines: [[0, 1]],
	},
	{
		id: 18,
		name: 'Орёл',
		latin: 'Aquila',
		season: 'Лето',
		bestMonths: 'Июль — Сентябрь',
		areaSqDeg: 652,
		mythology: 'Орёл громовержца Зевса.',
		description: 'Летнее созвездие вдоль Млечного Пути, где сияет яркий Альтаир.',
		stars: [
			{ name: 'Альтаир', latin: 'Alpha Aquilae', magnitude: 0.77, x: 0, y: 0, size: 6.8, color: '#ffffff' },
			{ name: 'Таразед', latin: 'Gamma Aquilae', magnitude: 2.72, x: -10, y: -55, size: 5, color: '#fb923c' },
		],
		lines: [[0, 1]],
	},
	{
		id: 19,
		name: 'Пегас',
		latin: 'Pegasi',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 1121,
		mythology: 'Крылатый конь Пегас из греческой мифологии.',
		description: 'Осеннее созвездие, образующее вместе с Альферацем Большой квадрат Пегаса.',
		stars: [
			{ name: 'Маркаб', latin: 'Alpha Pegasi', magnitude: 2.49, x: -65, y: 65, size: 5.3, color: '#bae6fd' },
			{ name: 'Шеат', latin: 'Beta Pegasi', magnitude: 2.42, x: -65, y: -65, size: 5.5, color: '#fb923c' },
			{ name: 'Альгениб', latin: 'Gamma Pegasi', magnitude: 2.83, x: 65, y: 65, size: 5, color: '#bae6fd' },
		],
		lines: [[0, 1], [0, 2]],
	},
	{
		id: 20,
		name: 'Дракон',
		latin: 'Draco',
		season: 'Лето',
		bestMonths: 'Май — Август',
		areaSqDeg: 1083,
		mythology: 'Дракон, охранявший золотые яблоки гесперид.',
		description: 'Извилистое околополюсное созвездие, огибающее Малую Медведицу.',
		stars: [
			{ name: 'Эта Дракона', latin: 'Eta Draconis', magnitude: 2.73, x: -55, y: -25, size: 5, color: '#fef08a' },
			{ name: 'Эльтанин', latin: 'Gamma Draconis', magnitude: 2.24, x: 75, y: 45, size: 5.6, color: '#fb923c' },
		],
		lines: [[0, 1]],
	},
	{
		id: 21,
		name: 'Цефей',
		latin: 'Cepheus',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 588,
		mythology: 'Царь Эфиопии и супруг Кассиопеи.',
		description: 'Северное созвездие, известное переменной звездой дельта Цефея.',
		stars: [
			{ name: 'Альдерамин', latin: 'Alpha Cephei', magnitude: 2.45, x: 0, y: -55, size: 5.4, color: '#ffffff' },
			{ name: 'Альфирк', latin: 'Beta Cephei', magnitude: 3.23, x: -45, y: 45, size: 4.8, color: '#38bdf8' },
		],
		lines: [[0, 1]],
	},
	{
		id: 22,
		name: 'Водолей',
		latin: 'Aquarius',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 980,
		mythology: 'Зодиакальный образ водоноса.',
		description: 'Обширное осеннее зодиакальное созвездие в южной части неба.',
		stars: [
			{ name: 'Садальсууд', latin: 'Beta Aquarii', magnitude: 2.9, x: -35, y: -35, size: 5, color: '#fef08a' },
			{ name: 'Садальмелик', latin: 'Alpha Aquarii', magnitude: 2.95, x: 45, y: -15, size: 5, color: '#fef08a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 23,
		name: 'Козерог',
		latin: 'Capricornus',
		season: 'Осень',
		bestMonths: 'Август — Октябрь',
		areaSqDeg: 414,
		mythology: 'Морской козёл в древнегреческих мифах.',
		description: 'Зодиакальное созвездие осеннего неба, узнаваемое по треугольному контуру.',
		stars: [
			{ name: 'Денеб Альгеди', latin: 'Delta Capricorni', magnitude: 2.85, x: 75, y: 25, size: 5, color: '#ffffff' },
			{ name: 'Альгеди', latin: 'Alpha Capricorni', magnitude: 3.58, x: -65, y: -25, size: 4.6, color: '#fef08a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 24,
		name: 'Рыбы',
		latin: 'Pisces',
		season: 'Осень',
		bestMonths: 'Октябрь — Ноябрь',
		areaSqDeg: 889,
		mythology: 'Две рыбы, связанные лентой в мифологии.',
		description: 'Зодиакальное созвездие, где находится точка весеннего равноденствия.',
		stars: [
			{ name: 'Альриша', latin: 'Alpha Piscium', magnitude: 3.82, x: 0, y: 45, size: 4.5, color: '#ffffff' },
			{ name: 'Эта Рыб', latin: 'Eta Piscium', magnitude: 3.62, x: -55, y: -35, size: 4.7, color: '#fef08a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 25,
		name: 'Овен',
		latin: 'Aries',
		season: 'Осень',
		bestMonths: 'Октябрь — Декабрь',
		areaSqDeg: 441,
		mythology: 'Золоторунный баран из мифа об аргонавтах.',
		description: 'Небольшое осеннее зодиакальное созвездие с яркой звездой Хамаль.',
		stars: [
			{ name: 'Хамаль', latin: 'Alpha Arietis', magnitude: 2.0, x: -55, y: -20, size: 5.6, color: '#fb923c' },
			{ name: 'Шератан', latin: 'Beta Arietis', magnitude: 2.64, x: -10, y: 5, size: 5.2, color: '#ffffff' },
		],
		lines: [[0, 1]],
	},
	{
		id: 26,
		name: 'Рак',
		latin: 'Cancer',
		season: 'Весна',
		bestMonths: 'Февраль — Апрель',
		areaSqDeg: 506,
		mythology: 'Рак из мифов о подвигах Геракла.',
		description: 'Тусклое весеннее зодиакальное созвездие, известное скоплением Ясли (M44).',
		stars: [
			{ name: 'Акубенс', latin: 'Alpha Cancri', magnitude: 4.25, x: 35, y: 55, size: 4.4, color: '#ffffff' },
			{ name: 'Альтарф', latin: 'Beta Cancri', magnitude: 3.52, x: -55, y: 45, size: 4.8, color: '#fb923c' },
		],
		lines: [[0, 1]],
	},
	{
		id: 27,
		name: 'Весы',
		latin: 'Libra',
		season: 'Весна',
		bestMonths: 'Май — Июнь',
		areaSqDeg: 538,
		mythology: 'Весы правосудия на небосводе.',
		description: 'Зодиакальное созвездие между Девой и Скорпионом.',
		stars: [
			{ name: 'Зубен эль Шемали', latin: 'Beta Librae', magnitude: 2.61, x: -25, y: -45, size: 5.2, color: '#38bdf8' },
			{ name: 'Зубен эль Генуби', latin: 'Alpha Librae', magnitude: 2.75, x: -55, y: 45, size: 5.1, color: '#ffffff' },
		],
		lines: [[0, 1]],
	},
	{
		id: 28,
		name: 'Стрелец',
		latin: 'Sagittarius',
		season: 'Лето',
		bestMonths: 'Июль — Август',
		areaSqDeg: 867,
		mythology: 'Кентавр-лучник в южной части неба.',
		description: 'Летнее зодиакальное созвездие в направлении центра Галактики Млечный Путь.',
		stars: [
			{ name: 'Каус Аустралис', latin: 'Epsilon Sagittarii', magnitude: 1.85, x: -45, y: 55, size: 5.8, color: '#38bdf8' },
			{ name: 'Нунки', latin: 'Sigma Sagittarii', magnitude: 2.05, x: 45, y: -15, size: 5.5, color: '#bae6fd' },
		],
		lines: [[0, 1]],
	},
	{
		id: 29,
		name: 'Северная Корона',
		latin: 'Corona Borealis',
		season: 'Весна',
		bestMonths: 'Май — Июль',
		areaSqDeg: 179,
		mythology: 'Венец Ариадны в древнегреческой мифологии.',
		description: 'Компактное созвездие в виде полукруга звёзд с яркой звездой Гемма.',
		stars: [
			{ name: 'Гемма', latin: 'Alpha Coronae Borealis', magnitude: 2.22, x: 0, y: 35, size: 5.5, color: '#ffffff' },
			{ name: 'Нусакан', latin: 'Beta Coronae Borealis', magnitude: 3.68, x: -45, y: -15, size: 4.6, color: '#fef08a' },
		],
		lines: [[0, 1]],
	},
	{
		id: 30,
		name: 'Южная Рыба',
		latin: 'Piscis Austrinus',
		season: 'Осень',
		bestMonths: 'Сентябрь — Ноябрь',
		areaSqDeg: 245,
		mythology: 'Южная рыба из мифов о сирийских божествах.',
		description: 'Осеннее созвездие, главной звездой которого является Фомальгаут.',
		stars: [
			{ name: 'Фомальгаут', latin: 'Alpha Piscis Austrini', magnitude: 1.16, x: 0, y: 15, size: 6.6, color: '#ffffff' },
			{ name: 'Дельта Южной Рыбы', latin: 'Delta Piscis Austrini', magnitude: 4.21, x: -55, y: -35, size: 4.4, color: '#ffffff' },
		],
		lines: [[0, 1]],
	},
]

const STANDALONE_CATALOG_STARS: CatalogStar[] = [
	{
		id: 'st-1',
		name: 'Сириус',
		latin: 'Alpha Canis Majoris',
		magnitude: -1.46,
		season: 'Зима',
		spectralClass: 'A1V + DA2',
		distanceLy: '~8.6 св. лет',
		constellationName: 'Большой Пёс',
		description: 'Ярчайшая звезда ночного неба Земли.',
		x: -220,
		y: 120,
	},
	{
		id: 'st-2',
		name: 'Арктур',
		latin: 'Alpha Bootis',
		magnitude: -0.05,
		season: 'Весна',
		spectralClass: 'K1.5IIIpe',
		distanceLy: '~37 св. года',
		constellationName: 'Волопас',
		description: 'Яркий оранжевый гигант северного неба.',
		x: 220,
		y: -110,
	},
	{
		id: 'st-3',
		name: 'Вега',
		latin: 'Alpha Lyrae',
		magnitude: 0.03,
		season: 'Лето',
		spectralClass: 'A0Va',
		distanceLy: '~25 св. лет',
		constellationName: 'Лира',
		description: 'Эталон блеска и вершина Летнего треугольника.',
		x: 180,
		y: 140,
	},
	{
		id: 'st-4',
		name: 'Капелла',
		latin: 'Alpha Aurigae',
		magnitude: 0.08,
		season: 'Зима',
		spectralClass: 'G8III + G1III',
		distanceLy: '~42.9 св. года',
		constellationName: 'Возничий',
		description: 'Яркая жёлтая кратная звезда зимнего неба.',
		x: -190,
		y: -140,
	},
	{
		id: 'st-5',
		name: 'Ригель',
		latin: 'Beta Orionis',
		magnitude: 0.13,
		season: 'Зима',
		spectralClass: 'B8Ia',
		distanceLy: '~860 св. лет',
		constellationName: 'Орион',
		description: 'Мощный бело-голубой сверхгигант в созвездии Ориона.',
		x: -110,
		y: 190,
	},
	{
		id: 'st-6',
		name: 'Процион',
		latin: 'Alpha Canis Minoris',
		magnitude: 0.34,
		season: 'Зима',
		spectralClass: 'F5IV-V',
		distanceLy: '~11.5 св. лет',
		constellationName: 'Малый Пёс',
		description: 'Яркая звезда в Малом Псе, входящая в Зимний треугольник.',
		x: 120,
		y: -190,
	},
	{
		id: 'st-7',
		name: 'Альтаир',
		latin: 'Alpha Aquilae',
		magnitude: 0.77,
		season: 'Лето',
		spectralClass: 'A7V',
		distanceLy: '~16.7 св. лет',
		constellationName: 'Орёл',
		description: 'Быстро вращающаяся звезда Летнего треугольника.',
		x: 250,
		y: 45,
	},
	{
		id: 'st-8',
		name: 'Альдебаран',
		latin: 'Alpha Tauri',
		magnitude: 0.85,
		season: 'Зима',
		spectralClass: 'K5III',
		distanceLy: '~65 св. лет',
		constellationName: 'Телец',
		description: 'Оранжевый гигант «глаз Тельца».',
		x: -250,
		y: -35,
	},
	{
		id: 'st-9',
		name: 'Спика',
		latin: 'Alpha Virginis',
		magnitude: 0.97,
		season: 'Весна',
		spectralClass: 'B1III-IV',
		distanceLy: '~250 св. лет',
		constellationName: 'Дева',
		description: 'Яркая голубовато-белая звезда весеннего неба.',
		x: 85,
		y: 210,
	},
	{
		id: 'st-10',
		name: 'Антарес',
		latin: 'Alpha Scorpii',
		magnitude: 1.06,
		season: 'Лето',
		spectralClass: 'M1.5Iab-b',
		distanceLy: '~550 св. лет',
		constellationName: 'Скорпион',
		description: 'Красный сверхгигант в созвездии Скорпиона.',
		x: 20,
		y: -220,
	},
	{
		id: 'st-11',
		name: 'Фомальгаут',
		latin: 'Alpha Piscis Austrini',
		magnitude: 1.16,
		season: 'Осень',
		spectralClass: 'A3V',
		distanceLy: '~25 св. лет',
		constellationName: 'Южная Рыба',
		description: 'Яркая осенняя звезда в Южной Рыбе.',
		x: -140,
		y: -210,
	},
	{
		id: 'st-12',
		name: 'Полярная',
		latin: 'Alpha Ursae Minoris',
		magnitude: 1.98,
		season: 'Осень',
		spectralClass: 'F7Ib',
		distanceLy: '~433 св. года',
		constellationName: 'Малая Медведица',
		description: 'Ориентир северного направления в Малой Медведице.',
		x: 0,
		y: -155,
	},
]

export default function EncyclopediaPage() {
	const [user, setUser] = useState<any>(null)
	const [constellations, setConstellations] = useState<CatalogConstellation[]>(
		REAL_30_CONSTELLATIONS
	)
	const [standaloneStars, setStandaloneStars] = useState<CatalogStar[]>(
		STANDALONE_CATALOG_STARS
	)
	const [activeTab, setActiveTab] = useState<'constellations' | 'stars'>(
		'constellations'
	)
	const [sortBy, setSortBy] = useState<ConstellationSort>('name-asc')
	const [searchQuery, setSearchQuery] = useState('')

	const [editingId, setEditingId] = useState<number | null>(null)
	const [name, setName] = useState('')
	const [latin, setLatin] = useState('')
	const [description, setDescription] = useState('')
	const [season, setSeason] = useState('Зима')
	const [stars, setStars] = useState<any[]>([])
	const [lines, setLines] = useState<any[]>([])
	const [message, setMessage] = useState('')

	const [detailConstellation, setDetailConstellation] =
		useState<CatalogConstellation | null>(null)
	const [detailStar, setDetailStar] = useState<CatalogStar | null>(null)

	const isAdmin = user?.role === 'admin'

	useEffect(() => {
		const stored = localStorage.getItem('user')
		if (stored) {
			try {
				setUser(JSON.parse(stored))
			} catch { }
		}
		loadCatalog()
	}, [])

	const loadCatalog = () => {
		Promise.all([
			fetch(`${API_BASE}/api/constellations`)
				.then((res) => (res.ok ? res.json() : []))
				.catch(() => []),
			fetch(`${API_BASE}/api/stars`)
				.then((res) => (res.ok ? res.json() : []))
				.catch(() => []),
		]).then(([cData, sData]) => {
			const cleanApiConst = Array.isArray(cData)
				? cData
					.filter((c: any) => !isJunkEntry(c?.name))
					.map((c: any, idx: number) => ({
						id: Number(c?.id) || 1000 + idx,
						name: String(c?.name || '').trim(),
						latin: String(c?.latin || '').trim(),
						season: c?.season || 'Зима',
						bestMonths: c?.bestMonths || 'Сезонная видимость',
						areaSqDeg: Number(c?.areaSqDeg) || 450,
						mythology:
							c?.mythology ||
							'Реальный астрономический объект небесного свода.',
						description: String(c?.description || '').trim(),
						stars: Array.isArray(c?.stars)
							? c.stars.filter((s: any) => !isJunkEntry(s?.name))
							: [],
						lines: Array.isArray(c?.lines) ? c.lines : [],
					}))
				: []

			const constMap = new Map<string, CatalogConstellation>()
			for (const item of [...cleanApiConst, ...REAL_30_CONSTELLATIONS]) {
				const key = item.name.toLowerCase()
				if (key && !constMap.has(key)) constMap.set(key, item)
			}
			setConstellations(Array.from(constMap.values()))

			const cleanApiStars = Array.isArray(sData)
				? sData
					.filter((st: any) => !isJunkEntry(st?.name))
					.map((st: any, idx: number) => ({
						id: st?.id ?? `api-star-${idx}`,
						name: String(st?.name || '').trim(),
						latin: String(st?.latin || 'Star').trim(),
						magnitude: Number(st?.magnitude ?? 1.5),
						season: st?.season || 'Зима',
						spectralClass: st?.spectralClass || 'Главная последовательность',
						distanceLy: st?.distanceLy || '~150 св. лет',
						constellationName: st?.constellationName || 'Одиночная звезда',
						description: String(
							st?.description ||
							`Одиночная звезда ${String(st?.name || '').trim()} в каталоге.`
						).trim(),
						x: st?.x,
						y: st?.y,
					}))
				: []

			const starMap = new Map<string, CatalogStar>()
			for (const st of [...cleanApiStars, ...STANDALONE_CATALOG_STARS]) {
				const key = st.name.toLowerCase()
				if (key && !starMap.has(key)) starMap.set(key, st)
			}
			setStandaloneStars(Array.from(starMap.values()))
		})
	}

	const q = searchQuery.trim().toLowerCase()

	const sortedConstellations = useMemo(() => {
		const filtered = constellations.filter(
			(item) =>
				!isJunkEntry(item.name) &&
				(!q ||
					(item.name || '').toLowerCase().includes(q) ||
					(item.latin || '').toLowerCase().includes(q) ||
					(item.description || '').toLowerCase().includes(q))
		)
		return [...filtered].sort((a, b) => {
			if (sortBy === 'name-asc')
				return (a.name || '').localeCompare(b.name || '', 'ru')
			if (sortBy === 'name-desc')
				return (b.name || '').localeCompare(a.name || '', 'ru')
			if (sortBy === 'latin-asc')
				return (a.latin || '').localeCompare(b.latin || '', 'en')
			return (b.latin || '').localeCompare(a.latin || '', 'en')
		})
	}, [constellations, q, sortBy])

	const sortedStandaloneStars = useMemo(() => {
		const filtered = standaloneStars.filter(
			(st) =>
				!isJunkEntry(st.name) &&
				(!q ||
					(st.name || '').toLowerCase().includes(q) ||
					(st.latin || '').toLowerCase().includes(q) ||
					(st.description || '').toLowerCase().includes(q) ||
					(st.constellationName || '').toLowerCase().includes(q))
		)
		return [...filtered].sort((a, b) => {
			if (sortBy === 'name-asc')
				return (a.name || '').localeCompare(b.name || '', 'ru')
			if (sortBy === 'name-desc')
				return (b.name || '').localeCompare(a.name || '', 'ru')
			if (sortBy === 'latin-asc')
				return (a.latin || '').localeCompare(b.latin || '', 'en')
			return (b.latin || '').localeCompare(a.latin || '', 'en')
		})
	}, [standaloneStars, q, sortBy])

	const startEdit = (item: any) => {
		if (!isAdmin) return
		setEditingId(item.id)
		setName(item.name || '')
		setLatin(item.latin || '')
		setDescription(item.description || '')
		setSeason(item.season || 'Зима')
		setStars(item.stars || [])
		setLines(item.lines || [])
		setMessage('')
	}

	const handleUpdate = async (e: React.FormEvent) => {
		e.preventDefault()
		if (!editingId || !isAdmin || isJunkEntry(name)) return
		setMessage('')

		const res = await fetch(`${API_BASE}/api/constellations/${editingId}`, {
			method: 'PUT',
			headers: {
				'Content-Type': 'application/json',
				'X-User-Role': 'admin',
			},
			body: JSON.stringify({
				name,
				latin,
				description,
				season,
				stars,
				lines,
			}),
		})

		if (res.ok) {
			setMessage('Созвездие обновлено')
			setEditingId(null)
			loadCatalog()
		} else {
			setMessage('Ошибка при сохранении')
		}
	}

	const handleDelete = async (id: number) => {
		if (!isAdmin) return
		if (!confirm('Удалить созвездие?')) return
		const res = await fetch(`${API_BASE}/api/constellations/${id}`, {
			method: 'DELETE',
			headers: { 'X-User-Role': 'admin' },
		})
		if (res.ok) {
			if (editingId === id) setEditingId(null)
			loadCatalog()
		}
	}

	return (
		<main className='min-h-screen bg-[#030712] text-slate-100 flex flex-col'>
			<Navbar />

			<div className='flex-1 p-6 md:p-8 max-w-5xl mx-auto w-full space-y-6'>
				<div className='bg-slate-900/75 border border-slate-800 p-6 rounded-2xl shadow-xl space-y-5'>
					<div className='flex flex-wrap justify-between items-center gap-3'>
						<div className='flex items-center gap-2'>
							<BookOpen className='w-5 h-5 text-cyan-400' />
							<h1 className='text-xl font-bold text-white'>
								Энциклопедия ({constellations.length} созвездий •{' '}
								{standaloneStars.length} одиночных звёзд)
							</h1>
						</div>

						<div className='flex flex-wrap items-center gap-2'>
							<button
								type='button'
								onClick={() => setActiveTab('constellations')}
								className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'constellations'
									? 'bg-cyan-500 text-slate-950 border-cyan-400'
									: 'bg-slate-950 text-slate-300 border-slate-800 hover:text-white'
									}`}
							>
								<Compass className='w-3.5 h-3.5' />
								<span>Созвездия ({constellations.length})</span>
							</button>
							<button
								type='button'
								onClick={() => setActiveTab('stars')}
								className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${activeTab === 'stars'
									? 'bg-amber-400 text-slate-950 border-amber-300'
									: 'bg-slate-950 text-amber-300 border-amber-400/40 hover:bg-amber-400/15'
									}`}
							>
								<Star className='w-3.5 h-3.5' />
								<span>Одиночные звёзды ({standaloneStars.length})</span>
							</button>

							<ArrowUpDown className='w-4 h-4 text-slate-400 ml-1' />
							<select
								value={sortBy}
								onChange={(e) => setSortBy(e.target.value as ConstellationSort)}
								className='bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-cyan-500'
							>
								<option value='name-asc'>Название: А → Я</option>
								<option value='name-desc'>Название: Я → А</option>
								<option value='latin-asc'>Латинское имя: A → Z</option>
								<option value='latin-desc'>Латинское имя: Z → A</option>
							</select>
						</div>
					</div>

					<div className='relative'>
						<Search className='w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2' />
						<input
							type='text'
							value={searchQuery}
							onChange={(e) => setSearchQuery(e.target.value)}
							placeholder='Поиск по русскому или латинскому названию, описанию...'
							className='w-full bg-slate-950 border border-slate-800 focus:border-cyan-500 rounded-xl pl-10 pr-4 py-2.5 text-xs text-white outline-none'
						/>
					</div>

					{message && (
						<div className='bg-purple-500/20 border border-purple-500/40 text-purple-200 px-4 py-3 rounded-xl text-sm'>
							{message}
						</div>
					)}

					{isAdmin && editingId && (
						<form
							onSubmit={handleUpdate}
							className='bg-slate-950/95 border border-purple-500/40 p-5 rounded-xl space-y-4'
						>
							<div className='flex justify-between items-center'>
								<h2 className='text-base font-bold text-cyan-300'>
									Редактирование записи #{editingId}
								</h2>
								<button
									type='button'
									onClick={() => setEditingId(null)}
									className='text-xs text-slate-400 hover:text-white underline cursor-pointer'
								>
									Закрыть
								</button>
							</div>
							<div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
								<input
									type='text'
									required
									value={name}
									onChange={(e) => setName(e.target.value)}
									className='bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white outline-none'
								/>
								<input
									type='text'
									required
									value={latin}
									onChange={(e) => setLatin(e.target.value)}
									className='bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white outline-none'
								/>
								<select
									value={season}
									onChange={(e) => setSeason(e.target.value)}
									className='bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white outline-none'
								>
									<option value='Зима'>Зима</option>
									<option value='Весна'>Весна</option>
									<option value='Лето'>Лето</option>
									<option value='Осень'>Осень</option>
								</select>
							</div>
							<textarea
								required
								rows={3}
								value={description}
								onChange={(e) => setDescription(e.target.value)}
								className='w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-2 text-sm text-white outline-none'
							/>
							<div className='flex flex-wrap items-center gap-3'>
								<button
									type='submit'
									className='bg-purple-600 hover:bg-purple-500 text-white font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer'
								>
									<Save className='w-4 h-4' />
									<span>Сохранить</span>
								</button>
								<Link
									href={`/admin/stars?id=${editingId}`}
									className='bg-slate-800 hover:bg-slate-700 text-cyan-300 px-4 py-2 rounded-xl text-xs font-semibold'
								>
									Открыть звёзды на странице
								</Link>
							</div>
						</form>
					)}

					{activeTab === 'constellations' ? (
						<div className='space-y-2.5'>
							{sortedConstellations.map((item) => (
								<div
									key={item.id}
									className='bg-slate-950/90 border border-slate-800 hover:border-cyan-500/40 p-4 rounded-xl flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 transition'
								>
									<div
										onClick={() => setDetailConstellation(item)}
										className='space-y-1 min-w-0 flex-1 cursor-pointer'
									>
										<div className='flex flex-wrap items-center gap-2'>
											<span className='font-bold text-white text-sm'>
												{item.name}
											</span>
											<span className='text-xs font-mono text-slate-400'>
												({item.latin})
											</span>
											<span className='text-[11px] bg-slate-900 text-cyan-300 border border-slate-800 px-2 py-0.5 rounded'>
												{item.season}
											</span>
										</div>
										<p className='text-xs text-slate-400'>{item.description}</p>
									</div>

									<div className='flex items-center gap-2 shrink-0 self-end sm:self-center'>
										<button
											type='button'
											onClick={() => setDetailConstellation(item)}
											className='bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer'
										>
											Подробнее
										</button>

										{isAdmin && (
											<>
												<button
													type='button'
													onClick={() => startEdit(item)}
													className='bg-cyan-950 hover:bg-cyan-900 text-cyan-300 border border-cyan-800 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer'
												>
													Изменить
												</button>
												<Link
													href={`/admin/stars?id=${item.id}`}
													className='bg-purple-950/80 hover:bg-purple-900 text-purple-300 border border-purple-800 px-3 py-1.5 rounded-lg text-xs font-semibold'
												>
													Звёзды ({item.stars?.length || 0})
												</Link>
												<button
													type='button'
													onClick={() => handleDelete(item.id)}
													className='bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-800 p-1.5 rounded-lg cursor-pointer'
												>
													<Trash2 className='w-4 h-4' />
												</button>
											</>
										)}
									</div>
								</div>
							))}
						</div>
					) : (
						<div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
							{sortedStandaloneStars.map((st, idx) => (
								<div
									key={`${st.id}-${st.name}-${idx}`}
									onClick={() => setDetailStar(st)}
									className='bg-slate-950/90 border border-slate-800 hover:border-amber-400/50 p-4 rounded-xl space-y-1.5 cursor-pointer transition'
								>
									<div className='flex items-center justify-between gap-2'>
										<span className='font-bold text-white text-sm flex items-center gap-1.5'>
											<Star className='w-4 h-4 text-amber-400 fill-amber-400' />
											<span>{st.name}</span>
										</span>
										<span className='text-xs font-mono text-amber-300'>
											mag {st.magnitude}
										</span>
									</div>
									<p className='text-xs font-mono text-cyan-300'>
										{st.latin} • Сезон: {st.season}
									</p>
									<p className='text-xs text-slate-400 leading-relaxed'>
										{st.description}
									</p>
								</div>
							))}
						</div>
					)}
				</div>
			</div>

			{/* Модальное окно созвездия */}
			{detailConstellation && (
				<div
					className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'
					onClick={() => setDetailConstellation(null)}
				>
					<div
						className='w-full max-w-xl bg-slate-900 border border-cyan-500/40 rounded-2xl p-6 space-y-4 shadow-2xl'
						onClick={(e) => e.stopPropagation()}
					>
						<div className='flex items-start justify-between border-b border-slate-800 pb-3'>
							<div>
								<h2 className='text-xl font-bold text-white'>
									{detailConstellation.name}{' '}
									<span className='text-sm font-mono text-cyan-300'>
										({detailConstellation.latin})
									</span>
								</h2>
								<p className='text-xs text-slate-400 font-mono mt-1'>
									Сезон: {detailConstellation.season}
									{detailConstellation.bestMonths
										? ` • ${detailConstellation.bestMonths}`
										: ''}
									{detailConstellation.areaSqDeg
										? ` • Площадь: ${detailConstellation.areaSqDeg} кв.°`
										: ''}
								</p>
							</div>
							<button
								type='button'
								onClick={() => setDetailConstellation(null)}
								className='p-1.5 rounded-lg bg-slate-950 text-slate-400 hover:text-white cursor-pointer'
							>
								<X className='w-4 h-4' />
							</button>
						</div>

						<p className='text-sm text-slate-200 leading-relaxed'>
							{detailConstellation.description}
						</p>

						{detailConstellation.mythology && (
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs text-slate-300'>
								<span className='font-bold text-amber-300 inline-flex items-center gap-1 mb-1'>
									<Sparkles className='w-3.5 h-3.5' /> Мифология:
								</span>
								<p className='leading-relaxed'>{detailConstellation.mythology}</p>
							</div>
						)}

						<div className='bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs space-y-1.5'>
							<span className='font-bold text-cyan-300 block'>
								Звёзды в схеме ({detailConstellation.stars?.length || 0}):
							</span>
							<div className='flex flex-wrap gap-1.5'>
								{(detailConstellation.stars || []).map((s: any, idx: number) => (
									<span
										key={`${s?.name}-${idx}`}
										className='px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-800 text-[11px] font-mono text-slate-200'
									>
										{s?.name}
									</span>
								))}
							</div>
						</div>
					</div>
				</div>
			)}

			{/* Модальное окно одиночной звезды */}
			{detailStar && (
				<div
					className='fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4'
					onClick={() => setDetailStar(null)}
				>
					<div
						className='w-full max-w-lg bg-slate-900 border border-amber-400/40 rounded-2xl p-6 space-y-4 shadow-2xl'
						onClick={(e) => e.stopPropagation()}
					>
						<div className='flex items-start justify-between border-b border-slate-800 pb-3'>
							<div>
								<h2 className='text-xl font-bold text-white flex items-center gap-2'>
									<Star className='w-5 h-5 text-amber-400 fill-amber-400' />
									<span>{detailStar.name}</span>
								</h2>
								<p className='text-xs font-mono text-cyan-300 mt-1'>
									{detailStar.latin} • {detailStar.constellationName || 'Одиночная звезда'}
								</p>
							</div>
							<button
								type='button'
								onClick={() => setDetailStar(null)}
								className='p-1.5 rounded-lg bg-slate-950 text-slate-400 hover:text-white cursor-pointer'
							>
								<X className='w-4 h-4' />
							</button>
						</div>

						<div className='grid grid-cols-2 gap-2.5 text-xs font-mono'>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>Блеск (mag)</span>
								<span className='text-amber-300 font-bold'>
									{detailStar.magnitude}
								</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>Сезон</span>
								<span className='text-white font-bold'>{detailStar.season}</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>
									Спектральный класс
								</span>
								<span className='text-cyan-300 font-bold'>
									{detailStar.spectralClass || '—'}
								</span>
							</div>
							<div className='bg-slate-950 border border-slate-800 rounded-xl p-3'>
								<span className='text-slate-400 block text-[11px]'>Расстояние</span>
								<span className='text-white font-bold'>
									{detailStar.distanceLy || '—'}
								</span>
							</div>
						</div>

						<p className='text-sm text-slate-200 leading-relaxed'>
							{detailStar.description}
						</p>
					</div>
				</div>
			)}
		</main>
	)
}