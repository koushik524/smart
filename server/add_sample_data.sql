USE smart_travel;

-- Add more flights
INSERT IGNORE INTO flights (id, airline, from_city, to_city, departure_time, arrival_time, price, image) VALUES
(3, 'Air India', 'Hyderabad', 'Goa', '2026-03-10 09:00:00', '2026-03-10 10:30:00', 5000.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(4, 'IndiGo', 'Hyderabad', 'Goa', '2026-03-10 11:00:00', '2026-03-10 12:30:00', 4500.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500'),
(5, 'SpiceJet', 'Hyderabad', 'Delhi', '2026-03-10 14:00:00', '2026-03-10 16:30:00', 6200.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(6, 'Vistara', 'Mumbai', 'Goa', '2026-03-10 18:00:00', '2026-03-10 19:15:00', 3800.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500'),
(7, 'IndiGo', 'Delhi', 'Mumbai', '2026-03-11 06:00:00', '2026-03-11 08:15:00', 4200.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(8, 'Air India', 'Bangalore', 'Delhi', '2026-03-11 10:00:00', '2026-03-11 12:45:00', 5500.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500'),
(9, 'SpiceJet', 'Chennai', 'Hyderabad', '2026-03-12 08:00:00', '2026-03-12 09:15:00', 3200.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(10, 'Vistara', 'Hyderabad', 'Mumbai', '2026-03-12 16:00:00', '2026-03-12 17:30:00', 4800.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500'),
(11, 'IndiGo', 'Goa', 'Hyderabad', '2026-03-13 12:00:00', '2026-03-13 13:30:00', 4000.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(12, 'Air India', 'Mumbai', 'Delhi', '2026-03-13 07:00:00', '2026-03-13 09:15:00', 5200.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500');

-- Add more bus tickets
INSERT IGNORE INTO bus_tickets (id, operator, from_city, to_city, departure_time, price, type, image) VALUES
(3, 'RedBus', 'Hyderabad', 'Goa', '2026-03-10 21:00:00', 1500.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(4, 'Orange Travels', 'Hyderabad', 'Goa', '2026-03-10 22:00:00', 1800.0, 'Volvo AC', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(5, 'TSRTC', 'Hyderabad', 'Bangalore', '2026-03-10 20:00:00', 1200.0, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(6, 'SRS Travels', 'Mumbai', 'Goa', '2026-03-11 19:00:00', 1400.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(7, 'Neeta Travels', 'Pune', 'Mumbai', '2026-03-11 08:00:00', 600.0, 'AC Bus', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(8, 'KSRTC', 'Bangalore', 'Chennai', '2026-03-12 06:00:00', 900.0, 'Volvo AC', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(9, 'VRL Travels', 'Hyderabad', 'Mumbai', '2026-03-12 18:00:00', 1600.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(10, 'Kaveri Travels', 'Delhi', 'Jaipur', '2026-03-13 07:00:00', 800.0, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500');
