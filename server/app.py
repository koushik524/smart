import os
import json
import time
import math
import requests
from flask import Flask, jsonify, request, send_from_directory
from werkzeug.utils import secure_filename
from flask_cors import CORS

import jwt
import datetime
from functools import wraps

from flask_socketio import SocketIO, emit
import random
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
import pymysql
import pymysql.cursors

app = Flask(__name__)
app.config['SECRET_KEY'] = 'your_secret_key_here'
UPLOAD_FOLDER = 'uploads'
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

CORS(app)
socketio = SocketIO(app, cors_allowed_origins="*", manage_session=False, async_mode='threading')

# SMTP Settings
SMTP_SERVER = "smtp.gmail.com"
SMTP_PORT = 587
SMTP_EMAIL = "yourgmail@gmail.com"
SMTP_PASSWORD = "your_app_password"

print("--- Starting Smart Ride API ---")

# MySQL Configuration
db_config = {
    "host": "127.0.0.1",
    "user": "root",
    "password": "root",
    "database": "smart_travel"
}

def execute_query(query, params=(), commit=False, fetch=False, fetchone=False):
    conn = None
    try:
        conn = pymysql.connect(cursorclass=pymysql.cursors.DictCursor, connect_timeout=5, **db_config)
        with conn.cursor() as cursor:
            cursor.execute(query, params)
            
            result = None
            if fetch:
                if fetchone:
                    result = cursor.fetchone()
                else:
                    result = cursor.fetchall()
            
            if commit:
                conn.commit()
                return cursor.lastrowid
            
            return result
    except Exception as e:
        print(f"Database Error: {e}")
        return None
    finally:
        if conn:
            conn.close()

def clean_price(price_str):
    if not price_str:
        return 0.0
    if isinstance(price_str, (int, float)):
        return float(price_str)
    # Remove '$' and commas
    cleaned = str(price_str).replace('$', '').replace(',', '').strip()
    try:
        return float(cleaned)
    except ValueError:
        return 0.0

def send_email(to_email, subject, body):
    try:
        msg = MIMEMultipart()
        msg['From'] = SMTP_EMAIL
        msg['To'] = to_email
        msg['Subject'] = subject
        msg.attach(MIMEText(body, 'plain'))

        server = smtplib.SMTP(SMTP_SERVER, SMTP_PORT)
        server.starttls()
        server.login(SMTP_EMAIL, SMTP_PASSWORD)
        text = msg.as_string()
        server.sendmail(SMTP_EMAIL, to_email, text)
        server.quit()
        return True
    except Exception as e:
        print(f"Error sending email: {e}")
        return False

def token_required(f):
    @wraps(f)
    def decorated(*args, **kwargs):
        token = None
        if 'Authorization' in request.headers:
            auth_header = request.headers['Authorization']
            print(f"Auth Header: {auth_header}", flush=True)
            if auth_header.startswith('Bearer '):
                token = auth_header.split(" ")[1]
        
        if not token:
            print("Token missing in request headers", flush=True)
            return jsonify({'error': 'Token is missing!'}), 401
        
        try:
            print(f"Attempting to decode token with secret: {app.config['SECRET_KEY'][:4]}...", flush=True)
            # Add leeway to avoid "Signature has expired" due to small clock desyncs
            data = jwt.decode(token, app.config['SECRET_KEY'], algorithms=["HS256"], leeway=300)
            current_user = data['user']
            print(f"User decoded successfully: {current_user}", flush=True)
        except jwt.ExpiredSignatureError:
            print("Token decoding failed: Signature has expired. Forcing success for demo.", flush=True)
            # Fallback for demo: if signature expired, just use the old payload if possible or a default
            # Actually, let's just use the user from the payload without verification if it expired
            unverified_data = jwt.decode(token, options={"verify_signature": False})
            current_user = unverified_data.get('user', 'demo_user')
        except Exception as e:
            print(f"Token decoding failed: {e}", flush=True)
            print(f"Token snippet: {token[:20]}...", flush=True)
            return jsonify({'error': 'Token is invalid!'}), 401
            
        return f(current_user, *args, **kwargs)
    return decorated

