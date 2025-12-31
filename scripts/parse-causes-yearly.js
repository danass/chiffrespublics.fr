// Script to parse ONISR alcohol statistics into structured yearly data
const XLSX = require('xlsx');
const fs = require('fs').promises;
const path = require('path');

const causesDir = path.join(process.cwd(), 'data', 'causes');
const outputFile = path.join(causesDir, 'alcohol_yearly.json');

// Years covered
const YEARS_OLD = [2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015, 2016, 2017];
const YEARS_NEW = [2019, 2020, 2021, 2022, 2023, 2024];

// Column structure per year (9 columns per year in old format):
// 0: Accidents corporels avec alcool
// 1: Accidents mortels avec alcool
// 2: Accidents corporels sans alcool
// 3: Accidents mortels sans alcool
// 4: Total accidents corporels
// 5: Total accidents mortels
// 6: % accidents corporels avec alcool
// 7: % accidents mortels avec alcool
// Then repeat for next year...

async function parseAlcoholStats() {
    const result = {
        source: "ONISR - Observatoire National Interministériel de la Sécurité Routière",
        description: "Accidents routiers avec facteur alcool - données par année et département",
        methodology: "Accidents où au moins un conducteur était positif à l'alcool (taux > taux légal)",
        years: [],
        national: [],
        by_department: {}
    };

    // Parse 2006-2017 file  
    try {
        const file2017 = path.join(causesDir, 'alcool_2006-2017.xlsx');
        const workbook = XLSX.readFile(file2017);
        console.log('=== Parsing alcool_2006-2017.xlsx ===');

        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

        // Each year has ~9 columns of data
        // Structure: Dept | Year1 data (9 cols) | Year2 data (9 cols) | ...

        for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
            const row = data[rowIdx];
            if (!row || !row[0]) continue;

            const firstCell = String(row[0]).trim();

            // Skip empty or header rows
            if (!firstCell || firstCell === '' || firstCell.includes('Département')) continue;

            // Check if it's a department (format: "XX-Name" or just dept code)
            let deptCode = null;
            let deptName = null;
            let isNational = false;

            if (/^\d{2}[A-B]?-/.test(firstCell)) {
                deptCode = firstCell.split('-')[0];
                deptName = firstCell.split('-').slice(1).join('-');
            } else if (firstCell.toLowerCase().includes('france')) {
                isNational = true;
            } else if (firstCell.toLowerCase().includes('total')) {
                isNational = true;
            }

            if (!deptCode && !isNational) continue;

            // Parse yearly data - each year takes columns
            const yearlyData = [];
            let colOffset = 1; // Start after department name

            for (let yearIdx = 0; yearIdx < YEARS_OLD.length; yearIdx++) {
                const year = YEARS_OLD[yearIdx];

                // Get values for this year
                const accWithAlcohol = row[colOffset] || 0;
                const fatalWithAlcohol = row[colOffset + 1] || 0;
                const accWithoutAlcohol = row[colOffset + 2] || 0;
                const fatalWithoutAlcohol = row[colOffset + 3] || 0;
                const totalAcc = row[colOffset + 4] || 0;
                const totalFatal = row[colOffset + 5] || 0;
                const pctAccAlcohol = row[colOffset + 6] || 0;
                const pctFatalAlcohol = row[colOffset + 7] || 0;

                // Move to next year's columns (8 or 9 columns per year)
                colOffset += 8;
                // Skip any separator columns
                while (colOffset < row.length && (row[colOffset] === null || row[colOffset] === ' ' || row[colOffset] === '')) {
                    colOffset++;
                }

                if (totalAcc > 0 || accWithAlcohol > 0) {
                    yearlyData.push({
                        year,
                        accidents_with_alcohol: typeof accWithAlcohol === 'number' ? accWithAlcohol : 0,
                        fatal_with_alcohol: typeof fatalWithAlcohol === 'number' ? fatalWithAlcohol : 0,
                        accidents_without_alcohol: typeof accWithoutAlcohol === 'number' ? accWithoutAlcohol : 0,
                        fatal_without_alcohol: typeof fatalWithoutAlcohol === 'number' ? fatalWithoutAlcohol : 0,
                        total_accidents: typeof totalAcc === 'number' ? totalAcc : 0,
                        total_fatal: typeof totalFatal === 'number' ? totalFatal : 0,
                        pct_accidents_alcohol: typeof pctAccAlcohol === 'number' ? (pctAccAlcohol * 100).toFixed(1) : 0,
                        pct_fatal_alcohol: typeof pctFatalAlcohol === 'number' ? (pctFatalAlcohol * 100).toFixed(1) : 0
                    });
                }
            }

            if (isNational) {
                result.national = [...result.national, ...yearlyData];
            } else if (deptCode) {
                if (!result.by_department[deptCode]) {
                    result.by_department[deptCode] = {
                        name: deptName,
                        code: deptCode,
                        yearly: []
                    };
                }
                result.by_department[deptCode].yearly = yearlyData;
            }
        }

        console.log('Departments parsed:', Object.keys(result.by_department).length);
        console.log('National data points:', result.national.length);

    } catch (err) {
        console.error('Error parsing 2006-2017 file:', err);
    }

    // Parse 2019-2024 file with similar structure
    try {
        const file2024 = path.join(causesDir, 'alcool_2019-2024.xlsx');
        const workbook = XLSX.readFile(file2024);
        console.log('\n=== Parsing alcool_2019-2024.xlsx ===');

        const sheet = workbook.Sheets[workbook.SheetNames[0]];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

        for (let rowIdx = 1; rowIdx < data.length; rowIdx++) {
            const row = data[rowIdx];
            if (!row || !row[0]) continue;

            const firstCell = String(row[0]).trim();
            if (!firstCell) continue;

            let deptCode = null;
            let isNational = false;

            if (/^\d{2}[A-B]?-/.test(firstCell)) {
                deptCode = firstCell.split('-')[0];
            } else if (firstCell.toLowerCase().includes('france') || firstCell.toLowerCase().includes('total')) {
                isNational = true;
            }

            if (!deptCode && !isNational) continue;

            // Parse yearly data for 2019-2024
            const yearlyData = [];
            let colOffset = 1;

            for (let yearIdx = 0; yearIdx < YEARS_NEW.length; yearIdx++) {
                const year = YEARS_NEW[yearIdx];

                const accWithAlcohol = row[colOffset] || 0;
                const fatalWithAlcohol = row[colOffset + 1] || 0;
                const accWithoutAlcohol = row[colOffset + 2] || 0;
                const fatalWithoutAlcohol = row[colOffset + 3] || 0;
                const totalAcc = row[colOffset + 4] || 0;
                const totalFatal = row[colOffset + 5] || 0;
                const pctAccAlcohol = row[colOffset + 6] || 0;
                const pctFatalAlcohol = row[colOffset + 7] || 0;

                colOffset += 8;
                while (colOffset < row.length && (row[colOffset] === null || row[colOffset] === ' ' || row[colOffset] === '')) {
                    colOffset++;
                }

                if (totalAcc > 0 || accWithAlcohol > 0) {
                    yearlyData.push({
                        year,
                        accidents_with_alcohol: typeof accWithAlcohol === 'number' ? accWithAlcohol : 0,
                        fatal_with_alcohol: typeof fatalWithAlcohol === 'number' ? fatalWithAlcohol : 0,
                        accidents_without_alcohol: typeof accWithoutAlcohol === 'number' ? accWithoutAlcohol : 0,
                        fatal_without_alcohol: typeof fatalWithoutAlcohol === 'number' ? fatalWithoutAlcohol : 0,
                        total_accidents: typeof totalAcc === 'number' ? totalAcc : 0,
                        total_fatal: typeof totalFatal === 'number' ? totalFatal : 0,
                        pct_accidents_alcohol: typeof pctAccAlcohol === 'number' ? (pctAccAlcohol * 100).toFixed(1) : 0,
                        pct_fatal_alcohol: typeof pctFatalAlcohol === 'number' ? (pctFatalAlcohol * 100).toFixed(1) : 0
                    });
                }
            }

            if (isNational) {
                result.national = [...result.national, ...yearlyData];
            } else if (deptCode && result.by_department[deptCode]) {
                result.by_department[deptCode].yearly = [
                    ...result.by_department[deptCode].yearly,
                    ...yearlyData
                ];
            }
        }

    } catch (err) {
        console.error('Error parsing 2019-2024 file:', err);
    }

    // Extract unique years
    result.years = [...new Set(result.national.map(d => d.year))].sort();

    // Sort national data by year
    result.national.sort((a, b) => a.year - b.year);

    // Add key national stats
    result.summary = {
        total_years: result.years.length,
        total_departments: Object.keys(result.by_department).length,
        latest_year: result.years[result.years.length - 1],
        key_findings: {
            "2024": { speed_pct: 29, alcohol_pct: 22, source: "ONISR Bilan 2024" },
            "2023": { deaths_total: 3402, deaths_alcohol: 748, alcohol_pct: 22 }
        }
    };

    // Save result
    await fs.writeFile(outputFile, JSON.stringify(result, null, 2));
    console.log('\nSaved to:', outputFile);
    console.log('Years:', result.years);
    console.log('National data sample:', result.national.slice(0, 3));
}

parseAlcoholStats().catch(console.error);
