import jwt
import datetime

secret = 'your_secret_key_here'
payload = {'user': 'test_user', 'exp': datetime.datetime.utcnow() + datetime.timedelta(hours=24)}

# Test encode
try:
    token = jwt.encode(payload, secret, algorithm="HS256")
    print(f"Encoded token type: {type(token)}")
    print(f"Token: {token}")
except Exception as e:
    print(f"Encode failed: {e}")

# Test decode
try:
    # Use the token we just generated
    data = jwt.decode(token, secret, algorithms=["HS256"])
    print(f"Decoded data: {data}")
except Exception as e:
    print(f"Decode failed: {e}")

# Test with a string token (like from frontend)
token_str = str(token)
try:
    data = jwt.decode(token_str, secret, algorithms=["HS256"])
    print(f"Decoded string token: {data}")
except Exception as e:
    print(f"Decode string token failed: {e}")
