import { promises as fs } from 'fs';
import path from 'path';

// Cache for evolution data
let cachedData = null;

async function loadEvolutionData() {
    if (cachedData) return cachedData;

    const filePath = path.join(process.cwd(), 'data', 'series', 'evolution.json');

    try {
        const content = await fs.readFile(filePath, 'utf-8');
        cachedData = JSON.parse(content);
        return cachedData;
    } catch (error) {
        console.error('Error loading evolution data:', error);
        return null;
    }
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);

    const view = searchParams.get('view') || 'summary';
    const startYear = parseInt(searchParams.get('start_year') || '0');
    const endYear = parseInt(searchParams.get('end_year') || '9999');
    const metric = searchParams.get('metric') || 'tues'; // tues, accidents, blesses, categories

    const data = await loadEvolutionData();

    if (!data) {
        return Response.json({ error: 'Evolution data not found' }, { status: 404 });
    }

    // Filter by year range helper
    const filterByYear = (arr) => arr.filter(d => d.year >= startYear && d.year <= endYear);

    switch (view) {
        case 'summary': {
            // Quick summary stats
            const tues = data.tues_annuels;
            const latest = tues.at(-1);
            const peak = tues.reduce((max, y) => y.total > max.total ? y : max);
            const previousYear = tues.at(-2);

            return Response.json({
                latest: {
                    year: latest.year,
                    tues: latest.total,
                    accidents: data.accidents_annuels.at(-1)?.total || 0,
                    blesses: data.blesses_annuels.at(-1)?.total || 0
                },
                peak: {
                    year: peak.year,
                    tues: peak.total
                },
                reduction_from_peak: Math.round((1 - latest.total / peak.total) * 100),
                change_from_previous: {
                    tues: previousYear ? latest.total - previousYear.total : 0,
                    tues_pct: previousYear ? Math.round((latest.total / previousYear.total - 1) * 100) : 0
                },
                coverage: {
                    tues: `${tues[0].year}-${tues.at(-1).year}`,
                    accidents: `${data.accidents_annuels[0]?.year}-${data.accidents_annuels.at(-1)?.year}`,
                    blesses: `${data.blesses_annuels[0]?.year}-${data.blesses_annuels.at(-1)?.year}`
                },
                meta: data.meta
            });
        }

        case 'evolution': {
            // Return time series for charts
            let series;
            switch (metric) {
                case 'tues':
                    series = filterByYear(data.tues_annuels);
                    break;
                case 'accidents':
                    series = filterByYear(data.accidents_annuels);
                    break;
                case 'blesses':
                    series = filterByYear(data.blesses_annuels);
                    break;
                case 'categories':
                    series = filterByYear(data.tues_par_categorie);
                    break;
                default:
                    series = filterByYear(data.tues_annuels);
            }

            return Response.json({
                metric,
                data: series,
                total_years: series.length,
                range: series.length > 0 ? `${series[0].year}-${series.at(-1).year}` : null
            });
        }

        case 'categories': {
            // Fatalities by transport category over time
            const categories = filterByYear(data.tues_par_categorie);

            // Calculate totals per category for the range
            const totals = {
                pieton: 0, velo: 0, edpm: 0, cyclo: 0, moto: 0,
                voiture: 0, utilitaire: 0, poids_lourd: 0, transport_commun: 0, autres: 0
            };

            for (const year of categories) {
                for (const key of Object.keys(totals)) {
                    totals[key] += year[key] || 0;
                }
            }

            return Response.json({
                data: categories,
                totals,
                range: categories.length > 0 ? `${categories[0].year}-${categories.at(-1).year}` : null
            });
        }

        case 'compare': {
            // Compare two years
            const year1 = parseInt(searchParams.get('year1') || '1972');
            const year2 = parseInt(searchParams.get('year2') || '2024');

            const d1 = data.tues_annuels.find(d => d.year === year1);
            const d2 = data.tues_annuels.find(d => d.year === year2);

            if (!d1 || !d2) {
                return Response.json({ error: 'Year not found' }, { status: 404 });
            }

            return Response.json({
                year1: { year: year1, tues: d1.total },
                year2: { year: year2, tues: d2.total },
                change: d2.total - d1.total,
                change_pct: Math.round((d2.total / d1.total - 1) * 100)
            });
        }

        default:
            return Response.json({ error: 'Invalid view' }, { status: 400 });
    }
}
