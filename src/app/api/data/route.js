import { promises as fs } from 'fs';
import path from 'path';

// Parse CSV with semicolon separator and French number format
function parseCSV(content) {
    const lines = content.trim().split('\n');
    const headers = lines[0].split(';').map(h => h.replace(/"/g, '').trim());

    const data = [];
    for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(';').map(v => {
            v = v.replace(/"/g, '').trim();
            // Convert French decimal format to number
            if (/^-?\d+,\d+$/.test(v)) {
                return parseFloat(v.replace(',', '.'));
            }
            // Try to parse as number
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

// Cache parsed data in memory
const cache = {};

async function loadData(table, year = '2024') {
    const cacheKey = `${year}-${table}`;
    if (cache[cacheKey]) return cache[cacheKey];

    const filePath = path.join(process.cwd(), 'data', year, `${table}.csv`);

    try {
        const content = await fs.readFile(filePath, 'utf-8');
        const parsed = parseCSV(content);
        cache[cacheKey] = parsed;
        return parsed;
    } catch (error) {
        console.error(`Error loading ${filePath}:`, error);
        return null;
    }
}

export async function GET(request) {
    const { searchParams } = new URL(request.url);

    const table = searchParams.get('table') || 'caracteristiques';
    const year = searchParams.get('year') || '2024';
    const page = parseInt(searchParams.get('page') || '1', 10);
    const pageSize = parseInt(searchParams.get('page_size') || '100', 10);
    const groupBy = searchParams.get('group_by');

    // Filters
    const dep = searchParams.get('dep');
    const lum = searchParams.get('lum');
    const atm = searchParams.get('atm');
    const grav = searchParams.get('grav');

    const parsed = await loadData(table, year);

    if (!parsed) {
        return Response.json({ error: `Data not found for ${table} ${year}` }, { status: 404 });
    }

    let filteredData = parsed.data;

    // Apply filters
    if (dep) filteredData = filteredData.filter(row => String(row.dep) === dep);
    if (lum) filteredData = filteredData.filter(row => String(row.lum) === lum);
    if (atm) filteredData = filteredData.filter(row => String(row.atm) === atm);
    if (grav) filteredData = filteredData.filter(row => String(row.grav) === grav);

    // Group by dimension
    if (groupBy) {
        const groups = {};
        for (const row of filteredData) {
            const value = row[groupBy];
            if (value === undefined || value === null || value === '') continue;
            const key = String(value);
            if (!groups[key]) groups[key] = { value: key, count: 0 };
            groups[key].count++;
        }

        const sorted = Object.values(groups).sort((a, b) => b.count - a.count);

        return Response.json({
            grouped: sorted,
            total: filteredData.length,
            sampleSize: filteredData.length,
            field: groupBy,
        });
    }

    // Pagination
    const start = (page - 1) * pageSize;
    const paginatedData = filteredData.slice(start, start + pageSize);

    return Response.json({
        data: paginatedData,
        meta: {
            total: filteredData.length,
            page,
            pageSize,
            totalPages: Math.ceil(filteredData.length / pageSize),
        },
        headers: parsed.headers,
    });
}
