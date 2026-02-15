import mysql.connector
import sys

try:
    connection = mysql.connector.connect(
        host='localhost',
        database='kazakh_learning',
        user='root',
        password=''
    )
    if connection.is_connected():
        cursor = connection.cursor()
        cursor.execute("SELECT id, title_kk FROM courses")
        rows = cursor.fetchall()
        
        with open('c:/xamp/htdocs/my-ap/courses_check.txt', 'w', encoding='utf-8') as f:
            for row in rows:
                f.write(f"{row[0]}: {row[1]}\n")
        
        print("Done")

except Exception as e:
    print(e)
finally:
    if 'connection' in locals() and connection.is_connected():
        connection.close()
