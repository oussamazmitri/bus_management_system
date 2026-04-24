import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    BusFront,
    LayoutDashboard,
    Map,
    MapPin,
    Users,
    LogOut,
    User as UserIcon,
    Building,
    GitMerge
} from 'lucide-react';
import logo from '../assets/logo.png';

export default function Layout() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    return (
        <div className="app-container">
            {/* Sidebar */}
            <aside style={{
                width: '280px',
                background: 'var(--bg-surface)',
                borderRight: '1px solid var(--border-color)',
                display: 'flex',
                flexDirection: 'column',
                backdropFilter: 'blur(10px)',
                overflowY: 'auto'
            }}>
                {/* Logo */}
                <div style={{
                    padding: '2rem 1.5rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '1rem',
                    borderBottom: '1px solid var(--border-color)'
                }}>
                    <div style={{
                        display: 'flex',
                        boxShadow: 'var(--shadow-glow)',
                        borderRadius: 'var(--radius-sm)',
                        overflow: 'hidden'
                    }}>
                        <img src={logo} alt="Logo" style={{ width: '32px', height: '32px', objectFit: 'cover' }} />
                    </div>
                    <h2 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)' }}>SRTB Bizerte</h2>
                </div>

                {/* Navigation */}
                <nav style={{ flex: 1, padding: '1.5rem 1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>

                    {user && user[2] !== 'admin' && (
                        <>
                            <NavLink to="/" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} end style={navLinkStyles}>
                                <LayoutDashboard size={20} />
                                Tableau de bord
                            </NavLink>
                            <NavLink to="/bus" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={navLinkStyles}>
                                <BusFront size={20} />
                                Gestion Bus
                            </NavLink>
                            <NavLink to="/lignes" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={navLinkStyles}>
                                <Map size={20} />
                                Gestion Lignes
                            </NavLink>
                            <NavLink to="/stations" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={navLinkStyles}>
                                <MapPin size={20} />
                                Gestion Stations
                            </NavLink>
                            <NavLink to="/agences" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={navLinkStyles}>
                                <Building size={20} />
                                Gestion Agences
                            </NavLink>
                            <NavLink to="/lignestations" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`} style={navLinkStyles}>
                                <GitMerge size={20} />
                                Ligne-Stations
                            </NavLink>
                        </>
                    )}

                    {/* Render Users link only for admin or responsable */}
                    {(user && (user[2] === 'admin' || user[2] === 'responsable')) && (
                        <NavLink to="/utilisateurs" className={({ isActive }) =>
                            `nav-link ${isActive ? 'active' : ''}`
                        } style={navLinkStyles}>
                            <Users size={20} />
                            Gestion Utilisateurs
                        </NavLink>
                    )}
                </nav>

                <div style={{ padding: '1.5rem', borderTop: '1px solid var(--border-color)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
                        <div style={{ background: 'rgba(0,0,0,0.05)', padding: '0.5rem', borderRadius: '50%' }}>
                            <UserIcon size={20} />
                        </div>
                        <div>
                            <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>{user ? user[1] : 'Unknown'}</div>
                            <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'capitalize' }}>
                                {user ? user[2] : 'Role'}
                            </div>
                        </div>
                    </div>
                    <button onClick={handleLogout} className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }}>
                        <LogOut size={18} />
                        Déconnexion
                    </button>
                </div>
            </aside>

            <main className="main-content">
                <header style={{
                    background: 'var(--bg-surface)',
                    padding: '1.5rem 2rem',
                    borderBottom: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    position: 'sticky',
                    top: 0,
                    zIndex: 10
                }}>
                    <div>
                        <h1 style={{ fontSize: '1.5rem' }}>Socièté Régionale De Transport De Bizerte</h1>
                    </div>
                </header>
                <div className="page-wrapper animate-fade-in">
                    <Outlet />
                </div>
            </main>

            {/* Embedded CSS for nav-links (since they are specific to Layout) */}
            <style>{`
        .nav-link {
          display: flex;
          alignItems: center;
          gap: 1rem;
          padding: 0.875rem 1rem;
          color: var(--text-secondary);
          border-radius: var(--radius-md);
          transition: var(--transition);
          font-weight: 500;
        }
        .nav-link:hover {
          background: rgba(0, 0, 0, 0.05);
          color: var(--text-primary);
        }
        .nav-link.active {
          background: rgba(243, 101, 35, 0.1);
          color: var(--accent-primary);
          border-right: 4px solid var(--accent-primary);
          font-weight: 600;
        }
      `}</style>
        </div>
    );
}

const navLinkStyles = { /* defined via css class above to handle hover/active easily */ };
