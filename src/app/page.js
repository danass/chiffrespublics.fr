'use client';

import { useState, useEffect } from 'react';
import EvolutionChart from '@/components/charts/EvolutionChart';
import SourceInfo from '@/components/SourceInfo';
import { DATA_SOURCE } from '@/lib/api';

export default function Home() {
  const [summary, setSummary] = useState(null);
  const [evolutionData, setEvolutionData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        // Fetch summary stats
        const summaryRes = await fetch('/api/series?view=summary');
        const summaryData = await summaryRes.json();
        setSummary(summaryData);

        // Fetch evolution data for chart (last 50 years for readability)
        const evolutionRes = await fetch('/api/series?view=evolution&metric=tues&start_year=1970');
        const evolutionJson = await evolutionRes.json();
        setEvolutionData(evolutionJson.data || []);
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
          <h1>Sécurité Routière en France</h1>
          <p className="hero-subtitle">
            Données officielles 1954-2024 · ONISR/BAAC
          </p>
        </div>
      </section>

      {/* Dashboard */}
      <main className="dashboard">
        <div className="container">
          {/* Stats Cards */}
          <div className="section-title">
            <span className="section-title-accent"></span>
            Bilan {summary?.latest?.year || 2024}
          </div>

          <div className="stats-grid">
            {/* Personnes tuées */}
            <div className="stat-card stat-card-highlight">
              <div className="stat-value">
                {loading ? '...' : summary?.latest?.tues?.toLocaleString('fr-FR') || '-'}
              </div>
              <div className="stat-label">
                Personnes tuées en {summary?.latest?.year || 2024}
              </div>
              {summary?.change_from_previous && (
                <div className={`stat-trend ${summary.change_from_previous.tues > 0 ? 'negative' : 'positive'}`}>
                  {summary.change_from_previous.tues > 0 ? '↑' : '↓'} {Math.abs(summary.change_from_previous.tues)} ({summary.change_from_previous.tues_pct > 0 ? '+' : ''}{summary.change_from_previous.tues_pct}%) vs {(summary?.latest?.year || 2024) - 1}
                </div>
              )}
            </div>

            {/* Accidents */}
            <div className="stat-card">
              <div className="stat-value">
                {loading ? '...' : summary?.latest?.accidents?.toLocaleString('fr-FR') || '-'}
              </div>
              <div className="stat-label">Accidents corporels</div>
            </div>

            {/* Blessés */}
            <div className="stat-card">
              <div className="stat-value">
                {loading ? '...' : summary?.latest?.blesses?.toLocaleString('fr-FR') || '-'}
              </div>
              <div className="stat-label">Personnes blessées</div>
            </div>
          </div>

          {/* Reduction highlight */}
          <div className="reduction-banner">
            <div className="reduction-content">
              <div className="reduction-icon">📉</div>
              <div className="reduction-text">
                <strong>-{summary?.reduction_from_peak || 81}%</strong> de mortalité depuis le pic de {summary?.peak?.year || 1972}
                <span className="reduction-detail">
                  ({summary?.peak?.tues?.toLocaleString('fr-FR') || '16 545'} tués en {summary?.peak?.year || 1972})
                </span>
              </div>
            </div>
          </div>

          {/* Evolution Chart */}
          <div className="section-title">
            <span className="section-title-accent"></span>
            Évolution de la mortalité routière
          </div>

          <div className="chart-container">
            <div className="chart-header">
              <div>
                <div className="chart-title">Personnes tuées par an (1970-2024)</div>
                <div className="chart-subtitle">
                  France métropolitaine · Source: ONISR
                </div>
              </div>
            </div>
            <EvolutionChart
              data={evolutionData.map(d => ({ year: d.year, count: d.total }))}
              loading={loading}
            />
          </div>

          {/* Quick Links */}
          <div className="section-title">
            <span className="section-title-accent"></span>
            Explorer les données
          </div>

          <div className="quick-links-grid">
            <a href="/explorer" className="quick-link-card">
              <div className="quick-link-icon">🔍</div>
              <div className="quick-link-title">Explorer détaillé</div>
              <div className="quick-link-desc">Données BAAC 2019-2024 par département, luminosité, météo</div>
            </a>
            <a href="/causes" className="quick-link-card">
              <div className="quick-link-icon">📊</div>
              <div className="quick-link-title">Causes et facteurs</div>
              <div className="quick-link-desc">Alcool, vitesse et autres facteurs d'accidents</div>
            </a>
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
            <span style={{ marginLeft: '20px', opacity: 0.7 }}>
              Couverture: {summary?.coverage?.tues || '1954-2024'}
            </span>
          </p>
        </div>
      </footer>
    </>
  );
}
