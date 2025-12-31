'use client';

import { useState, useEffect } from 'react';
import EvolutionChart from '@/components/charts/EvolutionChart';
import SourceInfo from '@/components/SourceInfo';
import { CARACT_RESOURCES, getResourceProfile, DATA_SOURCE } from '@/lib/api';

export default function Home() {
  const [evolutionData, setEvolutionData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [latestYearStats, setLatestYearStats] = useState(null);

  useEffect(() => {
    async function fetchData() {
      try {
        const years = Object.keys(CARACT_RESOURCES).sort((a, b) => a - b);
        const results = [];

        for (const year of years) {
          const resourceId = CARACT_RESOURCES[year];
          const profile = await getResourceProfile(resourceId);
          const count = profile.profile?.total_lines || 0;
          results.push({ year: parseInt(year), count });
        }

        setEvolutionData(results);

        // Get latest year stats
        const latest = results[results.length - 1];
        const previous = results[results.length - 2];
        if (latest && previous) {
          const change = ((latest.count - previous.count) / previous.count * 100).toFixed(1);
          setLatestYearStats({
            year: latest.year,
            count: latest.count,
            change: parseFloat(change),
          });
        }
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  return (
    <>
      {/* Header */}
      <header className="header">
        <div className="container header-content">
          <div className="logo">
            <span>Chiffres Publics</span>
            <div className="logo-accent"></div>
          </div>
          <nav className="nav-links">
            <a href="/" className="nav-link" style={{ color: 'var(--accent)' }}>Dashboard</a>
            <a href="/explorer" className="nav-link">Explorer</a>
            <a href={DATA_SOURCE.url} target="_blank" rel="noopener noreferrer" className="nav-link">
              Source
            </a>
          </nav>
        </div>
      </header>

      {/* Hero */}
      <section className="hero">
        <div className="container">
          <h1>Accidents de la route en France</h1>
          <p className="hero-subtitle">
            Visualisation des données officielles de sécurité routière (BAAC/ONISR)
          </p>
        </div>
      </section>

      {/* Dashboard */}
      <main className="dashboard">
        <div className="container">
          {/* Stats Cards */}
          <div className="section-title">
            <span className="section-title-accent"></span>
            Chiffres clés
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-value">
                {loading ? '...' : latestYearStats?.count?.toLocaleString('fr-FR') || '-'}
              </div>
              <div className="stat-label">
                Accidents corporels en {latestYearStats?.year || '2024'}
              </div>
              {latestYearStats && (
                <div className={`stat-trend ${latestYearStats.change > 0 ? 'negative' : 'positive'}`}>
                  {latestYearStats.change > 0 ? '↑' : '↓'} {Math.abs(latestYearStats.change)}% vs {latestYearStats.year - 1}
                </div>
              )}
            </div>

            <div className="stat-card">
              <div className="stat-value">
                {loading ? '...' : evolutionData.length || '-'}
              </div>
              <div className="stat-label">Années de données</div>
            </div>

            <div className="stat-card">
              <div className="stat-value">4</div>
              <div className="stat-label">Tables de données</div>
              <div style={{ fontSize: '0.75rem', color: 'var(--muted)', marginTop: '8px' }}>
                Caractéristiques, Lieux, Véhicules, Usagers
              </div>
            </div>
          </div>

          {/* Evolution Chart */}
          <div className="section-title">
            <span className="section-title-accent"></span>
            Évolution
          </div>

          <div className="chart-container">
            <div className="chart-header">
              <div>
                <div className="chart-title">Accidents corporels par année</div>
                <div className="chart-subtitle">
                  Nombre d&apos;accidents ayant fait au moins une victime
                </div>
              </div>
            </div>
            <EvolutionChart data={evolutionData} loading={loading} />
          </div>

          {/* Source */}
          <SourceInfo />
        </div>
      </main>

      {/* Footer */}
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
