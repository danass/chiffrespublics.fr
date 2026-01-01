'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';

const DynamicChart = dynamic(
    () => import('@/components/charts/DynamicChart'),
    { ssr: false, loading: () => <div className="chart-loading">Chargement...</div> }
);

export default function CausesPage() {
    const [gravityData, setGravityData] = useState(null);
    const [categoriesData, setCategoriesData] = useState(null);
    const [summary, setSummary] = useState(null);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState('gravity');

    // Fetch all data on mount
    useEffect(() => {
        async function fetchData() {
            try {
                // Fetch gravity stats (2024 usagers data)
                const gravityRes = await fetch('/api/causes?view=gravity');
                const gravityJson = await gravityRes.json();
                setGravityData(gravityJson);

                // Fetch series summary
                const summaryRes = await fetch('/api/series?view=summary');
                const summaryJson = await summaryRes.json();
                setSummary(summaryJson);

                // Fetch categories evolution (fatalities by transport type)
                const catRes = await fetch('/api/series?view=categories&start_year=2000');
                const catJson = await catRes.json();
                setCategoriesData(catJson);
            } catch (err) {
                console.error('Error fetching data:', err);
            } finally {
                setLoading(false);
            }
        }
        fetchData();
    }, []);

    // Prepare gravity chart data
    const gravityChartData = gravityData?.data ? {
        labels: gravityData.data.map(d => d.label),
        values: gravityData.data.map(d => d.count)
    } : null;

    // Prepare evolution by category chart (last 5 years comparison)
    const categoryCompareData = categoriesData?.data?.slice(-5) ? {
        labels: categoriesData.data.slice(-5).map(d => d.year.toString()),
        values: categoriesData.data.slice(-5).map(d => d.total)
    } : null;

    // Get latest category breakdown
    const latestCategories = categoriesData?.data?.at(-1);

    return (
        <div className="causes-page">
            {/* Header */}
            <header className="header">
                <div className="header-content container">
                    <Link href="/" className="logo">
                        <span>Chiffres Publics</span>
                        <div className="logo-accent"></div>
                    </Link>
                    <nav className="nav-links">
                        <Link href="/" className="nav-link">Dashboard</Link>
                        <Link href="/explorer" className="nav-link">Explorer</Link>
                        <Link href="/causes" className="nav-link" style={{ color: 'var(--accent)' }}>Causes</Link>
                    </nav>
                </div>
            </header>

            <main className="dashboard">
                <div className="container">
                    {/* Page Title */}
                    <div className="section-title">
                        <span className="section-title-accent"></span>
                        Analyse des causes et victimes
                    </div>

                    {/* Key Stats Summary */}
                    {summary && (
                        <div className="stats-grid">
                            <div className="stat-card stat-card-highlight">
                                <div className="stat-value">{summary.latest?.tues?.toLocaleString('fr-FR')}</div>
                                <div className="stat-label">Personnes tuées ({summary.latest?.year})</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value">{summary.peak?.tues?.toLocaleString('fr-FR')}</div>
                                <div className="stat-label">Pic historique ({summary.peak?.year})</div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-value">-{summary.reduction_from_peak}%</div>
                                <div className="stat-label">Réduction depuis le pic</div>
                            </div>
                        </div>
                    )}

                    {/* Tabs */}
                    <div className="tabs-nav" style={{ marginTop: '32px' }}>
                        <button
                            className={`tab-btn ${activeTab === 'gravity' ? 'active' : ''}`}
                            onClick={() => setActiveTab('gravity')}
                        >
                            🏥 Gravité des blessures
                        </button>
                        <button
                            className={`tab-btn ${activeTab === 'categories' ? 'active' : ''}`}
                            onClick={() => setActiveTab('categories')}
                        >
                            🚗 Par catégorie d'usager
                        </button>
                    </div>

                    {/* Tab Content */}
                    <div className="tab-content">
                        {activeTab === 'gravity' && (
                            <div className="gravity-section">
                                <h2 style={{ marginBottom: '16px' }}>Répartition par gravité (2024)</h2>

                                {/* Gravity Stats Grid */}
                                {gravityData && (
                                    <div className="stats-grid four-cols">
                                        {gravityData.data.map(item => (
                                            <div key={item.code} className={`stat-card gravity-${item.code}`}>
                                                <div className="stat-value">{item.count.toLocaleString()}</div>
                                                <div className="stat-pct">{item.percentage}%</div>
                                                <div className="stat-label">{item.label}</div>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                {/* Chart */}
                                {gravityChartData && (
                                    <div className="chart-container" style={{ marginTop: '24px' }}>
                                        <div className="chart-header">
                                            <div className="chart-title">Distribution des victimes par gravité</div>
                                            <div className="chart-subtitle">
                                                Total : {gravityData?.total?.toLocaleString()} personnes impliquées
                                            </div>
                                        </div>
                                        <DynamicChart data={gravityChartData} type="bar" colorField="grav" />
                                    </div>
                                )}

                                {/* Insights */}
                                <div className="insights-grid" style={{ marginTop: '24px' }}>
                                    <div className="insight-card danger">
                                        <div className="insight-icon">💀</div>
                                        <div className="insight-content">
                                            <div className="insight-value">{gravityData?.data?.find(d => d.code === 2)?.count?.toLocaleString() || '-'}</div>
                                            <div className="insight-label">Décès en 2024</div>
                                        </div>
                                    </div>
                                    <div className="insight-card warning">
                                        <div className="insight-icon">🏥</div>
                                        <div className="insight-content">
                                            <div className="insight-value">{gravityData?.data?.find(d => d.code === 3)?.count?.toLocaleString() || '-'}</div>
                                            <div className="insight-label">Hospitalisés</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {activeTab === 'categories' && (
                            <div className="categories-section">
                                <h2 style={{ marginBottom: '16px' }}>Décès par catégorie d'usager ({latestCategories?.year || 2024})</h2>

                                {/* Category breakdown for latest year */}
                                {latestCategories && (
                                    <div className="stats-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))' }}>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.voiture?.toLocaleString()}</div>
                                            <div className="stat-label">🚗 Voiture</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.moto?.toLocaleString()}</div>
                                            <div className="stat-label">🏍️ Moto</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.pieton?.toLocaleString()}</div>
                                            <div className="stat-label">🚶 Piéton</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.velo?.toLocaleString()}</div>
                                            <div className="stat-label">🚴 Vélo</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.cyclo?.toLocaleString()}</div>
                                            <div className="stat-label">🛵 Cyclo</div>
                                        </div>
                                        <div className="stat-card">
                                            <div className="stat-value">{latestCategories.edpm?.toLocaleString()}</div>
                                            <div className="stat-label">🛴 Trottinette</div>
                                        </div>
                                    </div>
                                )}

                                {/* Evolution chart */}
                                {categoryCompareData && (
                                    <div className="chart-container" style={{ marginTop: '24px' }}>
                                        <div className="chart-header">
                                            <div className="chart-title">Évolution du nombre de décès (2020-2024)</div>
                                        </div>
                                        <DynamicChart data={categoryCompareData} type="bar" />
                                    </div>
                                )}

                                {/* Historical data table */}
                                {categoriesData?.data && (
                                    <div className="data-table-container" style={{ marginTop: '24px' }}>
                                        <h3>Données historiques (depuis 2000)</h3>
                                        <table className="data-table">
                                            <thead>
                                                <tr>
                                                    <th>Année</th>
                                                    <th>Total</th>
                                                    <th>Voiture</th>
                                                    <th>Moto</th>
                                                    <th>Piéton</th>
                                                    <th>Vélo</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {categoriesData.data.slice(-10).reverse().map(row => (
                                                    <tr key={row.year}>
                                                        <td><strong>{row.year}</strong></td>
                                                        <td>{row.total?.toLocaleString()}</td>
                                                        <td>{row.voiture?.toLocaleString()}</td>
                                                        <td>{row.moto?.toLocaleString()}</td>
                                                        <td>{row.pieton?.toLocaleString()}</td>
                                                        <td>{row.velo?.toLocaleString()}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Source Info */}
                    <div className="source-info" style={{ marginTop: '32px', padding: '16px', background: 'rgba(0,0,0,0.03)', borderRadius: '8px' }}>
                        <p><strong>Sources :</strong></p>
                        <ul style={{ marginLeft: '20px', marginTop: '8px' }}>
                            <li>Gravité : BAAC - Fichier Usagers 2024</li>
                            <li>Catégories : ONISR - Séries longues 1954-2024</li>
                        </ul>
                    </div>
                </div>
            </main>
        </div>
    );
}
