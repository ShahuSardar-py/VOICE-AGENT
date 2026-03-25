import os
import base64
import httpx
from dotenv import load_dotenv

load_dotenv()

CARTESIA_API_KEY = os.getenv("CARTESIA_API_KEY")
CARTESIA_URL = "https://api.cartesia.ai/tts/sse"
VOICE_ID = "f786b574-daa5-4673-aa0c-cbe3e8534c02"  # Katie
MODEL_ID = "sonic-3"


async def stream_tts(text: str):
    """
    Async generator that POSTs to the Cartesia SSE endpoint and yields
    raw PCM float32 bytes decoded from the base64 `data` field of each
    SSE event.
    """
    headers = {
        "X-API-Key": CARTESIA_API_KEY,
        "Cartesia-Version": "2024-06-10",
        "Content-Type": "application/json",
    }
    payload = {
        "model_id": MODEL_ID,
        "transcript": text,
        "voice": {"mode": "id", "id": VOICE_ID},
        "output_format": {
            "container": "raw",
            "encoding": "pcm_f32le",
            "sample_rate": 22050,
        },
        "language": "en",
    }

    async with httpx.AsyncClient(timeout=30.0) as client:
        async with client.stream(
            "POST", CARTESIA_URL, json=payload, headers=headers
        ) as response:
            response.raise_for_status()
            buffer = ""
            async for line in response.aiter_lines():
                if line.startswith("data:"):
                    data = line[len("data:"):].strip()
                    if data and data != "done":
                        try:
                            raw = base64.b64decode(data)
                            yield raw
                        except Exception:
                            pass
                elif line == "":
                    # SSE event boundary — ignore
                    pass
