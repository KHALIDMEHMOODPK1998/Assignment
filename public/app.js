const messagesEl = document.getElementById('messages');
const form = document.getElementById('form');
const input = document.getElementById('input');
const sendBtn = form.querySelector('button');

let countdownTimer = null;

function addMessage(text, sender) {
  const div = document.createElement('div');
  div.className = `msg msg--${sender}`;
  div.textContent = text;
  messagesEl.appendChild(div);
  messagesEl.scrollTop = messagesEl.scrollHeight;
}

function setLocked(locked) {
  input.disabled = locked;
  sendBtn.disabled = locked;
  if (!locked) input.focus();
}

// When the wait time is over, fetch the current state so the age question appears automatically.
function startCountdown(seconds) {
  clearInterval(countdownTimer);
  let remaining = seconds;
  if (remaining <= 0) return;

  countdownTimer = setInterval(async () => {
    remaining -= 1;
    if (remaining <= 0) {
      clearInterval(countdownTimer);
      const data = await (await fetch('/api/state')).json();
      if (data.step === 'ASK_AGE') addMessage(data.prompt, 'bot');
    }
  }, 1000);
}

function applyStep(step, remainingSeconds) {
  if (step === 'DONE') {
    setLocked(true);
  } else if (step === 'WAITING' && remainingSeconds > 0) {
    startCountdown(remainingSeconds);
  }
}

async function init() {
  const data = await (await fetch('/api/state')).json();
  addMessage(data.prompt, 'bot');
  applyStep(data.step, data.remainingSeconds);
}

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const text = input.value.trim();
  if (!text) return;

  addMessage(text, 'user');
  input.value = '';

  const data = await (
    await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text }),
    })
  ).json();

  addMessage(data.reply, 'bot');
  applyStep(data.step, data.remainingSeconds);
});

init();
