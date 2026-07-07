from pydantic import BaseModel, field_validator
from typing import Optional, List, Any
from datetime import datetime


# ── Auth ──────────────────────────────────────────────────────────────────────
class AdminResetPasswordRequest(BaseModel):
    new_password: str

class LoginRequest(BaseModel):
    role: str
    username: str
    password: str

    @field_validator("username")
    @classmethod
    def validate_username(cls, v, info):
        role = info.data.get("role")
        import re
        if role == "admin":
            email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
            if not re.match(email_regex, v):
                raise ValueError("Please enter a valid admin email address")
        elif role in ("hod", "teacher"):
            email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
            phone_regex = r"^\d{10}$"
            if not re.match(email_regex, v) and not re.match(phone_regex, v):
                raise ValueError("Please enter a valid 10-digit mobile number or email address")
        elif role == "student":
            if len(v) < 3:
                raise ValueError("Roll number must be at least 3 characters")
        return v

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    role: str
    name: str
    user_id: int
    extra: Optional[dict] = None


# ── Students ──────────────────────────────────────────────────────────────────
class StudentOut(BaseModel):
    student_id: int
    roll_no: str
    prn: Optional[str]
    name: str
    class_: str
    semester: int
    created_by_name: Optional[str] = None
    profile_photo: Optional[str] = None
    subjects: List[str] = []
    model_config = {"from_attributes": True}

    @field_validator("subjects", mode="before")
    @classmethod
    def serialize_subjects(cls, v):
        if not v:
            return []
        res = []
        for x in v:
            if isinstance(x, str):
                res.append(x)
            elif hasattr(x, "name"):
                res.append(x.name)
        return res

class CreateStudentRequest(BaseModel):
    roll_no: str
    prn: Optional[str] = None
    name: str
    class_: str
    semester: int = 2
    password: Optional[str] = "Test@123"
    subjects: List[str] = []

    @field_validator("name")
    @classmethod
    def validate_student_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Student name must be at least 3 characters")
        return v

    @field_validator("roll_no")
    @classmethod
    def validate_roll_no(cls, v):
        import re
        roll_regex = r"^[a-zA-Z0-9_\-\/]+$"
        if len(v.strip()) < 3 or not re.match(roll_regex, v.strip()):
            raise ValueError("Roll number must be at least 3 characters and contain only alphanumeric characters, dashes, underscores, or slashes")
        return v.strip()

    @field_validator("semester")
    @classmethod
    def validate_semester(cls, v):
        if v < 1 or v > 8:
            raise ValueError("Semester must be a number between 1 and 8")
        return v

    @field_validator("password")
    @classmethod
    def validate_password(cls, v):
        if v and len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v


class AttendanceRecord(BaseModel):
    date: str
    subject: str
    status: str

class SubjectPercent(BaseModel):
    subject: str
    code: str
    total: int
    attended: int
    percent: float

