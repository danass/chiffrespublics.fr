'use client';

import { Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
    Filler
);

export default function EvolutionChart({ data, loading }) {
    if (loading) {
        return (
            <div className="loading">
                <div className="loading-spinner"></div>
                Chargement des données...
            </div>
        );
    }

    if (!data || data.length === 0) {
        return (
            <div className="loading">
                Aucune donnée disponible
            </div>
        );
    }

    const chartData = {
        labels: data.map(d => d.year),
        datasets: [
            {
                label: 'Accidents corporels',
                data: data.map(d => d.count),
                borderColor: '#00d4aa',
                backgroundColor: 'rgba(0, 212, 170, 0.1)',
                borderWidth: 2,
                pointRadius: 4,
                pointBackgroundColor: '#00d4aa',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                tension: 0.3,
                fill: true,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                display: false,
            },
            tooltip: {
                backgroundColor: '#0a0a0a',
                titleColor: '#fafafa',
                bodyColor: '#fafafa',
                borderColor: '#27272a',
                borderWidth: 1,
                cornerRadius: 8,
                padding: 12,
                displayColors: false,
                callbacks: {
                    label: (context) => {
                        return `${context.parsed.y.toLocaleString('fr-FR')} accidents`;
                    },
                },
            },
        },
        scales: {
            x: {
                grid: {
                    display: false,
                },
                ticks: {
                    color: '#6b7280',
                    font: {
                        size: 12,
                    },
                },
            },
            y: {
                grid: {
                    color: 'rgba(107, 114, 128, 0.1)',
                },
                ticks: {
                    color: '#6b7280',
                    font: {
                        size: 12,
                    },
                    callback: (value) => {
                        return value.toLocaleString('fr-FR');
                    },
                },
            },
        },
        interaction: {
            intersect: false,
            mode: 'index',
        },
    };

    return (
        <div style={{ height: '400px' }}>
            <Line data={chartData} options={options} />
        </div>
    );
}
