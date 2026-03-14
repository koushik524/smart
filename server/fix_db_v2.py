import mysql.connector
import sys

def run_init():
    print("--- MySQL Database Initialization (mysql-connector) ---")
    
    config = {"host": "localhost", "user": "root", "password": "root"}
    
    try:
        conn = mysql.connector.connect(**config)
        cursor = conn.cursor()
        
        print("Ensuring database 'smart_travel' exists...")
        cursor.execute("CREATE DATABASE IF NOT EXISTS smart_travel")
        cursor.execute("USE smart_travel")
        
        # Tables
        tables = {
            "users": """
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
                )
            """,
            "flights": """
                CREATE TABLE IF NOT EXISTS flights (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    airline VARCHAR(255) NOT NULL,
                    from_city VARCHAR(255) NOT NULL,
                    to_city VARCHAR(255) NOT NULL,
                    departure_time DATETIME,
                    arrival_time DATETIME,
                    price DECIMAL(10, 2),
                    image VARCHAR(255)
                )
            """,
            "bus_tickets": """
                CREATE TABLE IF NOT EXISTS bus_tickets (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    operator VARCHAR(255) NOT NULL,
                    from_city VARCHAR(255) NOT NULL,
                    to_city VARCHAR(255) NOT NULL,
                    departure_time DATETIME,
                    price DECIMAL(10, 2),
                    type VARCHAR(50),
                    image VARCHAR(255)
                )
            """,
            "bookings": """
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
                )
            """,
            "cabs": """
                CREATE TABLE IF NOT EXISTS cabs (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    driver_name VARCHAR(255),
                    car_model VARCHAR(255),
                    rating DECIMAL(2, 1),
                    price_per_km DECIMAL(10, 2),
                    phone VARCHAR(20)
                )
            """,
            "hotels": """
                CREATE TABLE IF NOT EXISTS hotels (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    price DECIMAL(10, 2),
                    rating DECIMAL(2, 1),
                    image VARCHAR(255)
                )
            """
        }
        
        for name, sql in tables.items():
            print(f"Ensuring table '{name}' exists...")
            cursor.execute(sql)
            
        # Data
        print("Inserting user@test.com...")
        cursor.execute("SELECT id FROM users WHERE email='user@test.com'")
        if not cursor.fetchone():
            cursor.execute("INSERT INTO users (username, email, name, password) VALUES (%s, %s, %s, %s)", 
                           ('user@test.com', 'user@test.com', 'Test User', '123456'))

        print("Inserting demo flights...")
        cursor.execute("SELECT id FROM flights")
        if not cursor.fetchone():
            flights_data = [
                ('IndiGo', 'Hyderabad', 'Delhi', '2026-03-10 10:00:00', '2026-03-10 12:30:00', 4500.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
                ('Air India', 'Mumbai', 'Bengaluru', '2026-03-11 15:00:00', '2026-03-11 16:45:00', 3800.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500')
            ]
            cursor.executemany("INSERT INTO flights (airline, from_city, to_city, departure_time, arrival_time, price, image) VALUES (%s, %s, %s, %s, %s, %s, %s)", flights_data)

        print("Inserting demo bus tickets...")
        cursor.execute("SELECT id FROM bus_tickets")
        if not cursor.fetchone():
            bus_data = [
                ('Orange Travels', 'Hyderabad', 'Bangalore', '2026-03-10 22:00:00', 1200.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
                ('VRL Travels', 'Pune', 'Goa', '2026-03-11 21:00:00', 950.0, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500')
            ]
            cursor.executemany("INSERT INTO bus_tickets (operator, from_city, to_city, departure_time, price, type, image) VALUES (%s, %s, %s, %s, %s, %s, %s)", bus_data)
            
        print("Inserting demo cabs...")
        cursor.execute("SELECT id FROM cabs")
        if not cursor.fetchone():
            cabs_data = [
                ('Ravi Kumar', 'Toyota Innova', 4.8, 12.0, '9876543210'),
                ('Suresh Singh', 'Maruti Dzire', 4.5, 10.0, '9887766554')
            ]
            cursor.executemany("INSERT INTO cabs (driver_name, car_model, rating, price_per_km, phone) VALUES (%s, %s, %s, %s, %s)", cabs_data)

        conn.commit()
        print("--- Initialization Success! ---")
        
    except Exception as e:
        print(f"Error: {e}")
        sys.exit(1)
    finally:
        if conn:
            conn.close()

if __name__ == "__main__":
    run_init()
