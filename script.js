// Mobile nav toggle
const navToggle = document.getElementById('navToggle');
const navLinks = document.getElementById('navLinks');

navToggle.addEventListener('click', () => {
  const isOpen = navLinks.classList.toggle('open');
  navToggle.setAttribute('aria-expanded', String(isOpen));
});

navLinks.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => {
    navLinks.classList.remove('open');
    navToggle.setAttribute('aria-expanded', 'false');
  });
});

// Animated stat count-up, triggered once when hero enters view
const statNums = document.querySelectorAll('.stat-num');

function animateCount(el) {
  const target = Number(el.dataset.count);
  const duration = 1100;
  const start = performance.now();

  function tick(now) {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.textContent = Math.round(eased * target);
    if (progress < 1) requestAnimationFrame(tick);
  }
  requestAnimationFrame(tick);
}

const statObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        statNums.forEach(animateCount);
        observer.disconnect();
      }
    });
  },
  { threshold: 0.4 }
);

const statGrid = document.querySelector('.stat-grid');
if (statGrid) statObserver.observe(statGrid);

// Fade-up reveal for sections
const revealTargets = document.querySelectorAll('.card, .testimonial, .about-grid, .contact-grid');
revealTargets.forEach((el) => {
  el.style.opacity = '0';
  el.style.transform = 'translateY(16px)';
  el.style.transition = 'opacity 0.6s ease, transform 0.6s ease';
});

const revealObserver = new IntersectionObserver(
  (entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);

revealTargets.forEach((el) => revealObserver.observe(el));

// Contact form — no backend, so submission opens the visitor's email client
// with the message pre-filled and addressed to Manasa directly.
const form = document.getElementById('contactForm');
const status = document.getElementById('formStatus');

form.addEventListener('submit', (e) => {
  e.preventDefault();

  if (!form.checkValidity()) {
    status.textContent = 'Please fill in all required fields.';
    status.className = 'form-status error';
    return;
  }

  const name = form.name.value.trim();
  const company = form.company.value.trim();
  const email = form.email.value.trim();
  const message = form.message.value.trim();

  const subject = `Let's connect — ${name}${company ? ` (${company})` : ''}`;
  const body = [
    `Name: ${name}`,
    company ? `Company: ${company}` : null,
    `Email: ${email}`,
    '',
    message,
  ].filter(Boolean).join('\n');

  const mailtoUrl = `mailto:manasa.bedadala@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  window.location.href = mailtoUrl;

  status.textContent = "Opening your email client to send this to Manasa directly. If nothing opens, email manasa.bedadala@gmail.com.";
  status.className = 'form-status success';
});
