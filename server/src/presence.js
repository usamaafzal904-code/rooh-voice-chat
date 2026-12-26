/**
 * In-memory presence registry shared between the REST API and the Socket.IO layer.
 * roomId -> Map<userId, { socketId, muted, joinedAt }>
 */
export const roomPresence = new Map();

export function getRoomMembers(roomId) {
  const m = roomPresence.get(roomId);
  if (!m) return [];
  return [...m.entries()].map(([userId, info]) => ({ userId, ...info }));
}

export function getRoomCount(roomId) {
  return roomPresence.get(roomId)?.size || 0;
}

export function addToRoom(roomId, userId, info) {
  if (!roomPresence.has(roomId)) roomPresence.set(roomId, new Map());
  roomPresence.get(roomId).set(userId, info);
}

export function removeFromRoom(roomId, userId) {
  const m = roomPresence.get(roomId);
  if (!m) return;
  m.delete(userId);
  if (m.size === 0) roomPresence.delete(roomId);
}

export function findRoomOfSocket(socketId) {
  for (const [roomId, members] of roomPresence.entries()) {
    for (const [userId, info] of members.entries()) {
      if (info.socketId === socketId) return { roomId, userId };
    }
  }
  return null;
}

/** userId -> socketId for users currently connected (for 1-on-1 call routing) */
export const onlineSockets = new Map();
