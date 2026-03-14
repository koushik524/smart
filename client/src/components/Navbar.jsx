import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import './Navbar.css';

function Navbar({ activeService, onServiceChange }) {
    const navigate = useNavigate();
    const location = useLocation();
    
    // Check if we log in directly from localStorage for the simple UI
    const token = localStorage.getItem('token');
    const user = JSON.parse(localStorage.getItem('user'));
    
    const isHome = location.pathname === '/';

    const handleLogout = () => {
        localStorage.removeItem('user');
        localStorage.removeItem('token');
        navigate('/login');
    };

    return (
        <nav className="navbar">
            <Link to="/" className="navbar-logo">
                <h2>Smart Travel</h2>
            </Link>

            {isHome && (
                <div className="menu">
                    <button 
                        className={activeService === 'cab' ? 'active' : ''} 
                        onClick={() => onServiceChange('cab')}
                    >
                        🚕 Cab
                    </button>
                    <button 
                        className={activeService === 'flight' ? 'active' : ''} 
                        onClick={() => onServiceChange('flight')}
                    >
                        ✈️ Flight
                    </button>
                    <button 
                        className={activeService === 'bus' ? 'active' : ''} 
                        onClick={() => onServiceChange('bus')}
                    >
                        🚌 Bus
                    </button>
                </div>
            )}

            <div className="navbar-right">
                {token ? (
                    <div className="user-menu">
                        <span className="welcome-text">Hi, {user?.username}</span>
                        <button className="login-btn logout-btn" onClick={handleLogout}>Log Out</button>
                    </div>
                ) : (
                    <Link to="/login">
                        <button className="login-btn">Login</button>
                    </Link>
                )}
            </div>
        </nav>
    );
}

export default Navbar;
