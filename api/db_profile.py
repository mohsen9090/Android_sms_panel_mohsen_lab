import sqlite3

DB = "/var/www/lab.claude24/api/lab.db"

def init_profile():
    con = sqlite3.connect(DB)
    cur = con.cursor()

    cur.execute("""
    CREATE TABLE IF NOT EXISTS patient_profile (
        mobile TEXT PRIMARY KEY,
        fname TEXT,
        lname TEXT,
        age INTEGER,
        national TEXT,
        city TEXT,
        province TEXT,
        address TEXT,
        lat REAL,
        lon REAL,
        card_img TEXT,
        face_img TEXT
    );
    """)

    con.commit()
    con.close()

if __name__ == "__main__":
    init_profile()
