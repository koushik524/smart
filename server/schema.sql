-- Database schema for Smart Travel Planner

CREATE DATABASE IF NOT EXISTS smart_ride_db;
USE smart_ride_db;

-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(20),
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'driver', 'admin') DEFAULT 'user',
    profile_image VARCHAR(255),
    reset_token VARCHAR(255),
    reset_expiry DATETIME,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Hotels table
CREATE TABLE IF NOT EXISTS hotels (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    price DECIMAL(10, 2),
    rating DECIMAL(2, 1),
    image VARCHAR(255)
);

-- Transport Options table (e.g., Coaches, Trains)
CREATE TABLE IF NOT EXISTS transport_options (
    id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50),
    price DECIMAL(10, 2),
    duration VARCHAR(50),
    image VARCHAR(255)
);

-- Bookings table
CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_email VARCHAR(255) NOT NULL,
    item_id INT NOT NULL,
    item_name VARCHAR(255),
    item_type VARCHAR(50), -- 'hotel' or 'transport'
    total_price DECIMAL(10, 2),
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Cabs table
CREATE TABLE IF NOT EXISTS cabs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_name VARCHAR(255),
    car_model VARCHAR(255),
    rating DECIMAL(2, 1),
    price_per_km DECIMAL(10, 2),
    phone VARCHAR(20)
);

-- Flights table
CREATE TABLE IF NOT EXISTS flights (
    id INT AUTO_INCREMENT PRIMARY KEY,
    airline VARCHAR(255) NOT NULL,
    from_city VARCHAR(255) NOT NULL,
    to_city VARCHAR(255) NOT NULL,
    departure_time DATETIME,
    arrival_time DATETIME,
    price DECIMAL(10, 2),
    image VARCHAR(255)
);

-- Bus Tickets table
CREATE TABLE IF NOT EXISTS bus_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    operator VARCHAR(255) NOT NULL,
    from_city VARCHAR(255) NOT NULL,
    to_city VARCHAR(255) NOT NULL,
    departure_time DATETIME,
    price DECIMAL(10, 2),
    type VARCHAR(50), -- AC, Non-AC, Sleeper
    image VARCHAR(255)
);

-- Insert Initial Demo Data
INSERT INTO hotels (name, price, rating, image) VALUES 
('Ghatkesar Palace', 120.00, 4.5, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500'),
('Uppal Heights', 85.00, 4.0, 'https://images.unsplash.com/photo-1517840901100-8179e982ad93?w=500');

INSERT INTO transport_options (name, type, price, duration, image) VALUES 
('Luxury Express', 'Coach', 15.00, '45 mins', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
('Rapid Link', 'Train', 25.00, '20 mins', 'https://images.unsplash.com/photo-1474487059590-f21731679b4a?w=500');

INSERT INTO cabs (driver_name, car_model, rating, price_per_km, phone) VALUES 
('Ravi Kumar', 'Toyota Innova', 4.8, 12.00, '9876543210'),
('Suresh Singh', 'Maruti Dzire', 4.5, 10.00, '9887766554');

INSERT INTO flights (airline, from_city, to_city, departure_time, arrival_time, price, image) VALUES 
('IndiGo', 'Hyderabad', 'Delhi', '2026-03-01 10:00:00', '2026-03-01 12:30:00', 4500.00, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
('Air India', 'Mumbai', 'Bengaluru', '2026-03-01 15:00:00', '2026-03-01 16:45:00', 3800.00, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500');

INSERT INTO bus_tickets (operator, from_city, to_city, departure_time, price, type, image) VALUES 
('Orange Travels', 'Hyderabad', 'Bangalore', '2026-03-01 22:00:00', 1200.00, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
('VRL Travels', 'Pune', 'Goa', '2026-03-01 21:00:00', 950.00, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500');