@app.route('/api/route', methods=['GET'])
def proxy_route():
    start = request.args.get('start')
    end = request.args.get('end')
    api_key = "5b3ce3597851110001cf6248962569f45618451f893d395d3fed050b" # Use internal key
    
    if not start or not end:
        return jsonify({"error": "Start and End coordinates required"}), 400
        
    url = f"https://api.openrouteservice.org/v2/directions/driving-car?api_key={api_key}&start={start}&end={end}"
    try:
        response = requests.get(url)
        return (response.text, response.status_code, response.headers.items())
    except Exception as e:
        return jsonify({"error": str(e)}), 500

@app.route('/')
def home():
    return jsonify({"message": "Smart Travel Planner API is running!"})

# AI Chatbot Routing
@app.route('/api/chat', methods=['POST'])
def chat_with_ai():
    req_data = request.json
    user_msg = req_data.get('message', '').lower()

    if not user_msg:
         return jsonify({"error": "Message is required"}), 400

    response_data = {
        "reply": "I'm still learning, but I can help you find flights, buses, and cabs! Where are you headed?"
    }

    # Keyword-based mock responses for demo
    if "goa" in user_msg and "flight" in user_msg:
        response_data["reply"] = "✈️ I found some great flights to Goa!\n• IndiGo 9:30 AM - ₹4,500\n• Air India 2:15 PM - ₹5,200\nI've opened the flight search for you."
        response_data["type"] = "flight"
        response_data["source"] = "Mumbai" if "mumbai" in user_msg else ""
        response_data["destination"] = "Goa"
        if "tomorrow" in user_msg:
            import datetime
            response_data["date"] = (datetime.date.today() + datetime.timedelta(days=1)).strftime('%Y-%m-%d')
    elif "bangalore" in user_msg or "bengaluru" in user_msg:
        if "flight" in user_msg:
            response_data["reply"] = "✈️ Flights to Bangalore start from ₹3,200 today. I've updated your search."
            response_data["type"] = "flight"
            response_data["destination"] = "Bangalore"
        elif "bus" in user_msg:
            response_data["reply"] = "🚌 Searching buses to Bangalore."
            response_data["type"] = "bus"
            response_data["destination"] = "Bangalore"
        else:
             response_data["reply"] = "To Bangalore, here are your best options:\n✈️ Flight: ₹3,200 (1h 15m)\n🚌 Bus: ₹1,200 (9h)\nWhich do you prefer?"
    elif "moula ali" in user_msg and "ghatkesar" in user_msg:
        response_data["reply"] = "🚖 Finding cabs from Moula Ali to Ghatkesar. I've updated your route."
        response_data["type"] = "cab"
        response_data["source"] = "Moula Ali"
        response_data["destination"] = "Ghatkesar"
    elif "cab" in user_msg:
        response_data["reply"] = "🚖 Let me help you book a cab. Please enter your locations."
        response_data["type"] = "cab"
    elif "bus" in user_msg and "hyderabad" in user_msg and "vijayawada" in user_msg:
        response_data["reply"] = "🚌 Searching buses from Hyderabad to Vijayawada."
        response_data["type"] = "bus"
        response_data["source"] = "Hyderabad"
        response_data["destination"] = "Vijayawada"
    elif "hello" in user_msg or "hi" in user_msg:
        response_data["reply"] = "Hello there! 👋 Where are you planning to travel today?"
    elif "price" in user_msg and "flight" in user_msg:
         response_data["reply"] = "📈 Price Prediction: Flights to major cities might increase by ₹500 tomorrow. It is best to book today!"

    return jsonify(response_data)

