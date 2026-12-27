'use strict';
/**
 * Rooh Voice Chat backend.
 *  - REST API for accounts, rooms, coins, agents, orders, invites
 *  - Socket.IO for live room state (seats, chat, gifts) and WebRTC signalling
 *  - JSON-file storage (no native modules)
 */
const http = require('http');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Server } = require('socket.io');

const { db, save, saveNow } = require('./db');

const PORT = Number(process.env.PORT || 4000);
const JWT_SECRET = process.env.JWT_SECRET || 'change-me-in-production';
const PUBLIC_URL = (process.env.PUBLIC_URL || `http://localhost:${PORT}`).replace(/\/+$/, '');
const APK_URL = process.env.APK_URL || '';
const ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@rooh.app').toLowerCase();
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'rooh-admin-123';

const app = express();
app.use(cors());
app.use(express.json({ limit: '1mb' }));

// ---------------------------------------------------------------- helpers
const now = () => Date.now();
const uid = (p) => `${p}_${crypto.randomBytes(6).toString('hex')}`;
const inviteCode = () => crypto.randomBytes(4).toString('hex').toUpperCase();

function publicUser(u) {
  if (!u) return null;
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    role: u.role,
    coins: u.coins,
    level: u.level,
    vip: u.vip,
    bio: u.bio,
    inviteCode: u.inviteCode,
    invitedBy: u.invitedBy || null,
    createdAt: u.createdAt,
    agent: u.agent || null,
  };
}

function sign(user) {
  return jwt.sign({ id: user.id }, JWT_SECRET, { expiresIn: '60d' });
}

function auth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Login required' });
  try {
    const { id } = jwt.verify(token, JWT_SECRET);
    const user = db.users.find((u) => u.id === id);
    if (!user) return res.status(401).json({ error: 'Account not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Session expired, login again' });
  }
}

function requireAgent(req, res, next) {
  if (req.user.role !== 'agent' && req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Only a Rooh Coins agent can do this' });
  }
  next();
}

function notify(userId, kind, title, body) {
  db.notifications.unshift({ id: uid('n'), userId, kind, title, body, at: now(), read: false });
  if (db.notifications.length > 2000) db.notifications.length = 2000;
  save();
}

function addLedger(userId, type, amount, note) {
  db.ledger.unshift({ id: uid('l'), userId, type, amount, note, at: now() });
  if (db.ledger.length > 5000) db.ledger.length = 5000;
  save();
}

