import os
from sqlalchemy import create_engine, text
from passlib.hash import pbkdf2_sha256

DATABASE_URL = "postgresql://postgres:root@localhost:5432/attendly_db"
engine = create_engine(DATABASE_URL)

def run_seed():
    with engine.connect() as conn:
        trans = conn.begin()
        try:
            # Set search path to tenant_demo
            conn.execute(text("SET search_path TO tenant_demo, public"))
            
            # 1. Clean existing records (in reverse dependency order)
            print("Cleaning old demo data...")
            conn.execute(text("TRUNCATE TABLE student_subjects CASCADE"))
            conn.execute(text("TRUNCATE TABLE teacher_assignments CASCADE"))
            conn.execute(text("TRUNCATE TABLE attendance CASCADE"))
            conn.execute(text("TRUNCATE TABLE staff_attendance CASCADE"))
            conn.execute(text("TRUNCATE TABLE staff_leaves CASCADE"))
            conn.execute(text("TRUNCATE TABLE students CASCADE"))
            conn.execute(text("TRUNCATE TABLE teachers CASCADE"))
            conn.execute(text("TRUNCATE TABLE hod_classes CASCADE"))
            conn.execute(text("TRUNCATE TABLE hods CASCADE"))
            conn.execute(text("TRUNCATE TABLE subjects CASCADE"))
            conn.execute(text("TRUNCATE TABLE departments CASCADE"))
            conn.execute(text("TRUNCATE TABLE admins CASCADE"))

            # 2. Seed Admin
            print("Seeding Admin...")
            admin_pwd = pbkdf2_sha256.hash("Admin@123")
            conn.execute(
                text("INSERT INTO admins (name, email, password_hash) VALUES (:name, :email, :pwd)"),
                {"name": "Demo Admin", "email": "admin@example.com", "pwd": admin_pwd}
            )

            # 3. Seed Department
            print("Seeding Department...")
            conn.execute(
                text("INSERT INTO departments (name, code, description) VALUES (:name, :code, :desc)"),
                {"name": "Computer Science & Engineering", "code": "CSE", "desc": "CS and IT department"}
            )
            dept_id = conn.execute(text("SELECT dept_id FROM departments WHERE code='CSE'")).scalar()

            # 4. Seed HOD (Manager)
            print("Seeding HOD...")
            hod_pwd = pbkdf2_sha256.hash("Satish123")
            conn.execute(
                text("INSERT INTO hods (name, phone, email, department, dept_id, password_hash) VALUES (:name, :phone, :email, :dept_name, :dept_id, :pwd)"),
                {"name": "Prof. Satish Patil", "phone": "9764996844", "email": "hod@example.com", "dept_name": "Computer Science & Engineering", "dept_id": dept_id, "pwd": hod_pwd}
            )
            hod_id = conn.execute(text("SELECT hod_id FROM hods WHERE phone='9764996844'")).scalar()

            # 5. Seed Class
            print("Seeding HOD Class...")
            conn.execute(
                text("INSERT INTO hod_classes (hod_id, class_name, division, department, dept_id, semester) VALUES (:hod_id, :class_name, :division, :dept_name, :dept_id, :sem)"),
                {"hod_id": hod_id, "class_name": "MCA-I", "division": "A", "dept_name": "Computer Science & Engineering", "dept_id": dept_id, "sem": 2}
            )

            # 6. Seed Teacher
            print("Seeding Teacher...")
            teacher_pwd = pbkdf2_sha256.hash("Teacher@123")
            conn.execute(
                text("INSERT INTO teachers (name, phone, email, password_hash, dept_id, must_change_password) VALUES (:name, :phone, :email, :pwd, :dept_id, :must_change)"),
                {"name": "Prof. Jane Doe", "phone": "9876543210", "email": "teacher@example.com", "pwd": teacher_pwd, "dept_id": dept_id, "must_change": False}
            )
            teacher_id = conn.execute(text("SELECT teacher_id FROM teachers WHERE phone='9876543210'")).scalar()

            # 7. Seed Student
            print("Seeding Student...")
            student_pwd = pbkdf2_sha256.hash("Test@123")
            conn.execute(
                text("INSERT INTO students (roll_no, prn, name, class, semester, password_hash, must_change_password) VALUES (:roll_no, :prn, :name, :class_name, :sem, :pwd, :must_change)"),
                {"roll_no": "24MCA1A02", "prn": "42456530002", "name": "Ghanashyam Auti", "class_name": "MCA-I", "sem": 2, "pwd": student_pwd, "must_change": False}
            )
            student_id = conn.execute(text("SELECT student_id FROM students WHERE roll_no='24MCA1A02'")).scalar()

            # 8. Seed Subject
            print("Seeding Subject...")
            conn.execute(
                text("INSERT INTO subjects (name, code, department, dept_id) VALUES (:name, :code, :dept_name, :dept_id)"),
                {"name": "Advanced Java", "code": "CS-201", "dept_name": "Computer Science & Engineering", "dept_id": dept_id}
            )
            subject_id = conn.execute(text("SELECT subject_id FROM subjects WHERE code='CS-201'")).scalar()

            # 9. Bind Student to Subject
            conn.execute(
                text("INSERT INTO student_subjects (student_id, subject_id) VALUES (:stud_id, :subj_id)"),
                {"stud_id": student_id, "subj_id": subject_id}
            )

            # 10. Seed Teacher Assignment
            print("Seeding Teacher Assignment...")
            conn.execute(
                text("INSERT INTO teacher_assignments (teacher_id, subject, class) VALUES (:teacher_id, :subject, :class_name)"),
                {"teacher_id": teacher_id, "subject": "Advanced Java", "class_name": "MCA-I"}
            )

            trans.commit()
            print("Demo data seeded successfully!")
        except Exception as e:
            trans.rollback()
            print(f"Error seeding: {e}")
            raise e

if __name__ == "__main__":
    run_seed()