class ChangePasswordRequest(BaseModel):
    current_password: str
    new_password: str
    confirm_password: str

    @field_validator("new_password")
    @classmethod
    def password_min_length(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

    @field_validator("confirm_password")
    @classmethod
    def passwords_match(cls, v, info):
        if "new_password" in info.data and v != info.data["new_password"]:
            raise ValueError("Passwords do not match")
        return v


# ── Teacher ───────────────────────────────────────────────────────────────────
class MarkAttendanceRequest(BaseModel):
    class_: str
    subject: str
    date: str
    time: Optional[str] = ""
    statuses: dict

class BulkAttendanceCorrectionRequest(BaseModel):
    class_: str
    subject: str
    date: str
    statuses: dict   # student_id -> "Present"|"Absent"


# ── Admin ─────────────────────────────────────────────────────────────────────
class CreateHODRequest(BaseModel):
    name: str
    phone: str
    email: str
    department: Optional[str] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    password: Optional[str] = None
    class_names: Optional[List[str]] = []

    @field_validator("name")
    @classmethod
    def validate_hod_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Full Name must be at least 3 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        cleaned = "".join(c for c in v if c.isdigit())
        if len(cleaned) != 10 or len(v) != 10:
            raise ValueError("Mobile number must be exactly 10 digits")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        import re
        email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
        if not re.match(email_regex, v):
            raise ValueError("Invalid email address")
        return v

class UpdateTeacherRequest(BaseModel):
    name: str
    phone: str
    email: str
    dept_id: Optional[int] = None
    password: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_teacher_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Full Name must be at least 3 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        cleaned = "".join(c for c in v if c.isdigit())
        if len(cleaned) != 10 or len(v) != 10:
            raise ValueError("Mobile number must be exactly 10 digits")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        import re
        email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
        if not re.match(email_regex, v):
            raise ValueError("Invalid email address")
        return v

class CreateTeacherRequest(BaseModel):
    name: str
    phone: str
    email: str
    password: str
    dept_id: Optional[int] = None
    assignments: Optional[List[dict]] = []

    @field_validator("name")
    @classmethod
    def validate_teacher_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Full Name must be at least 3 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        cleaned = "".join(c for c in v if c.isdigit())
        if len(cleaned) != 10 or len(v) != 10:
            raise ValueError("Mobile number must be exactly 10 digits")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        import re
        email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
        if not re.match(email_regex, v):
            raise ValueError("Invalid email address")
        return v

class HODOut(BaseModel):
    hod_id: int
    name: str
    phone: str
    email: Optional[str]
    department: Optional[str]
    dept_id: Optional[int]
    dept_name: Optional[str] = None
    dept_ids: List[int] = []
    dept_names: List[str] = []
    created_at: Optional[datetime]
    classes: List[str] = []
    profile_photo: Optional[str] = None
    model_config = {"from_attributes": True}

class TeacherOut(BaseModel):
    teacher_id: int
    name: str
    phone: str
    email: Optional[str] = None
    dept_id: Optional[int] = None
    dept_name: Optional[str] = None
    assignments: List[dict] = []
    created_by_name: Optional[str] = None
    profile_photo: Optional[str] = None
    model_config = {"from_attributes": True}

class ActivityLogOut(BaseModel):
    log_id: int
    actor_role: str
    actor_id: int
    actor_name: str
    action: str
    target: Optional[str]
    detail: Optional[str]
    ip_address: Optional[str]
    created_at: Optional[datetime]
    model_config = {"from_attributes": True}

class AdminReportRow(BaseModel):
    roll_no: str
    name: str
    class_: str
    total: int
    attended: int
    percent: float

class BulkImportRequest(BaseModel):
    class_: str
    semester: int = 2
    data: str

class TeacherImportRequest(BaseModel):
    data: str

class AssignClassToHODRequest(BaseModel):
    hod_id: int
    class_name: str

class AdminCreateClassRequest(BaseModel):
    class_name: str
    hod_id: Optional[int] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    semester: int = 2
    subjects: List[int] = []

    @field_validator("dept_ids")
    @classmethod
    def validate_dept_ids(cls, v):
        if not v or len(v) == 0:
            raise ValueError("Please associate this class with at least one department")
        return v

class AdminUpdateClassRequest(BaseModel):
    class_name: str
    hod_id: Optional[int] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    semester: Optional[int] = None
    subjects: List[int] = []

    @field_validator("dept_ids")
    @classmethod
    def validate_dept_ids(cls, v):
        if not v or len(v) == 0:
            raise ValueError("Please associate this class with at least one department")
        return v

class UpdateProfileRequest(BaseModel):
    name: str
    email: Optional[str] = None
    phone: str
    department: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_profile_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Full Name must be at least 3 characters")
        return v

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, v):
        cleaned = "".join(c for c in v if c.isdigit())
        if len(cleaned) != 10 or len(v) != 10:
            raise ValueError("Phone number must be exactly 10 digits")
        return cleaned

    @field_validator("email")
    @classmethod
    def validate_email(cls, v):
        if v:
            import re
            email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
            if not re.match(email_regex, v):
                raise ValueError("Invalid email address format")
        return v