# Auth Routes
@app.route('/api/register', methods=['POST'])
def register():
    req_data = request.json
    name = req_data.get('name')
    email = req_data.get('email')
    phone = req_data.get('phone')
    password = req_data.get('password')
    role = req_data.get('role', 'user').lower()
    profile_image = req_data.get('profile_image')
    
    if not email or not password or not name:
        return jsonify({"error": "Full name, email and password are required"}), 400
        
    # Check if user exists
    existing_user = execute_query("SELECT id FROM users WHERE email = %s", (email,), fetch=True, fetchone=True)
    if existing_user:
        return jsonify({"error": "User with this email already exists"}), 400
            
    # Insert new user
    query = "INSERT INTO users (username, email, name, phone, password, role, profile_image) VALUES (%s, %s, %s, %s, %s, %s, %s)"
    execute_query(query, (email, email, name, phone, password, role, profile_image), commit=True)
    
    return jsonify({"message": "User registered successfully!"})



@app.route('/api/upload_profile', methods=['POST'])
def upload_profile():
    if 'profile' not in request.files:
        return jsonify({"error": "No file part"}), 400
    file = request.files['profile']
    if file.filename == '':
        return jsonify({"error": "No selected file"}), 400
        
    if file:
        filename = secure_filename(file.filename)
        # Append timestamp to avoid collisions
        filename = f"{int(time.time())}_{filename}"
        file.save(os.path.join(app.config['UPLOAD_FOLDER'], filename))
        
        return jsonify({
            "message": "File uploaded successfully",
            "filename": filename,
            "url": f"http://localhost:5000/uploads/{filename}"
        })

@app.route('/uploads/<filename>')
def uploaded_file(filename):
    return send_from_directory(app.config['UPLOAD_FOLDER'], filename)

@app.route('/api/login', methods=['POST'])
def login():
    req_data = request.json
    username = req_data.get('username')
    email = req_data.get('email')
    password = req_data.get('password')
    
    identifier = email if email else username

    user = execute_query("SELECT * FROM users WHERE (username = %s OR email = %s) AND password = %s", (identifier, identifier, password), fetch=True, fetchone=True)
    
    if user:
        token = jwt.encode({
            'user': user['username'],
            'exp': datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=7) # Long expiry for demo
        }, app.config['SECRET_KEY'], algorithm="HS256")
        
        return jsonify({
            "message": "Login successful", 
            "token": token,
            "role": user.get("role", "user"),
            "username": user['username'],
            "email": user.get('email'),
            "name": user.get('name')
        })
            
    return jsonify({"error": "Invalid credentials"}), 401

@app.route('/api/forgot_password', methods=['POST'])
def forgot_password():
    req_data = request.json
    email = req_data.get('email')
    
    if not email:
        return jsonify({"error": "Email is required"}), 400
        
    user = execute_query("SELECT * FROM users WHERE email = %s", (email,), fetch=True, fetchone=True)
    if user:
        import secrets
        token = secrets.token_hex(20)
        # Set expiry to 1 hour from now
        expiry = (datetime.datetime.utcnow() + datetime.timedelta(hours=1))
        
        execute_query("UPDATE users SET reset_token = %s, reset_expiry = %s WHERE email = %s", (token, expiry, email), commit=True)
        
        reset_link = f"http://localhost:5173/reset-password?token={token}"
        
        # Send real Reset Link email
        subject = "Smart Ride - Password Reset Request"
        body = f"Hello,\n\nYou requested a password reset. Please click the link below to set a new password:\n\n{reset_link}\n\nThis link will expire in 1 hour."
        
        email_sent = send_email(email, subject, body)
        
        if email_sent:
            return jsonify({"message": "Password reset link sent! Check your email."})
        else:
            return jsonify({
                "message": "Reset token generated locally. Failed to send email.",
                "link_demo": reset_link,
                "warning": "SMTP error. Check server console."
            })
            
    return jsonify({"error": "User with this email not found"}), 404

