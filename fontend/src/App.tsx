import React, { useEffect, useRef, useState } from "react";
import { API_BASE, WS_BASE } from "./config";

type Msg = { type: string; code?: string; [k: string]: any };

export default function App() {
  const [status, setStatus] = useState("idle");
  const [roomId, setRoomId] = useState("");
  const [code, setCode] = useState("");
  const [log, setLog] = useState<string[]>([]);
  const wsRef = useRef<WebSocket | null>(null);

  const appendLog = (s: string) => setLog((l) => [new Date().toLocaleTimeString() + " — " + s, ...l].slice(0, 100));

  useEffect(() => {
    return () => {
      if (wsRef.current) wsRef.current.close();
    };
  }, []);

  async function createRoom() {
    setStatus("creating room...");
    try {
      const res = await fetch(`${API_BASE}/rooms/`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
      const json = await res.json();
      setRoomId(json.roomId);
      appendLog(`Created room ${json.roomId}`);
      setStatus("room created");
    } catch (e:any) {
      appendLog("Create room error: " + (e.message ?? e));
      setStatus("error creating");
    }
  }

  function connectWs(rid?: string) {
    const id = rid || roomId;
    if (!id) return appendLog("No roomId provided");
    if (wsRef.current) try { wsRef.current.close() } catch {}
    appendLog(`Connecting to ws://${id}...`);
    setStatus("connecting");
    const ws = new WebSocket(`${WS_BASE}/${id}`);
    wsRef.current = ws;
    ws.onopen = () => { appendLog("WS open"); setStatus("connected"); };
    ws.onmessage = (ev) => {
      try {
        const msg: Msg = JSON.parse(ev.data);
        if (msg.type === "full") {
          setCode(msg.code ?? "");
          appendLog("Received full snapshot");
        } else appendLog("WS msg: " + JSON.stringify(msg));
      } catch (err:any) {
        appendLog("WS parse error: " + (err.message ?? err));
      }
    };
    ws.onclose = () => { appendLog("WS closed"); setStatus("disconnected"); };
    ws.onerror = () => { appendLog("WS error"); setStatus("error"); };
  }

  function sendFull(newCode: string) {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== WebSocket.OPEN) {
      appendLog("WS not open — can't send");
      return;
    }
    const msg: Msg = { type: "full", code: newCode };
    ws.send(JSON.stringify(msg));
    appendLog("Sent full update (" + newCode.length + " chars)");
  }

  // debounce autocomplete (mocked)
  useEffect(() => {
    const t = setTimeout(async () => {
      if (!roomId) return;
      try {
        const res = await fetch(`${API_BASE}/autocomplete`, {
          method: "POST",
          headers: {"Content-Type":"application/json"},
          body: JSON.stringify({ code, cursorPosition: code.length, language: "python" })
        });
        if (res.ok) {
          const j = await res.json();
          appendLog("Autocomplete: " + JSON.stringify(j));
        }
      } catch {}
    }, 600);
    return () => clearTimeout(t);
  }, [code, roomId]);

  return (
    <div style={{ fontFamily: "Inter, Arial, sans-serif", padding: 16 }}>
      <h2>Realtime editor — minimal</h2>
      <div style={{ display: "flex", gap: 12 }}>
        <div style={{ minWidth: 320 }}>
          <div style={{ marginBottom: 8 }}>
            <button onClick={createRoom}>Create Room</button>{" "}
            <button onClick={() => connectWs()}>Connect to Current Room</button>
          </div>

          <div style={{ marginBottom: 8 }}>
            <label>Room ID: </label>
            <input
              value={roomId}
              onChange={(e) => setRoomId(e.target.value)}
              placeholder="paste or create a room id"
              style={{ width: "100%" }}
            />
          </div>

          <div style={{ marginBottom: 8 }}>
            <label>Backend status: </label>
            <span style={{ fontWeight: 600, marginLeft: 8 }}>{status}</span>
          </div>

          <div style={{ marginTop: 8 }}>
            <button
              onClick={() => {
                if (!roomId) return appendLog("No roomId for GET");
                fetch(`${API_BASE}/rooms/${roomId}`).then(async (r) => {
                  if (!r.ok) { appendLog("GET /rooms failed: " + r.status); return; }
                  const j = await r.json();
                  appendLog("GET /rooms OK: " + JSON.stringify(j));
                }).catch((e) => appendLog("GET error: " + e.message));
              }}
            >
              Get Room (HTTP)
            </button>
          </div>
        </div>

        <div style={{ flex: 1 }}>
          <div style={{ marginBottom: 8 }}>
            <label style={{ display: "block", marginBottom: 6 }}>Editor (type to send updates):</label>
            <textarea
              value={code}
              onChange={(e) => { const v = e.target.value; setCode(v); }}
              onBlur={() => sendFull(code)}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) sendFull(code); }}
              style={{ width: "100%", height: 340, fontFamily: "monospace", fontSize: 14 }}
            />
            <div style={{ marginTop: 6 }}>
              <button onClick={() => sendFull(code)}>Send Full (manual)</button>{" "}
              <small style={{ opacity: 0.7 }}>or press Ctrl/Cmd+Enter</small>
            </div>
          </div>
        </div>

        <div style={{ width: 320 }}>
          <h4>Activity</h4>
          <div style={{ maxHeight: 420, overflow: "auto", border: "1px solid #ddd", padding: 8, background: "#fff" }}>
            {log.length === 0 ? <div style={{ opacity: 0.6 }}>No events yet</div> : null}
            {log.map((l, i) => (<div key={i} style={{ marginBottom: 6, fontSize: 12 }}>{l}</div>))}
          </div>
        </div>
      </div>
    </div>
  );
}
