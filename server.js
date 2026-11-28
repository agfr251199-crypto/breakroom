// Breakroom game server: serves the page and passes live messages between players.
// No accounts or database. Each game room lives in memory while people are in it.
const http = require('http');
const fs = require('fs');
const path = require('path');
const { WebSocketServer } = require('ws');

const PORT = process.env.PORT || 3000;
const GRACE_MS = 12000;       // a dropped player keeps their place this long, so Wi-Fi blips don't kick anyone
const MAX_ROOMS_PER_PLAYER = 20;
const INDEX_PATH = path.join(__dirname, 'index.html');

const server = http.createServer((req, res) => {
  const url = (req.url || '/').split('?')[0];
  if (url === '/healthz'){ res.writeHead(200, { 'content-type':'text/plain' }); return res.end('ok'); }
  if (url === '/' || url === '/index.html'){
    fs.readFile(INDEX_PATH, (err, buf) => {
      if (err){ res.writeHead(500); return res.end('Page missing'); }
      res.writeHead(200, { 'content-type':'text/html; charset=utf-8', 'cache-control':'no-cache' });
      res.end(buf);
    });
    return;
  }
  res.writeHead(404, { 'content-type':'text/plain' }); res.end('Not found');
});

const wss = new WebSocketServer({ server, path:'/ws', maxPayload:64 * 1024 });
const players = new Map(); // playerId -> { ws, by, rooms:Set, pres:Map(room -> object), goneTimer }
const rooms = new Map();   // roomName -> Set(playerId)

function sendTo(id, msg){
  const p = players.get(id);
  if (p && p.ws && p.ws.readyState === 1){ try { p.ws.send(typeof msg === 'string' ? msg : JSON.stringify(msg)); } catch {} }
}
function broadcast(room, msg, except){
  const s = JSON.stringify(msg);
  (rooms.get(room) || []).forEach(id => { if (id !== except) sendTo(id, s); });
}
function joinRoom(id, room){
  const p = players.get(id);
  let set = rooms.get(room); if (!set){ set = new Set(); rooms.set(room, set); }
  const isNew = !set.has(id); set.add(id); p.rooms.add(room);
  sendTo(id, { t:'joined', room, peers:[...set].filter(x => x !== id).map(x => ({ peer:x, by:players.get(x).by, p:players.get(x).pres.get(room) || {} })) });
  if (isNew) broadcast(room, { t:'pres', room, peer:id, by:p.by, p:p.pres.get(room) || {} }, id);
}
function leaveRoom(id, room){
  const set = rooms.get(room);
  if (set && set.delete(id)){ broadcast(room, { t:'gone', room, peer:id }); if (!set.size) rooms.delete(room); }
  const p = players.get(id); if (p){ p.rooms.delete(room); p.pres.delete(room); }
}
function dropPlayer(id){
  const p = players.get(id); if (!p) return;
  clearTimeout(p.goneTimer);
  [...p.rooms].forEach(r => leaveRoom(id, r));
  players.delete(id);
}

wss.on('connection', ws => {
  let id = null, tokens = 120, last = Date.now();
  ws.isAlive = true;
  ws.on('pong', () => { ws.isAlive = true; });
  ws.on('message', buf => {
    const now = Date.now(); tokens = Math.min(160, tokens + (now - last) * 0.08); last = now; // ~80 messages/s per player
    if (tokens < 1) return; tokens--;
    let m; try { m = JSON.parse(buf); } catch { return; }
    if (!m || typeof m !== 'object') return;
    if (m.t === 'ping'){ try { ws.send('{"t":"pong"}'); } catch {} return; }
    if (m.t === 'hello'){
      const pid = String(m.peer || ''); if (!/^[a-z0-9]{8,40}$/.test(pid)) return ws.close();
      id = pid;
      let p = players.get(id);
      if (p){ clearTimeout(p.goneTimer); if (p.ws && p.ws !== ws){ try { p.ws.terminate(); } catch {} } p.ws = ws; }
      else { p = { ws, by:String(m.by || '').replace(/[^a-z0-9]/gi, '').slice(0, 40) || null, rooms:new Set(), pres:new Map() }; players.set(id, p); }
      return;
    }
    if (!id) return;
    const p = players.get(id); if (!p || p.ws !== ws) return;
    if (m.t === 'bye'){ dropPlayer(id); return; }
    const room = typeof m.room === 'string' && /^[a-z0-9_.-]{1,60}$/.test(m.room) ? m.room : null; if (!room) return;
    if (m.t === 'join'){ if (p.rooms.size >= MAX_ROOMS_PER_PLAYER && !p.rooms.has(room)) return; return joinRoom(id, room); }
    if (m.t === 'leave') return leaveRoom(id, room);
    if (!p.rooms.has(room)) return;
    if (m.t === 'pres'){
      if (!m.p || typeof m.p !== 'object' || JSON.stringify(m.p).length > 8192) return;
      p.pres.set(room, m.p); return broadcast(room, { t:'pres', room, peer:id, by:p.by, p:m.p }, id);
    }
    if (m.t === 'emit'){
      if (typeof m.topic !== 'string' || !/^[a-z][a-z0-9_.-]{0,47}$/.test(m.topic)) return;
      return broadcast(room, { t:'msg', room, topic:m.topic, peer:id, by:p.by, d:m.d }, id);
    }
  });
  ws.on('close', () => {
    if (!id) return; const p = players.get(id); if (!p || p.ws !== ws) return;
    p.ws = null; clearTimeout(p.goneTimer); p.goneTimer = setTimeout(() => dropPlayer(id), GRACE_MS);
  });
  ws.on('error', () => {});
});

// Drop connections that silently died (closed laptop, lost network).
setInterval(() => wss.clients.forEach(ws => { if (!ws.isAlive) return ws.terminate(); ws.isAlive = false; try { ws.ping(); } catch {} }), 15000);

server.listen(PORT, () => console.log(`Breakroom is running on port ${PORT}`));