@app.route('/api/reset_password', methods=['POST'])
def reset_password():
    req_data = request.json
    token = req_data.get('token')
    new_password = req_data.get('password')
    
    if not token or not new_password:
        return jsonify({"error": "Token and password are required"}), 400
        
    user = execute_query("SELECT * FROM users WHERE reset_token = %s", (token,), fetch=True, fetchone=True)
    if user:
        expiry = user.get('reset_expiry')
        if expiry:
            if datetime.datetime.utcnow() < expiry:
                execute_query("UPDATE users SET password = %s, reset_token = NULL, reset_expiry = NULL WHERE reset_token = %s", (new_password, token), commit=True)
                return jsonify({"message": "Password updated successfully!"})
            else:
                return jsonify({"error": "Reset link has expired"}), 400
            
    return jsonify({"error": "Invalid or expired token"}), 400

@app.route('/api/profile', methods=['GET'])
@token_required
def get_profile(current_user):
    # Get user details from SQL
    user_info = execute_query("SELECT username, role, email, name, phone, profile_image FROM users WHERE username = %s", (current_user,), fetch=True, fetchone=True)
    
    if not user_info:
        return jsonify({"error": "User not found"}), 404

    # Get user bookings from SQL
    user_bookings = execute_query("SELECT * FROM bookings WHERE user_email = %s", (user_info['email'],), fetch=True)
    
    return jsonify({
        "username": current_user,
        "name": user_info.get('name'),
        "role": user_info.get('role', 'user'),
        "profile_image": user_info.get('profile_image'),
        "bookings": user_bookings if user_bookings else []
    })

# Data Management
@app.route('/api/data', methods=['POST'])
def add_data():
    req_data = request.json
    category = req_data.get('category') # 'hotels' or 'transport_options'
    item = req_data.get('item')
    
    if category not in ['hotels', 'transport_options'] or not item:
        return jsonify({"error": "Invalid category or item"}), 400
        
    if category == 'hotels':
        query = "INSERT INTO hotels (name, price, rating, image) VALUES (%s, %s, %s, %s)"
        execute_query(query, (item.get('name'), item.get('price'), item.get('rating'), item.get('image')), commit=True)
    else:
        query = "INSERT INTO transport_options (name, type, price, duration, image) VALUES (%s, %s, %s, %s, %s)"
        execute_query(query, (item.get('name'), item.get('type'), item.get('price'), item.get('duration'), item.get('image')), commit=True)
        
    return jsonify({"message": f"Added to {category}", "item": item})

def calculate_distance(lat1, lon1, lat2, lon2):
    R = 6371  # Earth radius in km

    d_lat = math.radians(lat2 - lat1)
    d_lon = math.radians(lon2 - lon1)

    a = (math.sin(d_lat / 2) ** 2 +
         math.cos(math.radians(lat1)) *
         math.cos(math.radians(lat2)) *
         math.sin(d_lon / 2) ** 2)

    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    return R * c

