import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useNavigate } from 'react-router-dom';
import { useSecurity } from '../context/SecurityContext';
import { RefreshCcw, Shield, UserCog, User as UserIcon, ArrowLeft, Trash2 } from 'lucide-react';

export default function ArchivedUsers() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const navigate = useNavigate();
    const { requireVerification } = useSecurity();
    
    const [archivedUsers, setArchivedUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    const isAdmin = user && user[2] === 'admin';

    const [searchQuery, setSearchQuery] = useState('');

    const fetchArchivedUsers = async (query = '') => {
        try {
            const token = sessionStorage.getItem('token');
            const endpoint = query ? `/gest_user/get_users?username=${query}` : '/gest_user/get_users';
            const res = await axios.get(endpoint, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (Array.isArray(res.data)) {
                setArchivedUsers(res.data.filter(u => u.status === 'inactif'));
            } else {
                setArchivedUsers([]);
            }
        } catch (err) {
            showMessage("Erreur", "Erreur lors du chargement des utilisateurs archivés", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!isAdmin) {
            navigate('/utilisateurs');
            return;
        }
        
        const timeoutId = setTimeout(() => {
            fetchArchivedUsers(searchQuery);
        }, 300); // debounce search
        
        return () => clearTimeout(timeoutId);
    }, [isAdmin, navigate, searchQuery]);

    const reactivateUser = async (id) => {
        const confirmed = await showConfirm("Réactivation", "Voulez-vous vraiment réactiver cet utilisateur ?");
        if (!confirmed) return;

        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_user/archive_user/${id}`, { status: 'actif' }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "L'utilisateur a été réactivé avec succès.", "success");
                fetchArchivedUsers();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.error || "Erreur lors de la réactivation", "error");
            }
        });
    };

    const deleteUser = async (id) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer cet utilisateur définitivement ? (Action irréversible)");
        if (!confirmed) return;
        
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_user/delete_user/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Utilisateur supprimé avec succès.", "success");
                fetchArchivedUsers();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.error || "Erreur lors de la suppression", "error");
            }
        });
    };

    const RoleBadge = ({ role }) => {
        const r = role?.toLowerCase() || '';
        if (r === 'admin') return <span className="badge badge-admin"><Shield size={14} /> {role}</span>;
        if (r === 'responsable') return <span className="badge badge-responsable"><UserCog size={14} /> {role}</span>;
        return <span className="badge badge-agent"><UserIcon size={14} /> {role}</span>;
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2>Utilisateurs Archivés</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Ces comptes n'ont plus accès à la plateforme.</p>
                </div>
                <button className="btn-secondary" onClick={() => navigate('/utilisateurs')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <ArrowLeft size={18} /> Retour aux utilisateurs
                </button>
            </div>

            <div className="card animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <h3 style={{ margin: 0 }}>Comptes Inactifs</h3>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.25rem 0.5rem' }}>
                        <input 
                            type="text" 
                            placeholder="Rechercher une archive..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0.5rem', outline: 'none', width: '200px' }}
                        />
                    </div>
                </div>
                {loading ? (
                    <div>Chargement...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nom d'utilisateur</th>
                                    <th>Rôle</th>
                                    <th style={{ textAlign: 'right' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {archivedUsers && archivedUsers.length > 0 ? (
                                    archivedUsers.map((u) => (
                                        <tr key={u.id} style={{ opacity: 0.7 }}>
                                            <td><span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{u.id}</span></td>
                                            <td style={{ fontWeight: 500, textDecoration: 'line-through', color: 'var(--text-secondary)' }}>{u.username}</td>
                                            <td><RoleBadge role={u.role} /></td>
                                            <td style={{ textAlign: 'right' }}>
                                                <button onClick={() => reactivateUser(u.id)} className="btn-success" style={{ padding: '0.5rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }} title="Réactiver ce compte">
                                                    <RefreshCcw size={16} /> Réactiver
                                                </button>
                                                <button onClick={() => deleteUser(u.id)} className="btn-danger" style={{ padding: '0.5rem 1rem', display: 'inline-flex', alignItems: 'center', gap: '0.5rem', marginLeft: '0.5rem', fontSize: '0.85rem' }} title="Supprimer Définitivement">
                                                    <Trash2 size={16} /> Supprimer
                                                </button>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={4} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>La liste des archives est vide.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
}
