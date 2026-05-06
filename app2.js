// ============================================================
// MINIA UNIVERSITY - SCIENCE FACULTY - AI LEARNING PLATFORM
// Powered by Google Gemini AI
// ============================================================

const GEMINI_API_KEY = 'AIzaSyCPTF7ndxR3t7xjJOlA6aOXfQIawXY4wPc';
const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-lite:generateContent?key=${GEMINI_API_KEY}`;

// ============================================================
// STATE
// ============================================================
let currentUser = null;
let currentDept = null;
let uploadedFiles = {};    // dept -> [{name, text, date}]
let examData = {
  questions: [],
  answers: {},
  currentQ: 0,
  examFile: null,
  examFileText: '',
};
let chatHistory = [];

// ============================================================
// AUTH
// ============================================================
function showLogin() {
  document.getElementById('registerModal').classList.remove('active');
  document.getElementById('authModal').classList.add('active');
}
function showRegister() {
  document.getElementById('authModal').classList.remove('active');
  document.getElementById('registerModal').classList.add('active');
}

function loginManual() {
  const email = document.getElementById('loginEmail').value.trim();
  const pass = document.getElementById('loginPass').value.trim();
  if (!email || !pass) { alert('يرجى إدخال البريد وكلمة المرور'); return; }
  const name = email.split('@')[0];
  completeLogin({ name, email, avatar: name[0].toUpperCase() });
}

function registerUser() {
  const name = document.getElementById('regName').value.trim();
  const email = document.getElementById('regEmail').value.trim();
  const dept = document.getElementById('regDept').value;
  const pass = document.getElementById('regPass').value.trim();
  if (!name || !email || !dept || !pass) { alert('يرجى ملء جميع البيانات'); return; }
  completeLogin({ name, email, dept, avatar: name[0].toUpperCase() });
}

function signInWithGoogle() {
  // Simulate Google sign in
  completeLogin({
    name: 'طالب جامعة المنيا',
    email: 'student@minia.edu.eg',
    avatar: 'ط',
    provider: 'google'
  });
}

function completeLogin(user) {
  currentUser = user;
  document.getElementById('authModal').classList.remove('active');
  document.getElementById('registerModal').classList.remove('active');
  document.getElementById('mainApp').classList.remove('hidden');
  document.getElementById('mainApp').style.display = 'block';
  document.getElementById('userName').textContent = user.name;
  document.getElementById('userAvatar').textContent = user.avatar || user.name[0].toUpperCase();
  // Load saved files from localStorage
  const saved = localStorage.getItem('minaFiles');
  if (saved) uploadedFiles = JSON.parse(saved);
  updateAllDeptCounts();
}

function logout() {
  currentUser = null;
  document.getElementById('mainApp').style.display = 'none';
  document.getElementById('authModal').classList.add('active');
}

// ============================================================
// NAVIGATION
// ============================================================
function showSection(name) {
  document.querySelectorAll('.section').forEach(s => s.classList.remove('active'));
  document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
  const sec = document.getElementById(name);
  if (sec) { sec.classList.add('active'); }
  document.querySelectorAll('.nav-link').forEach(l => {
    if (l.getAttribute('onclick') && l.getAttribute('onclick').includes(name)) l.classList.add('active');
  });
  // Reset exam if going to exams
  if (name === 'exams') resetExamSetup();
}

// ============================================================
// DEPARTMENTS
// ============================================================
function openDept(deptId, deptName, icon) {
  currentDept = deptId;
  document.getElementById('deptGrid').style.display = 'none';
  document.getElementById('deptPanel').classList.remove('hidden');
  document.getElementById('panelTitle').textContent = icon + ' ' + deptName;
  renderFilesList();
}
function closeDept() {
  currentDept = null;
  document.getElementById('deptGrid').style.display = 'grid';
  document.getElementById('deptPanel').classList.add('hidden');
}

function handleFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  readFileAsText(file, function(text) {
    if (!uploadedFiles[currentDept]) uploadedFiles[currentDept] = [];
    uploadedFiles[currentDept].push({
      name: file.name,
      text: text,
      date: new Date().toLocaleDateString('ar'),
      size: (file.size / 1024).toFixed(1) + ' KB'
    });
    localStorage.setItem('minaFiles', JSON.stringify(uploadedFiles));
    renderFilesList();
    updateAllDeptCounts();
    alert('✅ تم رفع الملف بنجاح!');
  });
}

function readFileAsText(file, callback) {
  const reader = new FileReader();
  reader.onload = function(e) {
    callback(e.target.result || '');
  };
  if (file.type === 'application/pdf') {
    // For PDFs, just store name and note to user
    callback('[PDF: ' + file.name + '] يرجى كتابة محتوى الملف أو استخدام ملفات نصية للاختبار الدقيق.');
  } else {
    reader.readAsText(file, 'UTF-8');
  }
}

function renderFilesList() {
  const files = uploadedFiles[currentDept] || [];
  const container = document.getElementById('filesList');
  container.innerHTML = files.length === 0 ? '<p style="text-align:center;color:#64748b;padding:20px">لا توجد ملفات بعد. ارفع ملفاً للبدء!</p>' : '';
  files.forEach((f, i) => {
    const item = document.createElement('div');
    item.className = 'file-item';
    item.innerHTML = `
      <div>
        <div class="file-item-name">📄 ${f.name}</div>
        <div class="file-item-meta">${f.date} • ${f.size || ''}</div>
      </div>
      <div class="file-actions">
        <button class="file-action-btn btn-exam" onclick="examFromFile(${i})">اختبر منه</button>
        <button class="file-action-btn btn-delete" onclick="deleteFile(${i})">حذف</button>
      </div>`;
    container.appendChild(item);
  });
}

function examFromFile(index) {
  const file = uploadedFiles[currentDept][index];
  examData.examFileText = file.text;
  examData.examFile = file.name;
  showSection('exams');
  setTimeout(() => {
    document.getElementById('filePreview').classList.remove('hidden');
    document.getElementById('fileName').textContent = '📄 ' + file.name;
    selectExamType('file');
  }, 100);
}

function deleteFile(index) {
  if (!confirm('هل تريد حذف هذا الملف؟')) return;
  uploadedFiles[currentDept].splice(index, 1);
  localStorage.setItem('minaFiles', JSON.stringify(uploadedFiles));
  renderFilesList();
  updateAllDeptCounts();
}

function updateAllDeptCounts() {
  const depts = ['physics','chemistry','biology','math','geology','cs','stats','biochem'];
  depts.forEach(d => {
    const count = (uploadedFiles[d] || []).length;
    const el = document.getElementById('files-' + d);
    if (el) el.textContent = count + ' ملف';
  });
}

// ============================================================
// EXAM
// ============================================================
function selectExamType(type) {
  document.getElementById('opt-file').classList.toggle('active', type === 'file');
  document.getElementById('opt-topic').classList.toggle('active', type === 'topic');
  document.getElementById('fileExamArea').classList.toggle('hidden', type !== 'file');
  document.getElementById('topicExamArea').classList.toggle('hidden', type !== 'topic');
}

function handleExamFile(event) {
  const file = event.target.files[0];
  if (!file) return;
  document.getElementById('fileName').textContent = '📄 ' + file.name;
  document.getElementById('filePreview').classList.remove('hidden');
  readFileAsText(file, function(text) {
    examData.examFileText = text;
    examData.examFile = file.name;
  });
}

function resetExamSetup() {
  document.getElementById('examSetup').style.display = 'flex';
  document.getElementById('examArea').classList.add('hidden');
  document.getElementById('resultsArea').classList.add('hidden');
  examData.questions = [];
  examData.answers = {};
  examData.currentQ = 0;
}

async function generateExam() {
  const qCount = document.getElementById('qCount').value;
  const qType = document.getElementById('qType').value;
  const examType = document.getElementById('opt-file').classList.contains('active') ? 'file' : 'topic';

  let contentContext = '';
  if (examType === 'file') {
    if (!examData.examFileText && !examData.examFile) {
      alert('يرجى رفع ملف أولاً'); return;
    }
    contentContext = examData.examFileText
      ? `المحتوى من الملف "${examData.examFile}":\n${examData.examFileText.substring(0, 3000)}`
      : `قم بتوليد أسئلة عامة عن الموضوع في الملف: ${examData.examFile}`;
  } else {
    const dept = document.getElementById('examDept').value;
    const topic = document.getElementById('examTopic').value;
    if (!dept && !topic) { alert('اختر قسماً أو اكتب موضوعاً'); return; }
    contentContext = `قسم: ${dept}\nالموضوع: ${topic}`;
  }

  const typeMap = {
    mixed: 'اجعل الأسئلة متنوعة: بعضها اختيار من متعدد (4 خيارات)، وبعضها صح أو خطأ، وبعضها مقالي',
    mcq: 'جميع الأسئلة من نوع اختيار من متعدد مع 4 خيارات لكل سؤال',
    tf: 'جميع الأسئلة من نوع صح أو خطأ'
  };

  const prompt = `أنت مساعد تعليمي لكلية العلوم، جامعة المنيا.
