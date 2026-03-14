import requests
import json

BASE_URL = 'http://localhost:5000/api'

def run_test():
    # 1. Register/Login
    username = "testuser_auth"
    password = "password123"
    
    print(f"1. Registering/Logging in as {username}...")
    requests.post(f"{BASE_URL}/register", json={"username": username, "password": password}) 
    # Ignore error if already exists
    
    resp = requests.post(f"{BASE_URL}/login", json={"username": username, "password": password})
    if resp.status_code != 200:
        print("Login failed:", resp.text)
        return
    
    data = resp.json()
    token = data.get('token')
    print("   Login successful. Token received.")
    
    # 2. Book a Cab
    print("2. Booking a cab...")
    cab_id = 101
    booking_resp = requests.post(f"{BASE_URL}/book", json={"cab_id": cab_id, "user_id": username})
    if booking_resp.status_code != 200:
        print("Booking failed:", booking_resp.text)
        return
    print("   Booking confirmed.")
    
    # 3. Get Profile
    print("3. Fetching Profile...")
    headers = {'Authorization': f'Bearer {token}'}
    profile_resp = requests.get(f"{BASE_URL}/profile", headers=headers)
    
    if profile_resp.status_code == 200:
        profile_data = profile_resp.json()
        print("   Profile fetched successfully.")
        print(f"   User: {profile_data['username']}")
        bookings = profile_data['bookings']
        print(f"   Bookings found: {len(bookings)}")
        
        # Verify specific booking
        latest = bookings[-1] if bookings else None
        if latest and latest['cab_id'] == cab_id:
             print("   ✅ Latest booking matches!")
        else:
             print("   ❌ Booking not found or mismatch.")
    else:
        print("   Failed to fetch profile:", profile_resp.text)

if __name__ == "__main__":
    run_test()