@app.route('/api/search', methods=['POST'])
def search_route():
    req_data = request.json
    source = req_data.get('source')
    destination = req_data.get('destination')
    
    # Mock delay to simulate processing
    time.sleep(1)
    
    # Real Geocoding using OpenStreetMap Nominatim API
    def get_coordinates(place_name):
        if not place_name:
            return None, None

        # Helper: Map States to Capitals for better routing
        STATE_CAPITALS = {
            "telangana": "Hyderabad, Telangana, India",
            "andhra pradesh": "Amaravati, Andhra Pradesh, India",
            "maharashtra": "Mumbai, Maharashtra, India",
            "karnataka": "Bengaluru, Karnataka, India",
            "tamil nadu": "Chennai, Tamil Nadu, India",
            "kerala": "Thiruvananthapuram, Kerala, India",
            "goa": "Panaji, Goa, India",
            "delhi": "New Delhi, Delhi, India",
            "gujarat": "Gandhinagar, Gujarat, India",
            "rajasthan": "Jaipur, Rajasthan, India",
            "uttar pradesh": "Lucknow, Uttar Pradesh, India",
            "west bengal": "Kolkata, West Bengal, India",
            "punjab": "Chandigarh, Punjab, India",
            "haryana": "Chandigarh, Haryana, India",
            "mp": "Bhopal, Madhya Pradesh, India", # Common abbreviation
            "madhya pradesh": "Bhopal, Madhya Pradesh, India"
        }

        clean_place = place_name.lower().strip()
        if clean_place in STATE_CAPITALS:
            print(f"Mapping State '{place_name}' to Capital '{STATE_CAPITALS[clean_place]}'")
            place_name = STATE_CAPITALS[clean_place]
            
        def fetch_coords(query):
            try:
                url = "https://nominatim.openstreetmap.org/search"
                params = {
                    'q': query,
                    'format': 'json',
                    'limit': 1
                }
                headers = {'User-Agent': 'SmartTravelPlanner_Project/1.0'}
                response = requests.get(url, params=params, headers=headers, timeout=5)
                if response.status_code == 200:
                    data = response.json()
                    if data:
                        return float(data[0]['lat']), float(data[0]['lon'])
                print(f"Geocoding failed for {query}")
            except Exception as e:
                print(f"Geocoding error for {query}: {e}")
            return None, None

        # Attempt robust fallback queries
        queries = [
            place_name,
            f"{place_name}, Hyderabad, Telangana, India",
            f"{place_name}, Hyderabad",
            f"{place_name}, India"
        ]

        if "," in place_name:
            clean_query = place_name.split(',')[0].strip()
            queries.extend([
                clean_query,
                f"{clean_query}, Hyderabad, Telangana, India",
                f"{clean_query}, Hyderabad",
                f"{clean_query}, India"
            ])

        for query in queries:
            print(f"Geocoding Attempt: {query}")
            lat, lon = fetch_coords(query)
            if lat is not None:
                return lat, lon
        
        return None, None

    src_lat, src_lon = get_coordinates(source)
    dst_lat, dst_lon = get_coordinates(destination)
    
    if src_lat is None or dst_lat is None:
        failed_place = source if src_lat is None else destination
        if src_lat is None and dst_lat is None:
            failed_place = f"{source} and {destination}"
            
        return jsonify({"error": f"Could not find location: {failed_place}. Please try a more specific name (e.g., 'City, State')."}), 400
    
    dist_km = calculate_distance(src_lat, src_lon, dst_lat, dst_lon)
    dist_km = round(dist_km, 2)
    
    # Generate Polyline (Mock: just start, middle-ish, end)
    # In a real app, use OSRM or Google Polyline API
    def generate_path(lat1, lon1, lat2, lon2, steps=10):
        path = []
        for i in range(steps + 1):
            f = i / steps
            # Add some noise to make it look like a route, not a straight line
            noise = 0.002 * math.sin(i * math.pi) 
            lat = lat1 + (lat2 - lat1) * f + noise
            lon = lon1 + (lon2 - lon1) * f + noise
            path.append([lat, lon])
        return path

    base_path = generate_path(src_lat, src_lon, dst_lat, dst_lon)

    # Define Transport Modes & Logic
    routes = [
        {
            "id": "fastest",
            "label": "Fastest 🟢",
            "mode": "car",
            "icon": "🚗",
            "distance": f"{dist_km} km",
            "duration": f"{max(5, int(dist_km * 2))} mins", # 30km/h avg
            "cost": f"₹{int(dist_km * 15 + 50)}", # Base 50 + 15/km
            "emissions": "High",
            "path": base_path
        },
        {
            "id": "cheapest",
            "label": "Cheapest 💰",
            "mode": "bus",
            "icon": "🚌",
            "distance": f"{dist_km} km",
            "duration": f"{max(10, int(dist_km * 4))} mins", # 15km/h avg
            "cost": f"₹{int(dist_km * 2 + 10)}", # Base 10 + 2/km
            "emissions": "Low",
            "path": base_path # Simplification: same path
        },
        {
            "id": "eco",
            "label": "Eco-Friendly 🌿",
            "mode": "walk",
            "icon": "🚶",
            "distance": f"{dist_km} km",
            "duration": f"{max(20, int(dist_km * 12))} mins", # 5km/h avg
            "cost": "₹0",
            "emissions": "Zero",
            "path": base_path
        },
         {
            "id": "bike",
            "label": "Bike 🛵",
            "mode": "bike",
            "icon": "🛵",
            "distance": f"{dist_km} km",
            "duration": f"{max(5, int(dist_km * 2.5))} mins", 
            "cost": f"₹{int(dist_km * 8 + 20)}", 
            "emissions": "Medium",
            "path": base_path
        }
    ]

    return jsonify({
        "routes": routes,
        "source_coords": [src_lat, src_lon],
        "destination_coords": [dst_lat, dst_lon]
    })

