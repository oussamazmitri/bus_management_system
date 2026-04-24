import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, RefreshCw, Trash2, Building, X } from 'lucide-react';

export default function AgenceManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();

    const [agences, setAgences] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('actif');

    // Form State
    const [formData, setFormData] = useState({ libelle_agence: '' });

    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    const [searchQuery, setSearchQuery] = useState('');

    const canEdit = user && ['admin', 'responsable'].includes(user[2]);

    const fetchAgences = React.useCallback(async () => {
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get('/gest_agence/get_agences', {
                headers: { Authorization: `Bearer ${token}` }
            });
            setAgences(res.data);
            setLoading(false);
        } catch {
            showMessage("Erreur", "Veuillez rafraichir la page ou contacter l'admin", "error");
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        const timeoutId = setTimeout(() => {
            fetchAgences();
        }, 300);
        return () => clearTimeout(timeoutId);
    }, [searchQuery, fetchAgences]);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            await axios.post('/gest_agence/ajouter_agence', formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", "Agence ajoutée avec succès.", "success");
            setFormData({ libelle_agence: '' });
            setIsAddModalOpen(false);
            fetchAgences();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'ajout", "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_agence/modifier_agence/${selectedId}`, {
                    libelle_agence: formData.libelle_agence
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Agence modifiée avec succès.", "success");
                setIsEditModalOpen(false);
                fetchAgences();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de la modification", "error");
            }
        });
    };

    const toggleArchive = async (id, currentStatus) => {
        const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        const confirmed = await showConfirm(
            targetStatus === 'inactif' ? "Archivage" : "Réactivation",
            `Voulez-vous vraiment ${targetStatus === 'inactif' ? 'archiver' : 'réactiver'} cette agence ?`
        );
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_agence/archive_agence/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'actif' ? 'Agence réactivée avec succès' : 'Agence archivée avec succès', "success");
                fetchAgences();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'archivage", "error");
            }
        });
    };

    const deleteAgence = async (id) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer cette agence définitivement ? (Action irréversible)");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_agence/supprimer_agence/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Agence supprimée avec succès.", "success");
                fetchAgences();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || err.response?.data?.['Erreur DB'] || "Erreur lors de la suppression", "error");
            }
        });
    };

    const startEdit = (a) => {
        setFormData({ libelle_agence: a.libelle_agence });
        setSelectedId(a.id_agence);
        setIsEditModalOpen(true);
    };

    // Filtering
    const safeAgences = Array.isArray(agences) ? agences : [];
    
    // Client-side search and filter
    const searchedAgences = safeAgences.filter(a => {
        if (!searchQuery) return true;
        return a.libelle_agence.toLowerCase().includes(searchQuery.toLowerCase()) || 
               a.id_agence.toString().includes(searchQuery);
    });

    const activeAgences = searchedAgences.filter(a => a.status !== 'inactif');
    const archivedAgences = searchedAgences.filter(a => a.status === 'inactif');
    const displayAgences = activeTab === 'actif' ? activeAgences : archivedAgences;

    const renderModalOverlay = (isOpen, onClose, title, children) => {
        if (!isOpen) return null;
        return (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={onClose}>
                <div className="card animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ width: '90%', maxWidth: '500px', position: 'relative', overflowY: 'auto', maxHeight: '90vh' }}>
                    <button onClick={onClose} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                        <X size={20} />
                    </button>
                    <h3 style={{ marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {title}
                    </h3>
                    {children}
                </div>
            </div>
        );
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                    <h2>Gestion des Agences</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Consultez et gérez les agences du réseau.</p>
                </div>
                {canEdit && (
                    <button className="btn-primary" onClick={() => { setFormData({ libelle_agence: '' }); setIsAddModalOpen(true); }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Plus size={18} /> Nouvelle Agence
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
                <button 
                    onClick={() => setActiveTab('actif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'actif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'actif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'actif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Agences Actives ({activeAgences.length})
                </button>
                <button 
                    onClick={() => setActiveTab('inactif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'inactif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'inactif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'inactif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Agences Archivées ({archivedAgences.length})
                </button>
            </div>

            <div className="card animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <h3 style={{ margin: 0 }}>{activeTab === 'actif' ? 'Liste des Agences' : 'Archives'}</h3>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.25rem 0.5rem' }}>
                        <input 
                            type="text" 
                            placeholder="Rechercher par libellé ou ID..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0.5rem', outline: 'none', width: '220px' }}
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
                                    <th>Libellé de l'Agence</th>
                                    <th>Statut</th>
                                    {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {displayAgences && displayAgences.length > 0 ? (
                                    displayAgences.map((a) => (
                                        <tr key={a.id_agence} style={{ opacity: activeTab === 'inactif' ? 0.7 : 1 }}>
                                            <td><span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>#{a.id_agence}</span></td>
                                            <td style={{ fontWeight: 500 }}>{a.libelle_agence}</td>
                                            <td>
                                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '12px', background: (!a.status || a.status === 'actif') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: (!a.status || a.status === 'actif') ? 'var(--success)' : 'var(--danger)' }}>
                                                    {a.status || 'actif'}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'actif' ? (
                                                        <>
                                                            <button onClick={() => startEdit(a)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(a.id_agence, a.status || 'actif')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver">
                                                                <Archive size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => toggleArchive(a.id_agence, 'inactif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver">
                                                                <RefreshCw size={16} />
                                                            </button>
                                                            <button onClick={() => deleteAgence(a.id_agence)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={canEdit ? 3 : 2} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                                            Aucune agence trouvée.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {renderModalOverlay(isAddModalOpen, () => setIsAddModalOpen(false), <><Plus size={20} /> Ajouter une Agence</>, (
                <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Libellé de l'Agence</label>
                        <input type="text" name="libelle_agence" className="form-control" value={formData.libelle_agence} onChange={handleInputChange} required />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Ajouter</button>
                        <button type="button" className="btn-secondary" onClick={() => setIsAddModalOpen(false)}>Annuler</button>
                    </div>
                </form>
            ))}

            {/* Edit Modal */}
            {renderModalOverlay(isEditModalOpen, () => setIsEditModalOpen(false), <><Edit2 size={20} /> Modifier l'Agence</>, (
                <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Libellé de l'Agence</label>
                        <input type="text" name="libelle_agence" className="form-control" value={formData.libelle_agence} onChange={handleInputChange} required />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Modifier</button>
                        <button type="button" className="btn-secondary" onClick={() => setIsEditModalOpen(false)}>Annuler</button>
                    </div>
                </form>
            ))}
        </div>
    );
}