// ---------------------------------------------------------------- seed
function seed() {
  if (db.users.length > 0) return;

  const admin = {
    id: uid('u'),
    name: 'Rooh Admin',
    email: ADMIN_EMAIL,
    passwordHash: bcrypt.hashSync(ADMIN_PASSWORD, 10),
    role: 'admin',
    coins: 0,
    level: 99,
    vip: 5,
    bio: 'Rooh Voice Chat',
    inviteCode: inviteCode(),
    invitedBy: null,
    createdAt: now(),
  };
  db.users.push(admin);

  const agentSeeds = [
    { name: 'Rooh Coins — Usman', city: 'Lahore', rate: 100, paymentName: 'Usman Tariq', jazzcash: '0300-1234567', easypaisa: '0300-1234567', online: true, rating: 4.9, orders: 1284, email: 'usman@rooh.app' },
    { name: 'Rooh Coins — Sana', city: 'Karachi', rate: 105, paymentName: 'Sana Ahmed', jazzcash: '0311-7654321', easypaisa: '0311-7654321', online: true, rating: 4.8, orders: 932, email: 'sana@rooh.app' },
    { name: 'Rooh Coins — Bilal', city: 'Islamabad', rate: 110, paymentName: 'Bilal Hussain', jazzcash: '0333-2468101', easypaisa: '0333-2468101', online: false, rating: 4.7, orders: 410, email: 'bilal@rooh.app' },
  ];
  for (const a of agentSeeds) {
    db.users.push({
      id: uid('u'),
      name: a.name,
      email: a.email,
      passwordHash: bcrypt.hashSync('rooh-agent-123', 10),
      role: 'agent',
      coins: 0,
      level: 1,
      vip: 0,
      bio: `Rooh Coins agent — ${a.city}`,
      inviteCode: inviteCode(),
      invitedBy: null,
      createdAt: now(),
      agent: {
        city: a.city,
        rate: a.rate,
        paymentName: a.paymentName,
        jazzcash: a.jazzcash,
        easypaisa: a.easypaisa,
        online: a.online,
        rating: a.rating,
        orders: a.orders,
      },
    });
  }

  const roomSeeds = [
    { title: 'Free mic, free talk', category: 'Popular', country: 'PK', tag: 'Recommend', colors: ['#3B1D5E', '#120A1F'] },
    { title: 'Pak Official CS Room', category: 'Popular', country: 'PK', tag: 'Hot', colors: ['#5A2A12', '#1A0E08'] },
    { title: 'Late night chill 🎧', category: 'Chill', country: 'PK', colors: ['#12324A', '#08131C'] },
    { title: 'Family Night — all welcome', category: 'Family', country: 'PK', tag: 'Family', colors: ['#3A1B2E', '#150A12'] },
    { title: 'Sing with me 🎤', category: 'Music', country: 'IN', colors: ['#1E3A2A', '#0A150F'] },
    { title: 'Ludo & Laughs', category: 'Games', country: 'PK', colors: ['#2A1B4A', '#0E0A1A'] },
  ];
  for (const r of roomSeeds) {
    db.rooms.push({
      id: uid('r'),
      title: r.title,
      category: r.category,
      country: r.country,
      tag: r.tag || null,
      colors: r.colors,
      hostId: admin.id,
      hostName: 'Rooh Official',
      createdAt: now(),
      seats: Array.from({ length: 8 }, (_, i) => ({ index: i, userId: null, name: null, level: 0, muted: false, isHost: i === 0 })),
      listeners: 0,
    });
  }
  saveNow();
}
seed();

// ---------------------------------------------------------------- auth
app.post('/api/auth/register', (req, res) => {
  const { name, email, password, inviteCode: code } = req.body || {};
  if (!name || String(name).trim().length < 2) return res.status(400).json({ error: 'Naam likhein (kam az kam 2 harf)' });
  if (!email || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'Sahi email likhein' });
  if (!password || String(password).length < 6) return res.status(400).json({ error: 'Password kam az kam 6 harf ka ho' });
  const em = String(email).toLowerCase().trim();
  if (db.users.some((u) => u.email === em)) return res.status(409).json({ error: 'Yeh email pehle se registered hai' });

  let inviter = null;
  if (code) {
    inviter = db.users.find((u) => u.inviteCode === String(code).toUpperCase().trim());
    if (!inviter) return res.status(400).json({ error: 'Invite code sahi nahi hai' });
  }

  const user = {
    id: uid('u'),
    name: String(name).trim().slice(0, 30),
    email: em,
    passwordHash: bcrypt.hashSync(String(password), 10),
    role: 'user',
    coins: 500,
    level: 1,
    vip: 0,
    bio: 'Voice chat lover 🎙️',
    inviteCode: inviteCode(),
    invitedBy: inviter ? inviter.id : null,
    createdAt: now(),
  };
  db.users.push(user);
  addLedger(user.id, 'in', 500, 'Sign-up bonus');
  notify(user.id, 'reward', 'Sign-up bonus', 'Aapko 500 Rooh Coins welcome gift mile.');
  if (inviter) {
    inviter.coins += 100;
    addLedger(inviter.id, 'in', 100, `Invite bonus — ${user.name} joined`);
    notify(inviter.id, 'reward', 'Invite bonus', `${user.name} aapke invite se join hua — 100 Rooh Coins mile.`);
    db.invites.push({ id: uid('i'), inviterId: inviter.id, userId: user.id, at: now() });
  }
  save();
  res.json({ token: sign(user), user: publicUser(user) });
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body || {};
  const em = String(email || '').toLowerCase().trim();
  const user = db.users.find((u) => u.email === em);
  if (!user || !bcrypt.compareSync(String(password || ''), user.passwordHash)) {
    return res.status(401).json({ error: 'Email ya password ghalat hai' });
  }
  res.json({ token: sign(user), user: publicUser(user) });
});

