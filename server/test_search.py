import requests
import json

BASE_URL = "http://localhost:5000/api"

def test_search():
    print("Testing Search...")
    payload = {"source": "London", "destination": "Paris"}
    try:
        res = requests.post(f"{BASE_URL}/search", json=payload)
        data = res.json()
        print(f"Status: {res.status_code}")
        if 'source_coords' in data['route']:
            print(f"Source Coords: {data['route']['source_coords']}")
        else:
            print("FAILED: No source coords")
            
        if 'destination_coords' in data['route']:
            print(f"Destination Coords: {data['route']['destination_coords']}")
        else:
            print("FAILED: No destination coords")
    except Exception as e:
        print(f"Search failed: {e}")

if __name__ == "__main__":
    test_search()
