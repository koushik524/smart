import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const response = await fetch(`${import.meta.env.VITE_API_URL}/api/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password })
      });

      const data = await response.json();

      if (response.ok) {
        localStorage.setItem('token', data.token);
        localStorage.setItem('user', JSON.stringify({
          username: data.username,
          role: data.role,
          token: data.token,
          email: data.email,
          name: data.name
        }));
        navigate('/');
      } else {
        setError(data.error || 'Login failed');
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
                .login-container {
                    background: #1e293b;
                    padding: 40px;
                    width: 400px;
                    border-radius: 24px;
                    box-shadow: 0 20px 50px rgba(0,0,0,0.5);
                    animation: fadeIn 0.8s ease;
                }
                .btn-login {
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
                .btn-login:hover { opacity: 0.9; transform: translateY(-1px); }
                .btn-login:disabled { background: #64748b; cursor: not-allowed; }
                
                input.login-input {
                    width: 100%;
                    padding: 14px;
                    margin: 10px 0;
                    border-radius: 12px;
                    border: 1px solid #334155;
                    outline: none;
                    font-size: 15px;
                    background: #0f172a;
                    color: white;
                    transition: border-color 0.2s;
                }
                input.login-input:focus { border-color: #38bdf8; }
                `}
      </style>

      <div className="login-container">
        <h2 style={{ textAlign: 'center', marginBottom: '30px', fontSize: '2rem' }}>Welcome Back</h2>

        <form onSubmit={handleLogin}>
          <input
            type="email"
            className="login-input"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <input
            type="password"
            className="login-input"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          <div style={{ textAlign: 'right', marginTop: '4px' }}>
            <Link to="/forgot-password" style={{ color: '#38bdf8', textDecoration: 'none', fontSize: '14px' }}>
              Forgot Password?
            </Link>
          </div>

          <button type="submit" className="btn-login" disabled={loading}>
            {loading ? 'Logging in...' : 'Sign In'}
          </button>
        </form>

        {error && <div style={{ color: '#ef4444', textAlign: 'center', marginTop: '20px', fontSize: '14px', background: 'rgba(239, 68, 68, 0.1)', padding: '10px', borderRadius: '10px' }}>{error}</div>}

        <p style={{ textAlign: 'center', marginTop: '25px', color: '#94a3b8', fontSize: '15px' }}>
          New to Smart Travel? <Link to="/signup" style={{ color: '#38bdf8', textDecoration: 'none', fontWeight: 'bold' }}>Create Account</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
