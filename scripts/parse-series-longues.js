// Script to parse series_longues_baac.xlsx into structured JSON
const XLSX = require('xlsx');
const path = require('path');
const fs = require('fs');

const causesDir = path.join(process.cwd(), 'data', 'causes');
const seriesDir = path.join(process.cwd(), 'data', 'series');

// Create output directory
if (!fs.existsSync(seriesDir)) {
    fs.mkdirSync(seriesDir, { recursive: true });
}

async function parseSeriesLongues() {
    const file = path.join(causesDir, 'series_longues_baac.xlsx');
    const workbook = XLSX.readFile(file);

    const result = {
        meta: {
            source: 'ONISR - Observatoire National Interministériel de la Sécurité Routière',
            file: 'series_longues_baac.xlsx',
            parsed_at: new Date().toISOString(),
            description: 'Séries longues des accidents corporels de la circulation en France métropolitaine'
        },
        accidents_annuels: [],
        tues_annuels: [],
        blesses_annuels: [],
        tues_par_categorie: []
    };

    // Helper to parse a monthly sheet (data starts at column B = index 1)
    function parseMonthlySheet(sheetName) {
        const sheet = workbook.Sheets[sheetName];
        if (!sheet) return [];

        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });
        const results = [];

        // Find header row (contains "Année" at index 1)
        let headerIdx = -1;
        for (let i = 0; i < data.length; i++) {
            if (data[i] && data[i][1] === 'Année') {
                headerIdx = i;
                break;
            }
        }

        if (headerIdx < 0) {
            console.log(`No header found in sheet: ${sheetName}`);
            return results;
        }

        // Data starts at headerIdx + 1, column indices:
        // 1=Année, 2=Jan, 3=Feb, 4=Mar, 5=Apr, 6=May, 7=Jun, 8=Jul, 9=Aug, 10=Sep, 11=Oct, 12=Nov, 13=Dec, 14=Total
        for (let i = headerIdx + 1; i < data.length; i++) {
            const row = data[i];
            if (!row || row[1] === null || row[1] === undefined) continue;

            const year = parseInt(row[1]);
            if (isNaN(year) || year < 1900 || year > 2100) continue;

            const total = parseInt(row[14]);
            if (isNaN(total)) continue;

            results.push({
                year,
                total,
                monthly: {
                    jan: row[2] || null,
                    feb: row[3] || null,
                    mar: row[4] || null,
                    apr: row[5] || null,
                    may: row[6] || null,
                    jun: row[7] || null,
                    jul: row[8] || null,
                    aug: row[9] || null,
                    sep: row[10] || null,
                    oct: row[11] || null,
                    nov: row[12] || null,
                    dec: row[13] || null
                }
            });
        }

        return results;
    }

    // Parse main sheets
    result.accidents_annuels = parseMonthlySheet('Accidents corporels');
    console.log(`Parsed ${result.accidents_annuels.length} years of accidents data`);

    result.tues_annuels = parseMonthlySheet('Tués mois');
    console.log(`Parsed ${result.tues_annuels.length} years of fatalities data`);

    result.blesses_annuels = parseMonthlySheet('Total blessés mois');
    console.log(`Parsed ${result.blesses_annuels.length} years of injuries data`);

    // Parse "Tués cat-usagers métro" sheet (different structure)
    const catSheet = workbook.Sheets['Tués cat-usagers métro'];
    if (catSheet) {
        const catData = XLSX.utils.sheet_to_json(catSheet, { header: 1, defval: null });

        // Find header row
        let headerIdx = -1;
        for (let i = 0; i < catData.length; i++) {
            if (catData[i] && catData[i][1] === 'Année') {
                headerIdx = i;
                break;
            }
        }

        if (headerIdx >= 0) {
            // Headers at index: 1=Année, 2=Piéton, 3=Vélo, 4=EDPm, 5=Cyclo, 6=Moto, 7=VT, 8=VU, 9=PL, 10=TC, 11=Autres, 12=Total
            for (let i = headerIdx + 1; i < catData.length; i++) {
                const row = catData[i];
                if (!row || row[1] === null) continue;

                const year = parseInt(row[1]);
                if (isNaN(year) || year < 1900) continue;

                result.tues_par_categorie.push({
                    year,
                    pieton: parseInt(row[2]) || 0,
                    velo: parseInt(row[3]) || 0,
                    edpm: parseInt(row[4]) || 0,
                    cyclo: parseInt(row[5]) || 0,
                    moto: parseInt(row[6]) || 0,
                    voiture: parseInt(row[7]) || 0,
                    utilitaire: parseInt(row[8]) || 0,
                    poids_lourd: parseInt(row[9]) || 0,
                    transport_commun: parseInt(row[10]) || 0,
                    autres: parseInt(row[11]) || 0,
                    total: parseInt(row[12]) || 0
                });
            }
        }
    }
    console.log(`Parsed ${result.tues_par_categorie.length} years of fatalities by category`);

    // Save results
    const outputFile = path.join(seriesDir, 'evolution.json');
    fs.writeFileSync(outputFile, JSON.stringify(result, null, 2));
    console.log(`\nSaved to ${outputFile}`);

    // Print summary
    console.log('\n=== Summary ===');
    if (result.accidents_annuels.length > 0) {
        console.log(`Accidents: ${result.accidents_annuels[0].year} - ${result.accidents_annuels.at(-1).year} (${result.accidents_annuels.length} years)`);
    }
    if (result.tues_annuels.length > 0) {
        console.log(`Tués: ${result.tues_annuels[0].year} - ${result.tues_annuels.at(-1).year} (${result.tues_annuels.length} years)`);
    }
    if (result.blesses_annuels.length > 0) {
        console.log(`Blessés: ${result.blesses_annuels[0].year} - ${result.blesses_annuels.at(-1).year} (${result.blesses_annuels.length} years)`);
    }
    if (result.tues_par_categorie.length > 0) {
        console.log(`Catégories: ${result.tues_par_categorie[0].year} - ${result.tues_par_categorie.at(-1).year} (${result.tues_par_categorie.length} years)`);
    }

    // Show key stats
    if (result.tues_annuels.length > 0) {
        const peak = result.tues_annuels.reduce((max, y) => y.total > max.total ? y : max);
        const latest = result.tues_annuels.at(-1);
        console.log(`\n🔺 Pic de mortalité: ${peak.year} avec ${peak.total.toLocaleString()} tués`);
        console.log(`📉 ${latest.year}: ${latest.total.toLocaleString()} tués`);
        console.log(`✅ Baisse: ${Math.round((1 - latest.total / peak.total) * 100)}% depuis le pic`);
    }
}

parseSeriesLongues().catch(console.error);
