const { WebSocketServer } = require('ws');
const jwt = require('jsonwebtoken');

let wss = null;
const clients = new Map(); // userId -> Set of ws connections

function initWebSocket(server) {
  wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws, req) => {
    let userId = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw);

        // Auth handshake
        if (msg.type === 'auth') {
          const decoded = jwt.verify(msg.token, process.env.JWT_SECRET);
          userId = String(decoded.userId);
          if (!clients.has(userId)) clients.set(userId, new Set());
          clients.get(userId).add(ws);
          ws.send(JSON.stringify({ type: 'auth_ok', userId }));
          console.log(`[WS] User connected: ${userId}`);
        }

        // Ping/pong keepalive
        if (msg.type === 'ping') {
          ws.send(JSON.stringify({ type: 'pong' }));
        }
      } catch (e) {
        // Invalid token or JSON — close silently
        ws.close();
      }
    });

    ws.on('close', () => {
      if (userId && clients.has(userId)) {
        clients.get(userId).delete(ws);
        if (clients.get(userId).size === 0) clients.delete(userId);
        console.log(`[WS] User disconnected: ${userId}`);
      }
    });

    ws.on('error', () => ws.close());
  });

  console.log('[WS] WebSocket server ready on /ws');
  return wss;
}

// Broadcast to specific user
function sendToUser(userId, data) {
  const conns = clients.get(String(userId));
  if (!conns) return;
  const msg = JSON.stringify(data);
  conns.forEach(ws => {
    if (ws.readyState === 1) ws.send(msg);
  });
}

// Broadcast to all connected users
function broadcast(data) {
  if (!wss) return;
  const msg = JSON.stringify(data);
  wss.clients.forEach(ws => {
    if (ws.readyState === 1) ws.send(msg);
  });
}

// Broadcast new song upload to all listeners
function notifyNewSong(song) {
  broadcast({
    type: 'new_song',
    data: {
      _id:          song._id,
      title:        song.title,
      artist:       song.artist,
      genre:        song.genre,
      coverImageUrl: song.coverImageUrl,
      createdAt:    song.createdAt,
      message:      `New song: ${song.title}`,
    },
  });
}

// Notify followers when artist uploads
function notifyFollowers(followerIds, song) {
  followerIds.forEach(id => {
    sendToUser(id, {
      type: 'notification',
      data: {
        message:  `New release from ${song.artist?.name || 'an artist you follow'}`,
        song,
        createdAt: new Date(),
      },
    });
  });
}

module.exports = { initWebSocket, sendToUser, broadcast, notifyNewSong, notifyFollowers };