// Script to explore the series_longues_baac.xlsx file
const XLSX = require('xlsx');
const path = require('path');

const causesDir = path.join(process.cwd(), 'data', 'causes');

async function exploreFile() {
    const file = path.join(causesDir, 'series_longues_baac.xlsx');
    const workbook = XLSX.readFile(file);

    console.log('=== Sheets available ===');
    console.log(workbook.SheetNames);

    // Look at each sheet
    for (const sheetName of workbook.SheetNames) {
        console.log(`\n=== Sheet: ${sheetName} ===`);
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1, defval: null });

        // Show first 5 rows
        for (let i = 0; i < Math.min(5, data.length); i++) {
            const row = data[i];
            if (!row) continue;
            const cleanRow = row.filter(cell => cell !== null && cell !== '').slice(0, 10);
            if (cleanRow.length > 0) {
                console.log(`Row ${i}:`, JSON.stringify(cleanRow));
            }
        }
    }
}

exploreFile().catch(console.error);
