import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';

function Admin() {
    const [category, setCategory] = useState('hotels');
    const [formData, setFormData] = useState({});
    const [message, setMessage] = useState('');
    const navigate = useNavigate();

    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setMessage('');

        // Quick formatting for numbers
        const payload = { ...formData };
        if (payload.price) payload.price = Number(payload.price);
        if (payload.rating) payload.rating = Number(payload.rating);
        if (payload.price_est) payload.price_est = Number(payload.price_est);

        try {
            const response = await fetch('http://localhost:5000/api/data', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ category, item: payload })
            });

            const data = await response.json();
            if (response.ok) {
                setMessage('Data added successfully!');
                setFormData({}); // Clear form
            } else {
                setMessage('Error: ' + data.error);
            }
        } catch (err) {
            setMessage('Connection error');
        }
    };

    return (
        <div style={{ padding: '40px', background: '#0f172a', minHeight: '100vh', color: 'white' }}>
            <header style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '40px' }}>
                <h1>Admin Dashboard</h1>
                <Link to="/" className="btn">Back to Home</Link>
            </header>

            <div className="card" style={{ maxWidth: '600px', margin: '0 auto', backgroundColor: 'rgba(30, 41, 59, 1)' }}>
                <h2 style={{ marginBottom: '24px' }}>Add New Data</h2>

                {message && <div style={{
                    padding: '12px', marginBottom: '16px', borderRadius: '8px',
                    background: message.includes('Error') ? 'rgba(239, 68, 68, 0.2)' : 'rgba(34, 197, 94, 0.2)',
                    color: message.includes('Error') ? '#ef4444' : '#22c55e'
                }}>{message}</div>}

                <div style={{ marginBottom: '24px' }}>
                    <label style={{ marginRight: '16px' }}>Category:</label>
                    <select
                        value={category}
                        onChange={(e) => { setCategory(e.target.value); setFormData({}); }}
                        style={{ padding: '8px', borderRadius: '4px' }}
                    >
                        <option value="hotels">Hotels</option>
                        <option value="transport_options">Transport</option>
                    </select>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>

                    {category === 'hotels' ? (
                        <>
                            <input name="name" placeholder="Hotel Name" onChange={handleInputChange} style={inputStyle} required />
                            <input name="price" type="number" placeholder="Price" onChange={handleInputChange} style={inputStyle} required />
                            <input name="rating" type="number" step="0.1" placeholder="Rating (0-5)" onChange={handleInputChange} style={inputStyle} required />
                            <input name="lat" type="number" step="0.0001" placeholder="Latitude (Optional)" onChange={handleInputChange} style={inputStyle} />
                            <input name="lon" type="number" step="0.0001" placeholder="Longitude (Optional)" onChange={handleInputChange} style={inputStyle} />
                            <input name="image" placeholder="Image URL (Optional)" onChange={handleInputChange} style={inputStyle} />
                        </>
                    ) : (
                        <>
                            <input name="type" placeholder="Transport Type (e.g., Bike)" onChange={handleInputChange} style={inputStyle} required />
                            <input name="price_est" type="number" placeholder="Estimated Price" onChange={handleInputChange} style={inputStyle} required />
                            <input name="time_est" placeholder="Estimated Time (e.g. 20 mins)" onChange={handleInputChange} style={inputStyle} required />
                            <input name="icon" placeholder="Icon/Emoji (e.g., 🚲)" onChange={handleInputChange} style={inputStyle} required />
                        </>
                    )}

                    <button type="submit" className="btn btn-primary" style={{ marginTop: '8px' }}>Add Item</button>

                </form>
            </div>
        </div>
    );
}

const inputStyle = {
    width: '100%',
    padding: '12px',
    background: 'rgba(0,0,0,0.2)',
    border: '1px solid #334155',
    color: 'white',
    borderRadius: '8px'
};

export default Admin;
