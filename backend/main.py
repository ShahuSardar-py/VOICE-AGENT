import json
import asyncio
import traceback
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from form_schema import FIELDS, FIELD_IDS, get_first_question
from ai import process_answer
from tts import stream_tts

app = FastAPI(title="Voice Recruitment Agent")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.websocket("/ws/interview")
async def interview_ws(ws: WebSocket):
    await ws.accept()
    print("🎙️  Client connected")

    filled = {}
    interrupted = False

    async def speak(text: str):
        nonlocal interrupted
        interrupted = False
        try:
            await ws.send_json({"type": "speaking_start", "text": text})
            async for chunk in stream_tts(text):
                if interrupted:
                    break
                await ws.send_bytes(chunk)
            await ws.send_json({"type": "speaking_end"})
        except Exception as e:
            print(f"TTS Error: {e}")
            traceback.print_exc()
            await ws.send_json({"type": "tts_error", "text": text})

    try:
        # Greet the candidate
        await speak(get_first_question())

        # Message loop
        while True:
            raw = await ws.receive()

            if raw.get("type") == "websocket.disconnect":
                break

            if "text" in raw:
                msg = json.loads(raw["text"])
                msg_type = msg.get("type")

                if msg_type == "answer":
                    transcript = msg.get("transcript", "")
                    print(f"📝 Transcript: {transcript}")

                    result = await process_answer(transcript, filled)
                    extracted = result.get("extracted", {})
                    done = result.get("done", False)
                    next_question = result.get("next_question", "")

                    # Merge extracted fields
                    for key, value in extracted.items():
                        if key in FIELD_IDS and value:
                            filled[key] = value

                    # Send updated fields
                    await ws.send_json({"type": "fields", "data": filled})

                    if done or len(filled) >= len(FIELDS):
                        await ws.send_json({
                            "type": "complete",
                            "data": filled,
                        })
                        await speak(
                            "Wonderful! We've collected all the information. "
                            "Please review the form on the right and click Submit when you're ready. "
                            "Thank you for your time!"
                        )
                    else:
                        await speak(next_question)

                elif msg_type == "interrupt":
                    interrupted = True
                    await ws.send_json({"type": "interrupted"})
                    print("⚡ Interrupted by user")

                elif msg_type == "submit":
                    print(f"✅ Submitted: {json.dumps(filled, indent=2)}")
                    await ws.send_json({"type": "submitted"})

                elif msg_type == "ping":
                    await ws.send_json({"type": "pong"})

    except WebSocketDisconnect:
        print("🔌 Client disconnected")
    except Exception as e:
        print(f"WebSocket error: {e}")
        traceback.print_exc()
