import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';

function ResetPassword() {
    const [searchParams] = useSearchParams();
    const token = searchParams.get('token');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');
        setError('');

        if (password !== confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch('http://localhost:5000/api/reset_password', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token, password })
            });

            const data = await response.json();

            if (response.ok) {
                setMessage("Password updated successfully! Redirecting to login...");
                setTimeout(() => navigate('/login'), 2500);
            } else {
                setError(data.error || 'Reset failed');
            }
        } catch (err) {
            setError('Connection error. Please try again.');
        } finally {
            setLoading(false);
        }
    };

    if (!token) {
        return (
            <div style={{ padding: '50px', color: 'white', textAlign: 'center' }}>
                <h2>Invalid Reset Link</h2>
                <p>Please request a new link from the forgot password page.</p>
            </div>
        );
    }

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
                .reset-container {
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
                    background: #22c55e;
                    color: white;
                    font-size: 16px;
                    font-weight: bold;
                    cursor: pointer;
                    transition: 0.3s;
                }
                input.reset-input {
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

            <div className="reset-container">
                <h2 style={{ textAlign: 'center', marginBottom: '15px', fontSize: '1.8rem' }}>Reset Password</h2>
                <p style={{ textAlign: 'center', color: '#94a3b8', fontSize: '14px', marginBottom: '25px' }}>
                    Enter your new password below to regain access to your account.
                </p>

                <form onSubmit={handleSubmit}>
                    <input
                        type="password"
                        className="reset-input"
                        placeholder="New Password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        required
                    />
                    <input
                        type="password"
                        className="reset-input"
                        placeholder="Confirm Password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        required
                    />

                    <button type="submit" className="btn-submit" disabled={loading}>
                        {loading ? 'Updating...' : 'Update Password'}
                    </button>
                </form>

                {message && <div style={{ color: '#10b981', textAlign: 'center', marginTop: '20px', fontSize: '14px', background: 'rgba(16, 185, 129, 0.1)', padding: '10px', borderRadius: '10px' }}>{message}</div>}
                {error && <div style={{ color: '#ef4444', textAlign: 'center', marginTop: '20px', fontSize: '14px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '10px' }}>{error}</div>}
            </div>
        </div>
    );
}

export default ResetPassword;
