import requests
import json

BASE = "http://127.0.0.1:5000"

# Test 1: Login with user@test.com
print("=== Test 1: Login ===")
r = requests.post(f"{BASE}/api/login", json={"email": "user@test.com", "password": "123456"}, timeout=5)
print(f"Status: {r.status_code}")
data = r.json()
print(f"Response: {json.dumps(data, indent=2)}")
token = data.get("token")

# Test 2: Get Flights
print("\n=== Test 2: Flights ===")
r = requests.get(f"{BASE}/api/flights", timeout=5)
print(f"Status: {r.status_code}, Count: {len(r.json())}")

# Test 3: Get Bus Tickets
print("\n=== Test 3: Bus Tickets ===")
r = requests.get(f"{BASE}/api/bus_tickets", timeout=5)
print(f"Status: {r.status_code}, Count: {len(r.json())}")

# Test 4: Get Cabs
print("\n=== Test 4: Cabs ===")
r = requests.get(f"{BASE}/api/cabs", timeout=5)
print(f"Status: {r.status_code}, Count: {len(r.json())}")

# Test 5: Register new user
print("\n=== Test 5: Register ===")
r = requests.post(f"{BASE}/api/register", json={
    "name": "Test Signup",
    "email": "test_signup_123@example.com",
    "phone": "9999999999",
    "password": "Test1234",
    "role": "user"
}, timeout=5)
print(f"Status: {r.status_code}")
print(f"Response: {r.json()}")

# Test 6: Book a flight (with token)
if token:
    print("\n=== Test 6: Book Flight ===")
    r = requests.post(f"{BASE}/api/book_flight", 
        json={"flight_id": 1, "date": "2026-03-10"}, 
        headers={"Authorization": f"Bearer {token}"},
        timeout=5)
    print(f"Status: {r.status_code}")
    print(f"Response: {r.json()}")

print("\n=== ALL TESTS COMPLETE ===")
