import sqlite3
import os

db_file = 'kazakh_learning.db'

if not os.path.exists(db_file):
    print(f"Error: {db_file} not found.")
    exit(1)

try:
    print(f"Attempting to connect to {db_file}...")
    conn = sqlite3.connect(db_file)
    cursor = conn.cursor()
    
    print("Connection successful. Listing tables...")
    cursor.execute("SELECT name FROM sqlite_master WHERE type='table';")
    tables = cursor.fetchall()
    
    print("Tables found:")
    for t in tables:
        print(f"- {t[0]}")
        
    print("\nChecking courses table...")
    cursor.execute("SELECT * FROM courses LIMIT 1")
    row = cursor.fetchone()
    print("Row 1:", row)
    
    conn.close()
    print("\nDatabase seems OK (readable).")

except sqlite3.DatabaseError as e:
    print(f"\nCRITICAL ERROR: Database is corrupted or unreadable.\nDetails: {e}")
except Exception as e:
    print(f"\nError: {e}")
