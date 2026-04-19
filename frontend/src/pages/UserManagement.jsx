import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Archive, Shield, UserCog, User as UserIcon, X, History, Trash2 } from 'lucide-react';

export default function UserManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();
    const navigate = useNavigate();

    const [usersList, setUsersList] = useState([]);
    const [loading, setLoading] = useState(true);

    const [formData, setFormData] = useState({
        username: '',
        role: 'agent',
        email: '',
        password: ''
    });

    // Modal states
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    const isAdmin = user && user[2] === 'admin';

    const [searchQuery, setSearchQuery] = useState('');

    const fetchUsers = async (query = '') => {
        try {
            const token = sessionStorage.getItem('token');
            const endpoint = query ? `/gest_user/get_users?username=${query}` : '/gest_user/get_users';
            const res = await axios.get(endpoint, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (Array.isArray(res.data)) {
                setUsersList(res.data.filter(u => u.status !== 'inactif'));
            } else {
                setUsersList([]);
            }
        } catch (err) {
            showMessage("Erreur", "Erreur lors du chargement des utilisateurs", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchUsers(searchQuery);
        }, 300); // debounce search
        return () => clearTimeout(timeoutId);
    }, [searchQuery]);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            await axios.post('/gest_user/add_user', formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", "Utilisateur ajouté avec succès.", "success");
            setFormData({ username: '', role: 'agent', email: '', password: '' });
            setIsAddModalOpen(false);
            fetchUsers();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'ajout", "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_user/update_user/${selectedId}`, {
                    username: formData.username,
                    role: formData.role,
                    email: formData.email
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Utilisateur mis à jour avec succès.", "success");
                setIsEditModalOpen(false);
                fetchUsers();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de la mise à jour", "error");
            }
        });
    };

    const startEdit = (u) => {
        setFormData({
            username: u.username,
            role: u.role,
            email: u.email || '',
            password: ''
        });
        setSelectedId(u.id);
        setIsEditModalOpen(true);
    };

    const toggleArchive = async (id, currentStatus) => {
        const confirmed = await showConfirm("Confirmation", "Voulez-vous vraiment changer le statut de cet utilisateur ?");
        if (!confirmed) return;
        
        requireVerification(async () => {
            const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_user/archive_user/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", `Utilisateur ${targetStatus === 'actif' ? 'réactivé' : 'archivé'} avec succès.`, "success");
                fetchUsers();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.error || "Erreur lors du changement de statut", "error");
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
                fetchUsers();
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
                    <h2>Gestion des Utilisateurs</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Consultez et gérez les employés actifs du système.</p>
                </div>
                {isAdmin && (
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn-secondary" onClick={() => navigate('/utilisateurs/archives')} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <History size={18} /> Utilisateurs Archivés
                        </button>
                        <button className="btn-primary" onClick={() => setIsAddModalOpen(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Plus size={18} /> Nouvel Utilisateur
                        </button>
                    </div>
                )}
            </div>

            <div className="card animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <h3 style={{ margin: 0 }}>Liste des Utilisateurs Actifs</h3>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.25rem 0.5rem' }}>
                        <input 
                            type="text" 
                            placeholder="Rechercher par nom..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0.5rem', outline: 'none', width: '200px' }}
                        />
                    </div>
                </div>
                {loading ? (
                    <div>Chargement des utilisateurs...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nom d'utilisateur</th>
                                    <th>Rôle</th>
                                    {isAdmin && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {usersList && usersList.length > 0 ? (
                                    usersList.map((u) => (
                                        <tr key={u.id}>
                                            <td><span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{u.id}</span></td>
                                            <td style={{ fontWeight: 500 }}>{u.username}</td>
                                            <td><RoleBadge role={u.role} /></td>
                                            {isAdmin && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    <button onClick={() => startEdit(u)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier">
                                                        <Edit2 size={16} />
                                                    </button>
                                                    <button onClick={() => toggleArchive(u.id, u.status || 'actif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver/Désactiver">
                                                        <Archive size={16} />
                                                    </button>
                                                    <button onClick={() => deleteUser(u.id)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
                                                        <Trash2 size={16} />
                                                    </button>
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={isAdmin ? 4 : 3} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>Aucun utilisateur actif trouvé.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal Add User */}
            {isAddModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={() => setIsAddModalOpen(false)}>
                    <div className="card animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ width: '90%', maxWidth: '500px', position: 'relative' }}>
                        <button onClick={() => setIsAddModalOpen(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                            <X size={20} />
                        </button>
                        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Plus size={20} /> Ajouter un Utilisateur
                        </h3>
                        <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Nom d'utilisateur</label>
                                <input type="text" name="username" className="form-control" value={formData.username} onChange={handleInputChange} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Rôle</label>
                                <select name="role" className="form-control" value={formData.role} onChange={handleInputChange} required>
                                    <option value="admin">Administrateur</option>
                                    <option value="responsable">Responsable</option>
                                    <option value="agent">Agent Normal</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Mot de passe</label>
                                <input type="password" name="password" className="form-control" value={formData.password} onChange={handleInputChange} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Email professionnel</label>
                                <input type="email" name="email" className="form-control" value={formData.email} onChange={handleInputChange} required />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                                    Ajouter
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => setIsAddModalOpen(false)}>
                                    Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal Edit User */}
            {isEditModalOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={() => setIsEditModalOpen(false)}>
                    <div className="card animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ width: '90%', maxWidth: '500px', position: 'relative' }}>
                        <button onClick={() => setIsEditModalOpen(false)} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                            <X size={20} />
                        </button>
                        <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Edit2 size={20} /> Modifier l'Utilisateur
                        </h3>
                        <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Nom d'utilisateur</label>
                                <input type="text" name="username" className="form-control" value={formData.username} onChange={handleInputChange} required />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Rôle</label>
                                <select name="role" className="form-control" value={formData.role} onChange={handleInputChange} required>
                                    <option value="admin">Administrateur</option>
                                    <option value="responsable">Responsable</option>
                                    <option value="agent">Agent Normal</option>
                                </select>
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                                <label>Email professionnel</label>
                                <input type="email" name="email" className="form-control" value={formData.email} onChange={handleInputChange} required />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>
                                    Enregistrer les modifications
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => setIsEditModalOpen(false)}>
                                    Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
