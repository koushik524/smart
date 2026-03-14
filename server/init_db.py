import mysql.connector

try:
    conn = mysql.connector.connect(
        host="localhost",
        user="root",
        password=""
    )
    cursor = conn.cursor()
    
    # Read schema.sql
    with open('schema.sql', 'r') as f:
        sql = f.read()
    
    # Split by semicolon to execute one by one
    commands = sql.split(';')
    for command in commands:
        if command.strip():
            try:
                cursor.execute(command)
            except Exception as e:
                print(f"Error executing command: {e}")
                
    conn.commit()
    cursor.close()
    conn.close()
    print("Database initialized successfully!")
except Exception as e:
    print(f"Initialization failed: {e}")
