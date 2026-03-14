import pymysql
import sys

def run_init():
    print("--- MySQL Database Initialization ---")
    
    # Try different connection parameters
    configs = [
        {"host": "localhost", "user": "root", "password": ""},
        {"host": "127.0.0.1", "user": "root", "password": ""},
        {"host": "localhost", "user": "root", "password": "root"},
    ]
    
    conn = None
    for config in configs:
        try:
            print(f"Attempting connection: {config['user']}@{config['host']} (password: {'set' if config['password'] else 'none'})...")
            conn = pymysql.connect(**config)
            print("Connected successfully!")
            break
        except Exception as e:
            print(f"Failed: {e}")
            
    if not conn:
        print("Error: Could not connect to MySQL. Please ensure XAMPP MySQL is running.")
        sys.exit(1)
        
    try:
        cursor = conn.cursor()
        
        print("Creating database 'smart_ride_db'...")
        cursor.execute("CREATE DATABASE IF NOT EXISTS smart_ride_db")
        conn.commit()
        
        cursor.execute("USE smart_ride_db")
        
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
                    reset_token VARCHAR(255),
                    reset_expiry DATETIME,
                    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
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
            """,
            "transport_options": """
                CREATE TABLE IF NOT EXISTS transport_options (
                    id INT AUTO_INCREMENT PRIMARY KEY,
                    name VARCHAR(255) NOT NULL,
                    type VARCHAR(50),
                    price DECIMAL(10, 2),
                    duration VARCHAR(50),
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
            """
        }
        
        for name, sql in tables.items():
            print(f"Ensuring table '{name}' exists...")
            cursor.execute(sql)
            
        conn.commit()
        
        # Initial Data
        cursor.execute("SELECT COUNT(*) FROM hotels")
        if cursor.fetchone()[0] == 0:
            print("Inserting demo hotels...")
            hotels_data = [
                ('Ghatkesar Palace', 120.0, 4.5, 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=500'),
                ('Uppal Heights', 85.0, 4.0, 'https://images.unsplash.com/photo-1517840901100-8179e982ad93?w=500')
            ]
            cursor.executemany("INSERT INTO hotels (name, price, rating, image) VALUES (%s, %s, %s, %s)", hotels_data)
            
        cursor.execute("SELECT COUNT(*) FROM cabs")
        if cursor.fetchone()[0] == 0:
            print("Inserting demo cabs...")
            cabs_data = [
                ('Ravi Kumar', 'Toyota Innova', 4.8, 12.0, '9876543210'),
                ('Suresh Singh', 'Maruti Dzire', 4.5, 10.0, '9887766554')
            ]
            cursor.executemany("INSERT INTO cabs (driver_name, car_model, rating, price_per_km, phone) VALUES (%s, %s, %s, %s, %s)", cabs_data)

        cursor.execute("SELECT COUNT(*) FROM flights")
        if cursor.fetchone()[0] == 0:
            print("Inserting demo flights...")
            flights_data = [
                ('IndiGo', 'Hyderabad', 'Delhi', '2026-03-01 10:00:00', '2026-03-01 12:30:00', 4500.0, 'https://images.unsplash.com/photo-1436491865332-7a61a109c0f2?w=500'),
                ('Air India', 'Mumbai', 'Bengaluru', '2026-03-01 15:00:00', '2026-03-01 16:45:00', 3800.0, 'https://images.unsplash.com/photo-1544015758-3e9a502690d0?w=500')
            ]
            cursor.executemany("INSERT INTO flights (airline, from_city, to_city, departure_time, arrival_time, price, image) VALUES (%s, %s, %s, %s, %s, %s, %s)", flights_data)

        cursor.execute("SELECT COUNT(*) FROM bus_tickets")
        if cursor.fetchone()[0] == 0:
            print("Inserting demo bus tickets...")
            bus_data = [
                ('Orange Travels', 'Hyderabad', 'Bangalore', '2026-03-01 22:00:00', 1200.0, 'AC Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500'),
                ('VRL Travels', 'Pune', 'Goa', '2026-03-01 21:00:00', 950.0, 'Semi-Sleeper', 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=500')
            ]
            cursor.executemany("INSERT INTO bus_tickets (operator, from_city, to_city, departure_time, price, type, image) VALUES (%s, %s, %s, %s, %s, %s, %s)", bus_data)
            
        conn.commit()
        cursor.close()
        conn.close()
        print("--- Initialization Success! ---")
        
    except Exception as e:
        print(f"Error during schema setup: {e}")
        sys.exit(1)

if __name__ == "__main__":
    run_init()
