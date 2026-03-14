import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

function Profile() {
    const [profile, setProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const fetchProfile = async () => {
            const userStr = localStorage.getItem('user');
            if (!userStr) {
                navigate('/login');
                return;
            }

            const user = JSON.parse(userStr);
            if (!user.token) {
                navigate('/login');
                return;
            }

            try {
                const response = await fetch(`${import.meta.env.VITE_API_URL}/api/profile`, {
                    headers: {
                        'Authorization': `Bearer ${user.token}`
                    }
                });

                if (response.ok) {
                    const data = await response.json();
                    setProfile(data);
                } else {
                    setError('Failed to load profile. Please login again.');
                    localStorage.removeItem('user');
                    setTimeout(() => navigate('/login'), 2000);
                }
            } catch (err) {
                setError('Error connecting to server.');
            }
            setLoading(false);
        };

        fetchProfile();
    }, [navigate]);

    const handleCancelBooking = async (bookingId) => {
        if (!window.confirm("Are you sure you want to cancel this booking?")) return;

        const userStr = localStorage.getItem('user');
        const user = JSON.parse(userStr);

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/cancel_booking`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ booking_id: bookingId })
            });

            if (response.ok) {
                // Update local state
                setProfile(prev => ({
                    ...prev,
                    bookings: prev.bookings.map(b =>
                        b.booking_id === bookingId ? { ...b, status: 'cancelled' } : b
                    )
                }));
            } else {
                alert("Failed to cancel booking.");
            }
        } catch (err) {
            alert("Error connecting to server.");
        }
    };

    if (loading) return <div style={{ minHeight: '100vh', background: '#0f172a', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;

    return (
        <div style={{ minHeight: '100vh', background: '#0f172a', color: 'white', padding: '24px' }}>
            <div style={{ maxWidth: '800px', margin: '0 auto' }}>
                <button onClick={() => navigate('/')} className="btn" style={{ marginBottom: '16px', background: 'rgba(255,255,255,0.1)' }}>← Back to Home</button>

                <div className="card" style={{ backgroundColor: 'rgba(30, 41, 59, 1)', padding: '24px', borderRadius: '12px' }}>
                    <h2 style={{ borderBottom: '1px solid #334155', paddingBottom: '12px', marginBottom: '24px' }}>User Profile</h2>

                    {error && <div style={{ color: '#ef4444', marginBottom: '16px' }}>{error}</div>}

                    {profile && (
                        <div>
                            <div style={{ display: 'flex', gap: '24px', marginBottom: '32px' }}>
                                <div style={{ width: '80px', height: '80px', borderRadius: '50%', background: '#3b82f6', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>
                                    👤
                                </div>
                                <div>
                                    <h3 style={{ fontSize: '1.5rem', marginBottom: '4px' }}>{profile.username}</h3>
                                    <span style={{ background: '#3b82f6', padding: '4px 8px', borderRadius: '4px', fontSize: '0.8rem' }}>{profile.role}</span>
                                </div>
                            </div>

                            <h3 style={{ fontSize: '1.25rem', marginBottom: '16px' }}>Booking History</h3>

                            {profile.bookings && profile.bookings.length > 0 ? (
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                    {profile.bookings.map((booking) => (
                                        <div key={booking.booking_id} style={{ background: 'rgba(255,255,255,0.05)', padding: '16px', borderRadius: '8px' }}>
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <div>
                                                    <div style={{ fontWeight: 'bold', fontSize: '1.1rem' }}>
                                                        {booking.source || 'Unknown'} ➝ {booking.destination || 'Unknown'}
                                                    </div>
                                                    <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                                                        Trip ID: #{booking.booking_id} • {booking.timestamp}
                                                    </div>
                                                </div>
                                                <div style={{ textAlign: 'right' }}>
                                                    <div style={{
                                                        fontWeight: 'bold',
                                                        color: booking.status === 'confirmed' ? '#22c55e' : '#ef4444',
                                                        textTransform: 'uppercase'
                                                    }}>
                                                        {booking.status}
                                                    </div>
                                                    <div style={{ fontSize: '1.1rem', fontWeight: 'bold', marginTop: '4px' }}>
                                                        {booking.price || 'N/A'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '12px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '12px' }}>
                                                <div style={{ fontSize: '0.9rem' }}>
                                                    Cab ID: {booking.cab_id} • Mode: {booking.mode || 'Car'}
                                                </div>

                                                {booking.status === 'confirmed' && (
                                                    <button
                                                        onClick={() => handleCancelBooking(booking.booking_id)}
                                                        style={{
                                                            background: 'rgba(239, 68, 68, 0.2)',
                                                            color: '#ef4444',
                                                            border: '1px solid #ef4444',
                                                            padding: '6px 12px',
                                                            borderRadius: '4px',
                                                            cursor: 'pointer',
                                                            fontSize: '0.8rem'
                                                        }}
                                                    >
                                                        Cancel Booking
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div style={{ color: '#94a3b8', fontStyle: 'italic' }}>No bookings found.</div>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Profile;
