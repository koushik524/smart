import requests
import json
import time

BASE_URL = 'http://localhost:5000/api'

def run_test():
    # 1. Login
    username = "testuser_booking"
    password = "password123"
    
    # Ensure user exists
    requests.post(f"{BASE_URL}/register", json={"username": username, "password": password})
    
    print("1. Logging in as {username}...")
    resp = requests.post(f"{BASE_URL}/login", json={"username": username, "password": password})
    if resp.status_code != 200:
        print("[FAIL] Login failed:", resp.text)
        return
    
    token = resp.json().get('token')
    headers = {'Authorization': f'Bearer {token}'}
    print("[OK] Login successful.")
    
    # 2. Book a Cab
    print("\n2. Booking a cab with details...")
    booking_payload = {
        "cab_id": 202,
        "route_details": {
            "source": "Test City A",
            "destination": "Test City B",
            "price": "500",
            "mode": "car"
        }
    }
    
    book_resp = requests.post(f"{BASE_URL}/book", json=booking_payload, headers=headers)
    if book_resp.status_code != 200:
        print("[FAIL] Booking failed:", book_resp.text)
        return
        
    booking_id = book_resp.json().get('booking_id')
    print(f"[OK] Booking Confirmed! ID: {booking_id}")
    
    # 3. Verify in Profile
    print("\n3. Verifying booking in profile...")
    profile_resp = requests.get(f"{BASE_URL}/profile", headers=headers)
    bookings = profile_resp.json().get('bookings', [])
    
    my_booking = next((b for b in bookings if b['booking_id'] == booking_id), None)
    if my_booking:
        print(f"[OK] Found booking: {my_booking['source']} -> {my_booking['destination']} ({my_booking['status']})")
        if my_booking['status'] != 'confirmed':
             print("[FAIL] Msg: Status is not confirmed!")
    else:
        print("[FAIL] Booking not found in profile!")
        return

    # 4. Cancel Booking
    print("\n4. Cancelling booking...")
    cancel_resp = requests.post(f"{BASE_URL}/cancel_booking", json={"booking_id": booking_id}, headers=headers)
    if cancel_resp.status_code == 200:
        print("[OK] Cancellation successful.")
    else:
        print("[FAIL] Cancellation failed:", cancel_resp.text)
        
    # 5. Verify Status
    print("\n5. Verifying cancellation status...")
    profile_resp_2 = requests.get(f"{BASE_URL}/profile", headers=headers)
    bookings_2 = profile_resp_2.json().get('bookings', [])
    my_booking_2 = next((b for b in bookings_2 if b['booking_id'] == booking_id), None)
    
    if my_booking_2 and my_booking_2['status'] == 'cancelled':
        print(f"[OK] Booking status updated: {my_booking_2['status']}")
    else:
        print(f"[FAIL] Status mismatch: {my_booking_2['status'] if my_booking_2 else 'None'}")

if __name__ == "__main__":
    run_test()