app.get('/api/me', auth, (req, res) => {
  const invited = db.users.filter((u) => u.invitedBy === req.user.id).map((u) => ({ id: u.id, name: u.name, at: u.createdAt }));
  res.json({ user: publicUser(req.user), invited });
});

app.patch('/api/me', auth, (req, res) => {
  const { name, bio } = req.body || {};
  if (name && String(name).trim().length >= 2) req.user.name = String(name).trim().slice(0, 30);
  if (typeof bio === 'string') req.user.bio = bio.slice(0, 120);
  save();
  res.json({ user: publicUser(req.user) });
});

// ---------------------------------------------------------------- invite
app.get('/api/invite', auth, (req, res) => {
  const invited = db.users.filter((u) => u.invitedBy === req.user.id).map((u) => ({ id: u.id, name: u.name, at: u.createdAt }));
  res.json({
    code: req.user.inviteCode,
    link: `${PUBLIC_URL}/invite/${req.user.inviteCode}`,
    invited,
    bonusPerInvite: 100,
  });
});

// Public invite landing page (opened in a browser from the shared link)
app.get('/invite/:code', (req, res) => {
  const inviter = db.users.find((u) => u.inviteCode === String(req.params.code).toUpperCase());
  const code = String(req.params.code).toUpperCase();
  const name = inviter ? inviter.name : 'Rooh Voice Chat';
  const apk = APK_URL
    ? `<a class="btn" href="${APK_URL}">Download APK</a>`
    : `<p class="muted">APK link abhi set nahi hua. App install karke sign-up screen par yeh code likhein.</p>`;
  const openApp = `<a class="btn2" href="roohvoicechat://auth/register?code=${code}">App mein kholen</a>`;
  res.type('html').send(`<!doctype html><html lang="ur"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rooh Voice Chat — Invite</title>
<style>
body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0B0910;color:#F6F1E4;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px}
.card{max-width:420px;width:100%;background:#17131F;border:1px solid #2C2438;border-radius:20px;padding:28px;text-align:center}
h1{color:#F2C14E;font-size:22px;margin:0 0 6px}
.code{font-size:30px;font-weight:800;letter-spacing:4px;color:#F2C14E;background:#211B2C;border-radius:14px;padding:14px;margin:18px 0}
.btn{display:inline-block;background:#F2C14E;color:#1A1206;font-weight:800;text-decoration:none;padding:14px 26px;border-radius:999px;margin-top:8px}
.btn2{display:block;color:#F2C14E;font-weight:700;text-decoration:none;padding:12px;margin-top:10px;border:1px solid #2C2438;border-radius:999px}
.muted{color:#9C93AC;font-size:14px;line-height:1.5}
</style></head><body><div class="card">
<h1>Rooh Voice Chat</h1>
<p class="muted">${name} ne aapko invite kiya hai. App install karein aur sign-up par yeh invite code likhein:</p>
<div class="code">${code}</div>
${apk}
${openApp}
<p class="muted" style="margin-top:18px">Invite code se join karne par aapko 500 Rooh Coins welcome bonus milte hain.</p>
</div></body></html>`);
});

// ---------------------------------------------------------------- rooms
function roomView(r, viewerId) {
  const listeners = onlineInRoom(r.id).size;
  return {
    id: r.id,
    title: r.title,
    category: r.category,
    country: r.country,
    tag: r.tag,
    colors: r.colors,
    hostId: r.hostId,
    hostName: r.hostName,
    listeners,
    seats: r.seats.map((s) => ({
      index: s.index,
      userId: s.userId,
      name: s.name,
      level: s.level,
      muted: s.muted,
      isHost: s.isHost,
      isMe: s.userId === viewerId,
    })),
    createdAt: r.createdAt,
  };
}