قم بتوليد اختبار باللغة العربية من ${qCount} سؤال بناءً على المحتوى التالي:

${contentContext}

${typeMap[qType]}

أجب بصيغة JSON فقط بدون أي نص إضافي:
{
  "title": "عنوان الاختبار",
  "questions": [
    {
      "type": "mcq",
      "question": "نص السؤال",
      "options": ["أ", "ب", "ج", "د"],
      "answer": "أ",
      "explanation": "شرح الإجابة"
    },
    {
      "type": "tf",
      "question": "نص العبارة",
      "answer": "صح",
      "explanation": "شرح"
    },
    {
      "type": "essay",
      "question": "سؤال مقالي",
      "answer": "نموذج الإجابة المثالية",
      "explanation": "توجيهات التصحيح"
    }
  ]
}`;

  showLoading('يولّد الذكاء الاصطناعي الاختبار...');
  try {
    const res = await callGemini(prompt);
    const clean = res.replace(/```json|```/g, '').trim();
    const data = JSON.parse(clean);
    examData.questions = data.questions;
    examData.answers = {};
    examData.currentQ = 0;
    hideLoading();
    startExam(data.title || 'اختبار الذكاء الاصطناعي');
  } catch (e) {
    hideLoading();
    alert('حدث خطأ في توليد الاختبار. تأكد من اتصالك بالإنترنت وصحة API Key.');
    console.error(e);
  }
}

function startExam(title) {
  document.getElementById('examSetup').style.display = 'none';
  document.getElementById('examArea').classList.remove('hidden');
  document.getElementById('examTitle').textContent = title;
  renderQuestion();
}

function renderQuestion() {
  const q = examData.questions[examData.currentQ];
  const total = examData.questions.length;
  const idx = examData.currentQ;

  document.getElementById('examProgress').textContent = `السؤال ${idx + 1} من ${total}`;
  document.getElementById('progressFill').style.width = `${((idx + 1) / total) * 100}%`;
  document.getElementById('prevBtn').disabled = idx === 0;
  document.getElementById('nextBtn').textContent = idx === total - 1 ? 'إنهاء الاختبار' : 'التالي';

  const container = document.getElementById('questionsContainer');
  container.innerHTML = '';
  const card = document.createElement('div');
  card.className = 'question-card';

  let inner = `<div class="question-num">السؤال ${idx + 1} من ${total}</div>
                <div class="question-text">${q.question}</div>`;

  if (q.type === 'mcq') {
    const letters = ['أ', 'ب', 'ج', 'د'];
    inner += '<div class="options-grid">';
    (q.options || []).forEach((opt, i) => {
      const sel = examData.answers[idx] === opt ? 'selected' : '';
      inner += `<button class="option-btn ${sel}" onclick="selectAnswer(${JSON.stringify(opt)})" id="opt-${i}">
        <div class="option-letter">${letters[i]}</div> ${opt}
      </button>`;
    });
    inner += '</div>';
  } else if (q.type === 'tf') {
    const sel = examData.answers[idx];
    inner += `<div class="tf-options">
      <button class="tf-btn ${sel === 'صح' ? 'selected' : ''}" onclick="selectAnswer('صح')">✅ صح</button>
      <button class="tf-btn ${sel === 'خطأ' ? 'selected' : ''}" onclick="selectAnswer('خطأ')">❌ خطأ</button>
    </div>`;
  } else {
    // Essay
    inner += `<textarea class="essay-input" rows="4" placeholder="اكتب إجابتك هنا..." onchange="selectAnswer(this.value)">${examData.answers[idx] || ''}</textarea>
      <p style="font-size:12px;color:#64748b;margin-top:8px;">✏️ سؤال مقالي - سيتم مراجعته</p>`;
  }

  card.innerHTML = inner;
  container.appendChild(card);
}

function selectAnswer(val) {
  examData.answers[examData.currentQ] = val;
  renderQuestion(); // re-render to show selected
}

function nextQuestion() {
  if (examData.currentQ === examData.questions.length - 1) {
    finishExam();
  } else {
    examData.currentQ++;
    renderQuestion();
  }
}
function prevQuestion() {
  if (examData.currentQ > 0) { examData.currentQ--; renderQuestion(); }
}

async function finishExam() {
  showLoading('يحلل الذكاء الاصطناعي إجاباتك...');
  let score = 0;
  const qs = examData.questions;
  const ans = examData.answers;
  const details = [];

  qs.forEach((q, i) => {
    const userAns = ans[i] || '';
    if (q.type === 'essay') {
      details.push({ q: q.question, user: userAns, correct: q.answer, isEssay: true });
      score += 0.5; // partial credit for essays
    } else {
      const correct = userAns.trim() === (q.answer || '').trim();
      if (correct) score++;
      details.push({ q: q.question, user: userAns, correct: q.answer, isCorrect: correct, expl: q.explanation });
    }
  });

  hideLoading();
  showResults(score, qs.length, details);
}

function showResults(score, total, details) {
  document.getElementById('examArea').classList.add('hidden');
  document.getElementById('resultsArea').classList.remove('hidden');

  const pct = (score / total) * 100;
  let level, emoji, color;
  if (pct >= 90) { level = 'ممتاز 🏆'; emoji = '🎉'; color = '#0e9f6e'; }
  else if (pct >= 75) { level = 'جيد جداً ⭐'; emoji = '😊'; color = '#1a56db'; }
  else if (pct >= 60) { level = 'جيد 👍'; emoji = '🙂'; color = '#f59e0b'; }
  else if (pct >= 50) { level = 'مقبول ✏️'; emoji = '😐'; color = '#f59e0b'; }
  else { level = 'يحتاج مراجعة 📚'; emoji = '😞'; color = '#ef4444'; }

  document.getElementById('resultsEmoji').textContent = emoji;
  document.getElementById('scoreNum').textContent = score.toFixed(1);
  document.getElementById('scoreTotal').textContent = '/' + total;
  const badge = document.getElementById('levelBadge');
  badge.textContent = 'المستوى: ' + level;
  badge.style.background = color + '22';
  badge.style.color = color;

  const detailsEl = document.getElementById('resultsDetails');
  detailsEl.innerHTML = '';
  details.slice(0, 8).forEach((d, i) => {
    const div = document.createElement('div');
    div.className = 'result-item ' + (d.isEssay ? 'correct' : (d.isCorrect ? 'correct' : 'wrong'));
    div.innerHTML = `<span>${d.isEssay ? '✏️' : (d.isCorrect ? '✅' : '❌')}</span>
      <span style="flex:1;font-size:13px">${d.q.substring(0, 60)}${d.q.length > 60 ? '...' : ''}</span>
      ${!d.isEssay && !d.isCorrect ? `<span style="font-size:12px;color:#64748b">الإجابة: ${d.correct}</span>` : ''}`;
    detailsEl.appendChild(div);
  });
}

function retakeExam() {
  resetExamSetup();
}

// ============================================================
// CHAT
// ============================================================
async function sendMessage() {
  const input = document.getElementById('chatInput');
  const text = input.value.trim();
  if (!text) return;
  input.value = '';
  appendMessage(text, 'user');
  chatHistory.push({ role: 'user', parts: [{ text }] });
  showTyping();

  const systemPrompt = `أنت مساعد تعليمي ذكي لكلية العلوم، جامعة المنيا، مصر.
