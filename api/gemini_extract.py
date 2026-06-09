import json
import os

from google import genai
from google.genai import types as genai_types
import httpx


EXTRACTED_PREFIX = "\n__gemini_extracted__::"

SYSTEM_INSTRUCTION = (
    "Analyze the Instagram post below (caption + image) for a nightlife event. "
    "Return valid JSON only, no markdown, no explanation. "
    "Fields: "
    "isEvent (bool): whether this post announces an event, "
    "eventName (string | null): the event's name/title, "
    "date (string | null): date in DD.MM.YYYY format, "
    "time (string | null): event start time (e.g. \"23:00\"), "
    "djName (string | null): performing DJ/artist name, "
    "ticketPrice (string | null): price info, "
    "dressCode (string | null): dress code, "
    "isFree (bool | null): whether entry is free, null if unknown. "
    "If not an event, return {\"isEvent\": false}. "
    "Support Serbian, Hungarian, and English text."
)

MODEL = "gemini-2.0-flash-001"


def _get_client() -> genai.Client | None:
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        print("    [gemini] GEMINI_API_KEY not set, skipping")
        return None
    return genai.Client(api_key=api_key)


def extract_event(caption: str | None, image_url: str | None = None) -> dict:
    client = _get_client()
    if not client:
        return {"isEvent": False}

    parts: list = []

    if image_url:
        try:
            resp = httpx.get(image_url, follow_redirects=True, timeout=15)
            resp.raise_for_status()
            img_data = resp.content
            mime = resp.headers.get("content-type", "image/jpeg")
            parts.append(genai_types.Part.from_bytes(data=img_data, mime_type=mime))
        except Exception as e:
            print(f"    [gemini] Image download failed: {e}")

    caption_text = strip_extracted_data(caption)
    parts.append(caption_text if caption_text else "No caption")

    try:
        response = client.models.generate_content(
            model=MODEL,
            contents=parts,
            config=genai_types.GenerateContentConfig(
                response_mime_type="application/json",
                system_instruction=SYSTEM_INSTRUCTION,
            ),
        )
        return json.loads(response.text)
    except Exception as e:
        print(f"    [gemini] API error: {e}")
        return {"isEvent": False}


def encode_caption(raw_caption: str | None, extracted: dict) -> str:
    text = raw_caption or ""
    if extracted.get("isEvent"):
        return f"{text}{EXTRACTED_PREFIX}{json.dumps(extracted, ensure_ascii=False)}"
    return text


def strip_extracted_data(raw: str | None) -> str | None:
    if not raw:
        return None
    if EXTRACTED_PREFIX in raw:
        return raw.split(EXTRACTED_PREFIX, 1)[0]
    return raw


def parse_extracted_data(raw: str | None) -> dict | None:
    if not raw:
        return None
    if EXTRACTED_PREFIX in raw:
        try:
            _, json_part = raw.split(EXTRACTED_PREFIX, 1)
            return json.loads(json_part)
        except (json.JSONDecodeError, ValueError):
            return None
    return None
