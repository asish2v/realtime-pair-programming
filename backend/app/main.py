from fastapi import FastAPI, WebSocket, WebSocketDisconnect, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uuid
import asyncio

app = FastAPI(title="Realtime Pair Programming (backend)")

# allow local frontend dev
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory room store: { room_id: { "code": str, "clients": set(WebSocket) } }
rooms = {}

class RoomCreateResponse(BaseModel):
    roomId: str

class AutocompleteRequest(BaseModel):
    code: str
    cursorPosition: int
    language: str

class AutocompleteResponse(BaseModel):
    suggestion: str
    replaceStart: int
    replaceEnd: int

@app.get("/health")
async def health():
    return {"status": "ok"}

@app.post("/rooms", response_model=RoomCreateResponse)
async def create_room():
    rid = str(uuid.uuid4())
    rooms[rid] = {"code": "", "clients": set()}
    return {"roomId": rid}

@app.get("/rooms/{room_id}")
async def get_room(room_id: str):
    if room_id not in rooms:
        raise HTTPException(status_code=404, detail="room not found")
    return {"roomId": room_id, "code": rooms[room_id]["code"]}

@app.post("/autocomplete", response_model=AutocompleteResponse)
async def autocomplete(req: AutocompleteRequest):
    # mocked rule: if ends with ':' suggest newline + indent + 'pass'
    s = "pass"
    start = req.cursorPosition
    end = req.cursorPosition
    # return a simple suggestion
    return {"suggestion": s, "replaceStart": start, "replaceEnd": end}

# Simple WebSocket manager per-room
@app.websocket("/ws/{room_id}")
async def websocket_endpoint(websocket: WebSocket, room_id: str):
    await websocket.accept()
    if room_id not in rooms:
        # create room on-the-fly
        rooms[room_id] = {"code": "", "clients": set()}
    rooms[room_id]["clients"].add(websocket)
    # on connect, send full snapshot
    try:
        await websocket.send_text(__import__("json").dumps({"type":"full","code":rooms[room_id]["code"]}))
        while True:
            data = await websocket.receive_text()
            # expect JSON messages
            try:
                m = __import__("json").loads(data)
            except:
                continue
            if m.get("type") == "full":
                code = m.get("code","")
                rooms[room_id]["code"] = code
                # broadcast to other clients
                to_send = __import__("json").dumps({"type":"full","code":code})
                # copy to avoid mutation while iterating
                clients = set(rooms[room_id]["clients"])
                for c in clients:
                    if c is websocket: 
                        continue
                    try:
                        await c.send_text(to_send)
                    except:
                        # remove broken client
                        rooms[room_id]["clients"].discard(c)
            else:
                # ignore other message types for now
                pass
    except WebSocketDisconnect:
        rooms[room_id]["clients"].discard(websocket)
    except Exception:
        rooms[room_id]["clients"].discard(websocket)