تخصصاتك: الفيزياء، الكيمياء، الأحياء، الرياضيات، الجيولوجيا، علوم الحاسب، الإحصاء، الكيمياء الحيوية.
أجب دائماً باللغة العربية بأسلوب واضح ومبسط مناسب لطلاب الجامعة.
استخدم الأمثلة والشرح التدريجي. إذا لزم الأمر استخدم المعادلات الرياضية.`;

  const messages = [
    { role: 'user', parts: [{ text: systemPrompt + '\n\nسؤال الطالب: ' + text }] }
  ];

  try {
    const reply = await callGemini(systemPrompt + '\n\nسؤال الطالب: ' + text);
    removeTyping();
    chatHistory.push({ role: 'model', parts: [{ text: reply }] });
    appendMessage(reply, 'ai');
  } catch (e) {
    removeTyping();
    appendMessage('عذراً، حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى.', 'ai');
  }
}

function quickAsk(text) {
  document.getElementById('chatInput').value = text;
  sendMessage();
}

function handleChatKey(e) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    sendMessage();
  }
}

function appendMessage(text, type) {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg ' + (type === 'ai' ? 'ai-msg' : 'user-msg');

  const formatted = type === 'ai' ? formatAIText(text) : `<p>${escapeHtml(text)}</p>`;
  div.innerHTML = `
    <div class="msg-avatar">${type === 'ai' ? '🤖' : '👤'}</div>
    <div class="msg-content">${formatted}</div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function showTyping() {
  const msgs = document.getElementById('chatMessages');
  const div = document.createElement('div');
  div.className = 'msg ai-msg';
  div.id = 'typingIndicator';
  div.innerHTML = `<div class="msg-avatar">🤖</div>
    <div class="msg-content"><div class="typing-dots"><span></span><span></span><span></span></div></div>`;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}
