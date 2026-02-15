import sqlite3
import sys

# Force utf-8 for output if possible, but better to just avoid printing non-ascii
# sys.stdout.reconfigure(encoding='utf-8')

try:
    conn = sqlite3.connect('kazakh_learning.db')
    cursor = conn.cursor()
    
    # Update
    cursor.execute("UPDATE courses SET title_kk = 'Қазақша сөйлесу негіздері' WHERE id = 5")
    conn.commit()
    
    print("Update executed successfully.")
    
    conn.close()
except Exception as e:
    print(f"Error: {e}")
