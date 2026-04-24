import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, RefreshCw, X, Trash2, Map } from 'lucide-react';

export default function LigneManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();
    const [lignes, setLignes] = useState([]);
    const [agences, setAgences] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('actif');

    // Form State
    const [formData, setFormData] = useState({ libelle: '', id_agence: '' });
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    // Itinerary State
    const [itineraryModalOpen, setItineraryModalOpen] = useState(false);
    const [selectedLigne, setSelectedLigne] = useState(null);
    const [ligneStations, setLigneStations] = useState([]);
    const [loadingItinerary, setLoadingItinerary] = useState(false);

    const canEdit = user && ['admin', 'responsable'].includes(user[2]);

    const fetchData = React.useCallback(async () => {
        try {
            const token = sessionStorage.getItem('token');
            const [lignesRes, agencesRes] = await Promise.all([
                axios.get('/gest_ligne/get_ligne', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('/gest_agence/get_agences', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            const data = Array.isArray(lignesRes.data) ? lignesRes.data : [];
            const agencesData = Array.isArray(agencesRes.data) ? agencesRes.data : [];
            if (!Array.isArray(lignesRes.data)) {
                showMessage("Erreur", lignesRes.data['Erreur DB'] || 'Erreur format lignes', "error");
            }
            setLignes(data);
            setAgences(agencesData.filter(a => a.status === 'actif'));
        } catch {
            showMessage("Erreur", 'Erreur lors du chargement des données', "error");
        } finally {
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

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
        const token = sessionStorage.getItem('token');
        try {
            await axios.post('/gest_ligne/ajouter_ligne', {
                libelle: formData.libelle,
                id_agence: formData.id_agence
            }, { headers: { Authorization: `Bearer ${token}` } });
            showMessage("Succès", "Ligne ajoutée avec succès !", "success");
            resetForm();
            fetchData();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de la création', "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne/modifier_ligne/${selectedId}`, {
                    new_libelle: formData.libelle,
                    new_id_agence: formData.id_agence
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Ligne modifiée avec succès !", "success");
                resetForm();
                fetchData();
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
            const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne/archive_ligne/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'actif' ? 'Ligne réactivée avec succès' : 'Ligne archivée avec succès', "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'archivage", "error");
            }
        });
    };

    const deleteLigne = async (id) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer cette ligne définitivement ?");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_ligne/supprimer_ligne/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Ligne supprimée avec succès", "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || err.response?.data?.['Erreur DB'] || "Erreur lors de la suppression", "error");
            }
        });
    };

    // --- Itinerary Management ---
    const openItinerary = (ligne) => {
        setSelectedLigne(ligne);
        setItineraryModalOpen(true);
        fetchItinerary(ligne.ligne_ID);
    };

    const fetchItinerary = async (id_ligne) => {
        setLoadingItinerary(true);
        const token = sessionStorage.getItem('token');
        try {
            const res = await axios.get('/gest_ligne_station/get_ligne_station', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const filtered = res.data.filter(ls => ls.id_ligne === id_ligne).sort((a, b) => a.ordre - b.ordre);
            setLigneStations(filtered);
        } catch {
            showMessage("Erreur", "Erreur lors du chargement de l'itinéraire", "error");
        } finally {
            setLoadingItinerary(false);
        }
    };

    const changeOrder = async (id_station, new_ordre) => {
        if (!new_ordre) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne_station/modifier_ligne_station_ordre/${selectedLigne.ligne_ID}/${id_station}`,
                    { new_ordre: parseInt(new_ordre) },
                    { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Ordre modifié", "success");
                fetchItinerary(selectedLigne.ligne_ID);
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Impossible de modifier", "error");
            }
        });
    };

    const removeStationFromLigne = async (id_station, ordre) => {
        const confirmed = await showConfirm("Suppression d'association", "Supprimer l'association Station - Ligne ?");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_ligne_station/supprimer_association/${selectedLigne.ligne_ID}/${id_station}/${ordre}`,
                    { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Association supprimée", "success");
                fetchItinerary(selectedLigne.ligne_ID);
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Impossible de supprimer", "error");
            }
        });
    };

    const toggleStatusLigneStation = async (id_station, ordre, currentStatus) => {
        const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne_station/archive_ligne_station/${selectedLigne.ligne_ID}/${id_station}/${ordre}`,
                    { status: targetStatus },
                    { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Statut de l'association mis à jour", "success");
                fetchItinerary(selectedLigne.ligne_ID);
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Impossible de modifier le statut", "error");
            }
        });
    };

    // Filtering
    const safeLignes = Array.isArray(lignes) ? lignes : [];
    const activeLignes = safeLignes.filter(l => l.status !== 'inactif');
    const archivedLignes = safeLignes.filter(l => l.status === 'inactif');
    const displayLignes = activeTab === 'actif' ? activeLignes : archivedLignes;

    const renderModalOverlay = (isOpen, onClose, title, children, maxWidth = '500px') => {
        if (!isOpen) return null;
        return (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={onClose}>
                <div className="card animate-fade-in" style={{ width: '100%', maxWidth, padding: '2rem', position: 'relative', maxHeight: '90vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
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
                    onClick={() => setActiveTab('actif')}
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'actif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'actif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'actif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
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
                                    <th>Statut</th>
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
                                            <td>
                                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '12px', background: (!ligne.status || ligne.status === 'actif') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: (!ligne.status || ligne.status === 'actif') ? 'var(--success)' : 'var(--danger)' }}>
                                                    {ligne.status || 'actif'}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'actif' ? (
                                                        <>
                                                            <button onClick={() => openItinerary(ligne)} style={{ color: 'var(--primary)', padding: '0.5rem', background: 'var(--bg-surface)', borderRadius: 'var(--radius-sm)' }} title="Gérer l'itinéraire">
                                                                <Map size={16} />
                                                            </button>
                                                            <button onClick={() => startEdit(ligne)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(ligne.ligne_ID, ligne.status || 'actif')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver">
                                                                <Archive size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => toggleArchive(ligne.ligne_ID, 'inactif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver">
                                                                <RefreshCw size={16} />
                                                            </button>
                                                            <button onClick={() => deleteLigne(ligne.ligne_ID)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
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
                        <label>Agence</label>
                        <select name="id_agence" className="form-control" value={formData.id_agence} onChange={handleInputChange} required>
                            <option value="">Sélectionnez une agence</option>
                            {agences.map(a => (
                                <option key={a.id_agence} value={a.id_agence}>{a.libelle_agence}</option>
                            ))}
                        </select>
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
                        <label>Agence</label>
                        <select name="id_agence" className="form-control" value={formData.id_agence} onChange={handleInputChange} required>
                            <option value="">Sélectionnez une agence</option>
                            {agences.map(a => (
                                <option key={a.id_agence} value={a.id_agence}>{a.libelle_agence}</option>
                            ))}
                        </select>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Enregistrer les modifications</button>
                </form>
            )}

            {/* Itinerary Modal */}
            {renderModalOverlay(itineraryModalOpen, () => setItineraryModalOpen(false), `Itinéraire: ${selectedLigne?.Name}`,
                loadingItinerary ? (
                    <div style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Chargement...</div>
                ) : (
                    <div>
                        {ligneStations.length > 0 ? (
                            <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid var(--border-color)', textAlign: 'left' }}>
                                        <th style={{ padding: '0.5rem', width: '50px' }}>Ordre</th>
                                        <th style={{ padding: '0.5rem' }}>Station</th>
                                        <th style={{ padding: '0.5rem', textAlign: 'center' }}>Status</th>
                                        <th style={{ padding: '0.5rem', textAlign: 'right' }}>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {ligneStations.map(ls => (
                                        <tr key={ls.ligne_station_id} style={{ borderBottom: '1px solid var(--border-color)' }}>
                                            <td style={{ padding: '0.5rem' }}>
                                                <input
                                                    type="number"
                                                    defaultValue={ls.ordre}
                                                    onBlur={(e) => {
                                                        if (e.target.value !== String(ls.ordre)) {
                                                            changeOrder(ls.id_station, e.target.value);
                                                        }
                                                    }}
                                                    style={{ width: '50px', background: 'var(--bg-surface)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', padding: '0.25rem', borderRadius: '4px' }}
                                                />
                                            </td>
                                            <td style={{ padding: '0.5rem' }}>{ls.libelle_station}</td>
                                            <td style={{ padding: '0.5rem', textAlign: 'center' }}>
                                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '12px', background: ls.status === 'actif' ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: ls.status === 'actif' ? 'var(--success)' : 'var(--danger)' }}>
                                                    {ls.status}
                                                </span>
                                            </td>
                                            <td style={{ padding: '0.5rem', textAlign: 'right', display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                                {ls.status === 'actif' ? (
                                                    <button onClick={() => toggleStatusLigneStation(ls.id_station, ls.ordre, 'actif')} style={{ color: 'var(--danger)', padding: '0.25rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }} title="Désactiver">
                                                        <Archive size={14} />
                                                    </button>
                                                ) : (
                                                    <>
                                                        <button onClick={() => toggleStatusLigneStation(ls.id_station, ls.ordre, 'inactif')} style={{ color: 'var(--success)', padding: '0.25rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: '4px' }} title="Réactiver">
                                                            <RefreshCw size={14} />
                                                        </button>
                                                        <button onClick={() => removeStationFromLigne(ls.id_station, ls.ordre)} style={{ color: 'var(--danger)', padding: '0.25rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '4px' }} title="Retirer">
                                                            <Trash2 size={14} />
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        ) : (
                            <div style={{ textAlign: 'center', padding: '2rem', color: 'var(--text-secondary)' }}>
                                Aucune station associée à cette ligne. Allez dans Stations pour associer.
                            </div>
                        )}
                    </div>
                )
                , '700px')}
        </div>
    );
}