# ── Holiday ───────────────────────────────────────────────────────────────────
class HolidayCreate(BaseModel):
    date: str
    name: str

class HolidayOut(BaseModel):
    holiday_id: int
    date: str
    name: str
    created_by: str
    model_config = {"from_attributes": True}

# ── Notifications ─────────────────────────────────────────────────────────────
class NotificationCreate(BaseModel):
    recipient_role: str
    recipient_id: Optional[int] = None
    title: str
    message: str

class NotificationOut(BaseModel):
    notification_id: int
    title: str
    message: str
    is_read: bool
    created_by_role: str
    created_at: Optional[datetime]
    model_config = {"from_attributes": True}

# ── HOD ───────────────────────────────────────────────────────────────────────
class CreateClassRequest(BaseModel):
    class_name: str
    division: Optional[str] = None
    department: Optional[str] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    semester: int = 2

class AssignTeacherRequest(BaseModel):
    class_name: str
    subject: str
    teacher_id: int   # use teacher_id directly (fixed from phone string)

class HodReportRow(BaseModel):
    roll_no: str
    name: str
    total: int
    attended: int
    percent: float

class RemoveStudentRequest(BaseModel):
    student_id: int   # fixed: use integer PK, not ambiguous string

class RemoveTeacherRequest(BaseModel):
    phone: str

class UpdateTeacherPhoneRequest(BaseModel):
    key: str
    new_phone: str

class ClassImportRequest(BaseModel):
    class_: str
    semester: int = 2
    data: str
    assignments: Optional[str] = ""

class PublicStatsResponse(BaseModel):
    total_students: int
    total_teachers: int
    total_classes: int
    total_hods: int

# ── College Settings ─────────────────────────────────────────────────────────
class CollegeSettingsUpdate(BaseModel):
    college_name: str
    college_short_name: Optional[str] = None
    college_address: Optional[str] = None
    logo_url: Optional[str] = None
    bg_url: Optional[str] = None
    attendance_threshold: int = 75
    academic_year: Optional[str] = None

class CollegeSettingsOut(BaseModel):
    id: int
    college_name: str
    college_short_name: Optional[str]
    college_address: Optional[str]
    logo_url: Optional[str]
    bg_url: Optional[str]
    attendance_threshold: int
    academic_year: Optional[str]
    model_config = {"from_attributes": True}


# ── Departments ──────────────────────────────────────────────────────────────
class DepartmentCreate(BaseModel):
    name: str
    code: Optional[str] = None
    description: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_dept_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Department Name must be at least 3 characters")
        return v

class DepartmentUpdate(BaseModel):
    name: str
    code: Optional[str] = None
    description: Optional[str] = None

    @field_validator("name")
    @classmethod
    def validate_dept_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Department Name must be at least 3 characters")
        return v

class DepartmentOut(BaseModel):
    dept_id: int
    name: str
    code: Optional[str]
    description: Optional[str]
    model_config = {"from_attributes": True}


# ── Subjects ──────────────────────────────────────────────────────────────────
class SubjectCreate(BaseModel):
    name: str
    code: Optional[str] = None
    department: Optional[str] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    classes: List[str] = []

    @field_validator("name")
    @classmethod
    def validate_subject_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Subject name must be at least 3 characters")
        return v

    @field_validator("dept_ids")
    @classmethod
    def validate_dept_ids(cls, v):
        if not v or len(v) == 0:
            raise ValueError("Please assign this subject to at least one department")
        return v

class SubjectUpdate(BaseModel):
    name: str
    code: Optional[str] = None
    department: Optional[str] = None
    dept_id: Optional[int] = None
    dept_ids: List[int] = []
    classes: List[str] = []

    @field_validator("name")
    @classmethod
    def validate_subject_name(cls, v):
        if len(v.strip()) < 3:
            raise ValueError("Subject name must be at least 3 characters")
        return v

    @field_validator("dept_ids")
    @classmethod
    def validate_dept_ids(cls, v):
        if not v or len(v) == 0:
            raise ValueError("Please assign this subject to at least one department")
        return v