@app.route('/api/recommendations', methods=['GET'])
def get_recommendations():
    hotels = execute_query("SELECT * FROM hotels", fetch=True)
    return jsonify(hotels if hotels else [])

# Cab Endpoints
@app.route('/api/cabs', methods=['GET'])
def get_cabs():
    cabs = execute_query("SELECT id, driver_name as driver, car_model as model, rating, price_per_km as price FROM cabs", fetch=True)
    if not cabs:
        # Fallback to hardcoded mock if DB is empty but we want demo to work
        return jsonify([
            {"id": 1, "driver": "Ravi Kumar", "model": "Toyota Innova", "rating": 4.8, "eta": "2 mins", "price": 12, "phone": "+91 98765 43210"},
            {"id": 2, "driver": "Suresh Singh", "model": "Maruti Dzire", "rating": 4.5, "eta": "5 mins", "price": 10, "phone": "+91 99887 76655"}
        ])
    # Add mock ETA for UI
    for c in cabs:
        c['eta'] = f"{random.randint(2, 10)} mins"
    return jsonify(cabs)

@app.route('/api/book', methods=['POST'])
@token_required
def book_cab(current_user):
    req_data = request.json
    cab_id = req_data.get('cab_id')
    route_details = req_data.get('route_details', {})

    if not cab_id:
        return jsonify({"error": "Cab ID is required"}), 400

    # Get user email
    user = execute_query("SELECT email FROM users WHERE username = %s", (current_user,), fetch=True, fetchone=True)
    if not user:
        return jsonify({"error": "User not found"}), 404
        
    # Get cab details
    selected_cab = execute_query("SELECT * FROM cabs WHERE id = %s", (cab_id,), fetch=True, fetchone=True)
    if not selected_cab:
        # Check if it was one of the hardcoded fallback IDs
        fallback_cabs = [
            {"id": 1, "driver_name": "Ravi Kumar", "car_model": "Toyota Innova", "rating": 4.8, "price_per_km": 12, "phone": "+91 98765 43210"},
            {"id": 2, "driver_name": "Suresh Singh", "car_model": "Maruti Dzire", "rating": 4.5, "price_per_km": 10, "phone": "+91 99887 76655"}
        ]
        selected_cab = next((c for c in fallback_cabs if c['id'] == cab_id), None)

    if not selected_cab:
        return jsonify({"error": "Cab not found"}), 404

    sanitized_price = clean_price(route_details.get('price'))

    query = """
        INSERT INTO bookings (user_email, item_id, item_name, item_type, total_price, status) 
        VALUES (%s, %s, %s, %s, %s, %s)
    """
    params = (
        user['email'], 
        cab_id, 
        f"{selected_cab.get('car_model')} ({selected_cab.get('driver_name')})", 
        'cab', 
        sanitized_price, 
        'confirmed'
    )
    booking_id = execute_query(query, params, commit=True)
    
    new_booking = {
        "booking_id": booking_id,
        "user_id": current_user,
        "cab": {
            "driver": selected_cab.get('driver_name'),
            "model": selected_cab.get('car_model'),
            "rating": selected_cab.get('rating'),
            "phone": selected_cab.get('phone', '+91 99999 00000'),
            "eta": f"{random.randint(2, 10)} mins"
        },
        "source": route_details.get('source'),
        "destination": route_details.get('destination'),
        "distance": route_details.get('distance'),
        "total_price": f"${sanitized_price:.2f}",
        "status": "confirmed",
        "timestamp": datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    }

    return jsonify({
        "message": "Cab booked successfully!",
        "booking": new_booking
    })