app.get('/api/rooms', auth, (req, res) => {
  const { category } = req.query;
  let rooms = db.rooms;
  if (category && category !== 'Popular') rooms = rooms.filter((r) => r.category === category);
  res.json({ rooms: rooms.map((r) => roomView(r, req.user.id)) });
});

app.post('/api/rooms', auth, (req, res) => {
  const { title, category, country } = req.body || {};
  if (!title || String(title).trim().length < 2) return res.status(400).json({ error: 'Room ka naam likhein' });
  const palettes = [
    ['#3B1D5E', '#120A1F'], ['#5A2A12', '#1A0E08'], ['#12324A', '#08131C'],
    ['#3A1B2E', '#150A12'], ['#1E3A2A', '#0A150F'], ['#2A1B4A', '#0E0A1A'],
  ];
  const room = {
    id: uid('r'),
    title: String(title).trim().slice(0, 40),
    category: category || 'Popular',
    country: country || 'PK',
    tag: 'New',
    colors: palettes[Math.floor(Math.random() * palettes.length)],
    hostId: req.user.id,
    hostName: req.user.name,
    createdAt: now(),
    seats: Array.from({ length: 8 }, (_, i) => ({
      index: i,
      userId: i === 0 ? req.user.id : null,
      name: i === 0 ? req.user.name : null,
      level: i === 0 ? req.user.level : 0,
      muted: false,
      isHost: i === 0,
    })),
    listeners: 0,
  };
  db.rooms.push(room);
  save();
  res.json({ room: roomView(room, req.user.id) });
});

app.get('/api/rooms/:id', auth, (req, res) => {
  const room = db.rooms.find((r) => r.id === req.params.id);
  if (!room) return res.status(404).json({ error: 'Room nahi mila' });
  res.json({ room: roomView(room, req.user.id) });
});

app.get('/api/rooms/:id/messages', auth, (req, res) => {
  const msgs = db.messages.filter((m) => m.roomId === req.params.id).slice(-100);
  res.json({ messages: msgs });
});

// ---------------------------------------------------------------- agents & coins
app.get('/api/agents', auth, (req, res) => {
  const agents = db.users
    .filter((u) => u.role === 'agent' && u.agent)
    .map((u) => ({
      id: u.id,
      name: u.name,
      city: u.agent.city,
      rate: u.agent.rate,
      paymentName: u.agent.paymentName,
      jazzcash: u.agent.jazzcash,
      easypaisa: u.agent.easypaisa,
      online: u.agent.online,
      rating: u.agent.rating,
      orders: u.agent.orders,
    }));
  res.json({ agents });
});

app.get('/api/agents/:id', auth, (req, res) => {
  const u = db.users.find((x) => x.id === req.params.id && x.role === 'agent');
  if (!u) return res.status(404).json({ error: 'Agent nahi mila' });
  res.json({
    agent: {
      id: u.id, name: u.name, city: u.agent.city, rate: u.agent.rate,
      paymentName: u.agent.paymentName, jazzcash: u.agent.jazzcash,
      easypaisa: u.agent.easypaisa, online: u.agent.online,
      rating: u.agent.rating, orders: u.agent.orders,
    },
  });
});

app.post('/api/orders', auth, (req, res) => {
  const { agentId, coins, tid } = req.body || {};
  const agent = db.users.find((u) => u.id === agentId && u.role === 'agent');
  if (!agent) return res.status(404).json({ error: 'Agent nahi mila' });
  const amount = Number(coins);
  if (!Number.isFinite(amount) || amount < 100) return res.status(400).json({ error: 'Kam az kam 100 coins' });
  if (!tid || String(tid).trim().length < 4) return res.status(400).json({ error: 'Transaction ID (TID) likhein' });
  const price = Math.round((amount / 1000) * agent.agent.rate);
  const order = {
    id: uid('o'),
    userId: req.user.id,
    userName: req.user.name,
    agentId: agent.id,
    agentName: agent.name,
    coins: amount,
    price,
    tid: String(tid).trim().slice(0, 60),
    status: 'pending',
    createdAt: now(),
    decidedAt: null,
  };
  db.orders.unshift(order);
  notify(agent.id, 'order', 'Naya coin order', `${req.user.name} ne ${amount} coins ka order kiya (TID ${order.tid}).`);
  save();
  res.json({ order });
});

