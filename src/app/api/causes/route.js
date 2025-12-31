import { promises as fs } from 'fs';
import path from 'path';

// Cache for loaded data
let alcoholCache = null;
let usagersCache = null;

// Parse CSV with semicolon separator
function parseCSV(content) {
    const lines = content.trim().split('\n');
    const headers = lines[0].split(';').map(h => h.replace(/"/g, '').trim());

    const data = [];
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(';').map(v => {
            v = v.replace(/"/g, '').trim();
            const num = parseInt(v, 10);
            if (!isNaN(num) && String(num) === v) return num;
            return v;
        });

        const row = {};
        headers.forEach((h, idx) => {
            row[h] = values[idx];
        });
        data.push(row);
    }

    return { headers, data };
}

async function loadAlcoholData() {
    if (alcoholCache) return alcoholCache;

    try {
        const filePath = path.join(process.cwd(), 'data', 'causes', 'alcohol_yearly.json');
        const content = await fs.readFile(filePath, 'utf-8');
        alcoholCache = JSON.parse(content);
        return alcoholCache;
    } catch (error) {
        console.error('Error loading alcohol data:', error);
        return null;
    }
}

async function loadUsagersData() {
    if (usagersCache) return usagersCache;

    try {
        const filePath = path.join(process.cwd(), 'data', '2024', 'usagers.csv');
        const content = await fs.readFile(filePath, 'utf-8');
        usagersCache = parseCSV(content);
        return usagersCache;
    } catch (error) {
        console.error('Error loading usagers data:', error);
        return null;
    }
}

// Gravity labels
const GRAVITY_LABELS = {
    1: 'Indemne',
    2: 'Tué',
    3: 'Blessé hospitalisé',
    4: 'Blessé léger'
};

// Cache for factors data
let factorsCache = null;

async function loadFactorsData() {
    if (factorsCache) return factorsCache;

    try {
        const filePath = path.join(process.cwd(), 'data', 'causes', 'factors.json');
        const content = await fs.readFile(filePath, 'utf-8');
        factorsCache = JSON.parse(content);
        return factorsCache;
    } catch (error) {
        console.error('Error loading factors data:', error);
        return null;
    }
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'summary';
    const year = searchParams.get('year');
    const yearFrom = searchParams.get('year_from');
    const yearTo = searchParams.get('year_to');
    const department = searchParams.get('dep');

    // Load data
    const alcoholData = await loadAlcoholData();
    const usagersData = await loadUsagersData();
    const factorsData = await loadFactorsData();

    // View: factors - Get accident factors/causes (non-exclusive)
    if (view === 'factors') {
        if (!factorsData) {
            return Response.json({ error: 'Factors data not available' }, { status: 404 });
        }

        const targetYear = year || '2024';
        const yearData = factorsData.years[targetYear];

        if (!yearData) {
            return Response.json({ error: `No factors data for year ${targetYear}` }, { status: 404 });
        }

        return Response.json({
            year: targetYear,
            source: factorsData.source,
            methodology: factorsData.methodology,
            display_note: factorsData.display_note,
            total_deaths: yearData.total_deaths,
            factors: yearData.factors,
            combinations_note: yearData.combinations?.note
        });
    }

    // View: gravity - Get gravity stats from BAAC usagers (2024)
    if (view === 'gravity') {
        if (!usagersData) {
            return Response.json({ error: 'Usagers data not available' }, { status: 404 });
        }

        // Count by gravity
        const gravityStats = { 1: 0, 2: 0, 3: 0, 4: 0 };
        for (const user of usagersData.data) {
            const grav = user.grav;
            if (gravityStats[grav] !== undefined) {
                gravityStats[grav]++;
            }
        }

        const total = Object.values(gravityStats).reduce((a, b) => a + b, 0);

        const result = Object.entries(gravityStats).map(([code, count]) => ({
            code: parseInt(code),
            label: GRAVITY_LABELS[code],
            count,
            percentage: ((count / total) * 100).toFixed(1)
        }));

        return Response.json({
            year: 2024,
            total,
            data: result,
            source: 'BAAC - Fichier Usagers 2024'
        });
    }

    // View: evolution - national yearly evolution (alcohol)
    if (view === 'evolution') {
        if (!alcoholData) {
            return Response.json({ error: 'Alcohol data not available' }, { status: 404 });
        }

        let nationalData = alcoholData.national;

        // Filter by year range if specified
        if (yearFrom || yearTo) {
            const from = yearFrom ? parseInt(yearFrom) : 2006;
            const to = yearTo ? parseInt(yearTo) : 2024;
            nationalData = nationalData.filter(d => d.year >= from && d.year <= to);
        } else if (year) {
            nationalData = nationalData.filter(d => d.year === parseInt(year));
        }

        return Response.json({
            years: alcoholData.years,
            national: nationalData,
            source: alcoholData.source
        });
    }

    // View: compare - compare departments for a year
    if (view === 'compare') {
        if (!alcoholData) {
            return Response.json({ error: 'Alcohol data not available' }, { status: 404 });
        }

        const targetYear = year ? parseInt(year) : alcoholData.years[alcoholData.years.length - 1];

        const comparison = [];
        for (const [code, dept] of Object.entries(alcoholData.by_department)) {
            const yearData = dept.yearly?.find(y => y.year === targetYear);
            if (yearData) {
                comparison.push({
                    code,
                    name: dept.name,
                    ...yearData
                });
            }
        }

        comparison.sort((a, b) => parseFloat(b.pct_fatal_alcohol || 0) - parseFloat(a.pct_fatal_alcohol || 0));

        return Response.json({
            year: targetYear,
            departments: comparison,
            count: comparison.length
        });
    }

    // View: department - specific department data
    if (view === 'department' && department) {
        if (!alcoholData) {
            return Response.json({ error: 'Alcohol data not available' }, { status: 404 });
        }

        const deptData = alcoholData.by_department[department];
        if (!deptData) {
            return Response.json({ error: `Department ${department} not found` }, { status: 404 });
        }
        return Response.json(deptData);
    }

    // View: departments - list all departments
    if (view === 'departments') {
        if (!alcoholData) {
            return Response.json({ error: 'Alcohol data not available' }, { status: 404 });
        }

        const departments = Object.entries(alcoholData.by_department).map(([code, dept]) => ({
            code,
            name: dept.name
        })).sort((a, b) => a.code.localeCompare(b.code));

        return Response.json({ departments });
    }

    // Default: summary with both data sources
    const summary = {
        alcohol: alcoholData ? {
            source: alcoholData.source,
            years: alcoholData.years,
            departments_count: Object.keys(alcoholData.by_department).length,
            latest_national: alcoholData.national[alcoholData.national.length - 1],
            key_stats: {
                speed_factor_2024: 29,
                alcohol_factor_2024: 22
            }
        } : null,
        gravity: usagersData ? {
            source: 'BAAC - Fichier Usagers 2024',
            total_records: usagersData.data.length
        } : null
    };

    return Response.json(summary);
}
