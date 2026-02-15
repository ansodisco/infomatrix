import sqlite3

try:
    conn = sqlite3.connect('kazakh_learning.db')
    cursor = conn.cursor()
    
    # Check current value
    cursor.execute("SELECT title_kk FROM courses WHERE id = 5")
    old_val = cursor.fetchone()
    print(f"Old value: {old_val}")

    # Update
    cursor.execute("UPDATE courses SET title_kk = 'Қазақша сөйлесу негіздері' WHERE id = 5")
    conn.commit()
    
    # Verify
    cursor.execute("SELECT title_kk FROM courses WHERE id = 5")
    new_val = cursor.fetchone()
    print(f"New value: {new_val}")
    
    conn.close()
    print("Update successful")
except Exception as e:
    print(f"Error: {e}")
