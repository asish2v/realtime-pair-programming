## Realtime Pair Programming — Backend (FastAPI + WebSockets + PostgreSQL)

Simple backend for the Realtime Pair Programming prototype.
Provides room creation, a WebSocket endpoint for realtime code sync, and a mocked autocomplete endpoint.

## Features

Create Room — POST /rooms → returns { "roomId": "<uuid>" }

Get Room — GET /rooms/{room_id} → returns room metadata + latest code (if available)

Realtime Sync — WebSocket /ws/{room_id} — send/receive JSON messages like { "type":"full", "code":"..." } (full-snapshot, last-write-wins)

Mocked Autocomplete — POST /autocomplete accepts:

{ "code": "...", "cursorPosition": 12, "language": "python" }


returns:

{ "suggestion": "pass", "replaceStart": 12, "replaceEnd": 12 }

## Tech Stack

Python 3.10+ (Python 3.11 recommended)

FastAPI + uvicorn

WebSockets (native via FastAPI)

PostgreSQL (for room metadata if needed; prototype stores code in-memory)

(Optional) SQLAlchemy / psycopg2 if using DB

## Project Structure (example)
backend/
├── app/
│   ├── main.py             # FastAPI app, routers, websocket endpoint
│   ├── routers/
│   │   ├── rooms.py
│   │   └── autocomplete.py
│   ├── models/             # (optional) SQLAlchemy models
│   ├── db.py               # (optional) DB connection
│   └── websocket_manager.py
├── requirements.txt
└── README.md


For the prototype we keep code simple and put core logic in app/main.py. If you extend it, move code into routers/services.

## Configuration

Create a .env file or set environment variable DATABASE_URL if you want DB usage:

DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@127.0.0.1:5432/realtime


Do not commit real passwords to source control. Use .env and add .env to .gitignore.

## Optional: Start Postgres with Docker (quick)

Open PowerShell / Terminal:

docker run --name realtime-postgres -e POSTGRES_DB=realtime -e POSTGRES_PASSWORD=changeme -p 5432:5432 -d postgres


Change changeme to a safe password. If you run locally (not Docker) create DB and user accordingly.

## Setup & Run (Windows PowerShell steps)

Open terminal and go to backend:

cd C:\Users\anura\OneDrive\Desktop\Realtime-Pair-Programming\backend


Create & activate virtual environment:

py -3 -m venv .venv
. .\.venv\Scripts\Activate.ps1


Install dependencies:

pip install -r requirements.txt


If you kept uvicorn[standard] in requirements.txt, websockets and fast HTTP libs will be installed. If not, install uvicorn[standard] or websockets separately:

pip install "uvicorn[standard]"


(Optional) Set DB env var:

$env:DATABASE_URL = "postgresql://postgres:changeme@127.0.0.1:5432/realtime"


Run server:

uvicorn app.main:app --reload --port 8000


Server is at: http://127.0.0.1:8000
Swagger docs: http://127.0.0.1:8000/docs

## Quick Manual Tests
Health check
Invoke-RestMethod -Uri http://127.0.0.1:8000/health -Method Get
# -> { "status": "ok" }

Create room
Invoke-RestMethod -Uri http://127.0.0.1:8000/rooms/ -Method Post -Body "{}" -ContentType "application/json"
# -> { "roomId": "<uuid>" }

Get room
Invoke-RestMethod -Uri "http://127.0.0.1:8000/rooms/<roomId>" -Method Get

Autocomplete (example)
Invoke-RestMethod -Uri http://127.0.0.1:8000/autocomplete -Method Post -Body '{"code":"def x():\n    ","cursorPosition":12,"language":"python"}' -ContentType "application/json"
# -> {"suggestion":"pass","replaceStart":12,"replaceEnd":12}

WebSocket (test with wscat)

Install wscat (Node) or use browser-based client:

# using wscat
npm i -g wscat
wscat -c ws://127.0.0.1:8000/ws/<roomId>
# send JSON:
{"type":"full","code":"print('hi')"}


If you use the provided frontend, it will open a WebSocket automatically and display activity logs.

## Common Issues & Fixes

WebSocket failing / "Unsupported upgrade request"
Make sure uvicorn[standard] or websockets is installed:

pip install "uvicorn[standard]"


DB connection refused
If app tries to connect to DB on startup but Postgres is not running, you'll get connection refused. Start Postgres (Docker or local). Or update code to skip DB init for prototype.

Windows: uvicorn launcher error
Recreate venv inside the project folder and reinstall deps (you did this earlier — works).

## What we persist vs in-memory

In-memory: current code state per room (fast for prototype). If server restarts, in-memory state is lost.

DB (recommended improvement): persist room metadata and last snapshot so room survives restarts.

## Limitations (prototype)

Full snapshot approach — last-write-wins (not CRDT/OT)

Autocomplete is mocked

No authentication / no rate limiting

## Future improvements (if more time)

Use CRDT/OT (Yjs/Automerge) for conflict-free merging

Persist latest code in DB & add room expiry/cleanup

Replace mocked autocomplete with real AI model (OpenAI / local model)

Scale WebSockets using Redis Pub/Sub + multiple backend instances