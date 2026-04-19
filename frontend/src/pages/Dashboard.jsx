import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Users, Ticket, Calendar, TrendingUp, TrendingDown, Filter } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

export default function Dashboard() {
    const { user } = useAuth();
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [filterType, setFilterType] = useState('global');
    const [filterValue, setFilterValue] = useState('');
    const [viewMode, setViewMode] = useState('lignes'); // lignes, stations, ligne_stations

    const fetchStats = React.useCallback(async (showLoading = true) => {
        if (showLoading) setLoading(true);
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get(`/stats/dashboard_summary?filter_type=${filterType}&filter_value=${filterValue}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            setStats(res.data);
            setError('');
        } catch (err) {
            const errorDetails = err.response?.data?.error || err.message;
            setError(`Serveur Python inaccessible ou erreur interne : ${errorDetails}. Fermez les anciens terminaux et relancez start_all.bat`);
            console.error(err);
        } finally {
            if (showLoading) setLoading(false);
        }
    }, [filterType, filterValue]);

    useEffect(() => {
        fetchStats();

        // Refresh auto every 15 minutes (900000 ms)
        const intervalId = setInterval(() => {
            fetchStats(false); // background refresh (don't show full loading spinner)
        }, 15 * 60 * 1000);

        return () => clearInterval(intervalId);
    }, [fetchStats]);

    // Data selector based on view mode
    let currentData = [];
    if (stats) {
        if (viewMode === 'lignes') currentData = stats.lignes || [];
        else if (viewMode === 'stations') currentData = stats.stations || [];
        else if (viewMode === 'ligne_stations') currentData = stats.ligne_stations || [];
    }

    // Enhance name for stations to include ID
    const chartData = currentData.map(item => ({
        ...item,
        displayName: viewMode === 'stations' ? `${item.id}-${item.name}` : item.name
    }));

    // Calculate dynamic Max/Min
    const getExtremes = (data, key) => {
        if (!data || data.length === 0) return { max: { displayName: 'Aucun', [key]: 0 }, min: { displayName: 'Aucun', [key]: 0 } };
        let max = data[0];
        let min = data[0];
        data.forEach(item => {
            if (item[key] > max[key]) max = item;
            if (item[key] < min[key]) min = item;
        });
        return { max, min };
    };

    const passExtremes = getExtremes(chartData, 'passagers');
    const billetExtremes = getExtremes(chartData, 'billets');

    return (
        <div style={{ paddingBottom: '2rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2 style={{ fontSize: '1.5rem', marginBottom: '0.25rem' }}>Bonjour, {user ? user[1] : 'Utilisateur'} 👋</h2>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', margin: 0 }}>Analyse Graphique et Reporting SRTB Bizerte.</p>
                    <button 
                        onClick={() => window.open('https://mohetn-my.sharepoint.com/:u:/r/personal/zmitri_oussama_tbs_u-tunis_tn/Documents/hhghg.pbix?csf=1&web=1&e=oVZyze', '_blank')}
                        className="btn-primary"
                        style={{ padding: '0.6rem 1.25rem', fontSize: '0.9rem', marginTop: '1rem', gap: '0.75rem', borderRadius: 'var(--radius-lg)' }}
                    >
                        <TrendingUp size={18} /> Ouvrir Dashboard Power BI
                    </button>
                </div>

                <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
                    {/* View Mode Filter */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-surface)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <Filter size={16} color="var(--accent-secondary)" />
                        <select
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', cursor: 'pointer', padding: '0.25rem 0' }}
                            value={viewMode}
                            onChange={(e) => setViewMode(e.target.value)}
                        >
                            <option style={{ background: 'var(--bg-surface)' }} value="lignes">Par Lignes</option>
                            <option style={{ background: 'var(--bg-surface)' }} value="stations">Par Stations (avec ID)</option>
                            <option style={{ background: 'var(--bg-surface)' }} value="ligne_stations">Par Intersection Ligne-Station</option>
                        </select>
                    </div>

                    {/* Date Filter */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'var(--bg-surface)', padding: '0.25rem 0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                        <Calendar size={16} color="var(--accent-primary)" />
                        <select
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', cursor: 'pointer', padding: '0.25rem 0' }}
                            value={filterType}
                            onChange={(e) => {
                                setFilterType(e.target.value);
                                if (e.target.value === 'jour') setFilterValue(new Date().toISOString().split('T')[0]);
                                else if (e.target.value === 'mois') setFilterValue(new Date().toISOString().slice(0, 7));
                                else if (e.target.value === 'heure') {
                                    const now = new Date();
                                    const yyyy = now.getFullYear();
                                    const mm = String(now.getMonth() + 1).padStart(2, '0');
                                    const dd = String(now.getDate()).padStart(2, '0');
                                    const hh = String(now.getHours()).padStart(2, '0');
                                    setFilterValue(`${yyyy}-${mm}-${dd}T${hh}:00`);
                                }
                                else setFilterValue('');
                            }}
                        >
                            <option style={{ background: 'var(--bg-surface)' }} value="global">Global (Tout)</option>
                            <option style={{ background: 'var(--bg-surface)' }} value="mois">Par Mois</option>
                            <option style={{ background: 'var(--bg-surface)' }} value="jour">Par Jour</option>
                            <option style={{ background: 'var(--bg-surface)' }} value="heure">Par Heure</option>
                        </select>

                        {filterType === 'mois' && (
                            <input 
                                type="month" 
                                value={filterValue} 
                                onChange={(e) => setFilterValue(e.target.value)} 
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', marginLeft: '0.5rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '0.5rem' }}
                            />
                        )}
                        {filterType === 'jour' && (
                            <input 
                                type="date" 
                                value={filterValue} 
                                onChange={(e) => setFilterValue(e.target.value)} 
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', marginLeft: '0.5rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '0.5rem' }}
                            />
                        )}
                        {filterType === 'heure' && (
                            <input 
                                type="datetime-local" 
                                value={filterValue} 
                                onChange={(e) => setFilterValue(e.target.value)} 
                                style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', fontSize: '0.9rem', outline: 'none', marginLeft: '0.5rem', borderLeft: '1px solid var(--border-color)', paddingLeft: '0.5rem' }}
                            />
                        )}
                    </div>
                </div>
            </div>

            {loading ? (
                <div>Chargement des graphiques...</div>
            ) : error ? (
                <div className="card" style={{ padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)', border: '1px solid rgba(239,68,68,0.3)' }}>
                    {error}
                </div>
            ) : stats && chartData.length > 0 ? (
                <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>

                    {/* Top Row: General Totals */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                        <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', background: 'linear-gradient(135deg, rgba(59, 130, 246, 0.15), rgba(139, 92, 246, 0.15))', border: '1px solid rgba(59, 130, 246, 0.3)' }}>
                            <div style={{ background: 'var(--accent-primary)', padding: '0.75rem', borderRadius: '12px', color: 'white', boxShadow: 'var(--shadow-glow)' }}>
                                <Users size={28} />
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500, margin: 0 }}>Passagers Totaux (Période)</p>
                                <h3 style={{ fontSize: '1.75rem', margin: 0, color: 'var(--text-primary)' }}>{stats.total_passengers}</h3>
                            </div>
                        </div>

                        <div className="card" style={{ padding: '1.25rem', display: 'flex', alignItems: 'center', gap: '1rem', background: 'linear-gradient(135deg, rgba(16, 185, 129, 0.15), rgba(59, 130, 246, 0.15))', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                            <div style={{ background: 'var(--success)', padding: '0.75rem', borderRadius: '12px', color: 'white', boxShadow: '0 0 15px rgba(16, 185, 129, 0.3)' }}>
                                <Ticket size={28} />
                            </div>
                            <div>
                                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', fontWeight: 500, margin: 0 }}>Tickets Vendus (Période)</p>
                                <h3 style={{ fontSize: '1.75rem', margin: 0, color: 'var(--text-primary)' }}>{stats.total_tickets}</h3>
                            </div>
                        </div>
                    </div>

                    {/* Extremes (Max/Min Highlight) for Current View */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem' }}>
                        {/* Passagers Extremes */}
                        <div className="card" style={{ padding: '1rem' }}>
                            <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--accent-primary)' }}>
                                <Users size={16} /> Max / Min Passagers
                            </h4>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                                    <div style={{ color: 'var(--success)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><TrendingUp size={14} /> Maximum</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{passExtremes.max.displayName}</div>
                                    <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{passExtremes.max.passagers}</div>
                                </div>
                                <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                                    <div style={{ color: 'var(--danger)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><TrendingDown size={14} /> Minimum</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{passExtremes.min.displayName}</div>
                                    <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{passExtremes.min.passagers}</div>
                                </div>
                            </div>
                        </div>

                        {/* Billets Extremes */}
                        <div className="card" style={{ padding: '1rem' }}>
                            <h4 style={{ margin: '0 0 1rem 0', display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--success)' }}>
                                <Ticket size={16} /> Max / Min Billets
                            </h4>
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                                <div style={{ background: 'rgba(16, 185, 129, 0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                                    <div style={{ color: 'var(--success)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><TrendingUp size={14} /> Maximum</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{billetExtremes.max.displayName}</div>
                                    <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{billetExtremes.max.billets}</div>
                                </div>
                                <div style={{ background: 'rgba(239, 68, 68, 0.05)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(239, 68, 68, 0.2)' }}>
                                    <div style={{ color: 'var(--danger)', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '0.25rem' }}><TrendingDown size={14} /> Minimum</div>
                                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>{billetExtremes.min.displayName}</div>
                                    <div style={{ fontSize: '1.25rem', fontWeight: 700 }}>{billetExtremes.min.billets}</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Chart 1 : Passagers */}
                    <div className="card" style={{ padding: '1.5rem', width: '100%', overflowX: 'auto' }}>
                        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Users size={20} color="var(--accent-primary)" />
                            Graphique des Passagers ({viewMode.replace('_', ' ')})
                        </h3>
                        <div style={{ minWidth: `${Math.max(100, chartData.length * 60)}px`, height: 320 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 65 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis dataKey="displayName" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} angle={-45} textAnchor="end" height={60} />
                                    <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)' }}
                                        itemStyle={{ color: 'var(--accent-primary)' }}
                                    />
                                    <Legend wrapperStyle={{ paddingTop: '10px' }} />
                                    <Bar dataKey="passagers" name="Total Passagers" fill="var(--accent-primary)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    {/* Chart 2 : Billets */}
                    <div className="card" style={{ padding: '1.5rem', width: '100%', overflowX: 'auto' }}>
                        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Ticket size={20} color="var(--success)" />
                            Graphique des Billets ({viewMode.replace('_', ' ')})
                        </h3>
                        <div style={{ minWidth: `${Math.max(100, chartData.length * 60)}px`, height: 320 }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData} margin={{ top: 5, right: 30, left: 20, bottom: 65 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" />
                                    <XAxis dataKey="displayName" tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} angle={-45} textAnchor="end" height={60} />
                                    <YAxis tick={{ fill: 'var(--text-secondary)', fontSize: 12 }} />
                                    <Tooltip
                                        contentStyle={{ backgroundColor: 'var(--bg-surface)', border: '1px solid var(--border-color)', borderRadius: '8px', color: 'var(--text-primary)' }}
                                        itemStyle={{ color: 'var(--success)' }}
                                    />
                                    <Legend wrapperStyle={{ paddingTop: '10px' }} />
                                    <Bar dataKey="billets" name="Total Billets" fill="var(--success)" radius={[4, 4, 0, 0]} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                </div>
            ) : (
                <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-secondary)' }}>
                    Aucune donnée à afficher pour cette sélection.
                </div>
            )}
        </div>
    );
}
