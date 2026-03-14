import socket
def check_port(host, port):
    with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
        s.settimeout(2)
        try:
            s.connect((host, port))
            print(f"Port {port} on {host} is OPEN")
            return True
        except:
            print(f"Port {port} on {host} is CLOSED")
            return False

check_port('127.0.0.1', 3306)
check_port('localhost', 3306)
check_port('127.0.0.1', 3307)
check_port('localhost', 3307)