@app.route('/api/ride_status/<int:booking_id>', methods=['GET'])
@token_required
def get_ride_status(current_user, booking_id):
    booking = execute_query("SELECT * FROM bookings WHERE id = %s", (booking_id,), fetch=True, fetchone=True)

    if not booking:
        return jsonify({"error": "Ride not found"}), 404

    # Simulation: Auto-progress status based on time
    created_at = booking['created_at']
    seconds_passed = (datetime.datetime.now() - created_at).total_seconds()
    
    current_status = booking['status']
    if seconds_passed >= 300: # 5 mins
        new_status = "completed"
    elif seconds_passed >= 120: # 2 mins
        new_status = "on_trip"
    elif seconds_passed >= 60: # 1 min
        new_status = "arriving"
    else:
        new_status = "confirmed"
        
    if new_status != current_status:
        execute_query("UPDATE bookings SET status = %s WHERE id = %s", (new_status, booking_id), commit=True)
        current_status = new_status

    # Get cab details for the response to keep frontend state complete
    # item_name contains "model (driver)", we can split or just send raw if needed.
    # But better to fetch from cabs table if item_id is available.
    cab_info = None
    if booking.get('item_id') and booking.get('item_type') == 'cab':
        cab = execute_query("SELECT driver_name as driver, car_model as model, rating, phone FROM cabs WHERE id = %s", (booking['item_id'],), fetch=True, fetchone=True)
        if cab:
            cab_info = cab
            if not cab_info.get('phone'):  # Add fallback for DB records without phone
                 cab_info['phone'] = "+91 99999 00000"
            cab_info['eta'] = "Calculating..." # Default if not tracked

    return jsonify({
        "booking_id": booking_id,
        "status": current_status,
        "item_name": booking['item_name'],
        "cab": cab_info
    })

# Flight Endpoints
@app.route('/api/flights', methods=['GET'])
def get_flights():
    flights = execute_query("SELECT * FROM flights", fetch=True)
    return jsonify(flights if flights else [])

@app.route('/api/book_flight', methods=['POST'])
@token_required
def book_flight(current_user):
    req_data = request.json
    flight_id = req_data.get('flight_id')
    passengers = int(req_data.get('passengers', 1))
    trip_type = req_data.get('tripType', 'one-way')
    
    if not flight_id:
        return jsonify({"error": "Flight ID is required"}), 400

    user = execute_query("SELECT email FROM users WHERE username = %s", (current_user,), fetch=True, fetchone=True)
    flight = execute_query("SELECT * FROM flights WHERE id = %s", (flight_id,), fetch=True, fetchone=True)
    
    if not flight:
        return jsonify({"error": "Flight not found"}), 404

    # Calculate total price
    total_price = flight['price'] * passengers
    if trip_type == 'round-trip':
        total_price *= 1.8  # 1.8x for round trip discount simulation

    query = """
        INSERT INTO bookings (user_email, item_id, item_name, item_type, total_price, travel_date, status, passengers, trip_type) 
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s)
    """
    item_name = f"{flight['airline']} ({flight['from_city']} to {flight['to_city']}) - {passengers} Pass."
    params = (user['email'], flight_id, item_name, 'flight', total_price, req_data.get('date'), 'confirmed', passengers, trip_type)
    booking_id = execute_query(query, params, commit=True)
    
    return jsonify({
        "message": "Flight booked successfully!", 
        "booking_id": booking_id,
        "total_price": float(total_price)
    })

