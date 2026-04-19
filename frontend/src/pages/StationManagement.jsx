import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import { useSecurity } from '../context/SecurityContext';
import { Plus, Edit2, Archive, MapPin, Link as LinkIcon, RefreshCw, X, Trash2 } from 'lucide-react';

export default function StationManagement() {
    const { user } = useAuth();
    const { showMessage, showConfirm } = useMessage();
    const { requireVerification } = useSecurity();
    const [stations, setStations] = useState([]);
    const [lignes, setLignes] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState('actif');
    
    // Station Form State
    const [stationFormData, setStationFormData] = useState({
        Libellé_station: '',
        Latitude: '',
        Longitude: ''
    });

    // Link Form State
    const [linkFormData, setLinkFormData] = useState({
        id_station: '',
        id_ligne: '',
        ordre: '',
        direction: 'Aller'
    });

    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showLinkModal, setShowLinkModal] = useState(false);
    const [showEditModal, setShowEditModal] = useState(false);
    const [selectedId, setSelectedId] = useState('');

    const canEdit = user && ['responsable', 'admin'].includes(user[2]);

    const fetchData = React.useCallback(async () => {
        try {
            const token = sessionStorage.getItem('token');
            const [stationRes, ligneRes] = await Promise.all([
                axios.get('/gest_station/get_station', { headers: { Authorization: `Bearer ${token}` } }),
                axios.get('/gest_ligne/get_ligne', { headers: { Authorization: `Bearer ${token}` } })
            ]);
            // Ensure we handle non-array responses gracefully
            const stationsData = Array.isArray(stationRes.data) ? stationRes.data : [];
            const lignesData = Array.isArray(ligneRes.data) ? ligneRes.data : [];
            
            if (!Array.isArray(stationRes.data)) {
                console.error("Backend error for stations:", stationRes.data);
                showMessage("Erreur", stationRes.data['Erreur DB'] || 'Erreur format stations', 'error');
            }
            
            setStations(stationsData);
            setLignes(lignesData);
        } catch {
            showMessage("Erreur", 'Erreur lors du chargement des données', 'error');
        } finally {
            setLoading(false);
        }
    }, [showMessage]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const handleStationInputChange = (e) => {
        setStationFormData({ ...stationFormData, [e.target.name]: e.target.value });
    };

    const handleLinkInputChange = (e) => {
        setLinkFormData({ ...linkFormData, [e.target.name]: e.target.value });
    };

    const resetStationForm = () => {
        setStationFormData({ Libellé_station: '', Latitude: '', Longitude: '' });
        setSelectedId('');
        setShowCreateModal(false);
        setShowEditModal(false);
    };

    const resetLinkForm = () => {
        setLinkFormData({ id_station: '', id_ligne: '', ordre: '', direction: 'Aller' });
        setShowLinkModal(false);
    };

    // --- ACTIONS ---

    const handleCreateStation = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            // Sanitize: Convert empty strings to null for the backend
            const sanitizedData = {
                ...stationFormData,
                Latitude: stationFormData.Latitude === '' ? null : stationFormData.Latitude,
                Longitude: stationFormData.Longitude === '' ? null : stationFormData.Longitude
            };
            await axios.post('/gest_station/ajouter_station', sanitizedData, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", 'Station ajoutée avec succès !', "success");
            resetStationForm();
            fetchData();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de la création', 'error');
        }
    };

    const handleEditStation = async (e) => {
        e.preventDefault();
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                // Sanitize: Convert empty strings to null
                const lat = stationFormData.Latitude === '' ? null : stationFormData.Latitude;
                const lng = stationFormData.Longitude === '' ? null : stationFormData.Longitude;
                
                await axios.put(`/gest_station/modifier_station/${selectedId}`, {
                    Libellé: stationFormData.Libellé_station,
                    Latitude: lat,
                    Longitude: lng
                }, { headers: { Authorization: `Bearer ${token}` } });
                showMessage("Succès", 'Station modifiée avec succès !', "success");
                resetStationForm();
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de la modification', 'error');
            }
        });
    };

    const handleLinkStation = async (e) => {
        e.preventDefault();
        const token = sessionStorage.getItem('token');
        try {
            const payload = { ...linkFormData };
            if (payload.ordre === '') delete payload.ordre;
            
            await axios.post('/gest_station/ajouter_station_into_ligne', payload, {
                headers: { Authorization: `Bearer ${token}` }
            });
            showMessage("Succès", 'Station associée à la ligne avec succès !', "success");
            resetLinkForm();
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de l\'association', 'error');
        }
    };

    const toggleArchive = async (id, currentStatus) => {
        const targetStatus = currentStatus === 'actif' ? 'inactif' : 'actif';
        const confirmed = await showConfirm(
            targetStatus === 'inactif' ? "Archivage" : "Réactivation",
            `Voulez-vous vraiment ${targetStatus === 'inactif' ? 'archiver' : 'réactiver'} cette station ?`
        );
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.put(`/gest_station/archive_station/${id}`, { status: targetStatus }, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", targetStatus === 'actif' ? 'Station réactivée avec succès' : 'Station archivée avec succès', "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || 'Erreur lors de l\'archivage', 'error');
            }
        });
    };

    const deleteStation = async (id) => {
        const confirmed = await showConfirm("Suppression", "Voulez-vous vraiment supprimer cette station définitivement ?");
        if (!confirmed) return;
        requireVerification(async () => {
            const token = sessionStorage.getItem('token');
            try {
                await axios.delete(`/gest_station/supprimer_station/${id}`, {
                    headers: { Authorization: `Bearer ${token}` }
                });
                showMessage("Succès", "Station supprimée avec succès", "success");
                fetchData();
            } catch (err) {
                showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || err.response?.data?.['Erreur DB'] || "Erreur lors de la suppression", "error");
            }
        });
    };

    const startEdit = (station) => {
        setStationFormData({
            Libellé_station: station.libelle_station,
            Latitude: station.latitude,
            Longitude: station.logitude
        });
        setSelectedId(station.station_id);
        setShowEditModal(true);
    };

    // Filtering
    const safeStations = Array.isArray(stations) ? stations : [];
    const activeStations = safeStations.filter(s => s.status !== 'inactif');
    const archivedStations = safeStations.filter(s => s.status === 'inactif');
    const displayStations = activeTab === 'actif' ? activeStations : archivedStations;

    // Render Modal Helpers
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
                    <h2>Gestion des Stations</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Consultez et gérez les arrêts et stations.</p>
                </div>
                {canEdit && (
                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button className="btn-secondary" onClick={() => setShowLinkModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <LinkIcon size={18} /> Associer à une Ligne
                        </button>
                        <button className="btn-primary" onClick={() => setShowCreateModal(true)} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            <Plus size={18} /> Nouvelle Station
                        </button>
                    </div>
                )}
            </div>

            {/* Tabs */}
            <div style={{ display: 'flex', gap: '1rem', marginBottom: '2rem', borderBottom: '1px solid var(--border-color)' }}>
                <button 
                    onClick={() => setActiveTab('actif')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'actif' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'actif' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'actif' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Stations Actives ({activeStations.length})
                </button>
                <button 
                    onClick={() => setActiveTab('archived')} 
                    style={{ padding: '0.75rem 1.5rem', background: 'none', border: 'none', borderBottom: activeTab === 'archived' ? '2px solid var(--primary)' : '2px solid transparent', color: activeTab === 'archived' ? 'var(--primary)' : 'var(--text-secondary)', fontWeight: activeTab === 'archived' ? 600 : 400, cursor: 'pointer', transition: 'all 0.2s' }}
                >
                    Stations Archivées ({archivedStations.length})
                </button>
            </div>

            {/* List */}
            <div className="card animate-fade-in">
                {loading ? (
                    <div style={{ padding: '2rem', textAlign: 'center', color: 'var(--text-secondary)' }}>Chargement des stations...</div>
                ) : (
                    <div className="table-container">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Nom Station</th>
                                    <th>Position</th>
                                    {canEdit && <th style={{ textAlign: 'right' }}>Actions</th>}
                                </tr>
                            </thead>
                            <tbody>
                                {displayStations.length > 0 ? (
                                    displayStations.map((station) => (
                                        <tr key={station.station_id}>
                                            <td style={{ color: 'var(--text-secondary)' }}>#{station.station_id}</td>
                                            <td><span style={{ fontWeight: 600 }}>{station.libelle_station}</span></td>
                                            <td style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                                                <MapPin size={14} style={{ display: 'inline', marginRight: '4px' }} />
                                                {station.latitude ?? 'N/A'}, {station.logitude ?? 'N/A'}
                                            </td>
                                            {canEdit && (
                                                <td style={{ textAlign: 'right', display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                                                    {activeTab === 'actif' ? (
                                                        <>
                                                            <button onClick={() => startEdit(station)} style={{ color: 'var(--info)', padding: '0.5rem', background: 'rgba(14, 165, 233, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Modifier Infos Station">
                                                                <Edit2 size={16} />
                                                            </button>
                                                            <button onClick={() => toggleArchive(station.station_id, station.status || 'actif')} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Archiver">
                                                                <Archive size={16} />
                                                            </button>
                                                            <button onClick={() => deleteStation(station.station_id)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
                                                                <Trash2 size={16} />
                                                            </button>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <button onClick={() => toggleArchive(station.station_id, 'inactif')} style={{ color: 'var(--success)', padding: '0.5rem', background: 'rgba(34, 197, 94, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Réactiver">
                                                                <RefreshCw size={16} />
                                                            </button>
                                                            <button onClick={() => deleteStation(station.station_id)} style={{ color: 'var(--danger)', padding: '0.5rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: 'var(--radius-sm)' }} title="Supprimer Définitivement">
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
                                        <td colSpan={canEdit ? 4 : 3} style={{ textAlign: 'center', color: 'var(--text-secondary)', padding: '2rem' }}>
                                            Aucune station trouvée.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modals */}
            {/* Create Station Modal */}
            {renderModalOverlay(showCreateModal, resetStationForm, "Nouvelle Station", 
                <form onSubmit={handleCreateStation} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Nom de la Station</label>
                        <input type="text" name="Libellé_station" className="form-control" value={stationFormData.Libellé_station} onChange={handleStationInputChange} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Latitude</label>
                            <input type="number" step="any" name="Latitude" className="form-control" value={stationFormData.Latitude} onChange={handleStationInputChange} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Longitude</label>
                            <input type="number" step="any" name="Longitude" className="form-control" value={stationFormData.Longitude} onChange={handleStationInputChange} />
                        </div>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Créer Station</button>
                </form>
            )}

            {/* Edit Station Modal */}
            {renderModalOverlay(showEditModal, resetStationForm, "Modifier la Station", 
                <form onSubmit={handleEditStation} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Nom de la Station</label>
                        <input type="text" name="Libellé_station" className="form-control" value={stationFormData.Libellé_station} onChange={handleStationInputChange} required />
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Latitude</label>
                            <input type="number" step="any" name="Latitude" className="form-control" value={stationFormData.Latitude} onChange={handleStationInputChange} />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Longitude</label>
                            <input type="number" step="any" name="Longitude" className="form-control" value={stationFormData.Longitude} onChange={handleStationInputChange} />
                        </div>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Enregistrer les modifications</button>
                </form>
            )}

            {/* Link Station to Ligne Modal */}
            {renderModalOverlay(showLinkModal, resetLinkForm, "Associer à une Ligne", 
                <form onSubmit={handleLinkStation} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Station (Active)</label>
                        <select name="id_station" className="form-control" value={linkFormData.id_station} onChange={handleLinkInputChange} required>
                            <option value="">Sélectionner une station</option>
                            {activeStations.map(s => (
                                <option key={s.station_id} value={s.station_id}>{s.libelle_station}</option>
                            ))}
                        </select>
                    </div>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Ligne</label>
                        <select name="id_ligne" className="form-control" value={linkFormData.id_ligne} onChange={handleLinkInputChange} required>
                            <option value="">Sélectionner une ligne</option>
                            {lignes.map(l => (
                                <option key={l.ligne_ID} value={l.ligne_ID}>{l.Name}</option>
                            ))}
                        </select>
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Ordre (optionnel)</label>
                            <input type="number" name="ordre" className="form-control" value={linkFormData.ordre} onChange={handleLinkInputChange} min="1" />
                        </div>
                        <div className="form-group" style={{ marginBottom: 0 }}>
                            <label>Direction</label>
                            <select name="direction" className="form-control" value={linkFormData.direction} onChange={handleLinkInputChange} required>
                                <option value="Aller">Aller</option>
                                <option value="Retour">Retour</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }}>Associer Station</button>
                </form>
            )}
        </div>
    );
}
