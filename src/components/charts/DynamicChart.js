'use client';

import { Bar, Line } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend,
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const GRAVITE_COLORS = {
    'Indemne': '#22c55e',
    'Tué': '#dc2626',
    'Blessé hospitalisé': '#f97316',
    'Blessé léger': '#eab308',
};

export default function DynamicChart({ data, type = 'bar', colorField }) {
    if (!data || !data.labels || !data.values) {
        return null;
    }

    const getColors = () => {
        if (colorField === 'grav') {
            return data.labels.map(label => GRAVITE_COLORS[label] || '#00d4aa');
        }

        // Gradient colors for other fields
        const baseColors = [
            '#00d4aa', '#0ea5e9', '#8b5cf6', '#ec4899', '#f97316',
            '#22c55e', '#06b6d4', '#a855f7', '#f43f5e', '#eab308',
        ];
        return data.labels.map((_, i) => baseColors[i % baseColors.length]);
    };

    const colors = getColors();

    const chartData = {
        labels: data.labels,
        datasets: [
            {
                label: 'Nombre',
                data: data.values,
                backgroundColor: type === 'bar'
                    ? colors.map(c => c + 'cc')
                    : 'rgba(0, 212, 170, 0.1)',
                borderColor: type === 'bar' ? colors : '#00d4aa',
                borderWidth: 2,
                borderRadius: type === 'bar' ? 6 : 0,
                tension: 0.3,
                fill: type === 'line',
                pointRadius: type === 'line' ? 4 : 0,
                pointBackgroundColor: '#00d4aa',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: type === 'bar' && data.labels.length > 6 ? 'y' : 'x',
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
                callbacks: {
                    label: (context) => {
                        const total = data.values.reduce((a, b) => a + b, 0);
                        const percent = ((context.parsed.y || context.parsed.x) / total * 100).toFixed(1);
                        return `${(context.parsed.y || context.parsed.x).toLocaleString('fr-FR')} (${percent}%)`;
                    },
                },
            },
        },
        scales: {
            x: {
                grid: {
                    display: type === 'line',
                    color: 'rgba(107, 114, 128, 0.1)',
                },
                ticks: {
                    color: '#6b7280',
                    font: { size: 11 },
                    maxRotation: 45,
                },
            },
            y: {
                grid: {
                    color: 'rgba(107, 114, 128, 0.1)',
                },
                ticks: {
                    color: '#6b7280',
                    font: { size: 11 },
                    callback: (value) => value.toLocaleString('fr-FR'),
                },
            },
        },
    };

    return (
        <div style={{ height: data.labels.length > 6 && type === 'bar' ? '400px' : '300px' }}>
            {type === 'bar' ? (
                <Bar data={chartData} options={options} />
            ) : (
                <Line data={chartData} options={options} />
            )}
        </div>
    );
}
