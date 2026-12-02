'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '@/components/Navbar';
import DashboardTabs from '@/components/DashboardTabs';
import { BookOpen, Search, MapPin, Sparkles, Star, LayoutDashboard } from 'lucide-react';

export default function EncyclopediaPage() {
	const [user, setUser] = useState<any>(null);
	const [constellations, setConstellations] = useState<any[]>([]);
	const [searchQuery, setSearchQuery] = useState('');
	const [selectedSeason, setSelectedSeason] = useState('Все');
	const [loading, setLoading] = useState(true);

	useEffect(() => {
		const stored = localStorage.getItem('user');
		if (stored) {
			try {
				setUser(JSON.parse(stored));
			} catch {
				setUser(null);
			}
		}

		fetch('http://127.0.0.1:8000/api/constellations')
			.then((res) => res.json())
			.then((data) => {
				setConstellations(Array.isArray(data) ? data : []);
				setLoading(false);
			})
			.catch(() => setLoading(false));
	}, []);

	const filteredConstellations = constellations.filter((item) => {
		const q = searchQuery.trim().toLowerCase();
		const matchesQuery =
			!q ||
			(item.name || '').toLowerCase().includes(q) ||
			(item.latin || '').toLowerCase().includes(q) ||
			(item.description || '').toLowerCase().includes(q);

		const matchesSeason =
			selectedSeason === 'Все' || (item.season || '') === selectedSeason;

		return matchesQuery && matchesSeason;
	});

	const seasons = ['Все', 'Зима', 'Весна', 'Лето', 'Осень'];

	return (
		<main className="min-h-screen bg-[#030712] text-slate-100 flex flex-col">
			<Navbar />

			<div className="flex-1 p-6 md:p-10 max-w-6xl mx-auto w-full space-y-6">
				{/* Верхний кликабельный блок дашборда */}




				{/* Заголовок энциклопедии */}
				<div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
					<div className="flex items-center gap-3">
						<div className="p-3 rounded-2xl bg-cyan-950/80 border border-cyan-800/60 text-cyan-400">
							<BookOpen className="w-7 h-7" />
						</div>
						<div>
							<h1 className="text-3xl font-bold text-cyan-400">
								Энциклопедия созвездий
							</h1>
							<p className="text-sm text-slate-400 mt-0.5">
								Изучайте созвездия звёздного неба, их расположение и легенды
							</p>
						</div>
					</div>

					<div className="flex flex-wrap items-center gap-2">
						{seasons.map((season) => (
							<button
								key={season}
								type="button"
								onClick={() => setSelectedSeason(season)}
								className={`px-3.5 py-2 rounded-xl text-xs font-bold transition border ${selectedSeason === season
									? 'bg-cyan-500 text-slate-950 border-cyan-400'
									: 'bg-slate-900/80 text-slate-300 border-slate-800 hover:text-white'
									}`}
							>
								{season}
							</button>
						))}
					</div>
				</div>

				{/* Поиск */}
				<div className="relative">
					<Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
					<input
						type="text"
						placeholder="Поиск по названию созвездия..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
						className="w-full bg-slate-900/90 border border-slate-800 focus:border-cyan-500 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white outline-none transition"
					/>
				</div>

				{/* Карточки созвездий */}
				{loading ? (
					<div className="text-center py-16 text-cyan-400 font-mono text-sm">
						Загрузка энциклопедии...
					</div>
				) : filteredConstellations.length === 0 ? (
					<div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-10 text-center text-slate-400 text-sm">
						Созвездия по вашему запросу не найдены
					</div>
				) : (
					<div className="grid grid-cols-1 md:grid-cols-2 gap-6">
						{filteredConstellations.map((item) => (
							<article
								key={item.id}
								className="bg-slate-900/80 border border-slate-800 hover:border-cyan-500/40 rounded-2xl p-6 flex flex-col justify-between gap-4 shadow-xl transition"
							>
								<div className="space-y-3">
									<div className="flex items-start justify-between gap-3">
										<h2 className="text-xl font-bold text-white">
											{item.name}
										</h2>
										<span className="text-xs font-mono bg-cyan-950/90 text-cyan-300 border border-cyan-800/70 px-3 py-1 rounded-full shrink-0">
											{item.latin}
										</span>
									</div>

									<p className="text-sm text-slate-300 leading-relaxed">
										{item.description}
									</p>
								</div>

								<div className="space-y-1.5 pt-3 border-t border-slate-800/80 text-xs text-slate-400">
									<p className="flex items-center gap-2">
										<MapPin className="w-3.5 h-3.5 text-rose-400 shrink-0" />
										<span>
											<strong className="text-slate-200">Расположение / сезон:</strong>{' '}
											{item.location || item.season || 'Северное полушарие'}
										</span>
									</p>

									{item.mythology && (
										<p className="flex items-start gap-2">
											<Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
											<span>
												<strong className="text-slate-200">Мифология:</strong>{' '}
												{item.mythology}
											</span>
										</p>
									)}

									<p className="flex items-center gap-2">
										<Star className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
										<span>
											<strong className="text-slate-200">Звёзд в схеме:</strong>{' '}
											{item.stars?.length || 0}
										</span>
									</p>
								</div>
							</article>
						))}
					</div>
				)}
			</div>
		</main>
	);
}