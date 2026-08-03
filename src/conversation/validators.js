function isValidName(name) {
  if (typeof name !== 'string') return false;
  const trimmed = name.trim();
  return trimmed.length >= 2 && /[a-zA-Z]/.test(trimmed) && !/^\d+$/.test(trimmed);
}

// Regex fallback used when the LLM is unavailable or returns a raw phrase.
// Vague words ("later", "soon") produce no match -> null -> treated as invalid.
function parseDurationToSeconds(text) {
  if (typeof text !== 'string') return null;
  const match = text
    .toLowerCase()
    .match(/(\d+(?:\.\d+)?)\s*(hours?|hrs?|h|minutes?|mins?|m|seconds?|secs?|s)\b/);
  if (!match) return null;

  const value = parseFloat(match[1]);
  const unit = match[2];
  if (!Number.isFinite(value) || value <= 0) return null;

  if (/^(h|hr|hrs|hour|hours)$/.test(unit)) return Math.round(value * 3600);
  if (/^(m|min|mins|minute|minutes)$/.test(unit)) return Math.round(value * 60);
  return Math.round(value);
}

// Time-step parser: accepts "3 minutes"/"1 hour" and also a bare number
// like "3" (interpreted as minutes) so the flow isn't blocked on a missing unit.
function parseTimeInput(text) {
  const withUnit = parseDurationToSeconds(text);
  if (withUnit != null) return withUnit;

  const bare = (typeof text === 'string' ? text.trim() : '').match(/^(\d+(?:\.\d+)?)$/);
  if (bare) {
    const value = parseFloat(bare[1]);
    if (value > 0) return Math.round(value * 60);
  }
  return null;
}

function isValidDuration(seconds) {
  return Number.isFinite(seconds) && seconds > 0;
}

function isValidAge(age, min, max) {
  const n = Number(age);
  return Number.isInteger(n) && n >= min && n <= max;
}

module.exports = { isValidName, parseDurationToSeconds, parseTimeInput, isValidDuration, isValidAge };
