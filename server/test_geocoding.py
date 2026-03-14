import requests

def test(q):
    print(f"Testing '{q}'...")
    try:
        r = requests.get(
            'https://nominatim.openstreetmap.org/search', 
            params={'q': q, 'format': 'json', 'limit': 1}, 
            headers={'User-Agent': 'SmartTravelPlanner_Project/1.0'}
        )
        if r.status_code == 200:
            data = r.json()
            if data:
                print("  [SUCCESS] Found:", data[0]['display_name'])
            else:
                print("  [FAIL] No data found")
        else:
            print("  [ERROR]", r.status_code)
    except Exception as e:
        print("  [EXCEPTION]", e)

test('hyderabad,telangana')
test('vijayawada,andhra pradesh')
test('hyderabad, telangana') # With space
test('Uppal')
test('Uppal, India')
test('Anurag University')
test('Anurag University, Hyderabad')
