import React, { useState, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Signup() {
    const [formData, setFormData] = useState({
        name: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: '',
        role: 'user'
    });
    const [profileImage, setProfileImage] = useState(null);
    const [previewUrl, setPreviewUrl] = useState(null);
    const [showPassword, setShowPassword] = useState(false);
    const [strength, setStrength] = useState({ label: '', color: '', width: '0%' });

    const [error, setError] = useState('');
    const [message, setMessage] = useState('');
    const navigate = useNavigate();
    const fileInputRef = useRef(null);

    const handleChange = (e) => {
        const { id, value } = e.target;
        setFormData({ ...formData, [id]: value });
        if (id === 'password') checkStrength(value);
    };

    const checkStrength = (pass) => {
        if (!pass) {
            setStrength({ label: '', color: '', width: '0%' });
            return;
        }
        if (pass.length < 6) {
            setStrength({ label: 'Weak ❌', color: '#ef4444', width: '33%' });
        } else if (/[A-Z]/.test(pass) && /[0-9]/.test(pass)) {
            setStrength({ label: 'Strong 💪', color: '#10b981', width: '100%' });
        } else {
            setStrength({ label: 'Medium ⚠️', color: '#f59e0b', width: '66%' });
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files[0];
        if (file) {
            setPreviewUrl(URL.createObjectURL(file));

            const uploadData = new FormData();
            uploadData.append('profile', file);

            try {
                const res = await fetch(`${import.meta.env.VITE_API_URL}/api/upload_profile`, {
                    method: 'POST',
                    body: uploadData
                });
                const data = await res.json();
                if (res.ok) {
                    setProfileImage(data.filename);
                }
            } catch (err) {
                console.error("Upload error", err);
            }
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setError('');
        setMessage('');

        if (formData.password !== formData.confirmPassword) {
            setError("Passwords do not match!");
            return;
        }

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    profile_image: profileImage
                })
            });

            const data = await response.json();

            if (response.ok) {
                setMessage("Registration successful! Redirecting to login...");
                setTimeout(() => {
                    navigate('/login');
                }, 2000);
            } else {
                setError(data.error || 'Registration Failed!');
            }
        } catch (err) {
            setError('Connection error. Please try again.');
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
            minHeight: '100vh',
            color: 'white',
            padding: '40px 0'
        }}>
            <style>
                {`
                @keyframes fadeIn {
                    from { opacity: 0; transform: translateY(20px); }
                    to { opacity: 1; transform: translateY(0); }
                }
                .register-container {
                    background: #1e293b;
                    padding: 30px;
                    width: 380px;
                    border-radius: 24px;
                    box-shadow: 0 15px 35px rgba(0,0,0,0.4);
                    animation: fadeIn 0.8s ease;
                }
                .btn-reg {
                    width: 100%;
                    padding: 12px;
                    margin-top: 15px;
                    border-radius: 12px;
                    border: none;
                    background: #22c55e;
                    color: white;
                    font-size: 16px;
                    font-weight: bold;
                    cursor: pointer;
                    transition: 0.3s;
                }
                .btn-reg:hover { opacity: 0.9; transform: translateY(-1px); }
                input.reg-input, select.reg-input {
                    width: 100%;
                    padding: 12px;
                    margin: 8px 0;
                    border-radius: 12px;
                    border: 1px solid #334155;
                    outline: none;
                    font-size: 14px;
                    background: #0f172a;
                    color: white;
                    transition: border-color 0.2s;
                }
                input.reg-input:focus { border-color: #38bdf8; }

                .profile-upload-container {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    margin-bottom: 20px;
                }
                .profile-preview {
                    width: 100px;
                    height: 100px;
                    border-radius: 50%;
                    background: #0f172a;
                    border: 2px dashed #334155;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    overflow: hidden;
                    margin-bottom: 10px;
                }
                .file-input-label {
                    background: #334155;
                    padding: 6px 12px;
                    border-radius: 20px;
                    font-size: 0.8rem;
                    cursor: pointer;
                    transition: 0.2s;
                }
                .file-input-label:hover { background: #475569; }

                .password-container {
                    position: relative;
                }
                .toggle-password {
                    position: absolute;
                    right: 12px;
                    top: 50%;
                    transform: translateY(-50%);
                    background: none;
                    border: none;
                    color: #94a3b8;
                    cursor: pointer;
                    font-size: 1.2rem;
                    padding: 0;
                }
                .strength-meter {
                    height: 4px;
                    background: #334155;
                    border-radius: 2px;
                    overflow: hidden;
                }
                .strength-bar {
                    height: 100%;
                    transition: 0.3s;
                }

                .google-btn {
                    width: 100%;
                    padding: 12px;
                    margin-top: 15px;
                    border-radius: 12px;
                    border: 1px solid #334155;
                    background: white;
                    color: #1e293b;
                    font-size: 15px;
                    font-weight: 600;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .google-btn-inner {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                }
                .google-btn img {
                    width: 20px;
                }
                `}
            </style>

            <div className="register-container">
                <h2 style={{ textAlign: 'center', marginBottom: '20px' }}>Create Account</h2>

                <div className="profile-upload-container">
                    <div className="profile-preview">
                        {previewUrl ? <img src={previewUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <span style={{ fontSize: '2rem' }}>👤</span>}
                    </div>
                    <label className="file-input-label">
                        Upload Photo
                        <input type="file" ref={fileInputRef} onChange={handleFileChange} accept="image/*" style={{ display: 'none' }} />
                    </label>
                </div>

                <form onSubmit={handleSignup}>
                    <input type="text" id="name" className="reg-input" placeholder="Full Name" value={formData.name} onChange={handleChange} required />
                    <input type="email" id="email" className="reg-input" placeholder="Email Address" value={formData.email} onChange={handleChange} required />
                    <input type="text" id="phone" className="reg-input" placeholder="Phone Number" value={formData.phone} onChange={handleChange} required />

                    <div className="password-container">
                        <input
                            type={showPassword ? "text" : "password"}
                            id="password"
                            className="reg-input"
                            placeholder="Password"
                            value={formData.password}
                            onChange={handleChange}
                            required
                        />
                        <button type="button" className="toggle-password" onClick={() => setShowPassword(!showPassword)}>
                            {showPassword ? "👁️‍🗨️" : "👁️"}
                        </button>
                    </div>

                    {strength.label && (
                        <div style={{ marginBottom: '12px' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', marginBottom: '4px' }}>
                                <span>Strength</span>
                                <span style={{ color: strength.color }}>{strength.label}</span>
                            </div>
                            <div className="strength-meter">
                                <div className="strength-bar" style={{ width: strength.width, background: strength.color }}></div>
                            </div>
                        </div>
                    )}

                    <input type="password" id="confirmPassword" className="reg-input" placeholder="Confirm Password" value={formData.confirmPassword} onChange={handleChange} required />

                    <select id="role" className="reg-input" value={formData.role} onChange={handleChange}>
                        <option value="user">Passenger</option>
                        <option value="driver">Driver</option>
                    </select>

                    <button type="submit" className="btn-reg">Register</button>
                </form>

                <button className="google-btn">
                    <div className="google-btn-inner">
                        <img src="https://developers.google.com/identity/images/g-logo.png" alt="Google" />
                        <span>Sign up with Google</span>
                    </div>
                </button>

                <p style={{ textAlign: 'center', marginTop: '15px', color: '#94a3b8', fontSize: '14px' }}>
                    Already have an account? <Link to="/login" style={{ color: '#38bdf8', textDecoration: 'none' }}>Login</Link>
                </p>

                {error && <div style={{ color: '#ef4444', textAlign: 'center', marginTop: '15px', fontSize: '14px', background: 'rgba(239, 68, 68, 0.1)', padding: '8px', borderRadius: '8px' }}>{error}</div>}
                {message && <div style={{ color: '#22c55e', textAlign: 'center', marginTop: '15px', fontSize: '14px', background: 'rgba(34, 197, 94, 0.1)', padding: '8px', borderRadius: '8px' }}>{message}</div>}
            </div>
        </div>
    );
}

export default Signup;
