import sqlite3

def update_grammar():
    conn = sqlite3.connect('kazakh_learning.db')
    cursor = conn.cursor()
    
    # Courses to update (Description updates)
    courses_to_update = [
        ("Learn the basics of the Kazakh alphabet and correct pronunciation.", "Қазақ әліпбиінің негіздері мен дұрыс айтылымын үйреніңіз.", 1),
        ("Common phrases for everyday conversations.", "Күнделікті әңгімелер үшін жалпы сөз тіркестері.", 2),
        ("Master numbers from 1 to 1,000 and beyond.", "1-ден 1000-ға дейінгі және одан әрі сандарды меңгеріңіз.", 3),
        ("Understand the fundamental structures of Kazakh sentences.", "Қазақ сөйлемдерінің құрылымын түсіну.", 4),
        ("Practice real-life conversations and practical dialogues.", "Нақты өмірдегі әңгімелер мен диалогтарды жаттықтыру.", 5),
        ("Explore the beauty of Kazakh poetry and prose.", "Қазақ поэзиясы мен прозасын зерттеңіз.", 6)
    ]
    
    for desc_en, desc_kk, course_id in courses_to_update:
        cursor.execute("UPDATE courses SET description_en = ?, description_kk = ? WHERE id = ?", (desc_en, desc_kk, course_id))
    
    # Specific title update for Course 5
    cursor.execute("UPDATE courses SET title_kk = 'Қазақша сөйлесім негіздері' WHERE id = 5")
    
    conn.commit()
    print("Database grammar (EN & KK) updated successfully!")
    conn.close()

if __name__ == "__main__":
    update_grammar()
