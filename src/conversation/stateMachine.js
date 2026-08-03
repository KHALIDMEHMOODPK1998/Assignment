const config = require('../config');
const { isValidName, parseTimeInput, isValidDuration, isValidAge } = require('./validators');

function remainingSeconds(state) {
  if (!state.deadlineTs) return 0;
  return Math.max(0, Math.ceil((state.deadlineTs - Date.now()) / 1000));
}

function formatDuration(totalSeconds) {
  const s = Math.max(0, Math.round(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  const parts = [];
  if (h) parts.push(`${h} hour${h > 1 ? 's' : ''}`);
  if (m) parts.push(`${m} minute${m > 1 ? 's' : ''}`);
  if (sec) parts.push(`${sec} second${sec > 1 ? 's' : ''}`);
  return parts.join(' ') || '0 seconds';
}

// The question the bot is currently expecting an answer to.
// Used on load/refresh so the UI can re-render the current step without any stored history.
function promptFor(state) {
  switch (state.step) {
    case 'ASK_NAME':
      return 'Hi! What is your name?';
    case 'ASK_TIME':
      return `Nice to meet you, ${state.name}! How much time do you need?`;
    case 'WAITING':
      return `Please hold on. I'll ask the final question in ${formatDuration(remainingSeconds(state))}.`;
    case 'ASK_AGE':
      return 'Time is up! What is your age?';
    case 'DONE':
      return `We're all done, ${state.name}. This conversation is complete.`;
    default:
      return 'Hi! What is your name?';
  }
}

// Auto-advance from WAITING to ASK_AGE once the deadline has passed.
// Called on every /state and /chat request so the timer is enforced server-side.
function refreshView(state) {
  if (state.step === 'WAITING' && remainingSeconds(state) <= 0) {
    state.step = 'ASK_AGE';
  }
  return state;
}

// Core flow. Consumes extracted fields and advances as far as possible in one turn,
// which is what handles multi-field messages ("My name is John and I need 3 minutes").
function advance(state, extracted, rawMessage) {
  let cameFromName = false;
  if (state.step === 'ASK_NAME') {
    if (isValidName(extracted.name)) {
      state.name = extracted.name.trim();
      state.step = 'ASK_TIME';
      cameFromName = true;
    } else {
      return { state, reply: "I didn't catch a valid name. Could you tell me your name?" };
    }
  }

  if (state.step === 'ASK_TIME') {
    const durationSeconds = isValidDuration(extracted.durationSeconds)
      ? extracted.durationSeconds
      : parseTimeInput(rawMessage);

    if (isValidDuration(durationSeconds)) {
      state.durationSeconds = durationSeconds;
      state.deadlineTs = Date.now() + durationSeconds * 1000;
      state.step = 'WAITING';
      return {
        state,
        reply: `Got it, ${state.name}. I'll ask you the final question in ${formatDuration(state.durationSeconds)}. Please hold on.`,
      };
    }
    if (cameFromName) {
      return {
        state,
        reply: `Nice to meet you, ${state.name}! How much time do you need? For example: "3 minutes", "5 min", or "1 hour".`,
      };
    }
    return {
      state,
      reply: `That is not a valid time duration. Please give a specific time such as "3 minutes", "5 min", or "1 hour".`,
    };
  }

  if (state.step === 'WAITING') {
    const remaining = remainingSeconds(state);
    if (remaining > 0) {
      return {
        state,
        reply: `Please hold on a little longer. I'll ask the final question in ${formatDuration(remaining)}.`,
      };
    }
    state.step = 'ASK_AGE';
  }

  if (state.step === 'ASK_AGE') {
    if (isValidAge(extracted.age, config.minAge, config.maxAge)) {
      state.age = Number(extracted.age);
      state.step = 'DONE';
      state.completed = true;
      return {
        state,
        reply: `Thank you, ${state.name}! Your age (${state.age}) has been recorded. This conversation is now complete.`,
      };
    }
    return {
      state,
      reply: `That is not a valid age. Please enter your age as a whole number between ${config.minAge} and ${config.maxAge}.`,
    };
  }

  return { state, reply: `We're all done, ${state.name}. The conversation is already complete.` };
}

module.exports = { advance, refreshView, promptFor, remainingSeconds };