app.get('/api/orders', auth, (req, res) => {
  res.json({ orders: db.orders.filter((o) => o.userId === req.user.id) });
});

app.get('/api/agent/orders', auth, requireAgent, (req, res) => {
  const mine = req.user.role === 'admin' ? db.orders : db.orders.filter((o) => o.agentId === req.user.id);
  res.json({ orders: mine });
});

app.post('/api/orders/:id/confirm', auth, requireAgent, (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order nahi mila' });
  if (req.user.role !== 'admin' && order.agentId !== req.user.id) return res.status(403).json({ error: 'Yeh order aapka nahi' });
  if (order.status !== 'pending') return res.status(400).json({ error: 'Order pehle se decide ho chuka hai' });
  const buyer = db.users.find((u) => u.id === order.userId);
  if (!buyer) return res.status(404).json({ error: 'Buyer account nahi mila' });
  order.status = 'confirmed';
  order.decidedAt = now();
  buyer.coins += order.coins;
  addLedger(buyer.id, 'in', order.coins, `Rooh Coins from ${order.agentName} (TID ${order.tid})`);
  notify(buyer.id, 'order', 'Coins add ho gaye', `${order.coins} Rooh Coins aapke balance mein add ho gaye.`);
  const agentUser = db.users.find((u) => u.id === order.agentId);
  if (agentUser && agentUser.agent) agentUser.agent.orders += 1;
  save();
  res.json({ order, coins: buyer.coins });
});

app.post('/api/orders/:id/cancel', auth, requireAgent, (req, res) => {
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) return res.status(404).json({ error: 'Order nahi mila' });
  if (req.user.role !== 'admin' && order.agentId !== req.user.id) return res.status(403).json({ error: 'Yeh order aapka nahi' });
  if (order.status !== 'pending') return res.status(400).json({ error: 'Order pehle se decide ho chuka hai' });
  order.status = 'cancelled';
  order.decidedAt = now();
  notify(order.userId, 'order', 'Order cancel', `Aapka ${order.coins} coins ka order cancel ho gaya. TID check karein.`);
  save();
  res.json({ order });
});

app.get('/api/ledger', auth, (req, res) => {
  res.json({ ledger: db.ledger.filter((l) => l.userId === req.user.id).slice(0, 100) });
});

app.get('/api/notifications', auth, (req, res) => {
  res.json({ notifications: db.notifications.filter((n) => n.userId === req.user.id).slice(0, 50) });
});

app.post('/api/notifications/read', auth, (req, res) => {
  db.notifications.forEach((n) => { if (n.userId === req.user.id) n.read = true; });
  save();
  res.json({ ok: true });
});

// ---------------------------------------------------------------- admin: create agent
app.post('/api/admin/agents', auth, (req, res) => {
  if (req.user.role !== 'admin') return res.status(403).json({ error: 'Admin only' });
  const { name, email, password, city, rate, paymentName, jazzcash, easypaisa } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: 'name, email, password zaroori hain' });
  const em = String(email).toLowerCase().trim();
  if (db.users.some((u) => u.email === em)) return res.status(409).json({ error: 'Email pehle se hai' });
  const u = {
    id: uid('u'), name, email: em, passwordHash: bcrypt.hashSync(String(password), 10),
    role: 'agent', coins: 0, level: 1, vip: 0, bio: `Rooh Coins agent — ${city || ''}`,
    inviteCode: inviteCode(), invitedBy: null, createdAt: now(),
    agent: {
      city: city || '', rate: Number(rate) || 100, paymentName: paymentName || name,
      jazzcash: jazzcash || '', easypaisa: easypaisa || '', online: true, rating: 5, orders: 0,
    },
  };
  db.users.push(u);
  save();
  res.json({ agent: publicUser(u) });
});

