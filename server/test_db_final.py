import mysql.connector
import sys

def test_conn():
    print("Testing connection to 127.0.0.1:3306...")
    try:
        conn = mysql.connector.connect(
            host="127.0.0.1",
            user="root",
            password="", # Try empty first
            connection_timeout=5
        )
        print("SUCCESS: Connected with empty password")
        conn.close()
        return
    except Exception as e:
        print(f"FAILED (empty): {e}")

    try:
        conn = mysql.connector.connect(
            host="127.0.0.1",
            user="root",
            password="root",
            connection_timeout=5
        )
        print("SUCCESS: Connected with 'root' password")
        conn.close()
    except Exception as e:
        print(f"FAILED (root): {e}")

if __name__ == "__main__":
    test_conn()
