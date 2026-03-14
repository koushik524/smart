import requests
import json
import time

BASE_URL = "http://localhost:5000/api"

def test_cabs():
    print("Testing Get Cabs...")
    try:
        res = requests.get(f"{BASE_URL}/cabs")
        print(f"Status: {res.status_code}")
        cabs = res.json()
        print(f"Cabs found: {len(cabs)}")
        if len(cabs) > 0:
            print(f"First Cab: {cabs[0]}")
            
            # Test Booking
            cab_id = cabs[0]['id']
            print(f"\nTesting Booking Cab {cab_id}...")
            payload = {"cab_id": cab_id, "user_id": "testscript"}
            res_book = requests.post(f"{BASE_URL}/book", json=payload)
            print(f"Booking Status: {res_book.status_code}")
            print(res_book.json())
            
    except Exception as e:
        print(f"Test failed: {e}")

if __name__ == "__main__":
    test_cabs()
