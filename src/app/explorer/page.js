'use client';

import { useState, useEffect, useCallback } from 'react';
import { CARACT_RESOURCES, USAGERS_RESOURCES, DATA_SOURCE } from '@/lib/api';
import SourceInfo from '@/components/SourceInfo';
import dynamic from 'next/dynamic';

// Dynamic import for Chart.js to avoid SSR issues
const DynamicChart = dynamic(() => import('@/components/charts/DynamicChart'), {
    ssr: false,
    loading: () => <div className="loading"><div className="loading-spinner"></div>Chargement du graphique...</div>
});

const API_BASE = 'https://tabular-api.data.gouv.fr/api/resources';

// Mapping codes to labels
const GRAVITE_LABELS = {
    1: 'Indemne',
    2: 'Tué',
    3: 'Blessé hospitalisé',
    4: 'Blessé léger',
};

const GRAVITE_COLORS = {
    1: '#22c55e', // green
    2: '#dc2626', // red
    3: '#f97316', // orange
    4: '#eab308', // yellow
};

const LUMINOSITE_LABELS = {
    1: 'Plein jour',
    2: 'Crépuscule/aube',
    3: 'Nuit sans éclairage',
    4: 'Nuit éclairage éteint',
    5: 'Nuit éclairage allumé',
};

const ATMOSPHERE_LABELS = {
    1: 'Normale',
    2: 'Pluie légère',
    3: 'Pluie forte',
    4: 'Neige/grêle',
    5: 'Brouillard',
    6: 'Vent fort',
    7: 'Éblouissant',
    8: 'Temps couvert',
    9: 'Autre',
};

const CATEGORIE_USAGER = {
    1: 'Conducteur',
    2: 'Passager',
    3: 'Piéton',
};

const SEXE_LABELS = {
    1: 'Homme',
    2: 'Femme',
};

const COLLISION_LABELS = {
    1: '2 véhicules frontale',
    2: '2 véhicules par l\'arrière',
    3: '2 véhicules par le côté',
    4: '3+ véhicules en chaîne',
    5: '3+ véhicules multiples',
    6: 'Autre collision',
    7: 'Sans collision',
};

const TOP_DEPARTEMENTS = [
    { code: '75', name: 'Paris' },
    { code: '13', name: 'Bouches-du-Rhône' },
    { code: '69', name: 'Rhône' },
    { code: '33', name: 'Gironde' },
    { code: '59', name: 'Nord' },
    { code: '31', name: 'Haute-Garonne' },
    { code: '44', name: 'Loire-Atlantique' },
    { code: '06', name: 'Alpes-Maritimes' },
    { code: '34', name: 'Hérault' },
    { code: '92', name: 'Hauts-de-Seine' },
    { code: '93', name: 'Seine-Saint-Denis' },
    { code: '94', name: 'Val-de-Marne' },
    { code: '91', name: 'Essonne' },
    { code: '77', name: 'Seine-et-Marne' },
    { code: '78', name: 'Yvelines' },
    { code: '95', name: 'Val-d\'Oise' },
    { code: '67', name: 'Bas-Rhin' },
    { code: '38', name: 'Isère' },
    { code: '76', name: 'Seine-Maritime' },
    { code: '83', name: 'Var' },
];

