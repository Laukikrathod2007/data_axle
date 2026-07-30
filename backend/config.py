import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
    IS_FALLBACK_MODE = not bool(GROQ_API_KEY)

settings = Settings()
