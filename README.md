### Realtime Pair Programming — Full-Stack Prototype

Tech Stack: FastAPI • WebSockets • React • TypeScript • Vite


This project implements a simplified real-time pair programming web app where two users can:

Create or join a room

Edit code simultaneously

See each other's updates instantly

Get mocked “AI autocomplete” suggestions

No authentication required

This submission includes backend (FastAPI) and frontend (React).

### Project Structure
Realtime-Pair-Programming/
│
├── backend/        ← FastAPI + WebSockets server
├── fontend/        ← React + TypeScript client (typo allowed)
└── screenshorts/   ← Demo screenshots

### Features Implemented 
 1. Room Creation & Joining

POST /rooms → generates unique roomId

GET /rooms/{roomId} → fetch room state

Users manually join using Room ID

 2. Real-Time Collaborative Coding

WebSocket endpoint: /ws/{roomId}

When one user edits code → other window updates instantly

In-memory code store per room

Broadcasts changes to all connected clients

Last-write-wins approach (simple syncing)

 3. Mocked AI Autocomplete

Endpoint:

POST /autocomplete  
{ code, cursorPosition, language }


Returns static suggestion:

{
  "suggestion": "pass",
  "replaceStart": 10,
  "replaceEnd": 10
}


Frontend calls autocomplete after 600ms pause in typing.

 4. No Authentication

As required — completely open prototype.

### Architecture Overview
 Backend — FastAPI

WebSockets for real-time sync

REST for rooms + autocomplete

In-memory rooms store:

rooms = {
   room_id: {
      "code": "...",
      "clients": set(WebSocket)
   }
}


CORS enabled for local frontend

Simple, clean structure for prototype

No DB required (acceptable per “in-memory allowed” guideline)

 Frontend — React + TypeScript + Vite

Minimal UI with:

Create Room

Connect to Room

Textarea Editor

Activity log

Uses native WebSocket

Debounced autocomplete API call

Two browser tabs sync instantly

### How to Run the Project (FULL STACK)
1️ Start Backend

Open PowerShell:

cd "$env:USERPROFILE\OneDrive\Desktop\Realtime-Pair-Programming\backend"

python -m venv .venv
. .\.venv\Scripts\Activate.ps1

pip install -r requirements.txt

uvicorn app.main:app --reload --port 8000


Backend available at:
 http://127.0.0.1:8000

Swagger Docs:
 http://127.0.0.1:8000/docs

2️ Start Frontend

Open another PowerShell:

cd "$env:USERPROFILE\OneDrive\Desktop\Realtime-Pair-Programming\fontend"

npm install
npm run dev


Frontend available at:
 http://localhost:5173

### End-to-End Testing
Test 1 — Health Check
Invoke-RestMethod http://127.0.0.1:8000/health


Should return:

{ "status": "ok" }

Test 2 — Create Room
Invoke-RestMethod -Uri http://127.0.0.1:8000/rooms/ -Method Post -Body "{}" -ContentType "application/json"

Test 3 — Real-Time Sync

Open two browser tabs:
http://localhost:5173

Tab A → click Create Room

Copy room id

Paste into Tab B

Click Connect to Current Room on both

Type in Tab A → appears in Tab B

Type in Tab B → appears in Tab A

Test 4 — Autocomplete

Typed code pauses → backend suggestion appears in log.



### How the System Works 

Frontend sends full code snapshot through WebSocket when user types or presses Ctrl+Enter.

Backend stores snapshot in memory under that room’s entry.

Backend broadcasts code to all other users in the room.

Autocomplete is just a mocked suggestion and logged in the activity box.

No persistence — restarting server resets room states (acceptable for prototype).

### Limitations 

In-memory storage → rooms reset after backend restart

Autocomplete is mocked, not real AI

Textarea editor (not Monaco)

No diffing algorithm (full snapshot sync)

No authentication / user identity

No scaling (single process)

### Future Improvements 

Replace textarea with Monaco Editor

Real CRDT-based merge (Yjs / Automerge)

Redis pub/sub for multi-instance WebSocket scaling

Persist code snapshots to Postgres

Real ML-based Autocomplete

Add cursor + selection sync

Add room sharing URL /room/:id

 Submission Included

Full backend code

Full frontend code

Single combined README (this file)

Demo screenshots

Code fully working locally