CREATE DATABASE IF NOT EXISTS smart_travel;
USE smart_travel;

CREATE TABLE IF NOT EXISTS users (
    id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(255) UNIQUE,
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255),
    phone VARCHAR(20),
    password VARCHAR(255) NOT NULL,
    role ENUM('user', 'driver', 'admin') DEFAULT 'user',
    profile_image VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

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

CREATE TABLE IF NOT EXISTS bus_tickets (
    id INT AUTO_INCREMENT PRIMARY KEY,
    operator VARCHAR(255) NOT NULL,
    from_city VARCHAR(255) NOT NULL,
    to_city VARCHAR(255) NOT NULL,
    departure_time DATETIME,
    price DECIMAL(10, 2),
    type VARCHAR(50),
    image VARCHAR(255)
);

CREATE TABLE IF NOT EXISTS bookings (
    id INT AUTO_INCREMENT PRIMARY KEY,
    user_email VARCHAR(255) NOT NULL,
    item_id INT NOT NULL,
    item_name VARCHAR(255),
    item_type VARCHAR(50),
    total_price DECIMAL(10, 2),
    travel_date DATETIME,
    status VARCHAR(50) DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS cabs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    driver_name VARCHAR(255),
    car_model VARCHAR(255),
    rating DECIMAL(2, 1),
    price_per_km DECIMAL(10, 2),
    phone VARCHAR(20)
);

-- Insert Data
INSERT IGNORE INTO users (username, email, name, password) VALUES ('user@test.com', 'user@test.com', 'Test User', '123456');

INSERT IGNORE INTO flights (id, airline, from_city, to_city, departure_time, arrival_time, price, image) VALUES 
(1, 'IndiGo', 'Hyderabad', 'Delhi', '2026-03-10 10:00:00', '2026-03-10 12:30:00', 4500.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
(2, 'Air India', 'Mumbai', 'Bengaluru', '2026-03-11 15:00:00', '2026-03-11 16:45:00', 3800.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500');

INSERT IGNORE INTO bus_tickets (id, operator, from_city, to_city, departure_time, price, type, image) VALUES 
(1, 'Orange Travels', 'Hyderabad', 'Bangalore', '2026-03-10 22:00:00', 1200.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
(2, 'VRL Travels', 'Pune', 'Goa', '2026-03-11 21:00:00', 950.0, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500');

INSERT IGNORE INTO cabs (id, driver_name, car_model, rating, price_per_km, phone) VALUES 
(1, 'Ravi Kumar', 'Toyota Innova', 4.8, 12.0, '9876543210'),
(2, 'Suresh Singh', 'Maruti Dzire', 4.5, 10.0, '9887766554');