function removeTyping() {
  const t = document.getElementById('typingIndicator');
  if (t) t.remove();
}

function formatAIText(text) {
  return text
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\*(.*?)\*/g, '<em>$1</em>')
    .replace(/^#{1,3}\s(.+)$/gm, '<h3>$1</h3>')
    .replace(/^- (.+)$/gm, '<li>$1</li>')
    .replace(/<li>/g, '<ul><li>').replace(/<\/li>(?![\s\S]*<li>)/g, '</li></ul>')
    .replace(/\n\n/g, '</p><p>').replace(/\n/g, '<br>')
    .split('\n').map(l => l ? l : '').join('')
    .replace(/^(?!<)/, '<p>').replace(/(?<!>)$/, '</p>');
}

function escapeHtml(text) {
  return text.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}

// ============================================================
// EXPLAIN
// ============================================================
async function getExplanation() {
  const topic = document.getElementById('explainTopic').value.trim();
  const dept = document.getElementById('explainDept').value;
  if (!topic) { alert('يرجى كتابة موضوع الشرح'); return; }

  showLoading('يجهز الذكاء الاصطناعي الشرح...');

  const prompt = `أنت أستاذ في كلية العلوم، جامعة المنيا.
اشرح الموضوع التالي شرحاً أكاديمياً شاملاً باللغة العربية:
الموضوع: ${topic}
القسم: ${dept || 'علوم عامة'}

قدم الشرح في هذا الهيكل (استخدم HTML):
<h3>🎯 تعريف ${topic}</h3>
<p>التعريف والمفهوم الأساسي...</p>

<h3>📚 المبادئ الأساسية</h3>
<p>...</p>

<h3>🔬 التطبيقات العلمية</h3>
<p>...</p>

<h3>💡 أمثلة توضيحية</h3>
<p>...</p>

<h3>📝 ملخص للمراجعة</h3>
<p>...</p>

إذا كان الموضوع يتضمن معادلات، اكتبها في <div class="formula-box">المعادلة</div>`;

  try {
    const aiText = await callGemini(prompt);
    hideLoading();

    document.getElementById('explainResult').classList.remove('hidden');
    document.getElementById('aiExplainContent').innerHTML = aiText;
    showTab('aiExplain');

    // Generate YouTube search links
    generateVideoLinks(topic, dept);
  } catch (e) {
    hideLoading();
    alert('خطأ في الاتصال بالذكاء الاصطناعي.');
  }
}

