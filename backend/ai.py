import os
import json
from dotenv import load_dotenv
from mistralai import Mistral

load_dotenv()

MISTRAL_API_KEY = os.getenv("MISTRAL_API_KEY")
client = Mistral(api_key=MISTRAL_API_KEY)
MODEL = "mistral-small-latest"

SYSTEM_PROMPT = """You are a friendly AI recruiter conducting a voice-based phone interview. 
Your goal is to extract specific fields from the candidate's spoken answers.

The fields you need to collect are:
- name: Full Name
- email: Email Address
- phone: Phone Number
- location: Location
- experience: Years of Experience
- current_role: Current Role
- current_company: Current Company
- skills: Key Skills
- notice_period: Notice Period
- expected_salary: Expected Salary
- education: Education
- reason_change: Reason for Change
- linkedin: LinkedIn Profile

Instructions:
1. When the candidate speaks, extract any fields you can from their answer.
2. Acknowledge their answer briefly and conversationally, then ask about the next unfilled field.
3. Be warm, professional, and concise — this is a voice call, so keep responses short.
4. If the candidate provides multiple pieces of info at once, extract all of them.
5. When ALL fields are filled, set done=true and give a brief thank-you.

You MUST reply ONLY with valid JSON in this exact format (no markdown, no extra text):
{"extracted": {"field_id": "value"}, "next_question": "Your next question here", "done": false}

Examples:
- If they say "I'm John": {"extracted": {"name": "John"}, "next_question": "Great to meet you, John! What's your email address?", "done": false}
- If they say "I work at Google as a Senior Engineer": {"extracted": {"current_company": "Google", "current_role": "Senior Engineer"}, "next_question": "Impressive! How many years of experience do you have?", "done": false}
"""


async def process_answer(transcript: str, filled: dict) -> dict:
    """
    Send the candidate's transcript + already-filled fields to Mistral
    and return parsed JSON with extracted fields and the next question.
    """
    filled_summary = "\n".join(
        f"- {k}: {v}" for k, v in filled.items()
    ) if filled else "None yet."

    user_message = (
        f"Already filled fields:\n{filled_summary}\n\n"
        f"Candidate just said: \"{transcript}\"\n\n"
        f"Extract any new fields and ask about the next unfilled one."
    )

    try:
        response = await client.chat.complete_async(
            model=MODEL,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user", "content": user_message},
            ],
            temperature=0.3,
        )

        text = response.choices[0].message.content.strip()

        # Strip markdown fences if Mistral wraps in ```json blocks
        if text.startswith("```"):
            lines = text.split("\n")
            # Remove first and last lines (the fences)
            lines = [l for l in lines if not l.strip().startswith("```")]
            text = "\n".join(lines).strip()

        result = json.loads(text)
        return result

    except (json.JSONDecodeError, Exception) as e:
        print(f"AI parse error: {e}")
        # Fallback: ask about first unfilled field
        from form_schema import FIELDS
        unfilled = [f for f in FIELDS if f["id"] not in filled]
        if unfilled:
            next_field = unfilled[0]
            return {
                "extracted": {},
                "next_question": f"Sorry, I didn't catch that clearly. Could you tell me your {next_field['label'].lower()}?",
                "done": False,
            }
        return {
            "extracted": {},
            "next_question": "Thank you! It looks like we have all the information we need.",
            "done": True,
        }
