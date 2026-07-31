from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.routers import resume, cover_letter, portfolio, jd_optimizer, skill_verify, team_contrib

app = FastAPI(title="DataAxle TalentIQ - Module 8 Team Contrib Enabled", version="1.0.0")

# Setup CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include Routers
app.include_router(resume.router)
app.include_router(cover_letter.router)
app.include_router(portfolio.router)
app.include_router(jd_optimizer.router)
app.include_router(skill_verify.router)
app.include_router(team_contrib.router)

@app.get("/")
def read_root():
    return {"message": "DataAxle TalentIQ Module 3 API is running!"}
