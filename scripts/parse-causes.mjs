// Script to parse ONISR alcohol statistics Excel files and output JSON
import * as XLSX from 'xlsx';
import { promises as fs } from 'fs';
import path from 'path';

const causesDir = path.join(process.cwd(), 'data', 'causes');
const outputFile = path.join(causesDir, 'causes_data.json');

async function parseAlcoholStats() {
    const result = {
        alcohol: {
            description: "Accidents routiers avec facteur alcool (source: ONISR)",
            periods: []
        }
    };

    // Parse 2019-2024 file
    try {
        const file2024 = path.join(causesDir, 'alcool_2019-2024.xlsx');
        const workbook = XLSX.readFile(file2024);
        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        console.log('Parsing alcool_2019-2024.xlsx...');
        console.log('Rows found:', data.length);
        console.log('First rows:', data.slice(0, 10));

        // Parse the data (structure depends on the actual file format)
        // Usually row 0-1 are headers, then data starts
        const years = [];

        // Find the header row and data rows
        for (let i = 0; i < data.length; i++) {
            const row = data[i];
            if (!row || row.length === 0) continue;

            // Look for year columns (2019, 2020, etc.)
            if (row[0] && typeof row[0] === 'string' && row[0].includes('accident')) {
                console.log('Found header row at', i, ':', row);
            }

            // Try to find numeric data
            const firstCell = row[0];
            if (typeof firstCell === 'number' && firstCell >= 2019 && firstCell <= 2024) {
                years.push({
                    year: firstCell,
                    rawData: row
                });
            }
        }

        console.log('Years found:', years);

        // If structured differently, try another approach
        if (years.length === 0) {
            // Look for année in first column
            let yearColIndex = -1;
            for (let i = 0; i < data.length; i++) {
                const row = data[i];
                for (let j = 0; j < (row?.length || 0); j++) {
                    const cell = row[j];
                    if (typeof cell === 'string' && cell.toLowerCase().includes('année')) {
                        yearColIndex = j;
                        console.log('Found year column at', j);
                        break;
                    }
                }
            }
        }

    } catch (err) {
        console.error('Error parsing 2019-2024 file:', err);
    }

    // Parse 2006-2017 file  
    try {
        const file2017 = path.join(causesDir, 'alcool_2006-2017.xlsx');
        const workbook = XLSX.readFile(file2017);
        console.log('\nParsing alcool_2006-2017.xlsx...');
        console.log('Sheets:', workbook.SheetNames);

        const sheetName = workbook.SheetNames[0];
        const sheet = workbook.Sheets[sheetName];
        const data = XLSX.utils.sheet_to_json(sheet, { header: 1 });

        console.log('Rows found:', data.length);
        console.log('First rows:', data.slice(0, 10));

    } catch (err) {
        console.error('Error parsing 2006-2017 file:', err);
    }

    // Save result
    await fs.writeFile(outputFile, JSON.stringify(result, null, 2));
    console.log('\nSaved to:', outputFile);
}

parseAlcoholStats().catch(console.error);
