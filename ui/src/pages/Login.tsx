import { useState } from 'react';
import { login } from '../services/api';

interface LoginProps {
    onLoginSuccess: () => void;
}

export default function Login({ onLoginSuccess }: LoginProps) {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const data = await login(email, password);
            if (data && data.access_token) {
                localStorage.setItem('auth_token', data.access_token);
                // Retraso minúsculo visual para confirmar el éxito de cara a UX
                setTimeout(() => {
                    onLoginSuccess();
                }, 300);
            } else {
                setError('Respuesta inválida del servidor (sin token)');
            }
        } catch (err: any) {
            console.error("Login Error:", err);
            let msg = err?.message || 'Error de conexión con el servidor (¿Está apagado el backend?)';
            // Prevenir errores de React si el mensaje es un objeto (ej: arrays de validación)
            if (typeof msg === 'object') {
                msg = JSON.stringify(msg);
            }
            if (msg.includes('Failed to fetch')) {
               msg = 'No se pudo conectar al servidor. Verifica que el backend esté corriendo en el puerto 8000.';
            }
            setError(msg);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            backgroundColor: '#ffffff',
            fontFamily: 'Montserrat, sans-serif'
        }}>
            <form onSubmit={handleSubmit} style={{
                width: '100%',
                maxWidth: '400px',
                padding: '40px',
                display: 'flex',
                flexDirection: 'column',
                gap: '24px'
            }}>
                <h1 style={{
                    fontSize: '28px',
                    fontWeight: 700,
                    color: '#000000',
                    margin: 0,
                    marginBottom: '8px'
                }}>Iniciar sesión</h1>

                {error && (
                    <div style={{
                        padding: '12px',
                        backgroundColor: '#fee2e2',
                        color: '#b91c1c',
                        borderRadius: '6px',
                        fontSize: '14px'
                    }}>
                        {error}
                    </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '14px', color: '#1f2937' }}>User/Email</label>
                    <input
                        type="text"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                        style={{
                            padding: '12px',
                            border: '1px solid #d1d5db',
                            borderRadius: '4px',
                            fontSize: '16px',
                            outline: 'none',
                            width: '100%',
                            boxSizing: 'border-box'
                        }}
                    />
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '14px', color: '#1f2937' }}>Contraseña</label>
                    <div style={{ position: 'relative', display: 'flex', alignItems: 'center' }}>
                        <input
                            type={showPassword ? 'text' : 'password'}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            style={{
                                padding: '12px',
                                border: '1px solid #d1d5db',
                                borderRadius: '4px',
                                fontSize: '16px',
                                outline: 'none',
                                width: '100%',
                                boxSizing: 'border-box',
                                paddingRight: '40px'
                            }}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPassword(!showPassword)}
                            style={{
                                position: 'absolute',
                                right: '12px',
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                color: '#9ca3af',
                                padding: 0,
                                display: 'flex',
                                alignItems: 'center'
                            }}
                        >
                            {showPassword ? (
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line></svg>
                            ) : (
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                            )}
                        </button>
                    </div>
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        padding: '14px',
                        backgroundColor: '#ff622d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        fontSize: '16px',
                        fontWeight: 600,
                        cursor: loading ? 'not-allowed' : 'pointer',
                        opacity: loading ? 0.7 : 1,
                        marginTop: '8px'
                    }}
                >
                    {loading ? 'Iniciando...' : 'Iniciar sesión'}
                </button>
            </form>
        </div>
    );
}