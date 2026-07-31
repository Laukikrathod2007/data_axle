import json
import logging
from backend.config import settings

logger = logging.getLogger(__name__)

class GroqService:
    def __init__(self):
        self.is_fallback = settings.IS_FALLBACK_MODE
        self.client = None
        if not self.is_fallback:
            try:
                import httpx
                from groq import Groq
                # Fix: pass a clean httpx client without proxy env-var injection
                # that causes "unexpected keyword argument 'proxies'" in newer httpx
                http_client = httpx.Client(timeout=30.0)
                self.client = Groq(api_key=settings.GROQ_API_KEY, http_client=http_client)
                logger.info("Groq client initialised successfully.")
            except Exception as e:
                logger.warning(f"Failed to initialize Groq client: {e}. Falling back to heuristic mode.")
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
