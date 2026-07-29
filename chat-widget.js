(function () {
  const CHAT_API_URL = '/api/chat';
  const PROPOSAL_API_URL = '/api/generate-proposal';
  const TOTAL_STEPS = 6;

  const root = document.createElement('div');
  root.className = 'widgets';
  root.innerHTML = `
    <div class="widget-launchers" id="widgetLaunchers">
      <button class="chatwidget-bubble" id="qaLauncher" aria-label="Open chat" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" class="chatwidget-bubble-icon" aria-hidden="true">
          <path d="M4 4h16v12H8l-4 4V4z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        </svg>
        <span class="chatwidget-bubble-text">Ask me anything</span>
      </button>
      <button class="chatwidget-bubble chatwidget-bubble-secondary" id="proposalLauncher" aria-label="Get a proposal" aria-expanded="false">
        <svg viewBox="0 0 24 24" fill="none" class="chatwidget-bubble-icon" aria-hidden="true">
          <path d="M7 3h10v18l-5-3-5 3V3z" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" />
        </svg>
        <span class="chatwidget-bubble-text">Get Proposal</span>
      </button>
    </div>

    <div class="chatwidget-panel" id="qaPanel">
      <div class="chatwidget-header">
        <div>
          <p class="chatwidget-title">Manasa's Assistant</p>
          <p class="chatwidget-subtitle">Usually replies in a few seconds</p>
        </div>
        <button class="chatwidget-close" id="qaClose" aria-label="Close chat">&times;</button>
      </div>
      <div class="chatwidget-messages" id="qaMessages" aria-live="polite"></div>
      <form class="chatwidget-form" id="qaForm">
        <input type="text" id="qaInput" class="chatwidget-input" placeholder="Type a message…" autocomplete="off" required />
        <button type="submit" class="chatwidget-send" id="qaSend" aria-label="Send message">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      </form>
    </div>

    <div class="chatwidget-panel proposalwidget-panel" id="proposalPanel">
      <div class="chatwidget-header proposalwidget-header">
        <div>
          <p class="chatwidget-title">Get a Proposal</p>
          <p class="chatwidget-subtitle" id="proposalStepLabel">Step 1 of ${TOTAL_STEPS}</p>
        </div>
        <button class="chatwidget-close" id="proposalClose" aria-label="Close proposal intake">&times;</button>
      </div>
      <div class="proposalwidget-progress">
        <div class="proposalwidget-progress-bar" id="proposalProgressBar"></div>
      </div>
      <div class="chatwidget-messages" id="proposalMessages" aria-live="polite"></div>
      <form class="chatwidget-form" id="proposalForm">
        <input type="text" id="proposalInput" class="chatwidget-input" placeholder="Type a message…" autocomplete="off" required />
        <button type="submit" class="chatwidget-send" id="proposalSend" aria-label="Send message">
          <svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12h15m0 0-6-6m6 6-6 6" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>
        </button>
      </form>
    </div>
  `;
  document.body.appendChild(root);

  const launchers = document.getElementById('widgetLaunchers');
  const qaLauncher = document.getElementById('qaLauncher');
  const proposalLauncher = document.getElementById('proposalLauncher');

  function hideLaunchers() {
    launchers.classList.add('widget-launchers-hidden');
  }
  function showLaunchers() {
    launchers.classList.remove('widget-launchers-hidden');
  }

  // ── Shared widget factory ──────────────────────────────────────────────
  function createWidget({ panelId, closeId, messagesId, formId, inputId, sendId }) {
    const panel = document.getElementById(panelId);
    const closeBtn = document.getElementById(closeId);
    const messagesEl = document.getElementById(messagesId);
    const form = document.getElementById(formId);
    const input = document.getElementById(inputId);
    const sendBtn = document.getElementById(sendId);

    const state = { sending: false, messages: [] };

    function renderMessage(role, content) {
      const wrap = document.createElement('div');
      wrap.className = `chatwidget-msg chatwidget-msg-${role}`;
      wrap.textContent = content;
      messagesEl.appendChild(wrap);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function showTyping() {
      const typing = document.createElement('div');
      typing.className = 'chatwidget-msg chatwidget-msg-assistant chatwidget-typing';
      typing.dataset.typing = 'true';
      typing.innerHTML = '<span></span><span></span><span></span>';
      messagesEl.appendChild(typing);
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function hideTyping() {
      const typing = messagesEl.querySelector('[data-typing="true"]');
      if (typing) typing.remove();
    }

    function setSending(isSending) {
      state.sending = isSending;
      input.disabled = isSending;
      sendBtn.disabled = isSending;
    }

    function open() {
      hideLaunchers();
      panel.classList.add('chatwidget-panel-open');
    }

    function close() {
      panel.classList.remove('chatwidget-panel-open');
      showLaunchers();
    }

    closeBtn.addEventListener('click', close);

    return { panel, form, input, state, renderMessage, showTyping, hideTyping, setSending, open, close };
  }

  // ── QA widget ───────────────────────────────────────────────────────────
  const qa = createWidget({
    panelId: 'qaPanel', closeId: 'qaClose', messagesId: 'qaMessages',
    formId: 'qaForm', inputId: 'qaInput', sendId: 'qaSend',
  });

  function openQaWidget() {
    qa.open();
    if (qa.state.messages.length === 0) {
      const greeting = "Hi, I'm Manasa's assistant — ask me about her background, experience, or what she's looking for next.";
      qa.state.messages.push({ role: 'assistant', content: greeting });
      qa.renderMessage('assistant', greeting);
    }
    qa.input.focus();
  }

  qaLauncher.addEventListener('click', openQaWidget);

  qa.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = qa.input.value.trim();
    if (!text || qa.state.sending) return;

    qa.state.messages.push({ role: 'user', content: text });
    qa.renderMessage('user', text);
    qa.input.value = '';
    qa.setSending(true);
    qa.showTyping();

    const fallback = "Something went wrong on my end — please reach out directly at manasa.bedadala@gmail.com.";

    try {
      const res = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: qa.state.messages, mode: 'qa' }),
      });

      const data = await res.json().catch(() => ({}));
      qa.hideTyping();

      const reply = res.ok && data.reply ? data.reply : fallback;
      qa.state.messages.push({ role: 'assistant', content: reply });
      qa.renderMessage('assistant', reply);
    } catch (err) {
      qa.hideTyping();
      qa.state.messages.push({ role: 'assistant', content: fallback });
      qa.renderMessage('assistant', fallback);
    } finally {
      qa.setSending(false);
      qa.input.focus();
    }
  });

  // ── Proposal intake widget ─────────────────────────────────────────────
  const proposal = createWidget({
    panelId: 'proposalPanel', closeId: 'proposalClose', messagesId: 'proposalMessages',
    formId: 'proposalForm', inputId: 'proposalInput', sendId: 'proposalSend',
  });

  const progressBar = document.getElementById('proposalProgressBar');
  const stepLabel = document.getElementById('proposalStepLabel');
  let proposalComplete = false;
  let lastStep = 0;

  function setProgress(step) {
    const clamped = Math.max(1, Math.min(TOTAL_STEPS, step));
    lastStep = clamped;
    progressBar.style.width = `${(clamped / TOTAL_STEPS) * 100}%`;
    stepLabel.textContent = `Step ${clamped} of ${TOTAL_STEPS}`;
  }

  async function sendProposalMessage(text) {
    proposal.state.messages.push({ role: 'user', content: text });
    proposal.setSending(true);
    proposal.showTyping();

    const fallback = "Something went wrong on my end — please reach out directly at manasa.bedadala@gmail.com.";

    try {
      const res = await fetch(CHAT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: proposal.state.messages, mode: 'proposal' }),
      });

      const data = await res.json().catch(() => ({}));
      proposal.hideTyping();

      const reply = res.ok && data.reply ? data.reply : fallback;
      proposal.state.messages.push({ role: 'assistant', content: reply });
      proposal.renderMessage('assistant', reply);

      if (res.ok && !data.intake_complete) {
        // Model occasionally drops the step marker — fall back to advancing by one
        // so the progress bar never stalls.
        setProgress(data.intake_step || lastStep + 1);
      }

      if (res.ok && data.intake_complete) {
        setProgress(TOTAL_STEPS);
        proposalComplete = true;
        proposal.input.disabled = true;
        proposal.form.querySelector('.chatwidget-send').disabled = true;

        fetch(PROPOSAL_API_URL, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ intakeData: data.intake_data, conversation: proposal.state.messages }),
        }).catch(() => {});
      }
    } catch (err) {
      proposal.hideTyping();
      proposal.state.messages.push({ role: 'assistant', content: fallback });
      proposal.renderMessage('assistant', fallback);
    } finally {
      if (!proposalComplete) proposal.setSending(false);
      proposal.input.focus();
    }
  }

  function openProposalWidget() {
    proposal.open();
    setProgress(1);
    if (proposal.state.messages.length === 0) {
      sendProposalMessage("I'd like to get a proposal.");
    }
    proposal.input.focus();
  }

  proposalLauncher.addEventListener('click', openProposalWidget);

  proposal.form.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = proposal.input.value.trim();
    if (!text || proposal.state.sending || proposalComplete) return;

    proposal.renderMessage('user', text);
    proposal.input.value = '';
    sendProposalMessage(text);
  });
})();
