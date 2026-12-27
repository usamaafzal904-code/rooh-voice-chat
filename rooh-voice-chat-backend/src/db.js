'use strict';
/**
 * Tiny JSON-file database. No native modules, so it installs anywhere Node runs.
 * Every write is atomic (write temp file, then rename) so a crash cannot leave a
 * half-written database behind.
 */
const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

const EMPTY = {
  users: [],
  rooms: [],
  messages: [],
  agents: [],
  orders: [],
  ledger: [],
  notifications: [],
  invites: [],
};

let state = null;

function load() {
  if (state) return state;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  if (fs.existsSync(DB_FILE)) {
    try {
      state = { ...EMPTY, ...JSON.parse(fs.readFileSync(DB_FILE, 'utf8')) };
    } catch (e) {
      console.error('db.json is not readable, starting with an empty database:', e.message);
      state = { ...EMPTY };
    }
  } else {
    state = { ...EMPTY };
  }
  return state;
}

let saveTimer = null;
function save() {
  if (saveTimer) return;
  saveTimer = setTimeout(() => {
    saveTimer = null;
    const tmp = DB_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state, null, 1));
    fs.renameSync(tmp, DB_FILE);
  }, 50);
}

function saveNow() {
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const tmp = DB_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(state, null, 1));
  fs.renameSync(tmp, DB_FILE);
}

module.exports = { load, save, saveNow, get db() { return load(); } };
