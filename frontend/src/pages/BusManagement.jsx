import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, RefreshCw, X, Trash2 } from 'lucide-react';

export default function BusManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();
    const [buses, setBuses] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('actif');

    // Form State
    const [formData, setFormData] = useState({ matricule: '', type_bus: '', modele: '', etat: 'fonctionnel' });
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    const canEdit = user && ['responsable', 'admin'].includes(user[2]);

    const fetchBuses = React.useCallback(async () => {
        try {
            const token = sessionStorage.getItem('token');
            const res = await axios.get('/gest_bus/get_bus', {
                headers: { Authorization: `Bearer ${token}` }
            });
            const data = Array.isArray(res.data) ? res.data : [];
            if (!Array.isArray(res.data)) {
                showMessage("Erreur", res.data['Erreur DB'] || 'Erreur format bus', "error");
            }
            setBuses(data);
        } catch {
            showMessage("Erreur", "Erreur lors du chargement des bus", "error");
        } finally {
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        fetchBuses();
    }, [fetchBuses]);

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const resetForm = () => {
        setFormData({ matricule: '', type_bus: '', modele: '', etat: 'fonctionnel' });
        setSelectedId('');
        setShowCreateModal(false);
        setShowEditModal(false);
    };

    const handleCreateSubmit = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            await axios.post('/gest_bus/ajouter_bus', formData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", "Bus ajouté avec succès !", "success");
            resetForm();
            fetchBuses();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de la création", "error");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_bus/modifier_bus/${selectedId}`, {
                    new_type: formData.type_bus,
                    new_modele: formData.modele,
                    new_etat: formData.etat
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", "Bus modifié avec succès !", "success");
                resetForm();
                fetchBuses();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de la modification", "error");
            }
        });
    };

    const startEdit = (bus) => {
        setFormData({ matricule: bus.matricule, type_bus: bus.type, modele: bus.model, etat: bus.etat });
        setSelectedId(bus.id);
        setShowEditModal(true);
    };

    const toggleArchive = async (id, currentStatus) => {
        const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        const confirmed = await showConfirm(
            targetStatus === 'inactif' ? "Archivage" : "Réactivation",
            `Voulez-vous vraiment ${targetStatus === 'inactif' ? 'archiver' : 'réactiver'} ce bus ?`
        );
        if (!confirmed) return;
        
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_bus/archive_bus/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'actif' ? 'Bus réactivé avec succès' : 'Bus archivé avec succès', "success");
                fetchBuses();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors de l'archivage", "error");
            }
        });
    };

    const deleteBus = async (id) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer ce bus définitivement ?");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_bus/supprimer_bus/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Bus supprimé avec succès", "success");
                fetchBuses();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || err.response?.data?.['Erreur DB'] || "Erreur lors de la suppression", "error");
            }
        });
    };

    // Filtering
    const safeBuses = Array.isArray(buses) ? buses : [];
    const activeBuses = safeBuses.filter(b => b.status !== 'inactif');
    const archivedBuses = safeBuses.filter(b => b.status === 'inactif');
    const displayBuses = activeTab === 'actif' ? activeBuses : archivedBuses;

    const renderModalOverlay = (isOpen, onClose, title, children) => {
        if (!isOpen) return null;
        return (
            <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }} onClick={onClose}>
                <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2rem', position: 'relative' }} onClick={e => e.stopPropagation()}>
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
                    <h2>Gestion des Bus</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Consultez et gérez la flotte de bus.</p>
                </div>
                {canEdit && (
                    <button className="btn-primary" onClick={() => setShowCreateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <Plus size={18} /> Nouveau Bus
                    </button>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
                <button 
                    onClick={() => setActiveTab('actif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'actif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'actif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'actif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Bus Actifs ({activeBuses.length})
                </button>
                <button 
                    onClick={() => setActiveTab('archived')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'archived' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'archived' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'archived' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Bus Archivés ({archivedBuses.length})
                </button>
            </div>

            <div className="card animate-fade-in">
                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Chargement des bus...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>Matricule</th>
                                    <th>Type</th>
                                    <th>Modèle</th>
                                    <th>État</th>
                                    {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {displayBuses.length > 0 ? (
                                    displayBuses.map((bus) => (
                                        <tr key={bus.matricule}>
                                            <td><span style={{ fontWeight: 600 }}>{bus.matricule}</span></td>
                                            <td>{bus.type}</td>
                                            <td>{bus.model}</td>
                                            <td>
                                                <span className={`badge badge-${bus.etat === 'fonctionnel' ? 'admin' : (bus.etat === 'hors_service' ? 'archive' : 'responsable')}`}>
                                                    {bus.etat.replace('_', ' ')}
                                                </span>
                                            </td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'actif' ? (
                                                        <>
                                                            <button onClick={() => startEdit(bus)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(bus.id, bus.status || 'actif')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver">
                                                                <Archive size={16} />
                                                            </button>
                                                            <button onClick={() => deleteBus(bus.id)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => toggleArchive(bus.id, 'inactif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver">
                                                                <RefreshCw size={16} />
                                                            </button>
                                                            <button onClick={() => deleteBus(bus.id)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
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
                                        <td colSpan={canEdit ? 4 : 3} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>Aucun bus trouvé.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Create Modal */}
            {renderModalOverlay(showCreateModal, resetForm, "Nouveau Bus", 
                <form onSubmit={handleCreateSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Matricule</label>
                        <input type="text" name="matricule" className="form-control" value={formData.matricule} onChange={handleInputChange} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Type de Bus</label>
                            <input type="text" name="type_bus" className="form-control" value={formData.type_bus} onChange={handleInputChange} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Modèle</label>
                            <input type="text" name="modele" className="form-control" value={formData.modele} onChange={handleInputChange} required />
                        </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>État du Véhicule</label>
                        <select name="etat" className="form-control" value={formData.etat} onChange={handleInputChange} required>
                            <option value="fonctionnel">Fonctionnel</option>
                            <option value="panne">Panne</option>
                            <option value="en_maitenance">En Maintenance</option>
                            <option value="hors_service">Hors Service (Archivé)</option>
                            <option value="en_attente">En Attente</option>
                        </select>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Créer Bus</button>
                </form>
            )}

            {/* Edit Modal */}
            {renderModalOverlay(showEditModal, resetForm, "Modifier le Bus", 
                <form onSubmit={handleEditSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Matricule (Non modifiable)</label>
                        <input type="text" name="matricule" className="form-control" value={formData.matricule} onChange={handleInputChange} required disabled />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Type de Bus</label>
                            <input type="text" name="type_bus" className="form-control" value={formData.type_bus} onChange={handleInputChange} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Modèle</label>
                            <input type="text" name="modele" className="form-control" value={formData.modele} onChange={handleInputChange} required />
                        </div>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>État du Véhicule</label>
                        <select name="etat" className="form-control" value={formData.etat} onChange={handleInputChange} required>
                            <option value="fonctionnel">Fonctionnel</option>
                            <option value="panne">Panne</option>
                            <option value="en_maitenance">En Maintenance</option>
                            <option value="hors_service">Hors Service (Archivé)</option>
                            <option value="en_attente">En Attente</option>
                        </select>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Enregistrer les modifications</button>
                </form>
            )}
        </div>
    );
}
