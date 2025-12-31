// Script to parse ONISR alcohol statistics and create structured JSON
const XLSX = require('xlsx');
const fs = require('fs').promises;
const path = require('path');

const causesDir = path.join(process.cwd(), 'data', 'causes');
const outputFile = path.join(causesDir, 'alcohol_stats.json');

async function parseAlcoholStats() {
    const result = {
        source: "ONISR - Observatoire National Interministériel de la Sécurité Routière",
        description: "Statistiques des accidents routiers avec facteur alcool en France",
        methodology: "Accidents où au moins un conducteur a été contrôlé positif à l'alcool (taux supérieur au taux légal)",
        national_summary: {},
        by_department: {}
    };

    // Parse 2006-2017 file  
    try {
        const file2017 = path.join(causesDir, 'alcool_2006-2017.xlsx');
        const workbook = XLSX.readFile(file2017);

        console.log('=== Parsing alcool_2006-2017.xlsx ===');

        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

        // Find header row with years
        let headerRowIndex = -1;
        let years = [];

        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row) continue;

            // Look for row with years 2006, 2007, etc.
            const cleanRow = row.filter(cell => cell !== null);
            if (cleanRow.includes(2006) || (cleanRow[0] && String(cleanRow[0]).includes('2006'))) {
                headerRowIndex = i;
                // Extract years from this row
                for (let j = 0; j < row.length; j++) {
                    if (typeof row[j] === 'number' && row[j] >= 2006 && row[j] <= 2017) {
                        years.push({ year: row[j], colIndex: j });
                    }
                }
                console.log('Found header row:', i, 'with years:', years);
                break;
            }
        }

        // Process data rows (departments)
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row || !row[0]) continue;

            const firstCell = row[0];
            if (typeof firstCell !== 'string') continue;

            // Check if it's a department (format: "XX-Name")
            if (/^\d{2}[A-B]?-/.test(firstCell)) {
                const deptCode = firstCell.split('-')[0];
                const deptName = firstCell.split('-').slice(1).join('-');

                // For this file, data structure is complex with multiple columns per year
                // Let's just capture all non-null values as a simplified dataset
                const deptData = row.filter(cell => cell !== null && cell !== '');

                result.by_department[deptCode] = {
                    name: deptName,
                    code: deptCode,
                    raw_data_2006_2017: deptData.slice(1) // Skip dept name
                };
            }

            // Check for France row (national totals)
            if (firstCell === 'France' || firstCell === 'FRANCE' || firstCell.includes('France')) {
                result.national_summary['2006_2017'] = {
                    raw_data: row.filter(cell => cell !== null && cell !== '').slice(1)
                };
            }
        }

        console.log('Departments found:', Object.keys(result.by_department).length);

    } catch (err) {
        console.error('Error parsing 2006-2017 file:', err.message);
    }

    // Parse 2019-2024 file for more recent data
    try {
        const file2024 = path.join(causesDir, 'alcool_2019-2024.xlsx');
        const workbook = XLSX.readFile(file2024);

        console.log('\n=== Parsing alcool_2019-2024.xlsx ===');
        console.log('Sheets:', workbook.SheetNames);

        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

        // This file might have a different structure - let's parse it
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row) continue;

            const cleanRow = row.filter(cell => cell !== null && cell !== '');
            if (cleanRow.length === 0) continue;

            const firstCell = row[0];
            if (typeof firstCell !== 'string') continue;

            // Check for department format
            if (/^\d{2}[A-B]?-/.test(firstCell)) {
                const deptCode = firstCell.split('-')[0];

                // Add to existing or create new entry
                if (!result.by_department[deptCode]) {
                    result.by_department[deptCode] = {
                        name: firstCell.split('-').slice(1).join('-'),
                        code: deptCode
                    };
                }

                result.by_department[deptCode].raw_data_2019_2024 = cleanRow.slice(1);
            }

            // National totals
            if (firstCell === 'France' || firstCell === 'FRANCE' || firstCell.includes('France')) {
                result.national_summary['2019_2024'] = {
                    raw_data: cleanRow.slice(1)
                };
            }
        }

    } catch (err) {
        console.error('Error parsing 2019-2024 file:', err.message);
    }

    // Add known national statistics from ONISR reports
    result.national_summary.key_stats = {
        "2024": {
            speed_factor_percent: 29, // % of fatal accidents where speed was a factor
            alcohol_factor_percent: 22, // % of fatal accidents where alcohol was a factor
            source: "ONISR Bilan 2024"
        },
        "2023": {
            deaths_total: 3402,
            deaths_with_alcohol: 748,
            alcohol_factor_percent: 22,
            source: "ONISR"
        }
    };

    // Save result
    await fs.writeFile(outputFile, JSON.stringify(result, null, 2));
    console.log('\nSaved to:', outputFile);
    console.log('Total departments:', Object.keys(result.by_department).length);
}

parseAlcoholStats().catch(console.error);
