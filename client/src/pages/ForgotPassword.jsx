import React, { useState } from 'react';
import { Link } from 'react-router-dom';

function ForgotPassword() {
    const [email, setEmail] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');
        setLoading(true);

        try {
            const response = await fetch('http://localhost:5000/api/forgot_password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const data = await response.json();

            if (response.ok) {
                setMessage(data.message);
            } else {
                setError(data.error || 'Request failed');
            }
        } catch (err) {
            setError('Connection error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{
            margin: 0,
            fontFamily: "'Segoe UI', sans-serif",
            background: 'linear-gradient(135deg, #0f172a, #1e293b)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            height: '100vh',
            color: 'white'
        }}>
            <style>
                {`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .recovery-container {
                    background: #1e293b;
                    padding: 40px;
                    width: 400px;
                    border-radius: 24px;
                    box-shadow: 0 20px 50px rgba(0,0,0,0.5);
                    animation: fadeIn 0.8s ease;
                }
                .btn-submit {
                    width: 100%;
                    padding: 14px;
                    margin-top: 20px;
                    border-radius: 12px;
                    border: none;
                    background: #38bdf8;
                    color: white;
                    font-size: 16px;
                    font-weight: bold;
                    cursor: pointer;
                    transition: 0.3s;
                }
                .btn-submit:hover { opacity: 0.9; transform: translateY(-1px); }
                .btn-submit:disabled { background: #64748b; cursor: not-allowed; }
                
                input.recovery-input {
                    width: 100%;
                    padding: 14px;
                    margin: 10px 0;
                    border-radius: 12px;
                    border: 1px solid #334155;
                    outline: none;
                    font-size: 15px;
                    background: #0f172a;
                    color: white;
                }
                `}
            </style>

            <div className="recovery-container">
                <h2 style={{ textAlign: 'center', marginBottom: '15px', fontSize: '1.8rem' }}>Recover Password</h2>
                <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px', marginBottom: '25px' }}>
                    Enter your email address and we'll send you a link to reset your password.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="email"
                        className="recovery-input"
                        placeholder="Email Address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                    />

                    <button type="submit" className="btn-submit" disabled={loading}>
                        {loading ? 'Sending...' : 'Send Reset Link'}
                    </button>
                </form>

                {message && <div style={{ color: '#10b981', textAlign: 'center', marginTop: '20px', fontSize: '14px', background: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '10px' }}>{message}</div>}
                {error && <div style={{ color: '#ef4444', textAlign: 'center', marginTop: '20px', fontSize: '14px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '10px' }}>{error}</div>}

                <div style={{ textAlign: 'center', marginTop: '25px' }}>
                    <Link to="/login" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '14px' }}>
                        ← Back to Login
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default ForgotPassword;
