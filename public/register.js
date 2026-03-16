// register.js — external script for register.html (CSP-safe)

// ── Role card toggle ──────────────────────────────────────
document.querySelectorAll('.role-card').forEach(card => {
  card.addEventListener('click', () => {
    document.querySelectorAll('.role-card').forEach(c => c.classList.remove('selected'));
    card.classList.add('selected');
    const radio = card.querySelector('input[type="radio"]');
    if (radio) {
      radio.checked = true;
      document.getElementById('roleValue').value = radio.value;
    }
  });
});

// ── Password strength ─────────────────────────────────────
const strengthColors = ['', '#ff4444', '#ff8800', '#f5c518', '#1db954', '#1db954'];
const strengthLabels = ['', 'Too weak', 'Weak', 'Fair', 'Strong', 'Very strong'];

document.getElementById('password').addEventListener('input', function () {
  const val = this.value;
  let score = 0;
  if (val.length >= 8) score++;
  if (val.length >= 12) score++;
  if (/[A-Z]/.test(val)) score++;
  if (/[0-9]/.test(val)) score++;
  if (/[^A-Za-z0-9]/.test(val)) score++;
  score = Math.min(score, 5);
  const bar = document.getElementById('strength-bar');
  const label = document.getElementById('strength-label');
  if (bar) { bar.style.width = (score * 20) + '%'; bar.style.background = strengthColors[score] || ''; }
  if (label) { label.textContent = val.length ? strengthLabels[score] : ''; label.style.color = strengthColors[score] || ''; }
});

// ── Form submit ───────────────────────────────────────────
document.getElementById('registerForm').addEventListener('submit', async (e) => {
  e.preventDefault();

  const errorEl   = document.getElementById('error-msg');
  const successEl = document.getElementById('success-msg');
  const submitBtn = document.getElementById('submit-btn');
  errorEl.style.display   = 'none';
  successEl.style.display = 'none';

  const name     = document.getElementById('name').value.trim();
  const email    = document.getElementById('email').value.trim();
  const password = document.getElementById('password').value;
  const role     = document.getElementById('roleValue').value;

  if (name.length < 2)        { showError('Name must be at least 2 characters.'); return; }
  if (!email.includes('@'))   { showError('Enter a valid email address.'); return; }
  if (password.length < 8)    { showError('Password must be at least 8 characters.'); return; }

  submitBtn.textContent = 'Creating account...';
  submitBtn.disabled = true;

  try {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name, email, password, role }),
    });

    const data = await res.json();
    if (!res.ok) { showError(data.message || 'Registration failed. Please try again.'); return; }

    successEl.textContent = '✅ Account created! Redirecting to login...';
    successEl.style.display = 'block';
    setTimeout(() => window.location.href = '/login.html', 1800);
  } catch (err) {
    showError('Network error. Please check your connection.');
  } finally {
    submitBtn.textContent = 'Create Account';
    submitBtn.disabled = false;
  }
});

function showError(msg) {
  const el = document.getElementById('error-msg');
  el.textContent = msg;
  el.style.display = 'block';
  el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}