import mysql.connector
import sys

print("Testing mysql.connector connection to smart_travel...")
try:
    conn = mysql.connector.connect(
        host="127.0.0.1",
        user="root",
        password="root",
        database="smart_travel",
        connection_timeout=5
    )
    print("Connected!")
    cursor = conn.cursor(dictionary=True)
    cursor.execute("SELECT * FROM flights")
    rows = cursor.fetchall()
    print(f"Flights: {len(rows)}")
    for r in rows:
        print(f"  {r}")
    cursor.execute("SELECT * FROM users WHERE email='user@test.com'")
    u = cursor.fetchone()
    print(f"Test user: {u}")
    conn.close()
    print("SUCCESS")
except Exception as e:
    print(f"ERROR: {e}")
    import traceback
    traceback.print_exc()
