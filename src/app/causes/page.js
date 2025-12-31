'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

// Dynamic import for Chart.js
const DynamicChart = dynamic(
    () => import('@/components/charts/DynamicChart'),
    { ssr: false, loading: () => <div className="chart-loading">Chargement...</div> }
);

export default function CausesPage() {
    // State
    const [gravityData, setGravityData] = useState(null);
    const [evolutionData, setEvolutionData] = useState(null);
    const [availableYears, setAvailableYears] = useState([]);
    const [yearFrom, setYearFrom] = useState(null);
    const [yearTo, setYearTo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('gravity');

    // Fetch summary to get available years
    useEffect(() => {
        async function fetchSummary() {
            try {
                const res = await fetch('/api/causes');
                const data = await res.json();
                if (data.alcohol?.years) {
                    setAvailableYears(data.alcohol.years);
                    setYearFrom(data.alcohol.years[0]);
                    setYearTo(data.alcohol.years[data.alcohol.years.length - 1]);
                }
            } catch (err) {
                console.error('Error fetching summary:', err);
            }
        }
        fetchSummary();
    }, []);

    // Fetch gravity data (injuries/deaths)
    useEffect(() => {
        async function fetchGravity() {
            try {
                const res = await fetch('/api/causes?view=gravity');
                const data = await res.json();
                setGravityData(data);
            } catch (err) {
                console.error('Error fetching gravity:', err);
            } finally {
                setLoading(false);
            }
        }
        fetchGravity();
    }, []);

    // Fetch evolution data based on year range
    useEffect(() => {
        if (!yearFrom || !yearTo) return;

        async function fetchEvolution() {
            try {
                const res = await fetch(`/api/causes?view=evolution&year_from=${yearFrom}&year_to=${yearTo}`);
                const data = await res.json();
                setEvolutionData(data);
            } catch (err) {
                console.error('Error fetching evolution:', err);
            }
        }
        fetchEvolution();
    }, [yearFrom, yearTo]);

    // Prepare chart data
    const gravityChartData = gravityData?.data ? {
        labels: gravityData.data.map(d => d.label),
        values: gravityData.data.map(d => d.count)
    } : null;

    const evolutionChartData = evolutionData?.national ? {
        labels: evolutionData.national.map(d => d.year.toString()),
        values: evolutionData.national.map(d => d.fatal_with_alcohol)
    } : null;

    const pctEvolutionData = evolutionData?.national ? {
        labels: evolutionData.national.map(d => d.year.toString()),
        values: evolutionData.national.map(d => parseFloat(d.pct_fatal_alcohol))
    } : null;

    return (
        <div className="causes-page">
            {/* Header */}
            <header className="header">
                <div className="header-content container">
                    <Link href="/" className="logo">
                        <span className="logo-icon">📊</span>
                        <span className="logo-text">Chiffres Publics</span>
                    </Link>
                    <nav className="nav">
                        <Link href="/" className="nav-link">Dashboard</Link>
                        <Link href="/explorer" className="nav-link">Explorer</Link>
                        <Link href="/causes" className="nav-link active">Causes</Link>
                    </nav>
                </div>
            </header>

            <main className="main-content">
                <div className="container">
                    {/* Page Title */}
                    <div className="page-header">
                        <h1>Analyse des accidents routiers</h1>
                        <p className="subtitle">
                            Gravité des blessures, facteur alcool, et évolution temporelle
                        </p>
                    </div>

                    {/* Year Range Selector */}
                    <div className="year-range-selector">
                        <div className="range-controls">
                            <div className="range-field">
                                <label>De :</label>
                                <select
                                    value={yearFrom || ''}
                                    onChange={(e) => setYearFrom(parseInt(e.target.value))}
                                >
                                    {availableYears.map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="range-field">
                                <label>À :</label>
                                <select
                                    value={yearTo || ''}
                                    onChange={(e) => setYearTo(parseInt(e.target.value))}
                                >
                                    {availableYears.map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            </div>
                            <div className="range-presets">
                                <button onClick={() => { setYearFrom(availableYears[0]); setYearTo(availableYears[availableYears.length - 1]); }}>
                                    Toutes
                                </button>
                                <button onClick={() => { setYearFrom(2015); setYearTo(2017); }}>
                                    2015-2017
                                </button>
                                <button onClick={() => { setYearFrom(2010); setYearTo(2015); }}>
                                    2010-2015
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Summary Stats - Gravity */}
                    {gravityData && (
                        <div className="gravity-summary">
                            <h3>📊 Bilan victimes 2024</h3>
                            <div className="stats-grid four-cols">
                                {gravityData.data.map(item => (
                                    <div key={item.code} className={`stat-card gravity-${item.code}`}>
                                        <div className="stat-value">{item.count.toLocaleString()}</div>
                                        <div className="stat-pct">{item.percentage}%</div>
                                        <div className="stat-label">{item.label}</div>
                                    </div>
                                ))}
                            </div>
                            <p className="total-line">
                                Total : <strong>{gravityData.total.toLocaleString()}</strong> personnes impliquées
                            </p>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="tabs-nav">
                        <button
                            className={`tab-btn ${activeTab === 'gravity' ? 'active' : ''}`}
                            onClick={() => setActiveTab('gravity')}
                        >
                            🏥 Gravité des blessures
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'alcohol' ? 'active' : ''}`}
                            onClick={() => setActiveTab('alcohol')}
                        >
                            🍺 Facteur alcool
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'data' ? 'active' : ''}`}
                            onClick={() => setActiveTab('data')}
                        >
                            📋 Données brutes
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="tab-content">
                        {activeTab === 'gravity' && (
                            <div className="gravity-section">
                                <div className="section-header">
                                    <h2>Répartition par gravité des blessures (2024)</h2>
                                    <p>Toutes les personnes impliquées dans un accident corporel</p>
                                </div>

                                {loading ? (
                                    <div className="loading-state">Chargement...</div>
                                ) : gravityChartData ? (
                                    <div className="chart-container large">
                                        <DynamicChart
                                            data={gravityChartData}
                                            type="bar"
                                            colorField="grav"
                                        />
                                    </div>
                                ) : (
                                    <div className="empty-state">Pas de données</div>
                                )}

                                {/* Key insights */}
                                <div className="insights-grid">
                                    <div className="insight-card danger">
                                        <div className="insight-icon">💀</div>
                                        <div className="insight-content">
                                            <div className="insight-value">{gravityData?.data?.find(d => d.code === 2)?.count?.toLocaleString() || '-'}</div>
                                            <div className="insight-label">Décès en 2024</div>
                                            <div className="insight-pct">{gravityData?.data?.find(d => d.code === 2)?.percentage}% des impliqués</div>
                                        </div>
                                    </div>
                                    <div className="insight-card warning">
                                        <div className="insight-icon">🏥</div>
                                        <div className="insight-content">
                                            <div className="insight-value">{gravityData?.data?.find(d => d.code === 3)?.count?.toLocaleString() || '-'}</div>
                                            <div className="insight-label">Hospitalisés</div>
                                            <div className="insight-pct">{gravityData?.data?.find(d => d.code === 3)?.percentage}% des impliqués</div>
                                        </div>
                                    </div>
                                    <div className="insight-card info">
                                        <div className="insight-icon">🩹</div>
                                        <div className="insight-content">
                                            <div className="insight-value">{gravityData?.data?.find(d => d.code === 4)?.count?.toLocaleString() || '-'}</div>
                                            <div className="insight-label">Blessés légers</div>
                                            <div className="insight-pct">{gravityData?.data?.find(d => d.code === 4)?.percentage}% des impliqués</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'alcohol' && (
                            <div className="alcohol-section">
                                <div className="section-header">
                                    <h2>Évolution du facteur alcool ({yearFrom}-{yearTo})</h2>
                                    <p>Accidents mortels impliquant au moins un conducteur positif à l'alcool</p>
                                </div>

                                {/* Key alcohol stats */}
                                <div className="alcohol-key-stats">
                                    <div className="key-stat">
                                        <span className="key-value warning">29%</span>
                                        <span className="key-label">Vitesse (2024)</span>
                                    </div>
                                    <div className="key-stat">
                                        <span className="key-value danger">22%</span>
                                        <span className="key-label">Alcool (2024)</span>
                                    </div>
                                    <div className="key-stat">
                                        <span className="key-value">~30%</span>
                                        <span className="key-label">Moyenne historique alcool/mortels</span>
                                    </div>
                                </div>

                                {pctEvolutionData && (
                                    <>
                                        <h3 style={{ marginTop: '2rem' }}>% accidents mortels avec alcool</h3>
                                        <div className="chart-container large">
                                            <DynamicChart
                                                data={pctEvolutionData}
                                                type="line"
                                                colorField="pct"
                                            />
                                        </div>
                                    </>
                                )}

                                {evolutionChartData && (
                                    <>
                                        <h3 style={{ marginTop: '2rem' }}>Nombre de décès (accidents avec alcool)</h3>
                                        <div className="chart-container large">
                                            <DynamicChart
                                                data={evolutionChartData}
                                                type="bar"
                                                colorField="fatal"
                                            />
                                        </div>
                                    </>
                                )}
                            </div>
                        )}

                        {activeTab === 'data' && (
                            <div className="data-section">
                                <div className="section-header">
                                    <h2>Données brutes ({yearFrom}-{yearTo})</h2>
                                </div>

                                {evolutionData?.national && (
                                    <div className="data-table-container">
                                        <table className="data-table">
                                            <thead>
                                                <tr>
                                                    <th>Année</th>
                                                    <th>Accidents avec alcool</th>
                                                    <th>Mortels avec alcool</th>
                                                    <th>Total accidents</th>
                                                    <th>Total mortels</th>
                                                    <th>% Accidents</th>
                                                    <th>% Mortels</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {evolutionData.national.map(row => (
                                                    <tr key={row.year}>
                                                        <td><strong>{row.year}</strong></td>
                                                        <td>{row.accidents_with_alcohol?.toLocaleString()}</td>
                                                        <td className="highlight-cell">{row.fatal_with_alcohol?.toLocaleString()}</td>
                                                        <td>{row.total_accidents?.toLocaleString()}</td>
                                                        <td>{row.total_fatal?.toLocaleString()}</td>
                                                        <td>{row.pct_accidents_alcohol}%</td>
                                                        <td className={parseFloat(row.pct_fatal_alcohol) > 30 ? 'danger-cell' : ''}>
                                                            {row.pct_fatal_alcohol}%
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Source */}
                    <div className="source-info">
                        <p><strong>Sources :</strong></p>
                        <ul>
                            <li>Gravité des blessures : BAAC - Fichier Usagers 2024</li>
                            <li>Facteur alcool : ONISR - Séries statistiques 2006-2017</li>
                            <li>Statistiques clés 2024 : ONISR Bilan annuel</li>
                        </ul>
                        <p><strong>Note :</strong> Les données sur les causes multiples (alcool + vitesse combinés) ne sont pas disponibles dans les données ouvertes.</p>
                    </div>
                </div>
            </main>
        </div>
    );
}
