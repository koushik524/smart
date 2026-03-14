from flask import Flask
import mysql.connector

print("Starting minimal test...")
app = Flask(__name__)

@app.route('/')
def hello():
    return "Hello World"

try:
    print("Testing MySQL connection...")
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password=""
    )
    print("MySQL Connected!")
    conn.close()
except Exception as e:
    print(f"MySQL Connection Error: {e}")

if __name__ == "__main__":
    print("Running Flask app...")
    app.run(port=5001)
