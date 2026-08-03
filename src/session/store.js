const crypto = require('crypto');

// In-memory session store. We persist ONLY the conversation STATE
// (which step we are on + collected fields), never the chat transcript.
// This is what lets a page refresh survive while keeping "no chat history".
const sessions = new Map();

function freshState() {
  return {
    step: 'ASK_NAME',
    name: null,
    durationSeconds: null,
    deadlineTs: null,
    age: null,
    completed: false,
  };
}

function createSession() {
  const id = crypto.randomUUID();
  sessions.set(id, freshState());
  return id;
}

function getState(id) {
  if (!id || !sessions.has(id)) return null;
  return sessions.get(id);
}

function setState(id, state) {
  sessions.set(id, state);
}

function resetState(id) {
  if (id && sessions.has(id)) sessions.set(id, freshState());
}

module.exports = { createSession, getState, setState, resetState };