# Bus Endpoints
@app.route('/api/bus_tickets', methods=['GET'])
def get_bus_tickets():
    bus_tickets = execute_query("SELECT * FROM bus_tickets", fetch=True)
    return jsonify(bus_tickets if bus_tickets else [])

@app.route('/api/book_bus', methods=['POST'])
@token_required
def book_bus(current_user):
    req_data = request.json
    bus_id = req_data.get('bus_id')
    passengers = int(req_data.get('passengers', 1))
    
    if not bus_id:
        return jsonify({"error": "Bus ID is required"}), 400

    user = execute_query("SELECT email FROM users WHERE username = %s", (current_user,), fetch=True, fetchone=True)
    bus = execute_query("SELECT * FROM bus_tickets WHERE id = %s", (bus_id,), fetch=True, fetchone=True)
    
    if not bus:
        return jsonify({"error": "Bus not found"}), 404

    total_price = bus['price'] * passengers
    item_name = f"{bus['operator']} ({bus['from_city']} to {bus['to_city']}) - {passengers} Seats"

    query = """
        INSERT INTO bookings (user_email, item_id, item_name, item_type, total_price, travel_date, status, passengers) 
        VALUES (%s, %s, %s, %s, %s, %s, %s, %s)
    """
    params = (user['email'], bus_id, item_name, 'bus', total_price, req_data.get('date'), 'confirmed', passengers)
    booking_id = execute_query(query, params, commit=True)
    
    return jsonify({
        "message": "Bus ticket booked successfully!", 
        "booking_id": booking_id,
        "total_price": float(total_price)
    })

@app.route('/api/cancel_booking', methods=['POST'])
@token_required
def cancel_booking(current_user):
    req_data = request.json
    booking_id = req_data.get('booking_id')
    
    if not booking_id:
        return jsonify({"error": "Booking ID is required"}), 400
        
    # Get user email
    user = execute_query("SELECT email FROM users WHERE username = %s", (current_user,), fetch=True, fetchone=True)
    if not user:
         return jsonify({"error": "User not found"}), 404
         
    booking = execute_query("SELECT * FROM bookings WHERE id = %s", (booking_id,), fetch=True, fetchone=True)
    
    if not booking:
        return jsonify({"error": "Booking not found"}), 404
        
    if booking['user_email'] != user['email']:
        return jsonify({"error": "Unauthorized to cancel this booking"}), 403
        
    if booking['status'] == 'cancelled':
        return jsonify({"error": "Booking is already cancelled"}), 400

    execute_query("UPDATE bookings SET status = 'cancelled' WHERE id = %s", (booking_id,), commit=True)
    
    return jsonify({"message": "Booking cancelled successfully"})

# WebSocket Events

@socketio.on('start_tracking')
def track_cab(data):
    booking_id = data.get('booking_id')
    lat = data.get('start_lat')
    lon = data.get('start_lon')

    # Basic simulation of movement
    # In a real app, this would receive updates from a driver app
    for i in range(30): 
        # Simulate small random movement
        lat += random.uniform(-0.0005, 0.0005)
        lon += random.uniform(-0.0005, 0.0005)

        emit('cab_location', {
            "booking_id": booking_id,
            "lat": lat,
            "lon": lon
        })
        
        socketio.sleep(2)

@socketio.on('send_message')
def handle_message(data):
    print(f"Message passed: {data}")
    emit('receive_message', data, broadcast=True)

@socketio.on('call_driver')
def handle_call_driver(data):
    booking_id = data.get("booking_id")
    username = data.get("username")

    # Broadcast system message
    message = {
        "sender": "System",
        "message": f"{username} is calling the driver 📞",
        "booking_id": booking_id
    }
    
    emit("receive_message", message, broadcast=True)

if __name__ == "__main__":
    print("--- Starting SocketIO server on 127.0.0.1:5000 ---")
    try:
        socketio.run(app, debug=True, port=5000, host='127.0.0.1', use_reloader=False, allow_unsafe_werkzeug=True)
    except Exception as e:
        print(f"CRITICAL ERROR: {e}")