// ---------------------------------------------------------------- socket.io
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

/** roomId -> Map<socketId, {userId, name, level, muted, seat}> */
const presence = new Map();
function onlineInRoom(roomId) {
  const m = presence.get(roomId);
  return new Set(m ? [...m.values()].map((p) => p.userId) : []);
}

io.use((socket, next) => {
  try {
    const token = socket.handshake.auth && socket.handshake.auth.token;
    const { id } = jwt.verify(token, JWT_SECRET);
    const user = db.users.find((u) => u.id === id);
    if (!user) return next(new Error('unauthorized'));
    socket.data.user = user;
    next();
  } catch {
    next(new Error('unauthorized'));
  }
});

function broadcastRoom(roomId) {
  const room = db.rooms.find((r) => r.id === roomId);
  if (!room) return;
  const m = presence.get(roomId) || new Map();
  const listeners = new Set([...m.values()].map((p) => p.userId)).size;
  io.to(`room:${roomId}`).emit('room:state', {
    room: {
      id: room.id, title: room.title, category: room.category, country: room.country,
      tag: room.tag, colors: room.colors, hostId: room.hostId, hostName: room.hostName,
      listeners,
      seats: room.seats.map((s) => ({
        index: s.index, userId: s.userId, name: s.name, level: s.level,
        muted: s.muted, isHost: s.isHost,
      })),
    },
    participants: [...m.entries()].map(([sid, p]) => ({ socketId: sid, userId: p.userId, name: p.name, seat: p.seat, muted: p.muted })),
  });
}

