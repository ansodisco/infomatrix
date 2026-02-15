import mysql.connector

try:
    connection = mysql.connector.connect(
        host='localhost',
        database='kazakh_learning',
        user='root',
        password=''
    )
    if connection.is_connected():
        cursor = connection.cursor()
        query = "UPDATE courses SET title_kk = 'Қазақша сөйлесу негіздері' WHERE id = 5"
        cursor.execute(query)
        connection.commit()
        print(f"Updated {cursor.rowcount} rows")
except Exception as e:
    print(e)
finally:
    if 'connection' in locals() and connection.is_connected():
        connection.close()
