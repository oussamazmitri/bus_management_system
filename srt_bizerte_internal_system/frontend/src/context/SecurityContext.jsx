import React, { createContext, useContext, useState } from 'react';
import axios from 'axios';
import { useAuth } from './AuthContext';
import { useMessage } from './MessageContext';
import { Shield, X, Lock } from 'lucide-react';

const SecurityContext = createContext();

export const useSecurity = () => useContext(SecurityContext);

export const SecurityProvider = ({ children }) => {
    const { user } = useAuth();
    const { showMessage } = useMessage();
    const [isOpen, setIsOpen] = useState(false);
    const [pendingAction, setPendingAction] = useState(null);
    const [password, setPassword] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);

    const requireVerification = (callback) => {
        setPendingAction(() => callback);
        setIsOpen(true);
        setPassword('');
    };

    const handleVerify = async (e) => {
        e.preventDefault();
        setIsVerifying(true);

        try {
            // Verify by attempting to login with current email and provided password
            const email = user[3]; // From AuthContext user array (index 3 is email)
            await axios.post('/auth/login', { email, password });
            
            // If successful, execute the pending action
            if (pendingAction) {
                await pendingAction();
            }
            setIsOpen(false);
            setPendingAction(null);
        } catch (err) {
            showMessage("Erreur de sécurité", "Mot de passe incorrect. Action annulée.", "error");
        } finally {
            setIsVerifying(false);
        }
    };

    return (
        <SecurityContext.Provider value={{ requireVerification }}>
            {children}
            {isOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 10000, backdropFilter: 'blur(8px)' }}>
                    <div className="card animate-fade-in" style={{ width: '90%', maxWidth: '400px', padding: '2rem', position: 'relative', border: '1px solid var(--accent-primary)' }}>
                        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
                            <div style={{ display: 'inline-flex', background: 'rgba(243, 101, 35, 0.1)', color: 'var(--accent-primary)', padding: '1rem', borderRadius: '50%', marginBottom: '1rem' }}>
                                <Shield size={32} />
                            </div>
                            <h3 style={{ margin: 0 }}>Vérification de sécurité</h3>
                            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.5rem' }}>
                                Veuillez confirmer votre mot de passe pour continuer cette action sensible.
                            </p>
                        </div>

                        <form onSubmit={handleVerify}>
                            <div className="form-group">
                                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                    <Lock size={14} /> Mot de passe
                                </label>
                                <input 
                                    type="password" 
                                    className="form-control" 
                                    value={password} 
                                    onChange={(e) => setPassword(e.target.value)}
                                    autoFocus
                                    required 
                                />
                            </div>
                            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
                                <button type="submit" className="btn-primary" style={{ flex: 1, justifyContent: 'center' }} disabled={isVerifying}>
                                    {isVerifying ? 'Vérification...' : 'Confirmer'}
                                </button>
                                <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)} disabled={isVerifying}>
                                    Annuler
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </SecurityContext.Provider>
    );
};
