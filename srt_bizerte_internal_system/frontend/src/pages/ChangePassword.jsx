import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import axios from 'axios';
import { Lock, Save, KeyRound, AlertCircle } from 'lucide-react';

export default function ChangePassword() {
    const { user, login } = useAuth();
    const { showMessage } = useMessage();
    const navigate = useNavigate();

    const [passwords, setPasswords] = useState({
        old_password: '',
        new_password: '',
        confirm_password: ''
    });
    const [isLoading, setIsLoading] = useState(false);

    const handleChange = (e) => {
        setPasswords({ ...passwords, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (passwords.new_password !== passwords.confirm_password) {
            showMessage("Erreur", "Les nouveaux mots de passe ne correspondent pas.", "error");
            return;
        }

        if (passwords.new_password.length < 6) {
            showMessage("Erreur", "Le nouveau mot de passe doit comporter au moins 6 caractères.", "error");
            return;
        }

        setIsLoading(true);
        try {
            const payload = {
                user_id: user[0],
                username: user[1],
                role: user[2],
                old_password: passwords.old_password,
                new_password: passwords.new_password
            };

            await axios.post('/auth/change_password', payload);
            
            // Re-login to update local state (especially first_login flag)
            // Since we successfully changed it, we know first_login is now 0 in DB
            const updatedUser = [...user];
            updatedUser[5] = 0; // update first_login locally
            login(updatedUser, localStorage.getItem('token'));
            
            showMessage("Succès", "Mot de passe mis à jour avec succès !", "success");
            navigate('/');
        } catch (err) {
            showMessage("Erreur", err.response?.data?.erreur || err.response?.data?.error || "Erreur lors du changement de mot de passe", "error");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '80vh' }}>
            <div className="card animate-fade-in" style={{ width: '100%', maxWidth: '500px', padding: '2.5rem' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ display: 'inline-flex', background: 'rgba(243, 101, 35, 0.1)', color: 'var(--accent-primary)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
                        <KeyRound size={32} />
                    </div>
                    <h2>Changer de mot de passe</h2>
                    <p style={{ color: 'var(--text-secondary)', marginTop: '0.5rem' }}>
                        C'est votre première connexion. Pour sécuriser votre compte, veuillez modifier votre mot de passe par défaut.
                    </p>
                </div>

                <div style={{ background: 'rgba(243, 101, 35, 0.05)', border: '1px solid rgba(243, 101, 35, 0.2)', padding: '1rem', borderRadius: 'var(--radius-md)', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem' }}>
                    <AlertCircle size={20} color="var(--accent-primary)" style={{ flexShrink: 0 }} />
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', margin: 0 }}>
                        Choisissez un mot de passe robuste que vous n'utilisez pas ailleurs.
                    </p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Mot de passe actuel</label>
                        <div style={{ position: 'relative' }}>
                            <input 
                                type="password" 
                                name="old_password" 
                                className="form-control" 
                                value={passwords.old_password} 
                                onChange={handleChange} 
                                required 
                            />
                        </div>
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Nouveau mot de passe</label>
                        <input 
                            type="password" 
                            name="new_password" 
                            className="form-control" 
                            value={passwords.new_password} 
                            onChange={handleChange} 
                            required 
                        />
                    </div>

                    <div className="form-group" style={{ marginBottom: 0 }}>
                        <label>Confirmer le nouveau mot de passe</label>
                        <input 
                            type="password" 
                            name="confirm_password" 
                            className="form-control" 
                            value={passwords.confirm_password} 
                            onChange={handleChange} 
                            required 
                        />
                    </div>

                    <button type="submit" className="btn-primary" style={{ marginTop: '1rem', justifyContent: 'center' }} disabled={isLoading}>
                        <Save size={18} />
                        {isLoading ? 'Mise à jour...' : 'Enregistrer le mot de passe'}
                    </button>
                </form>
            </div>
        </div>
    );
}
