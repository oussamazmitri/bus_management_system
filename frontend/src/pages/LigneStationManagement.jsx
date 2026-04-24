import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, RefreshCw, Trash2, MapPin, X } from 'lucide-react';

export default function LigneStationManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();

    const [associations, setAssociations] = useState([]);
    const [lignes, setLignes] = useState([]);
    const [stations, setStations] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('actif');

    // Form State
    const [formData, setFormData] = useState({ id_ligne: '', id_station: '', ordre: '' });

    // Modals
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    
    // For editing order
    const [selectedAssociation, setSelectedAssociation] = useState(null);
    const [newOrdre, setNewOrdre] = useState('');

    const [searchQuery, setSearchQuery] = useState('');

    const canEdit = user && ['admin', 'responsable'].includes(user[2]);

    const fetchData = React.useCallback(async () => {
        try {
            const token = sessionStorage.getItem('token');
            const [resAssoc, resLignes, resStations] = await Promise.all([
                axios.get('/gest_ligne_station/get_ligne_station', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('/gest_ligne/get_ligne', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('/gest_station/get_station', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            
            setAssociations(resAssoc.data || []);
            setLignes(resLignes.data || []);
            setStations(resStations.data || []);
            setLoading(false);
        } catch {
            showMessage("Erreur", "Données non chargées correctement.", "error");
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        fetchData();
    }, [fetchData]);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            await axios.post('/gest_ligne_station/ajouter_station_into_ligne', {
                id_ligne: parseInt(formData.id_ligne),
                id_station: parseInt(formData.id_station),
                ordre: formData.ordre ? parseInt(formData.ordre) : null
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", "Station ajoutée à la ligne avec succès.", "success");
            setFormData({ id_ligne: '', id_station: '', ordre: '' });
            setIsAddModalOpen(false);
            fetchData();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'ajout", "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne_station/modifier_ligne_station_ordre/${selectedAssociation.id_ligne}/${selectedAssociation.id_station}`, {
                    new_ordre: parseInt(newOrdre)
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Ordre modifié avec succès.", "success");
                setIsEditModalOpen(false);
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de la modification", "error");
            }
        });
    };

    const toggleArchive = async (assoc, currentStatus) => {
        const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        const confirmed = await showConfirm(
            targetStatus === 'inactif' ? "Archivage" : "Réactivation",
            `Voulez-vous vraiment ${targetStatus === 'inactif' ? 'archiver' : 'réactiver'} cette association ?`
        );
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_ligne_station/archive_ligne_station/${assoc.id_ligne}/${assoc.id_station}/${assoc.ordre}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'actif' ? 'Association réactivée' : 'Association archivée', "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'archivage", "error");
            }
        });
    };

    const deleteAssociation = async (assoc) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer définitivement cette association Ligne-Station ? (Action irréversible)");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_ligne_station/supprimer_association/${assoc.id_ligne}/${assoc.id_station}/${assoc.ordre}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Association supprimée avec succès.", "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.error || "Erreur lors de la suppression", "error");
            }
        });
    };

    const startEdit = (assoc) => {
        setSelectedAssociation(assoc);
        setNewOrdre(assoc.ordre.toString());
        setIsEditModalOpen(true);
    };

    // Filtering
    const safeAssoc = Array.isArray(associations) ? associations : [];
    
    // Client-side search and filter
    const searchedAssoc = safeAssoc.filter(a => {
        if (!searchQuery) return true;
        const q = searchQuery.toLowerCase();
        return (a.libelle_ligne && a.libelle_ligne.toLowerCase().includes(q)) || 
               (a.libelle_station && a.libelle_station.toLowerCase().includes(q)) ||
               a.id_ligne.toString().includes(q) ||
               a.id_station.toString().includes(q);
    });

    const activeAssoc = searchedAssoc.filter(a => a.status !== 'inactif');
    const archivedAssoc = searchedAssoc.filter(a => a.status === 'inactif');
    const displayAssociations = activeTab === 'actif' ? activeAssoc : archivedAssoc;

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
                    <h2>Lignes & Stations Intégrales</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Vue globale et matrice de gestion des intersections du réseau.</p>
                </div>
                {canEdit && (
                    <button className="btn-primary" onClick={() => { setFormData({ id_ligne: '', id_station: '', ordre: '' }); setIsAddModalOpen(true); }} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Plus size={18} /> Associer Station / Ligne
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
                <button 
                    onClick={() => setActiveTab('actif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'actif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'actif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'actif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Associations Actives ({activeAssoc.length})
                </button>
                <button 
                    onClick={() => setActiveTab('inactif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'inactif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'inactif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'inactif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Archives ({archivedAssoc.length})
                </button>
            </div>

            <div className="card animate-fade-in">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
                    <h3 style={{ margin: 0 }}>Graphe Synoptique</h3>
                    <div style={{ display: 'flex', alignItems: 'center', background: 'var(--bg-secondary)', border: '1px solid var(--border-color)', borderRadius: 'var(--radius-md)', padding: '0.25rem 0.5rem' }}>
                        <input 
                            type="text" 
                            placeholder="Rechercher (Ligne, Station)..." 
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            style={{ background: 'transparent', border: 'none', color: 'var(--text-primary)', padding: '0.5rem', outline: 'none', width: '260px' }}
                        />
                    </div>
                </div>

                {loading ? (
                    <div>Chargement des associations...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Ligne</th>
                                    <th>Station</th>
                                    <th>Ordre</th>
                                    <th>Statut</th>
                                    {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {displayAssociations && displayAssociations.length > 0 ? (
                                    displayAssociations.map((assoc) => (
                                        <tr key={assoc.ligne_station_id || `${assoc.id_ligne}-${assoc.id_station}-${assoc.ordre}`} style={{ opacity: activeTab === 'inactif' ? 0.7 : 1 }}>
                                            <td><span style={{ fontWeight: 600, color: 'var(--primary)' }}>({assoc.id_ligne})</span> {assoc.libelle_ligne}</td>
                                            <td><span style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>({assoc.id_station})</span> {assoc.libelle_station}</td>
                                            <td><span className="badge badge-responsable">Étape {assoc.ordre}</span></td>
                                            <td>
                                                <span style={{ fontSize: '0.75rem', padding: '0.2rem 0.5rem', borderRadius: '12px', background: (!assoc.status || assoc.status === 'actif') ? 'rgba(16, 185, 129, 0.1)' : 'rgba(239, 68, 68, 0.1)', color: (!assoc.status || assoc.status === 'actif') ? 'var(--success)' : 'var(--danger)' }}>
                                                    {assoc.status || 'actif'}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'actif' ? (
                                                        <>
                                                            <button onClick={() => startEdit(assoc)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Déplacer l'ordre">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(assoc, assoc.status || 'actif')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver la connexion">
                                                                <Archive size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => toggleArchive(assoc, 'inactif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver la connexion">
                                                                <RefreshCw size={16} />
                                                            </button>
                                                            <button onClick={() => deleteAssociation(assoc)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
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
                                        <td colSpan={canEdit ? 4 : 3} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                                            Aucune association trouvée dans cette vue.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add Modal */}
            {renderModalOverlay(isAddModalOpen, () => setIsAddModalOpen(false), <><MapPin size={20} /> Nouvelle Association Ligne-Station</>, (
                <form onSubmit={handleAddSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Sélectionner la Ligne</label>
                        <select name="id_ligne" className="form-control" value={formData.id_ligne} onChange={handleInputChange} required>
                            <option value="">-- Choisir une Ligne --</option>
                            {lignes.map(l => (
                                <option key={l.ligne_ID} value={l.ligne_ID}>{l.Name}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Sélectionner la Station</label>
                        <select name="id_station" className="form-control" value={formData.id_station} onChange={handleInputChange} required>
                            <option value="">-- Choisir une Station --</option>
                            {stations.map(s => (
                                <option key={s.station_id} value={s.station_id}>{s.libelle_station}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Ordre (optionnel)</label>
                        <input type="number" min="1" placeholder="Ex: 3" name="ordre" className="form-control" value={formData.ordre} onChange={handleInputChange} />
                        <small style={{ color: 'var(--text-secondary)' }}>Si laissé vide, prendra la prochaine place séquentielle.</small>
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Ajouter</button>
                        <button type="button" className="btn-secondary" onClick={() => setIsAddModalOpen(false)}>Annuler</button>
                    </div>
                </form>
            ))}

            {/* Edit Modal (Order Update) */}
            {renderModalOverlay(isEditModalOpen, () => setIsEditModalOpen(false), <><Edit2 size={20} /> Changer l'Ordre dans la Ligne</>, (
                <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                    <p style={{ margin: 0, fontWeight: 500, color: 'var(--text-primary)' }}>
                        Ligne: {selectedAssociation?.libelle_ligne} <br/>
                        Station: {selectedAssociation?.libelle_station}
                    </p>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Nouvel Ordre de la Station</label>
                        <input type="number" min="1" className="form-control" value={newOrdre} onChange={(e) => setNewOrdre(e.target.value)} required />
                    </div>
                    <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                        <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }}>Mettre à L'ordre</button>
                        <button type="button" className="btn-secondary" onClick={() => setIsEditModalOpen(false)}>Annuler</button>
                    </div>
                </form>
            ))}
        </div>
    );
}
