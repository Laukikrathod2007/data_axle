import os
from pathlib import Path
from dotenv import load_dotenv

dotenv_path = Path(__file__).parent / ".env"
load_dotenv(dotenv_path=dotenv_path)

class Settings:
    GROQ_API_KEY = os.environ.get("GROQ_API_KEY", "")
    IS_FALLBACK_MODE = not bool(GROQ_API_KEY)

settings = Settings()
