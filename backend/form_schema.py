FIELDS = [
    {"id": "name", "label": "Full Name"},
    {"id": "email", "label": "Email Address"},
    {"id": "phone", "label": "Phone Number"},
    {"id": "location", "label": "Location"},
    {"id": "experience", "label": "Years of Experience"},
    {"id": "current_role", "label": "Current Role"},
    {"id": "current_company", "label": "Current Company"},
    {"id": "skills", "label": "Key Skills"},
    {"id": "notice_period", "label": "Notice Period"},
    {"id": "expected_salary", "label": "Expected Salary"},
    {"id": "education", "label": "Education"},
    {"id": "reason_change", "label": "Reason for Change"},
    {"id": "linkedin", "label": "LinkedIn Profile"},
]

FIELD_IDS = [f["id"] for f in FIELDS]


def get_first_question():
    return (
        "Hello! Welcome to the interview. I'm your AI recruiter and I'll be helping "
        "you fill out your application today. Let's start with the basics — could you "
        "please tell me your full name?"
    )