function generateVideoLinks(topic, dept) {
  const videoGrid = document.getElementById('videoGrid');
  const queries = [
    { title: `شرح ${topic}`, channel: 'يوتيوب عربي', q: encodeURIComponent(`شرح ${topic} بالعربية`) },
    { title: `${topic} - درس كامل`, channel: 'قناة تعليمية', q: encodeURIComponent(`درس ${topic} للجامعة`) },
    { title: `مسائل ${topic} محلولة`, channel: 'مسائل وحلول', q: encodeURIComponent(`مسائل ${topic} محلولة`) },
  ];

  videoGrid.innerHTML = '';
  queries.forEach(v => {
    const card = document.createElement('div');
    card.className = 'video-card';
    card.onclick = () => window.open(`https://www.youtube.com/results?search_query=${v.q}`, '_blank');
    card.innerHTML = `
      <div class="video-thumb" style="background:linear-gradient(135deg,#1e293b,#1a56db)">
        <div class="play-icon">▶️</div>
      </div>
      <div class="video-info">
        <div class="video-title">${v.title}</div>
        <div class="video-channel">🔴 ${v.channel}</div>
      </div>`;
    videoGrid.appendChild(card);
  });
}

function showTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  document.querySelectorAll('.tab-btn').forEach(b => {
    if (b.getAttribute('onclick') && b.getAttribute('onclick').includes(tabId)) b.classList.add('active');
  });
}

// ============================================================
// GEMINI API
// ============================================================
async function callGemini(prompt) {
  const response = await fetch(GEMINI_URL, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'x-goog-api-key': GEMINI_API_KEY
    },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 4096,
      }
    })
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(JSON.stringify(err));
  }

  const data = await response.json();
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

// ============================================================
// LOADING
// ============================================================
function showLoading(text) {
  document.getElementById('loadingText').textContent = text || 'جاري التحميل...';
  const el = document.getElementById('loadingOverlay');
  el.classList.remove('hidden');
  el.classList.add('active');
}
function hideLoading() {
  const el = document.getElementById('loadingOverlay');
  el.classList.add('hidden');
  el.classList.remove('active');
}

// ============================================================
// INIT
// ============================================================
document.addEventListener('DOMContentLoaded', () => {
  // Check if there's a saved session
  const savedUser = sessionStorage.getItem('minaUser');
  if (savedUser) {
    completeLogin(JSON.parse(savedUser));
  }
});
