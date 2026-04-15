import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, RefreshCw, X } from 'lucide-react';

export default function LigneManagement() {
    const { user } = useAuth();
    const { showMessage } = useMessage();
    const { requireVerification } = useSecurity();
    const [lignes, setLignes] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('active');

    // Form State
    const [formData, setFormData] = useState({ libelle: '', id_agence: '' });
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    const canEdit = user && user[2] === 'responsable';

    const fetchLignes = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await axios.get('/gest_ligne/get_ligne', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = Array.isArray(res.data) ? res.data : [];
            if (!Array.isArray(res.data)) {
                showMessage("Erreur", res.data['Erreur DB'] || 'Erreur format lignes', "error");
            }
            setLignes(data);
        } catch (err) {
            showMessage("Erreur", 'Erreur lors du chargement des lignes', "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchLignes();
    }, []);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const resetForm = () => {
        setFormData({ libelle: '', id_agence: '' });
        setSelectedId('');
        setShowCreateModal(false);
        setShowEditModal(false);
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        const token = localStorage.getItem('token');
        try {
            await axios.post('/gest_ligne/ajouter_ligne', {
                libelle: formData.libelle,
                id_agence: formData.id_agence
            }, { headers: { Authorization: `Bearer ${token}` } });
            showMessage("Succès", "Ligne ajoutée avec succès !", "success");
            resetForm();
            fetchLignes();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de la création', "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = localStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne/modifier_ligne/${selectedId}`, {
                    new_libelle: formData.libelle,
                    new_id_agence: formData.id_agence
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Ligne modifiée avec succès !", "success");
                resetForm();
                fetchLignes();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de la modification', "error");
            }
        });
    };

    const startEdit = (ligne) => {
        setFormData({ libelle: ligne.Name, id_agence: ligne.Agence_ID });
        setSelectedId(ligne.ligne_ID);
        setShowEditModal(true);
    };

    const toggleArchive = async (id, currentStatus) => {
        requireVerification(async () => {
            const targetStatus = currentStatus === 'active' ? 'inactive' : 'active';
            const token = localStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne/archive_ligne/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'active' ? 'Ligne réactivée avec succès' : 'Ligne archivée avec succès', "success");
                fetchLignes();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'archivage", "error");
            }
        });
    };

    // Filtering
    const safeLignes = Array.isArray(lignes) ? lignes : [];
    const activeLignes = safeLignes.filter(l => l.status !== 'inactive');
    const archivedLignes = safeLignes.filter(l => l.status === 'inactive');
    const displayLignes = activeTab === 'active' ? activeLignes : archivedLignes;

    const renderModalOverlay = (isOpen, onClose, title, children) => {
        if (!isOpen) return null;
        return (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
                <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }}>
                    <button type="button" onClick={(e) => { e.preventDefault(); onClose(); }} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-secondary)' }}>
                        <X size={24} />
                    </button>
                    <h3 style={{ marginBottom: '1.5rem' }}>{title}</h3>
                    {children}
                </div>
            </div>
        );
    };

    return (
        <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '2rem' }}>
                <div>
                    <h2>Gestion des Lignes</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Consultez et gérez les itinéraires de transport.</p>
                </div>
                {canEdit && (
                    <button className="btn-primary" onClick={() => setShowCreateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Plus size={18} /> Nouvelle Ligne
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
                <button 
                    onClick={() => setActiveTab('active')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'active' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'active' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'active' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Lignes Actives ({activeLignes.length})
                </button>
                <button 
                    onClick={() => setActiveTab('archived')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'archived' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'archived' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'archived' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Lignes Archivées ({archivedLignes.length})
                </button>
            </div>

            <div className="card animate-fade-in">
                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Chargement des lignes...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID Ligne</th>
                                    <th>Libellé</th>
                                    <th>ID Agence</th>
                                    {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {displayLignes.length > 0 ? (
                                    displayLignes.map((ligne) => (
                                        <tr key={ligne.ligne_ID}>
                                            <td><span style={{ fontWeight: 600 }}>#{ligne.ligne_ID}</span></td>
                                            <td>{ligne.Name}</td>
                                            <td>{ligne.Agence_ID}</td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'active' ? (
                                                        <>
                                                            <button onClick={() => startEdit(ligne)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(ligne.ligne_ID, ligne.status || 'active')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver">
                                                                <Archive size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <button onClick={() => toggleArchive(ligne.ligne_ID, 'inactive')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver">
                                                            <RefreshCw size={16} />
                                                        </button>
                                                    )}
                                                </td>
                                            )}
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td colSpan={canEdit ? 4 : 3} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Aucune ligne trouvée.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {renderModalOverlay(showCreateModal, resetForm, "Nouvelle Ligne", 
                <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Libellé Ligne</label>
                        <input type="text" name="libelle" className="form-control" value={formData.libelle} onChange={handleInputChange} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>ID Agence</label>
                        <input type="number" name="id_agence" className="form-control" value={formData.id_agence} onChange={handleInputChange} required />
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Créer Ligne</button>
                </form>
            )}

            {/* Edit Modal */}
            {renderModalOverlay(showEditModal, resetForm, "Modifier la Ligne", 
                <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Libellé Ligne</label>
                        <input type="text" name="libelle" className="form-control" value={formData.libelle} onChange={handleInputChange} required />
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>ID Agence</label>
                        <input type="number" name="id_agence" className="form-control" value={formData.id_agence} onChange={handleInputChange} required />
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Enregistrer les modifications</button>
                </form>
            )}
        </div>
    );
}
