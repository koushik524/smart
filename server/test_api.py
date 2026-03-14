import requests
import json

BASE_URL = "http://localhost:5000/api"

def test_api():
    # 1. Register
    print("Testing Registration...")
    reg_payload = {"username": "testuser_py", "password": "password123"}
    try:
        res = requests.post(f"{BASE_URL}/register", json=reg_payload)
        print(f"Register status: {res.status_code}")
        print(res.json())
    except Exception as e:
        print(f"Register failed: {e}")

    # 2. Login
    print("\nTesting Login...")
    login_payload = {"username": "testuser_py", "password": "password123"}
    try:
        res = requests.post(f"{BASE_URL}/login", json=login_payload)
        print(f"Login status: {res.status_code}")
        print(res.json())
    except Exception as e:
        print(f"Login failed: {e}")

    # 3. Add Data (Hotels)
    print("\nTesting Add Data...")
    data_payload = {
        "category": "hotels",
        "item": {
            "name": "Pythonic Inn",
            "price": 99,
            "rating": 5.0,
            "image": "https://via.placeholder.com/150"
        }
    }
    try:
        res = requests.post(f"{BASE_URL}/data", json=data_payload)
        print(f"Add Data status: {res.status_code}")
        print(res.json())
    except Exception as e:
        print(f"Add Data failed: {e}")

if __name__ == "__main__":
    test_api()
