import sys
try:
    import mysql.connector
    print("SUCCESS: mysql.connector imported")
except ImportError as e:
    print(f"FAILED: {e}")
    print("Path:", sys.path)
