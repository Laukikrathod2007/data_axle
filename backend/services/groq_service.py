import json
import logging
from groq import Groq
from backend.config import settings

logger = logging.getLogger(__name__)

class GroqService:
    def __init__(self):
        self.is_fallback = settings.IS_FALLBACK_MODE
        self.client = None
        if not self.is_fallback:
            try:
                self.client = Groq(api_key=settings.GROQ_API_KEY)
            except Exception as e:
                logger.warning(f"Failed to initialize Groq client: {e}")
                self.is_fallback = True

    def get_structured_completion(self, system_prompt: str, user_prompt: str, fallback_response: dict) -> dict:
        if self.is_fallback:
            logger.info("Using fallback mode for Groq completion.")
            return fallback_response

        try:
            completion = self.client.chat.completions.create(
                model="llama-3.3-70b-versatile",
                messages=[
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ],
                temperature=0.3,
                max_tokens=2048,
                response_format={"type": "json_object"}
            )
            response_content = completion.choices[0].message.content
            return json.loads(response_content)
        except Exception as e:
            logger.error(f"Groq API call failed: {e}")
            return fallback_response

groq_service = GroqService()
