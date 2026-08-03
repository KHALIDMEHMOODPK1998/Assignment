const express = require('express');
const store = require('../session/store');
const { extract } = require('../llm/extractor');
const { advance, refreshView, promptFor, remainingSeconds } = require('../conversation/stateMachine');

const router = express.Router();
const COOKIE = 'sessionId';

function ensureSession(req, res) {
  let id = req.cookies[COOKIE];
  if (!id || !store.getState(id)) {
    id = store.createSession();
    res.cookie(COOKIE, id, { httpOnly: true, sameSite: 'lax' });
  }
  return id;
}

// Used on page load/refresh and when the client countdown ends.
router.get('/state', (req, res) => {
  const id = ensureSession(req, res);
  const state = refreshView(store.getState(id));
  store.setState(id, state);
  res.json({
    step: state.step,
    completed: state.completed,
    remainingSeconds: remainingSeconds(state),
    prompt: promptFor(state),
  });
});

router.post('/chat', async (req, res) => {
  const id = ensureSession(req, res);
  const message = (req.body?.message || '').toString();
  if (!message.trim()) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  const state = refreshView(store.getState(id));
  const extracted = await extract(message);
  const { state: nextState, reply } = advance(state, extracted, message);
  store.setState(id, nextState);

  res.json({
    reply,
    step: nextState.step,
    completed: nextState.completed,
    remainingSeconds: remainingSeconds(nextState),
  });
});

router.post('/reset', (req, res) => {
  const id = ensureSession(req, res);
  store.resetState(id);
  res.json({ ok: true });
});

module.exports = router;
