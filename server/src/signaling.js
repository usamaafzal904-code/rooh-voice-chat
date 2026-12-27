import db from './db.js';
import { socketAuth, publicUser } from './auth.js';
import { effectiveVipLevel, vipInfo } from './economy.js';
import {
  roomPresence,
  addToRoom,
  removeFromRoom,
  getRoomMembers,
  findRoomOfSocket,
  onlineSockets,
} from './presence.js';

/**
 * Socket.IO signaling layer for Rooh Voice Chat.
 *
 * Room voice uses a full-mesh WebRTC topology: every participant holds a
 * peer connection to every other participant. The server only relays SDP
 * offers/answers and ICE candidates — audio never touches the server.
 *
 * 1-on-1 calls use the same relay with a direct `call:*` handshake.
 */
export function attachSignaling(io) {
  io.use(socketAuth);

  io.on('connection', (socket) => {
    const user = socket.data.user;
    onlineSockets.set(user.id, socket.id);
    socket.emit('presence:online', { userId: user.id });

    const broadcastRoom = (roomId) => {
      const members = getRoomMembers(roomId).map((m) => {
        const row = db.prepare('SELECT * FROM users WHERE id = ?').get(m.userId);
        return { ...publicUser(row), muted: !!m.muted, speaking: !!m.speaking, socketId: m.socketId };
      });
      io.to(`room:${roomId}`).emit('room:members', { roomId, members });
    };

    socket.on('room:join', ({ roomId }, ack) => {
      const id = Number(roomId);
      const room = db.prepare('SELECT * FROM rooms WHERE id = ?').get(id);
      if (!room) return ack?.({ error: 'Room not found' });

      const isMember = db
        .prepare('SELECT 1 FROM room_members WHERE room_id = ? AND user_id = ?')
        .get(id, user.id);
      if (room.is_private && !isMember && room.owner_id !== user.id) {
        return ack?.({ error: 'This room is private' });
      }
      const minVip = Number(room.min_vip_level) || 0;
      if (minVip > 0 && effectiveVipLevel(user) < minVip) {
        return ack?.({ error: `This room is for ${vipInfo(minVip).name} and above — upgrade your VIP to join` });
      }
      if (!isMember) {
        if (getRoomMembers(id).length >= room.max_participants) return ack?.({ error: 'Room is full' });
        db.prepare('INSERT OR IGNORE INTO room_members (room_id, user_id, role) VALUES (?, ?, ?)').run(id, user.id, 'member');
      }

      // Leave any previous room first
      const prev = findRoomOfSocket(socket.id);
      if (prev && prev.roomId !== id) {
        socket.leave(`room:${prev.roomId}`);
        removeFromRoom(prev.roomId, prev.userId);
        broadcastRoom(prev.roomId);
      }

      const existing = getRoomMembers(id).filter((m) => m.socketId !== socket.id);
      socket.join(`room:${id}`);
      addToRoom(id, user.id, { socketId: socket.id, muted: false, speaking: false, joinedAt: Date.now() });

      // Tell the newcomer who is already here (they will create the offers)
      socket.emit('room:peers', { roomId: id, peers: existing.map((m) => m.userId) });
      socket.to(`room:${id}`).emit('room:peer-joined', { roomId: id, userId: user.id });
      broadcastRoom(id);
      ack?.({ ok: true, peers: existing.map((m) => m.userId) });
    });

    socket.on('room:leave', ({ roomId }) => {
      const id = Number(roomId);
      socket.leave(`room:${id}`);
      removeFromRoom(id, user.id);
      socket.to(`room:${id}`).emit('room:peer-left', { roomId: id, userId: user.id });
      broadcastRoom(id);
    });

    socket.on('room:mute', ({ roomId, muted }) => {
      const id = Number(roomId);
      const m = roomPresence.get(id)?.get(user.id);
      if (m) m.muted = !!muted;
      broadcastRoom(id);
    });

    socket.on('room:speaking', ({ roomId, speaking }) => {
      const id = Number(roomId);
      const m = roomPresence.get(id)?.get(user.id);
      if (m) m.speaking = !!speaking;
      socket.to(`room:${id}`).emit('room:speaking', { roomId: id, userId: user.id, speaking: !!speaking });
    });

    // Gift animation broadcast — the coin transfer itself happens in the REST API.
    socket.on('room:gift', ({ roomId, gift }) => {
      const id = Number(roomId);
      if (!gift) return;
      io.to(`room:${id}`).emit('room:gift', {
        roomId: id,
        gift: { ...gift, fromUserId: user.id, fromName: user.display_name },
      });
    });

    // Lucky gift animation broadcast (multiplier + payout come from the REST response).
    socket.on('room:lucky', ({ roomId, lucky }) => {
      const id = Number(roomId);
      if (!lucky) return;
      io.to(`room:${id}`).emit('room:lucky', {
        roomId: id,
        lucky: { ...lucky, fromUserId: user.id, fromName: user.display_name },
      });
    });

    // Emoji reaction broadcast.
    socket.on('room:emoji', ({ roomId, emoji }) => {
      const id = Number(roomId);
      if (!emoji) return;
      io.to(`room:${id}`).emit('room:emoji', {
        roomId: id,
        emoji: String(emoji).slice(0, 8),
        userId: user.id,
        userName: user.display_name,
      });
    });

    // ---- WebRTC relay (room mesh + 1-on-1 calls) ----
    const relay = (event) => (payload) => {
      const targetSocketId = payload?.toSocketId || onlineSockets.get(Number(payload?.toUserId));
      if (!targetSocketId) return;
      io.to(targetSocketId).emit(event, { ...payload, fromUserId: user.id, fromSocketId: socket.id });
    };
    socket.on('rtc:offer', relay('rtc:offer'));
    socket.on('rtc:answer', relay('rtc:answer'));
    socket.on('rtc:ice', relay('rtc:ice'));

    // ---- 1-on-1 call handshake ----
    socket.on('call:invite', ({ toUserId, callId, video = false }, ack) => {
      const target = onlineSockets.get(Number(toUserId));
      if (!target) return ack?.({ error: 'User is offline' });
      if (Number(toUserId) === user.id) return ack?.({ error: 'You cannot call yourself' });

      db.prepare('INSERT INTO call_logs (call_id, caller_id, callee_id, status) VALUES (?, ?, ?, ?)').run(
        callId,
        user.id,
        Number(toUserId),
        'ringing'
      );
      io.to(target).emit('call:incoming', {
        callId,
        video,
        from: publicUser(user),
        fromSocketId: socket.id,
      });
      ack?.({ ok: true });
    });

    socket.on('call:accept', ({ callId, toUserId }) => {
      db.prepare("UPDATE call_logs SET status = 'accepted' WHERE call_id = ?").run(callId);
      const target = onlineSockets.get(Number(toUserId));
      if (target) io.to(target).emit('call:accepted', { callId, byUserId: user.id });
    });

    socket.on('call:reject', ({ callId, toUserId, reason = 'declined' }) => {
      db.prepare("UPDATE call_logs SET status = ?, ended_at = datetime('now') WHERE call_id = ?").run(reason, callId);
      const target = onlineSockets.get(Number(toUserId));
      if (target) io.to(target).emit('call:rejected', { callId, byUserId: user.id, reason });
    });

    socket.on('call:end', ({ callId, toUserId, durationSeconds = 0 }) => {
      db.prepare(
        "UPDATE call_logs SET status = 'ended', ended_at = datetime('now'), duration_seconds = ? WHERE call_id = ?"
      ).run(Number(durationSeconds) || 0, callId);
      const target = onlineSockets.get(Number(toUserId));
      if (target) io.to(target).emit('call:ended', { callId, byUserId: user.id });
    });

    socket.on('disconnect', () => {
      if (onlineSockets.get(user.id) === socket.id) onlineSockets.delete(user.id);
      const loc = findRoomOfSocket(socket.id);
      if (loc) {
        removeFromRoom(loc.roomId, loc.userId);
        socket.to(`room:${loc.roomId}`).emit('room:peer-left', { roomId: loc.roomId, userId: loc.userId });
        broadcastRoom(loc.roomId);
      }
    });
  });
}
