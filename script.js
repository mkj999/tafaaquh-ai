const chat = document.getElementById('chat');
const form = document.getElementById('chat-form');
const input = document.getElementById('user-input');
const loader = document.getElementById('loader');

let quranData = [];
let qaData = [];

init();

async function init() {
  try {
    [quranData, qaData] = await Promise.all([
      fetch('data/quran.json').then(r => r.json()),
      fetch('data/qa.json').then(r => r.json()).catch(() => [])
    ]);
  } catch (err) {
    addMessage('Could not load data. Please reload.', 'ai');
    console.error(err);
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const question = input.value.trim();
  if (!question) return;

  addMessage(escapeHTML(question), 'user');
  input.value = '';
  showLoader(true);

  const answer = await handleQuestion(question);
  showLoader(false);
  addMessage(answer, 'ai');
});

async function handleQuestion(question) {
  const lang = detectLanguage(question);
  const coreQuestion = await translateToEnglish(question, lang);
  const match = findBestMatch(coreQuestion, lang);

  if (match) return renderAnswer(match, lang);

  const aiAnswer = await askAI(coreQuestion);
  if (aiAnswer) return aiAnswer;

  return 'No direct Quranic match found. (AI will be added later)';
}

function findBestMatch(query, lang) {
  if (!quranData.length) return null;

  const keywords = extractKeywords(query);
  let best = { score: 0, payload: null, type: 'quran' };

  for (const entry of quranData) {
    const haystack = `${entry.english} ${entry.bangla} ${entry.arabic}`.toLowerCase();
    const score = keywords.reduce((acc, word) => haystack.includes(word) ? acc + 1 : acc, 0);
    if (score > best.score) best = { score, payload: entry, type: 'quran' };
  }

  for (const qa of qaData) {
    const haystack = `${qa.question} ${qa.answer}`.toLowerCase();
    const score = keywords.reduce((acc, word) => haystack.includes(word) ? acc + 1 : acc, 0);
    if (score > best.score) best = { score, payload: qa, type: 'qa' };
  }

  return best.score > 0 ? best : null;
}

function renderAnswer(match, lang) {
  if (match.type === 'qa') {
    return `
      <div class="label">Local Q&A</div>
      <p>${escapeHTML(match.payload.answer)}</p>
      <div class="ref">Source: data/qa.json</div>
    `;
  }

  const v = match.payload;
  const preferred = lang === 'bn' ? v.bangla : v.english;
  const secondary = lang === 'bn' ? `<div class="ayah en">${escapeHTML(v.english)}</div>` : `<div class="ayah bn">${escapeHTML(v.bangla)}</div>`;

  return `
    <div class="label">Quran</div>
    <div class="ayah ar">${escapeHTML(v.arabic)}</div>
    <div class="ayah en">${escapeHTML(preferred)}</div>
    ${secondary}
    <div class="ref">Surah ${v.surah}, Ayah ${v.ayah}</div>
  `;
}

function detectLanguage(text) {
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';     // Arabic / Urdu script
  if (/[\u0980-\u09FF]/.test(text)) return 'bn';     // Bangla
  if (/[\u0900-\u097F]/.test(text)) return 'hi';     // Hindi / Devanagari
  return 'en';
}

function extractKeywords(text) {
  return text
    .toLowerCase()
    .split(/[^a-z\u0980-\u09FF\u0600-\u06FF]+/)
    .filter(word => word.length > 2)
    .slice(0, 12);
}

function escapeHTML(str) {
  return str.replace(/[&<>'"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}

function showLoader(state) {
  loader.classList[state ? 'remove' : 'add']('hidden');
}

async function translateToEnglish(text, lang) {
  // Placeholder: connect translation API here later if needed.
  return lang === 'en' ? text : text;
}

async function translateFromEnglish(text, lang) {
  // Placeholder: connect translation API here later if needed.
  return lang === 'en' ? text : text;
}

async function askAI(question) {
  // Connect OpenAI API here later
  return null;
}

function addMessage(html, sender = 'ai') {
  const bubble = document.createElement('div');
  bubble.className = `bubble ${sender}`;
  bubble.innerHTML = `<div class="label">${sender === 'ai' ? 'AI' : 'You'}</div>${html}`;
  chat.appendChild(bubble);
  chat.scrollTop = chat.scrollHeight;
}