class SubjectOut(BaseModel):
    subject_id: int
    name: str
    code: Optional[str]
    department: Optional[str]
    dept_id: Optional[int]
    dept_name: Optional[str] = None
    dept_ids: List[int] = []
    dept_names: List[str] = []
    assigned_classes: List[str] = []
    created_by_name: Optional[str] = None
    model_config = {"from_attributes": True}


# ── Leave Management ─────────────────────────────────────────────────────────
class LeaveApplyRequest(BaseModel):
    leave_type: str       # Casual Leave, Sick Leave, Personal Leave, Other
    start_date: str       # YYYY-MM-DD
    end_date: str         # YYYY-MM-DD
    reason: str

    @field_validator("reason")
    @classmethod
    def validate_reason(cls, v):
        if len(v.strip()) < 10:
            raise ValueError("Reason must be at least 10 characters long")
        return v

    @field_validator("end_date")
    @classmethod
    def validate_date_range(cls, v, info):
        if "start_date" in info.data:
            from datetime import datetime
            try:
                start = datetime.strptime(info.data["start_date"], "%Y-%m-%d").date()
                end = datetime.strptime(v, "%Y-%m-%d").date()
                if start > end:
                    raise ValueError("Start date cannot be after end date")
            except ValueError as ve:
                if "Start date cannot be after end date" in str(ve):
                    raise ve
                raise ValueError("Dates must be in YYYY-MM-DD format")
        return v

class LeaveReviewRequest(BaseModel):
    status: str           # approved or rejected
    comment: Optional[str] = None

class LeaveOut(BaseModel):
    leave_id: int
    applicant_role: str
    applicant_id: int
    applicant_name: Optional[str] = None
    leave_type: str
    start_date: str
    end_date: str
    reason: str
    status: str
    reviewed_by_role: Optional[str] = None
    reviewed_by_name: Optional[str] = None
    review_comment: Optional[str] = None
    created_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── Face Detection Attendance ─────────────────────────────────────────────────
class FaceRegisterRequest(BaseModel):
    face_descriptor: list   # Array of 128 floats

class FaceAttendanceRequest(BaseModel):
    face_descriptor: list   # Array of 128 floats to match

class StaffAttendanceOut(BaseModel):
    id: int
    role: str
    user_id: int
    date: str
    check_in_time: Optional[str] = None
    status: str
    verified_by: str
    created_at: Optional[datetime] = None
    model_config = {"from_attributes": True}


# ── SaaS ──────────────────────────────────────────────────────────────────────
class TenantSignupRequest(BaseModel):
    name: str
    slug: str
    admin_email: str
    admin_name: str
    admin_password: str
    plan_tier: Optional[str] = "starter"
    plan_duration: Optional[str] = "monthly"
    razorpay_payment_id: Optional[str] = None

    @field_validator("admin_email")
    @classmethod
    def validate_admin_email(cls, v):
        import re
        email_regex = r"^[^\s@]+@[^\s@]+\.[^\s@]+$"
        if not re.match(email_regex, v):
            raise ValueError("Please enter a valid admin email address")
        return v

    @field_validator("admin_password")
    @classmethod
    def validate_admin_password(cls, v):
        if len(v) < 6:
            raise ValueError("Admin password must be at least 6 characters")
        return v

class UpgradePlanRequest(BaseModel):
    razorpay_payment_id: str
    plan_duration: Optional[str] = "monthly"

class TenantStatusResponse(BaseModel):
    name: str
    slug: str
    logo_url: Optional[str] = None
    bg_url: Optional[str] = None
    college_name: str
    attendance_threshold: int = 75
    plan_tier: Optional[str] = "starter"
    plan_duration: Optional[str] = "monthly"
    plan_expires_at: Optional[datetime] = None
    announcements: Optional[List[dict]] = []


