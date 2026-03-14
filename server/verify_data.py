import requests, json
BASE = "http://127.0.0.1:5000"

print("=== Flights ===")
r = requests.get(f"{BASE}/api/flights", timeout=5)
flights = r.json()
print(f"Total: {len(flights)}")
for f in flights:
    print(f"  {f['airline']}: {f['from_city']} → {f['to_city']} | ₹{f['price']}")

print("\n=== Bus Tickets ===")
r = requests.get(f"{BASE}/api/bus_tickets", timeout=5)
buses = r.json()
print(f"Total: {len(buses)}")
for b in buses:
    print(f"  {b['operator']}: {b['from_city']} → {b['to_city']} | ₹{b['price']}")

print("\n=== Hyderabad → Goa Flights ===")
hyd_goa = [f for f in flights if 'hyderabad' in f['from_city'].lower() and 'goa' in f['to_city'].lower()]
print(f"Found: {len(hyd_goa)}")
for f in hyd_goa:
    print(f"  ✈ {f['airline']} – ₹{f['price']}")

print("\n=== Hyderabad → Goa Buses ===")
hyd_goa_bus = [b for b in buses if 'hyderabad' in b['from_city'].lower() and 'goa' in b['to_city'].lower()]
print(f"Found: {len(hyd_goa_bus)}")
for b in hyd_goa_bus:
    print(f"  🚌 {b['operator']} – ₹{b['price']}")
