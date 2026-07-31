from fastapi import APIRouter
from fastapi.responses import HTMLResponse
from typing import Dict, Any
from backend.services.portfolio_service import assemble_portfolio
from backend.sample_data import SAMPLE_PROFILE
import json

router = APIRouter(prefix="/api/portfolio", tags=["Portfolio"])

@router.get("/{username}")
async def get_portfolio(username: str) -> Dict[str, Any]:
    # In a real app we'd fetch profile based on username, here we use sample
    return assemble_portfolio(SAMPLE_PROFILE)

@router.get("/qr/{username}")
async def get_portfolio_qr(username: str):
    # Dummy endpoint for QR code string
    return {"qr_url": f"https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=https://talent-iq.com/portfolio/{username}"}

@router.get("/{username}/view", response_class=HTMLResponse)
async def view_portfolio_html(username: str):
    # Build data object
    profile = SAMPLE_PROFILE
    
    # Extract skills
    skills_json = json.dumps([{"name": s["name"], "level": s["level"]} for s in profile.get("skills", [])])
    
    # Extract scores for chart
    scores = profile.get("talent_score", {})
    scores_labels = ["Coding", "Project Quality", "Problem Solving", "Leadership", "Innovation", "Consistency"]
    scores_values = [
        scores.get("coding", 85),
        scores.get("project_quality", 85),
        scores.get("problem_solving", 80),
        scores.get("leadership", 70),
        scores.get("innovation", 80),
        scores.get("consistency", 85)
    ]

    # Convert projects, experience, certs to lists
    projects = profile.get("projects", [])
    experience = profile.get("experience", [])
    certifications = profile.get("certifications", [])

    # Project markup
    projects_html = ""
    for p in projects:
        tech_tags = "".join([f'<span class="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-300 text-xs font-semibold">{t}</span>' for t in p.get("tech", [])])
        projects_html += f"""
        <div class="p-5 rounded-2xl border border-white/10 bg-white/5 hover:border-indigo-500/30 transition-all space-y-3">
            <div class="flex justify-between items-center">
                <h4 class="text-base font-bold text-white">{p.get("name")}</h4>
                <span class="text-amber-400 text-xs font-semibold">★ {p.get("stars", 0)} stars</span>
            </div>
            <p class="text-xs text-slate-400 leading-relaxed">{p.get("description")}</p>
            <div class="flex flex-wrap gap-1.5 pt-1">
                {tech_tags}
            </div>
            <p class="text-xs text-indigo-400 font-medium">Impact: {p.get("impact")}</p>
        </div>
        """

    # Experience markup
    experience_html = ""
    for exp in experience:
        bullets = "".join([f'<li class="text-xs text-slate-400 leading-relaxed">• {h}</li>' for h in exp.get("highlights", [])])
        experience_html += f"""
        <div class="p-5 rounded-2xl border border-white/10 bg-white/5 hover:border-indigo-500/30 transition-all space-y-2">
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-baseline gap-1">
                <h4 class="text-sm font-bold text-white">{exp.get("role")} — <span class="text-indigo-400">{exp.get("company")}</span></h4>
                <span class="text-xs text-slate-500 font-semibold">{exp.get("start_date", "")} to {exp.get("end_date", "")}</span>
            </div>
            <ul class="space-y-1 pt-1">
                {bullets}
            </ul>
        </div>
        """

    # Certs markup
    certs_html = ""
    for cert in certifications:
        status_tag = '<span class="text-emerald-400 font-semibold">✓ Verified</span>' if cert.get("verified") else '<span class="text-slate-500">Not verified</span>'
        certs_html += f"""
        <div class="flex justify-between items-center text-xs text-slate-400 py-1.5 border-b border-white/5">
            <span>{cert.get("name")} ({cert.get("issuer")})</span>
            {status_tag}
        </div>
        """

    # Skills markup
    skills_html = ""
    for s in profile.get("skills", []):
        skills_html += f"""
        <div class="p-4 rounded-xl border border-white/10 bg-white/5 space-y-2">
            <div class="flex justify-between text-xs font-bold text-slate-300">
                <span>{s.get("name")}</span>
                <span class="text-indigo-400">{s.get("level")}%</span>
            </div>
            <div class="w-full bg-white/10 h-1.5 rounded-full overflow-hidden">
                <div class="bg-indigo-600 h-full rounded-full" style="width: {s.get("level")}%"></div>
            </div>
        </div>
        """

    html_content = f"""
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>{profile.get("name")} - AI Portfolio</title>
        <script src="https://cdn.tailwindcss.com"></script>
        <script src="https://cdn.jsdelivr.net/npm/chart.js"></script>
        <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;800;900&display=swap" rel="stylesheet">
        <style>
            body {{
                font-family: 'Outfit', sans-serif;
                background-color: #060b12;
            }}
        </style>
    </head>
    <body class="text-slate-100 min-h-screen py-12 px-4 sm:px-6 lg:px-8">
        <div class="max-w-5xl mx-auto space-y-12">
            
            <!-- Hero Header -->
            <div class="p-8 sm:p-10 rounded-3xl border border-white/10 bg-gradient-to-r from-indigo-950/40 via-purple-950/20 to-slate-950 border border-white/10 shadow-2xl flex flex-col md:flex-row md:items-center justify-between gap-8">
                <div class="space-y-4 max-w-2xl">
                    <div class="inline-flex items-center gap-2 rounded-full bg-indigo-500/10 border border-indigo-500/30 px-3 py-1 text-xs font-bold text-indigo-400">
                        <span class="h-2 w-2 rounded-full bg-emerald-400 animate-ping"></span> Available for Full-Stack & AI Roles
                    </div>
                    <h1 class="text-4xl font-extrabold tracking-tight text-white">{profile.get("name")}</h1>
                    <p class="text-lg font-bold text-indigo-400">{profile.get("title")}</p>
                    <p class="text-sm text-slate-300 leading-relaxed">{profile.get("summary")}</p>
                    <div class="flex flex-wrap gap-4 text-xs font-semibold text-slate-400 pt-2">
                        <span class="flex items-center gap-1">📍 {profile.get("location")}</span>
                        <a href="{profile.get("github")}" target="_blank" class="hover:text-indigo-400 transition-colors">🔗 GitHub</a>
                        <a href="{profile.get("linkedin")}" target="_blank" class="hover:text-indigo-400 transition-colors">🔗 LinkedIn</a>
                    </div>
                </div>

                <!-- Score / Radar Chart -->
                <div class="p-6 rounded-2xl border border-white/10 bg-white/5 space-y-3 w-full md:w-80 shrink-0 text-center">
                    <div class="text-xs font-black uppercase text-indigo-400">Verified AI Talent Score™</div>
                    <div class="text-3xl font-black text-white">{scores.get("overall", 85)} <span class="text-xs text-slate-400 font-normal">/ 100</span></div>
                    <div class="relative h-48 w-full flex items-center justify-center">
                        <canvas id="radarChart"></canvas>
                    </div>
                </div>
            </div>

            <!-- Skills Cloud -->
            <div class="space-y-4">
                <h2 class="text-xl font-extrabold text-white flex items-center gap-2">
                    🛠️ Technical Skills & Abilities
                </h2>
                <div class="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
                    {skills_html}
                </div>
            </div>

            <!-- Experience -->
            <div class="space-y-4">
                <h2 class="text-xl font-extrabold text-white flex items-center gap-2">
                    💼 Work Experience
                </h2>
                <div class="grid gap-4">
                    {experience_html}
                </div>
            </div>

            <!-- Projects -->
            <div class="space-y-4">
                <h2 class="text-xl font-extrabold text-white flex items-center gap-2">
                    🚀 Featured Projects
                </h2>
                <div class="grid md:grid-cols-2 gap-4">
                    {projects_html}
                </div>
            </div>

            <!-- Education / Certifications -->
            <div class="grid md:grid-cols-2 gap-6">
                <!-- Education -->
                <div class="p-6 rounded-3xl border border-white/10 bg-white/5 space-y-4">
                    <h3 class="text-lg font-bold text-white">🎓 Education</h3>
                    <div class="space-y-2">
                        <div class="font-bold text-slate-200">{profile.get("education", [{}])[0].get("degree", "")}</div>
                        <div class="text-xs text-slate-400">{profile.get("education", [{}])[0].get("institution", "")} · {profile.get("education", [{}])[0].get("year", "")}</div>
                        <div class="text-xs text-indigo-400">GPA: {profile.get("education", [{}])[0].get("gpa", "")}</div>
                    </div>
                </div>

                <!-- Certifications -->
                <div class="p-6 rounded-3xl border border-white/10 bg-white/5 space-y-3">
                    <h3 class="text-lg font-bold text-white">📜 Certifications</h3>
                    <div class="space-y-1">
                        {certs_html}
                    </div>
                </div>
            </div>

        </div>

        <script>
            // Render Radar Chart
            const ctx = document.getElementById('radarChart').getContext('2d');
            new Chart(ctx, {{
                type: 'radar',
                data: {{
                    labels: {json.dumps(scores_labels)},
                    datasets: [{{
                        label: 'Candidate Score',
                        data: {json.dumps(scores_values)},
                        backgroundColor: 'rgba(99, 102, 241, 0.2)',
                        borderColor: 'rgba(99, 102, 241, 0.8)',
                        borderWidth: 2,
                        pointBackgroundColor: 'rgba(99, 102, 241, 1)',
                        pointBorderColor: '#fff',
                        pointHoverBackgroundColor: '#fff',
                        pointHoverBorderColor: 'rgba(99, 102, 241, 1)'
                    }}]
                }},
                options: {{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {{
                        legend: {{
                            display: false
                        }}
                    }},
                    scales: {{
                        r: {{
                            angleLines: {{
                                color: 'rgba(255, 255, 255, 0.1)'
                            }},
                            grid: {{
                                color: 'rgba(255, 255, 255, 0.1)'
                            }},
                            pointLabels: {{
                                color: '#94a3b8',
                                font: {{
                                    size: 9
                                }}
                            }},
                            ticks: {{
                                display: false
                            }},
                            suggestedMin: 0,
                            suggestedMax: 100
                        }}
                    }}
                }}
            }});
        </script>
    </body>
    </html>
    """
    return html_content
