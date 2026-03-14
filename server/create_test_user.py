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
        # Check if user exists
        cursor.execute("SELECT * FROM users WHERE email='user@test.com'")
        user = cursor.fetchone()
        if not user:
            cursor.execute("INSERT INTO users (full_name, email, phone, password) VALUES (%s, %s, %s, %s)", 
                           ('Test User', 'user@test.com', '1234567890', '123456'))
            conn.commit()
            print("SUCCESS: user@test.com created.")
        else:
            print("INFO: user@test.com already exists.")
    conn.close()
except Exception as e:
    print(f"ERROR: {e}")
