import requests
import time

def test_connection():
    url = "http://127.0.0.1:5000/api/flights"
    max_retries = 5
    for i in range(max_retries):
        try:
            print(f"Attempt {i+1}: Connecting to {url}...")
            response = requests.get(url, timeout=5)
            print(f"SUCCESS: Status Code {response.status_code}")
            # print(response.json())
            return True
        except Exception as e:
            print(f"FAILED: {e}")
            time.sleep(2)
    return False

if __name__ == "__main__":
    test_connection()
