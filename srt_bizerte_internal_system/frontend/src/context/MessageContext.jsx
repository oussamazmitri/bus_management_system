import React, { createContext, useState, useContext } from 'react';
import { AlertCircle, CheckCircle, Info, X } from 'lucide-react';

const MessageContext = createContext();

export const MessageProvider = ({ children }) => {
    const [modalConfig, setModalConfig] = useState({
        isOpen: false,
        type: 'info', // 'success', 'error', 'info', 'warning'
        title: '',
        message: ''
    });

    const showMessage = (title, message, type = 'info') => {
        setModalConfig({ isOpen: true, title, message, type });
    };

    const closeMessage = () => {
        setModalConfig((prev) => ({ ...prev, isOpen: false }));
    };

    const getIcon = () => {
        switch (modalConfig.type) {
            case 'error': return <AlertCircle size={24} color="var(--danger)" />;
            case 'success': return <CheckCircle size={24} color="var(--success)" />;
            default: return <Info size={24} color="var(--info)" />;
        }
    };

    return (
        <MessageContext.Provider value={{ showMessage }}>
            {children}
            {modalConfig.isOpen && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 9999, backdropFilter: 'blur(4px)' }} onClick={closeMessage}>
                    <div className="card animate-fade-in" onClick={(e) => e.stopPropagation()} style={{ width: '90%', maxWidth: '400px', padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', border: `1px solid var(--border-color)`, position: 'relative' }}>
                        
                        <button onClick={closeMessage} style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'transparent', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                            <X size={20} />
                        </button>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            {getIcon()}
                            <h3 style={{ margin: 0, fontSize: '1.25rem', color: 'var(--text-primary)' }}>{modalConfig.title}</h3>
                        </div>
                        
                        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                            {modalConfig.message}
                        </p>
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.5rem' }}>
                            <button className={modalConfig.type === 'error' ? 'btn-danger' : modalConfig.type === 'success' ? 'btn-success' : 'btn-primary'} onClick={closeMessage} style={{ padding: '0.5rem 1.5rem' }}>
                                OK
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </MessageContext.Provider>
    );
};

export const useMessage = () => useContext(MessageContext);