export default function ExplorerPage() {
    const [data, setData] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [totalCount, setTotalCount] = useState(0);

    // Filters
    const [year, setYear] = useState('2024');
    const [dataType, setDataType] = useState('caracteristiques');
    const [department, setDepartment] = useState('');
    const [luminosite, setLuminosite] = useState('');
    const [atmosphere, setAtmosphere] = useState('');
    const [page, setPage] = useState(1);
    const [pageSize] = useState(100);

    // Group by
    const [groupBy, setGroupBy] = useState('');
    const [groupedData, setGroupedData] = useState(null);

    // Full dataset for charts (fetch more data)
    const [chartData, setChartData] = useState(null);
    const [loadingChart, setLoadingChart] = useState(false);

    const fetchData = useCallback(async () => {
        setLoading(true);
        setError(null);

        try {
            // Use local API
            const params = new URLSearchParams({
                table: dataType === 'usagers' ? 'usagers' : 'caracteristiques',
                year: year,
                page_size: pageSize.toString(),
                page: page.toString(),
            });

            // Add filters
            if (department) params.append('dep', department);
            if (luminosite) params.append('lum', luminosite);
            if (atmosphere) params.append('atm', atmosphere);

            const response = await fetch(`/api/data?${params}`);

            if (!response.ok) throw new Error(`Erreur API: ${response.status}`);

            const result = await response.json();
            setData(result.data || []);
            setTotalCount(result.meta?.total || 0);

        } catch (err) {
            setError(err.message);
            setData([]);
        } finally {
            setLoading(false);
        }
    }, [year, dataType, department, luminosite, atmosphere, page, pageSize]);

    // Fetch data for charts using local API with grouping
    const fetchChartData = useCallback(async () => {
        if (!groupBy) {
            setChartData(null);
            setGroupedData(null);
            return;
        }

        setLoadingChart(true);

        try {
            const params = new URLSearchParams({
                table: dataType === 'usagers' ? 'usagers' : 'caracteristiques',
                year: year,
                group_by: groupBy,
            });

            // Add filters
            if (department) params.append('dep', department);
            if (luminosite) params.append('lum', luminosite);
            if (atmosphere) params.append('atm', atmosphere);

            console.log('Fetching grouped data:', `/api/data?${params}`);

            const response = await fetch(`/api/data?${params}`);
            if (!response.ok) throw new Error(`API error: ${response.status}`);

            const result = await response.json();
            console.log('Grouped result:', result);

            if (!result.grouped || result.grouped.length === 0) {
                setChartData({ labels: [], values: [], field: groupBy, sampleSize: 0 });
                setGroupedData([]);
                return;
            }

            setGroupedData(result.grouped);
            setChartData({
                labels: result.grouped.slice(0, 10).map(d => getLabel(groupBy, d.value)),
                values: result.grouped.slice(0, 10).map(d => d.count),
                field: groupBy,
                sampleSize: result.sampleSize || result.total,
            });

        } catch (err) {
            console.error('Error fetching chart data:', err);
            setChartData({ labels: [], values: [], field: groupBy, sampleSize: 0 });
            setGroupedData([]);
        } finally {
            setLoadingChart(false);
        }
    }, [year, dataType, department, luminosite, atmosphere, groupBy]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    useEffect(() => {
        fetchChartData();
    }, [fetchChartData]);

    const getLabel = (field, value) => {
        if (field === 'grav') return GRAVITE_LABELS[value] || value;
        if (field === 'lum') return LUMINOSITE_LABELS[value] || value;
        if (field === 'atm') return ATMOSPHERE_LABELS[value] || value;
        if (field === 'catu') return CATEGORIE_USAGER[value] || value;
        if (field === 'sexe') return SEXE_LABELS[value] || value;
        if (field === 'col') return COLLISION_LABELS[value] || value;
        if (field === 'dep') {
            const dept = TOP_DEPARTEMENTS.find(d => d.code === value);
            return dept ? `${value} - ${dept.name}` : value;
        }
        if (field === 'mois') {
            const months = ['', 'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
                'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
            return months[parseInt(value)] || value;
        }
        return value;
    };

    const getColor = (field, value) => {
        if (field === 'grav') return GRAVITE_COLORS[value] || '#00d4aa';
        return null;
    };

    // Available years for BAAC data (we have local CSVs for these)
    const availableYears = ['2024', '2023', '2022', '2021', '2020', '2019'];
    const totalPages = Math.ceil(totalCount / pageSize);

    const handleExport = () => {
        if (!data.length) return;

        const headers = Object.keys(data[0]).join(',');
        const rows = data.map(row => Object.values(row).join(',')).join('\n');
        const csv = headers + '\n' + rows;

        const blob = new Blob([csv], { type: 'text/csv' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `accidents_${year}_${dataType}_page${page}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <>
            <header className="header">
                <div className="container header-content">
                    <div className="logo">
                        <a href="/">Chiffres Publics</a>
                        <div className="logo-accent"></div>
                    </div>
                    <nav className="nav-links">
                        <a href="/" className="nav-link">Dashboard</a>
                        <a href="/explorer" className="nav-link" style={{ color: 'var(--accent)' }}>Explorer</a>
                    </nav>
                </div>
            </header>

            <main className="dashboard">
                <div className="container">
                    <h1 style={{ marginBottom: '8px' }}>Explorer les données</h1>
                    <p style={{ color: 'var(--muted)', marginBottom: '32px' }}>
                        Filtrez, groupez et analysez les données d&apos;accidents en temps réel
                    </p>

                    {/* Filters Section */}
                    <div className="explorer-section">
                        <div className="section-title">
                            <span className="section-title-accent"></span>
                            Filtres
                        </div>

                        <div className="filters-grid">
                            <div className="filter-group">
                                <label className="filter-label">Année</label>
                                <select
                                    className="filter-select"
                                    value={year}
                                    onChange={(e) => { setYear(e.target.value); setPage(1); }}
                                >
                                    {availableYears.map(y => (
                                        <option key={y} value={y}>{y}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="filter-group">
                                <label className="filter-label">Table</label>
                                <select
                                    className="filter-select"
                                    value={dataType}
                                    onChange={(e) => {
                                        setDataType(e.target.value);
                                        setPage(1);
                                        setGroupBy('');
                                        setDepartment('');
                                        setLuminosite('');
                                        setAtmosphere('');
                                    }}
                                >
                                    <option value="caracteristiques">Caractéristiques (accidents)</option>
                                    <option value="usagers">Usagers (victimes)</option>
                                </select>
                            </div>

                            {dataType === 'caracteristiques' && (
                                <>
                                    <div className="filter-group">
                                        <label className="filter-label">Département</label>
                                        <select
                                            className="filter-select"
                                            value={department}
                                            onChange={(e) => { setDepartment(e.target.value); setPage(1); }}
                                        >
                                            <option value="">Tous</option>
                                            {TOP_DEPARTEMENTS.map(d => (
                                                <option key={d.code} value={d.code}>{d.code} - {d.name}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="filter-group">
                                        <label className="filter-label">Luminosité</label>
                                        <select
                                            className="filter-select"
                                            value={luminosite}
                                            onChange={(e) => { setLuminosite(e.target.value); setPage(1); }}
                                        >
                                            <option value="">Toutes</option>
                                            {Object.entries(LUMINOSITE_LABELS).map(([k, v]) => (
                                                <option key={k} value={k}>{v}</option>
                                            ))}
                                        </select>
                                    </div>

                                    <div className="filter-group">
                                        <label className="filter-label">Météo</label>
                                        <select
                                            className="filter-select"
                                            value={atmosphere}
                                            onChange={(e) => { setAtmosphere(e.target.value); setPage(1); }}
                                        >
                                            <option value="">Toutes</option>
                                            {Object.entries(ATMOSPHERE_LABELS).map(([k, v]) => (
                                                <option key={k} value={k}>{v}</option>
                                            ))}
                                        </select>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="stats-grid" style={{ marginTop: '24px' }}>
                        <div className="stat-card">
                            <div className="stat-value">
                                {loading ? '...' : totalCount.toLocaleString('fr-FR')}
                            </div>
                            <div className="stat-label">
                                {dataType === 'usagers' ? 'Usagers impliqués' : 'Accidents corporels'}
                            </div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-value">{year}</div>
                            <div className="stat-label">Année sélectionnée</div>
                        </div>

                        <div className="stat-card">
                            <div className="stat-value">
                                {[department, luminosite, atmosphere].filter(Boolean).length || 0}
                            </div>
                            <div className="stat-label">Filtres actifs</div>
                        </div>
                    </div>

                    {/* Grouping & Chart Section */}
                    <div className="explorer-section" style={{ marginTop: '32px' }}>
                        <div className="section-title">
                            <span className="section-title-accent"></span>
                            Analyse par dimension
                        </div>

                        <div className="filter-group" style={{ maxWidth: '300px', marginBottom: '24px' }}>
                            <label className="filter-label">Grouper par</label>
                            <select
                                className="filter-select"
                                value={groupBy}
                                onChange={(e) => setGroupBy(e.target.value)}
                            >
                                <option value="">Sélectionner une dimension...</option>
                                {dataType === 'caracteristiques' ? (
                                    <>
                                        <option value="dep">Département</option>
                                        <option value="lum">Luminosité</option>
                                        <option value="atm">Conditions météo</option>
                                        <option value="col">Type de collision</option>
                                        <option value="mois">Mois</option>
                                        <option value="agg">Zone (agglo/hors agglo)</option>
                                    </>
                                ) : (
                                    <>
                                        <option value="grav">Gravité des blessures</option>
                                        <option value="sexe">Sexe</option>
                                        <option value="catu">Type d&apos;usager</option>
                                        <option value="trajet">Motif du trajet</option>
                                    </>
                                )}
                            </select>
                        </div>

                        {loadingChart ? (
                            <div className="loading">
                                <div className="loading-spinner"></div>
                                Analyse en cours... (chargement de {'>'}10 000 enregistrements)
                            </div>
                        ) : chartData && (
                            <div className="chart-analysis">
                                <div className="chart-container" style={{ marginBottom: '24px' }}>
                                    <div className="chart-header">
                                        <div>
                                            <div className="chart-title">
                                                Répartition par {getLabel(groupBy, groupBy).toLowerCase()}
                                            </div>
                                            <div className="chart-subtitle">
                                                Basé sur {chartData.sampleSize.toLocaleString('fr-FR')} enregistrements
                                            </div>
                                        </div>
                                    </div>
                                    <DynamicChart
                                        data={chartData}
                                        type={groupBy === 'mois' ? 'line' : 'bar'}
                                        colorField={groupBy}
                                    />
                                </div>

                                {/* Grouped Data Table */}
                                {groupedData && (
                                    <div className="grouped-results">
                                        {groupedData.slice(0, 15).map((item, idx) => (
                                            <div key={idx} className="grouped-item">
                                                <div className="grouped-rank">#{idx + 1}</div>
                                                <div className="grouped-label">{getLabel(groupBy, item.value)}</div>
                                                <div className="grouped-bar-container">
                                                    <div
                                                        className="grouped-bar"
                                                        style={{
                                                            width: `${(item.count / groupedData[0].count) * 100}%`,
                                                            background: getColor(groupBy, item.value) || 'linear-gradient(90deg, var(--accent), var(--accent-secondary))'
                                                        }}
                                                    />
                                                </div>
                                                <div className="grouped-count">{item.count.toLocaleString('fr-FR')}</div>
                                                <div className="grouped-percent">
                                                    {((item.count / chartData.sampleSize) * 100).toFixed(1)}%
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        {!groupBy && (
                            <div className="empty-state">
                                <p>👆 Sélectionnez une dimension ci-dessus pour voir l&apos;analyse</p>
                            </div>
                        )}
                    </div>

                    {/* Data Table Section */}
                    <div className="explorer-section" style={{ marginTop: '32px' }}>
                        <div className="section-header">
                            <div className="section-title">
                                <span className="section-title-accent"></span>
                                Données brutes
                            </div>
                            <button className="export-btn" onClick={handleExport} disabled={!data.length}>
                                📥 Exporter CSV
                            </button>
                        </div>

                        {error ? (
                            <div className="error-message">{error}</div>
                        ) : loading ? (
                            <div className="loading">
                                <div className="loading-spinner"></div>
                                Chargement...
                            </div>
                        ) : (
                            <>
                                <div className="data-table-container">
                                    <table className="data-table">
                                        <thead>
                                            <tr>
                                                {data[0] && Object.keys(data[0]).slice(0, 10).map(key => (
                                                    <th key={key}>{key}</th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {data.map((row, idx) => (
                                                <tr key={idx}>
                                                    {Object.entries(row).slice(0, 10).map(([key, value], i) => (
                                                        <td key={i}>
                                                            {['grav', 'lum', 'atm', 'catu', 'sexe', 'col'].includes(key)
                                                                ? getLabel(key, value)
                                                                : String(value ?? '-')}
                                                        </td>
                                                    ))}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>

                                <div className="pagination">
                                    <button
                                        className="pagination-btn"
                                        onClick={() => setPage(1)}
                                        disabled={page === 1}
                                    >
                                        ⏮ Début
                                    </button>
                                    <button
                                        className="pagination-btn"
                                        onClick={() => setPage(p => Math.max(1, p - 1))}
                                        disabled={page === 1}
                                    >
                                        ← Précédent
                                    </button>
                                    <span className="pagination-info">
                                        Page {page} / {totalPages || 1} · {totalCount.toLocaleString('fr-FR')} résultats
                                    </span>
                                    <button
                                        className="pagination-btn"
                                        onClick={() => setPage(p => p + 1)}
                                        disabled={page >= totalPages}
                                    >
                                        Suivant →
                                    </button>
                                    <button
                                        className="pagination-btn"
                                        onClick={() => setPage(totalPages)}
                                        disabled={page >= totalPages}
                                    >
                                        Fin ⏭
                                    </button>
                                </div>
                            </>
                        )}
                    </div>

                    <SourceInfo />
                </div>
            </main>

            <footer className="footer">
                <div className="container">
                    <p>
                        Données ouvertes · <a href={DATA_SOURCE.url} target="_blank" rel="noopener noreferrer">
                            Source: {DATA_SOURCE.name}
                        </a>
                    </p>
                </div>
            </footer>
        </>
    );
}
