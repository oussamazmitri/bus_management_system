import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useMessage } from '../context/MessageContext';
import axios from 'axios';
import { LogIn } from 'lucide-react';
import logo from '../assets/logo.png';

export default function Login() {
    const [formData, setFormData] = useState({
        email: '',
        password: ''
    });
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const { login } = useAuth();
    const { showMessage } = useMessage();
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setIsLoading(true);

        try {
            const payload = {
                email: formData.email,
                password: formData.password
            };

            const response = await axios.post('/auth/login', payload);
            
            const userData = [
                response.data.id, 
                response.data.username,
                response.data.role,
                response.data.email,
                'actif',
                response.data.first_time_log_in ? 1 : 0
            ];
            
            login(userData, response.data.token);

            // Redirect based on first_login flag (index 5 in user array)
            if (userData[5] === 1) {
                navigate('/change-password');
            } else {
                navigate('/');
            }
        } catch (err) {
            const errorMsg = err.response?.data?.erreur || err.response?.data?.error || err.response?.data?.message || 'Nom d\'utilisateur ou mot de passe incorrect';
            showMessage("Erreur de connexion", errorMsg, "error");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div style={{ minHeight: '100vh', width: '100vw', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', overflowY: 'auto' }}>
            <div className="glass-panel animate-fade-in" style={{ width: '100%', maxWidth: '440px', padding: '2.5rem', margin: 'auto' }}>
                <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                        <img src={logo} alt="SRTB Bizerte Logo" style={{ width: '80px', height: '80px', borderRadius: '16px', boxShadow: 'var(--shadow-glow)' }} />
                    </div>
                    <h2>Système de Transport</h2>
                    <p style={{ color: 'var(--text-secondary)' }}>Connectez-vous à votre compte</p>
                </div>

                <form onSubmit={handleSubmit}>
                    

                    <div className="form-group">
                        <label>Adresse e-mail</label>
                        <input
                            type="email"
                            name="email"
                            className="form-control"
                            value={formData.email}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <div className="form-group">
                        <label>Mot de passe</label>
                        <input
                            type="password"
                            name="password"
                            className="form-control"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                    </div>

                    <button
                        type="submit"
                        className="btn-primary"
                        style={{ width: '100%', justifyContent: 'center', marginTop: '1rem' }}
                        disabled={isLoading}
                    >
                        {isLoading ? 'Connexion en cours...' : (
                            <>
                                <LogIn size={20} />
                                Se connecter
                            </>
                        )}
                    </button>
                </form>
            </div>
        </div>
    );
}
