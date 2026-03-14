import pymysql

db_config = {
    "host": "localhost",
    "user": "root",
    "password": "root",
    "database": "smart_ride_db"
}

try:
    conn = pymysql.connect(**db_config)
    with conn.cursor() as cursor:
        print("--- Users ---")
        cursor.execute("DESCRIBE users")
        for row in cursor.fetchall():
            print(row)
        
        cursor.execute("SELECT * FROM users WHERE email='user@test.com'")
        print("Test User:", cursor.fetchone())

        print("\n--- Flights ---")
        cursor.execute("SELECT * FROM flights")
        for row in cursor.fetchall():
            print(row)

        print("\n--- Bus Tickets ---")
        cursor.execute("SELECT * FROM bus_tickets")
        for row in cursor.fetchall():
            print(row)
            
    conn.close()
except Exception as e:
    print(f"ERROR: {e}")