io.on('connection', (socket) => {
  const user = socket.data.user;

  socket.on('room:join', ({ roomId }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return socket.emit('room:error', { error: 'Room nahi mila' });
    socket.join(`room:${roomId}`);
    socket.data.roomId = roomId;
    if (!presence.has(roomId)) presence.set(roomId, new Map());
    presence.get(roomId).set(socket.id, { userId: user.id, name: user.name, level: user.level, muted: false, seat: null });
    socket.emit('room:history', { messages: db.messages.filter((m) => m.roomId === roomId).slice(-100) });
    broadcastRoom(roomId);
  });

  socket.on('room:leave', () => leaveRoom(socket));

  socket.on('seat:take', ({ roomId, index }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const seat = room.seats[index];
    if (!seat) return;
    if (seat.userId && seat.userId !== user.id) return socket.emit('room:error', { error: 'Yeh seat bhri hai' });
    // free any seat this user already holds
    room.seats.forEach((s) => { if (s.userId === user.id) { s.userId = null; s.name = null; s.level = 0; s.muted = false; } });
    seat.userId = user.id;
    seat.name = user.name;
    seat.level = user.level;
    seat.muted = false;
    const p = presence.get(roomId) && presence.get(roomId).get(socket.id);
    if (p) p.seat = index;
    save();
    broadcastRoom(roomId);
    io.to(`room:${roomId}`).emit('room:system', { text: `${user.name} seat ${index + 1} par aa gaye` });
  });

  socket.on('seat:leave', ({ roomId }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return;
    room.seats.forEach((s) => { if (s.userId === user.id) { s.userId = null; s.name = null; s.level = 0; s.muted = false; } });
    const p = presence.get(roomId) && presence.get(roomId).get(socket.id);
    if (p) p.seat = null;
    save();
    broadcastRoom(roomId);
  });

  socket.on('seat:mute', ({ roomId, muted }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const seat = room.seats.find((s) => s.userId === user.id);
    if (seat) seat.muted = !!muted;
    const p = presence.get(roomId) && presence.get(roomId).get(socket.id);
    if (p) p.muted = !!muted;
    save();
    broadcastRoom(roomId);
  });

  socket.on('chat:send', ({ roomId, text }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const t = String(text || '').trim().slice(0, 300);
    if (!t) return;
    const msg = { id: uid('m'), roomId, userId: user.id, name: user.name, text: t, kind: 'chat', at: now() };
    db.messages.push(msg);
    if (db.messages.length > 5000) db.messages.splice(0, db.messages.length - 5000);
    save();
    io.to(`room:${roomId}`).emit('chat:message', msg);
  });

  socket.on('gift:send', ({ roomId, giftId, toUserId }) => {
    const room = db.rooms.find((r) => r.id === roomId);
    if (!room) return;
    const GIFTS = {
      g1: { name: 'Rose', emoji: '🌹', price: 10 },
      g2: { name: 'Heart', emoji: '💖', price: 50 },
      g3: { name: 'Crown', emoji: '👑', price: 500 },
      g4: { name: 'Sports Car', emoji: '🏎️', price: 2500 },
      g5: { name: 'Castle', emoji: '🏰', price: 10000 },
    };
    const gift = GIFTS[giftId];
    if (!gift) return;
    const fresh = db.users.find((u) => u.id === user.id);
    if (!fresh || fresh.coins < gift.price) {
      return socket.emit('room:error', { error: 'Coins kam hain — agent se Rooh Coins lein.' });
    }
    fresh.coins -= gift.price;
    addLedger(fresh.id, 'out', gift.price, `Gift ${gift.name} in ${room.title}`);
    const target = toUserId ? db.users.find((u) => u.id === toUserId) : null;
    const msg = {
      id: uid('m'), roomId, userId: user.id, name: user.name, kind: 'gift',
      text: `${user.name} ne ${gift.emoji} ${gift.name} bheja (${gift.price} coins)${target ? ` → ${target.name}` : ''}`,
      gift: { id: giftId, name: gift.name, emoji: gift.emoji, price: gift.price },
      toUserId: target ? target.id : null,
      at: now(),
    };
    db.messages.push(msg);
    save();
    io.to(`room:${roomId}`).emit('chat:message', msg);
    io.to(`room:${roomId}`).emit('coins:update', { userId: fresh.id, coins: fresh.coins });
  });

  // ---- WebRTC signalling (mesh): relay offer/answer/ice between two sockets
  socket.on('rtc:signal', ({ to, data }) => {
    const target = io.sockets.sockets.get(to);
    if (target) target.emit('rtc:signal', { from: socket.id, data });
  });

  socket.on('rtc:peers', ({ roomId }) => {
    const m = presence.get(roomId) || new Map();
    socket.emit('rtc:peers', { peers: [...m.keys()].filter((id) => id !== socket.id) });
  });

  socket.on('disconnect', () => leaveRoom(socket));
});

function leaveRoom(socket) {
  const roomId = socket.data.roomId;
  if (!roomId) return;
  const m = presence.get(roomId);
  if (m) m.delete(socket.id);
  const room = db.rooms.find((r) => r.id === roomId);
  if (room) {
    room.seats.forEach((s) => {
      if (s.userId === socket.data.user.id) { s.userId = null; s.name = null; s.level = 0; s.muted = false; }
    });
    save();
  }
  socket.leave(`room:${roomId}`);
  socket.data.roomId = null;
  broadcastRoom(roomId);
}

// ---------------------------------------------------------------- start
app.get('/health', (_req, res) => res.json({ ok: true, time: now() }));

server.listen(PORT, () => {
  console.log(`Rooh Voice Chat backend listening on http://localhost:${PORT}`);
  console.log(`Public URL: ${PUBLIC_URL}`);
  console.log(`Admin login: ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log('Agent logins: usman@rooh.app / sana@rooh.app / bilal@rooh.app — password rooh-agent-123');
});

process.on('SIGINT', () => { saveNow(); process.exit(0); });
process.on('SIGTERM', () => { saveNow(); process.exit(0); });
