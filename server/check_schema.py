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
        cursor.execute("DESCRIBE bookings")
        columns = [row[0] for row in cursor.fetchall()]
        if 'travel_date' in columns:
            print("SUCCESS: travel_date column exists.")
        else:
            print("FAILURE: travel_date column missing.")
    conn.close()
except Exception as e:
    print(f"ERROR: {e}")
