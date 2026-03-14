import requests

BASE_URL = 'http://localhost:5000/api'

def register_user():
    payload = {
        "name": "Test User",
        "email": "user@test.com",
        "phone": "1234567890",
        "password": "123456"
    }
    
    resp = requests.post(f"{BASE_URL}/register", json=payload)
    if resp.status_code == 201 or resp.status_code == 200:
        print("SUCCESS: Registered user@test.com")
    else:
        print(f"FAILED: {resp.status_code} - {resp.text}")

if __name__ == "__main__":
    register_user()
