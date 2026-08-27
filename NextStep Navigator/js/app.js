/**
 * NextStep Navigator — Main SPA Application
 * Pakistan Edition | Career Passport
 * Single Page Application with Category-Aware Auth, Real-time Search, 3D Cards & Quiz
 */

const NSNApp = (function () {
  'use strict';

  /* ─── APP STATE ───────────────────────────────────────── */
  let state = {
    currentPage: 'home',
    userType: 'student', // Default category
    username: '',
    searchQuery: '',
    careersData: [],
    quizData: null,
    storiesData: [],
    multimediaData: null,
    resourcesData: [],
    quizState: { interest: '', answers: [], currentQ: 0, results: null },
    careersFilter: { industry: 'all', sort: 'alpha' },
    storiesFilter: 'all',
    mediaFilter: { category: 'all' },
    resourcesFilter: 'all',
    admissionTab: 'stream',
    dataLoaded: false,
    authMode: 'login' // 'login' or 'signup'
  };

  /* ─── DATA LOADING (WITH STATIC BUNDLE FALLBACK) ──────── */
  async function loadAllData() {
    // 1. Try static bundle first (immediate, 100% offline & file:/// compatible)
    if (window.NSN_STATIC_DATA) {
      state.careersData = window.NSN_STATIC_DATA.careers || [];
      state.quizData = window.NSN_STATIC_DATA.quiz || null;
      state.storiesData = window.NSN_STATIC_DATA.stories || [];
      state.multimediaData = window.NSN_STATIC_DATA.multimedia || null;
      state.resourcesData = window.NSN_STATIC_DATA.resources || [];
      state.dataLoaded = true;
      return;
    }

    // 2. Fetch from JSON files if static bundle isn't available
    try {
      const [careers, quiz, stories, multimedia, resources] = await Promise.all([
        fetch('data/careers.json').then(r => r.json()).catch(() => []),
        fetch('data/quiz.json').then(r => r.json()).catch(() => null),
        fetch('data/stories.json').then(r => r.json()).catch(() => []),
        fetch('data/multimedia.json').then(r => r.json()).catch(() => null),
        fetch('data/resources.json').then(r => r.json()).catch(() => [])
      ]);

      state.careersData = careers;
      state.quizData = quiz;
      state.storiesData = stories;
      state.multimediaData = multimedia;
      state.resourcesData = resources;
      state.dataLoaded = true;
    } catch (e) {
      console.warn('Network fetch error, checking fallback...', e);
    }
  }

  /* ─── ROUTER ────────────────────────────────────────── */
  const pages = {
    home: renderHome,
    'career-bank': renderCareerBank,
    quiz: renderQuiz,
    multimedia: renderMultimedia,
    stories: renderStories,
    resources: renderResources,
    admission: renderAdmission,
    bookmarks: renderBookmarks,
    feedback: renderFeedback,
    contact: renderContact,
    about: renderAbout,
  };

  function navigate(page) {
    if (!pages[page]) page = 'home';
    window.location.hash = page;
  }

  async function handleRoute() {
    const hash = window.location.hash.replace('#', '') || 'home';
    const page = pages[hash] ? hash : 'home';

    // Auto-close mobile nav drawer if open
    const navMenu = document.getElementById('nav-menu');
    if (navMenu && navMenu.classList.contains('open')) {
      navMenu.classList.remove('open');
      const toggle = document.getElementById('nav-toggle');
      if (toggle) toggle.setAttribute('aria-expanded', 'false');
    }

    // Sync user state from active account or session
    const currentUser = NSNUtils.getCurrentUser();
    if (currentUser) {
      state.userType = currentUser.userType || 'student';
      state.username = currentUser.name || '';
    }

    state.currentPage = page;
    updateNavActive(page);
    updateBreadcrumb(page);

    if (!state.dataLoaded) await loadAllData();

    const content = document.getElementById('page-content');
    if (!content) return;

    // Transition effect
    content.classList.remove('page-active');
    content.classList.add('page-enter');

    await new Promise(r => setTimeout(r, 40));

    // Cleanup 3D canvas when navigating away from home
    if (page !== 'home' && window.ThreeBG) ThreeBG.destroy();

    content.innerHTML = pages[page]();
    bindPageEvents(page);

    requestAnimationFrame(() => {
      content.classList.remove('page-enter');
      content.classList.add('page-active');
    });

    // Initialize 3D Starfield on home
    if (page === 'home') {
      setTimeout(() => { if (window.ThreeBG) ThreeBG.init('three-canvas'); }, 80);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
    NSNUtils.updateUserBar();
  }

  /* ─── NAV HELPERS ───────────────────────────────────── */
  function updateNavActive(page) {
    document.querySelectorAll('.nav-link').forEach(l => {
      l.classList.toggle('active', l.dataset.page === page);
    });
    updateDynamicNav();
  }

  function updateDynamicNav() {
    const menu = document.getElementById('dynamic-nav-items');
    if (!menu) return;

    const commonPages = [
      { page: 'career-bank', label: '💼 Careers' },
      { page: 'quiz', label: '🧠 Aptitude Quiz' },
      { page: 'multimedia', label: '🎬 Masterclasses' },
      { page: 'stories', label: '🌟 Stories' },
      { page: 'resources', label: '📚 Resources' },
      { page: 'admission', label: '🎓 Admission' },
      { page: 'bookmarks', label: '⭐ Bookmarks' },
    ];

    menu.innerHTML = commonPages.map(p => `
      <li>
        <a href="#${p.page}" class="nav-link${state.currentPage === p.page ? ' active' : ''}"
           data-page="${p.page}" onclick="NSNApp.navigate('${p.page}'); return false;">
          ${p.label}
        </a>
      </li>`).join('');
  }

  function updateBreadcrumb(page) {
    const bc = document.getElementById('breadcrumb');
    if (!bc) return;
    const names = {
      home: 'Home',
      'career-bank': 'Career Bank',
      quiz: 'Interest Aptitude Quiz',
      multimedia: 'Multimedia & Podcast Guidance',
      stories: 'Pakistani Success Stories',
      resources: 'Digital Resource Library',
      admission: 'Admission & Career Coaching',
      bookmarks: 'My Bookmarked Careers',
      feedback: 'User Feedback & Rating',
      contact: 'Contact Us (Pakistan)',
      about: 'About NextStep Navigator',
    };
    if (page === 'home') { bc.innerHTML = ''; return; }
    bc.innerHTML = `
      <ol class="breadcrumb">
        <li class="breadcrumb-item"><a href="#home" onclick="NSNApp.navigate('home');return false;">🏠 Home</a></li>
        <li class="breadcrumb-sep">›</li>
        <li class="breadcrumb-item active">${names[page] || page}</li>
      </ol>`;
  }

  /* ─── PAGE 1: HOME ──────────────────────────────────── */
  function renderHome() {
    const user = NSNUtils.getCurrentUser();
    const currentName = user ? user.name : (state.username || '');
    const currentType = user ? user.userType : (state.userType || 'student');

    return `
      <section id="hero-section">
        <canvas id="three-canvas"></canvas>
        <div class="hero-content">
          <div class="hero-badge">🚀 Career Passport 2025 • Pakistan Edition 🇵🇰</div>
          <h1 class="hero-title">
            <span class="typewriter">NextStep Navigator</span>
          </h1>
          <p class="hero-subtitle">Your AI-Powered Career Compass — Discover, Explore & Launch Your Dream Career in Pakistan & Abroad</p>

          <div class="user-type-form glass-card">
            <h3>👋 Explore Personalized Pathways</h3>
            <p class="form-intro">Select your current academic or professional profile to tailor all resources:</p>
            
            <input type="text" id="username-input" placeholder="Enter your name (e.g. Ali, Fatima, Zubair)" class="username-input" maxlength="40" value="${currentName}"/>
            
            <div class="user-type-options">
              <label class="user-type-card ${currentType === 'student' ? 'selected' : ''}">
                <input type="radio" name="userType" value="student" ${currentType === 'student' ? 'checked' : ''}/>
                <span class="utc-icon">🎒</span>
                <span class="utc-title">School / College</span>
                <span class="utc-desc">Matric • FSc • O/A Levels</span>
              </label>
              <label class="user-type-card ${currentType === 'graduate' ? 'selected' : ''}">
                <input type="radio" name="userType" value="graduate" ${currentType === 'graduate' ? 'checked' : ''}/>
                <span class="utc-icon">🎓</span>
                <span class="utc-title">Graduate</span>
                <span class="utc-desc">BS • Master's • Job Seeker</span>
              </label>
              <label class="user-type-card ${currentType === 'professional' ? 'selected' : ''}">
                <input type="radio" name="userType" value="professional" ${currentType === 'professional' ? 'checked' : ''}/>
                <span class="utc-icon">💼</span>
                <span class="utc-title">Professional</span>
                <span class="utc-desc">Career Pivot • Upskilling</span>
              </label>
            </div>

            <div class="hero-actions-row">
              <button class="btn-primary btn-glow" id="start-btn" onclick="NSNApp.handleUserTypeSubmit()">
                Explore My Roadmap →
              </button>
              ${!user || user.isGuest ? `
                <button class="btn-secondary" onclick="NSNApp.openAuthModal('signup')">
                  ✨ Create Free Account
                </button>` : ''}
            </div>
          </div>

          <div class="personalized-greeting" id="greeting-box">
            <div class="greeting-text">${getGreeting(currentType, currentName)}</div>
            <div class="hero-cta-row">
              <a href="#career-bank" onclick="NSNApp.navigate('career-bank');return false;" class="btn-primary">💼 Explore 50+ Careers</a>
              <a href="#quiz" onclick="NSNApp.navigate('quiz');return false;" class="btn-secondary">🧠 Take Aptitude Quiz</a>
              <a href="#stories" onclick="NSNApp.navigate('stories');return false;" class="btn-ghost">🌟 Inspiring Stories</a>
            </div>
          </div>
        </div>
      </section>

      <section class="features-strip">
        <div class="container">
          <div class="features-grid">
            ${[
              { icon: '💼', title: '50+ Career Bank', desc: 'Detailed profiles with PKR salaries', page: 'career-bank' },
              { icon: '🧠', title: 'Aptitude Quiz', desc: 'Discover your matching career streams', page: 'quiz' },
              { icon: '🎬', title: 'Multimedia & Podcasts', desc: 'Expert Pakistani & global advice', page: 'multimedia' },
              { icon: '🌟', title: 'Success Stories', desc: 'Real Pakistani career journeys', page: 'stories' },
              { icon: '📚', title: 'Resource Library', desc: 'eBooks, checklists & guidelines', page: 'resources' },
              { icon: '🎓', title: 'Admissions & Coaching', desc: 'FSc streams, CSS & study abroad', page: 'admission' },
            ].map(f => `
              <div class="feature-card glass-card" onclick="NSNApp.navigate('${f.page}')">
                <span class="feature-icon">${f.icon}</span>
                <h4>${f.title}</h4>
                <p>${f.desc}</p>
                <span class="feature-arrow">→</span>
              </div>`).join('')}
          </div>
        </div>
      </section>`;
  }

  function getGreeting(type, name) {
    const formattedName = name ? `, ${name}` : '';
    const greetings = {
      student: `🎒 Welcome${formattedName}! Ready to discover your ideal stream after Matric/FSc and launch an extraordinary future in Pakistan?`,
      graduate: `🎓 Assalam-o-Alaikum${formattedName}! Let's find your high-paying tech, medical, or corporate role and explore global scholarship opportunities.`,
      professional: `💼 Greetings${formattedName}! Accelerate your leadership path, transition to remote high-income careers, or switch industries with confidence.`,
    };
    return greetings[type] || `🚀 Welcome${formattedName} to NextStep Navigator!`;
  }

  /* ─── PAGE 2: CAREER BANK (WITH LIVE SEARCH & SORT) ──── */
  function renderCareerBank() {
    const { userType, careersData, careersFilter, searchQuery } = state;
    const industries = ['all', ...new Set(careersData.map(c => c.industry))];

    let filtered = careersData.filter(c => {
      const typeMatch = !userType || c.userTypes.includes(userType);
      const industryMatch = careersFilter.industry === 'all' || c.industry === careersFilter.industry;
      const searchMatch = !searchQuery || 
        c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.skills.some(s => s.toLowerCase().includes(searchQuery.toLowerCase())) ||
        c.industry.toLowerCase().includes(searchQuery.toLowerCase());
      return typeMatch && industryMatch && searchMatch;
    });

    if (careersFilter.sort === 'alpha') {
      filtered.sort((a, b) => a.title.localeCompare(b.title));
    } else if (careersFilter.sort === 'salary-high') {
      filtered.sort((a, b) => b.salaryValue - a.salaryValue);
    } else if (careersFilter.sort === 'salary-low') {
      filtered.sort((a, b) => a.salaryValue - b.salaryValue);
    }

    const recent = NSNUtils.getRecentlyViewed().filter(r => r.type === 'career');

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">💼 Explore Career Pathways</span>
            <h2 class="section-title gradient-text">Pakistan Career Bank</h2>
            <p class="section-subtitle">Discover ${filtered.length} high-growth career profiles tailored with Pakistani salary benchmarks (PKR), degrees, and skill roadmaps.</p>
          </div>

          <!-- Live Search Bar -->
          <div class="career-search-box glass-card">
            <span class="search-icon">🔍</span>
            <input type="text" id="career-search-input" class="search-input" 
              placeholder="Search by title, skill (e.g. Python, MDCAT, CSS, Figma), or industry..." 
              value="${searchQuery || ''}"
              oninput="NSNApp.handleSearch(this.value)" />
            ${searchQuery ? `<button class="clear-search-btn" onclick="NSNApp.handleSearch('')">✕</button>` : ''}
          </div>

          ${recent.length > 0 ? `
          <div class="recently-viewed-bar">
            <span class="rv-label">🕐 Recently Viewed:</span>
            ${recent.map(r => `
              <span class="rv-chip" onclick="NSNApp.openCareerDetail(${r.id})">${r.icon || '💼'} ${r.title}</span>`).join('')}
          </div>` : ''}

          <div class="filter-bar">
            <div class="filter-group">
              ${industries.map(ind => `
                <button class="filter-btn ${careersFilter.industry === ind ? 'active' : ''}"
                  onclick="NSNApp.setCareersFilter('industry','${ind}')">
                  ${ind === 'all' ? '🌐 All Industries' : ind}
                </button>`).join('')}
            </div>
            <select class="sort-select" onchange="NSNApp.setCareersFilter('sort', this.value)" aria-label="Sort careers">
              <option value="alpha" ${careersFilter.sort === 'alpha' ? 'selected' : ''}>🔤 Title: A–Z</option>
              <option value="salary-high" ${careersFilter.sort === 'salary-high' ? 'selected' : ''}>💰 Salary: High–Low</option>
              <option value="salary-low" ${careersFilter.sort === 'salary-low' ? 'selected' : ''}>💰 Salary: Low–High</option>
            </select>
          </div>

          <div class="careers-grid">
            ${filtered.length === 0 ? `
              <div class="empty-state glass-card" style="grid-column: 1/-1; padding: 40px;">
                <div style="font-size: 3rem; margin-bottom: 10px;">🔍</div>
                <h3>No careers found matching "${searchQuery}"</h3>
                <p>Try searching for a different skill, title, or clearing the industry filter.</p>
                <button class="btn-secondary" onclick="NSNApp.handleSearch(''); NSNApp.setCareersFilter('industry','all')">Reset Filters</button>
              </div>` :
              filtered.map(career => renderCareerCard(career)).join('')}
          </div>
        </div>
      </div>`;
  }

  function renderCareerCard(career) {
    const bookmarked = NSNUtils.isBookmarked(career.id, 'career');
    return `
      <div class="career-card" data-id="${career.id}" onclick="NSNApp.toggleCardFlip(this, ${career.id})">
        <div class="career-card-inner">
          <div class="career-card-front">
            <div class="cc-top">
              <img src="${career.image || 'assets/images/careers/ai_ml.svg'}" alt="${career.title}" class="cc-top-img" />
              <button class="bookmark-btn ${bookmarked ? 'bookmarked' : ''}"
                onclick="event.stopPropagation(); NSNApp.bookmarkCareer(${career.id})"
                title="${bookmarked ? 'Remove bookmark' : 'Save to My Bookmarks'}">
                ${bookmarked ? '⭐' : '☆'}
              </button>
            </div>
            <div class="cc-body">
              <span class="badge" style="background:${career.color}22; color:${career.color}; border: 1px solid ${career.color}44;">${career.industry}</span>
              <h3 class="cc-title">${career.title}</h3>
              <div class="cc-salary">💰 ${career.salaryRange}</div>
              <p class="cc-desc">${career.description.substring(0, 85)}...</p>
              <div class="cc-hover-hint">
                <span>🔄 Click / Hover to Flip</span>
                <span style="color:var(--accent-cyan)">Details →</span>
              </div>
            </div>
          </div>
          <div class="career-card-back" style="border-color: ${career.color}">
            <span class="cc-icon-sm">${career.icon}</span>
            <h3>${career.title}</h3>
            <p class="cc-full-desc">${career.description}</p>
            <div class="cc-info-row"><strong>📚 Education:</strong> ${career.education}</div>
            <div class="cc-skills">
              <strong>🔑 Key Skills:</strong>
              <div class="skills-row">${career.skills.map(s => `<span class="tag">${s}</span>`).join('')}</div>
            </div>
            <div class="cc-salary-big">💰 ${career.salaryRange}</div>
            <div style="display:flex; gap:8px; margin-top:auto;">
              <button class="btn-primary btn-sm" onclick="event.stopPropagation(); NSNApp.openCareerDetail(${career.id})">Full Roadmap →</button>
              <button class="btn-ghost btn-sm" onclick="event.stopPropagation(); NSNApp.toggleCardFlip(this.closest('.career-card'), ${career.id})">↩ Flip</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function toggleCardFlip(cardEl, id) {
    if (cardEl) {
      cardEl.classList.toggle('flipped');
    }
  }

  function handleSearch(query) {
    state.searchQuery = query;
    rerenderPage();
    const input = document.getElementById('career-search-input');
    if (input) {
      input.focus();
      input.setSelectionRange(input.value.length, input.value.length);
    }
  }

  function openCareerDetail(id) {
    const career = state.careersData.find(c => c.id === id);
    if (!career) return;
    NSNUtils.addRecentlyViewed(career, 'career');

    const related = state.careersData
      .filter(c => c.industry === career.industry && c.id !== career.id)
      .slice(0, 3);

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'career-modal';
    overlay.innerHTML = `
      <div class="modal-box" role="dialog" aria-modal="true">
        <button class="modal-close" onclick="document.getElementById('career-modal').remove()">✕</button>
        <div class="modal-career-header" style="background: linear-gradient(135deg, ${career.color}33, transparent); position: relative; overflow: hidden;">
          ${career.image ? `<img src="${career.image}" alt="${career.title}" style="position: absolute; right: 0; top: 0; width: 220px; height: 100%; object-fit: cover; opacity: 0.22; pointer-events: none;" />` : ''}
          <span class="modal-icon">${career.icon}</span>
          <div style="position: relative; z-index: 2;">
            <span class="badge" style="background:${career.color}33;color:${career.color}">${career.industry}</span>
            <h2>${career.title}</h2>
            <div class="modal-salary">💰 ${career.salaryRange}</div>
          </div>
        </div>
        <div class="modal-career-body">
          <p style="font-size: 1rem; line-height: 1.6; margin-bottom: 18px;">${career.description}</p>
          
          <div class="modal-section">
            <h4>📚 Academic & University Roadmap</h4>
            <p>${career.education}</p>
          </div>

          <div class="modal-section">
            <h4>🔑 Key Industry Skills</h4>
            <div class="skills-row">${career.skills.map(s => `<span class="tag" style="background:rgba(255,255,255,0.08); padding:5px 12px; font-size:0.85rem;">${s}</span>`).join('')}</div>
          </div>

          <div class="modal-actions">
            <button class="btn-primary" onclick="NSNApp.bookmarkCareer(${career.id}); document.getElementById('career-modal').remove()">
              ${NSNUtils.isBookmarked(id, 'career') ? '⭐ Remove Bookmark' : '⭐ Save to My Bookmarks'}
            </button>
            <button class="btn-secondary" onclick="NSNApp.navigate('quiz'); document.getElementById('career-modal').remove()">
              🧠 Test Aptitude for this Stream
            </button>
          </div>

          ${related.length > 0 ? `
          <div class="modal-section" style="margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--border-subtle);">
            <h4>🔗 Related Career Paths</h4>
            <div class="related-grid">
              ${related.map(r => `
                <div class="related-card" onclick="document.getElementById('career-modal').remove(); NSNApp.openCareerDetail(${r.id})" style="border-color:${r.color}33">
                  <span>${r.icon}</span><span>${r.title}</span>
                </div>`).join('')}
            </div>
          </div>` : ''}
        </div>
      </div>`;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', e => { if (e.target === overlay) overlay.remove(); });
  }

  function bookmarkCareer(id) {
    const career = state.careersData.find(c => c.id === id);
    if (!career) return;
    const added = NSNUtils.toggleBookmark(career, 'career');
    document.querySelectorAll(`.career-card[data-id="${id}"] .bookmark-btn`).forEach(btn => {
      btn.textContent = added ? '⭐' : '☆';
      btn.classList.toggle('bookmarked', added);
    });
  }

  function setCareersFilter(key, value) {
    state.careersFilter[key] = value;
    rerenderPage();
  }

  /* ─── PAGE 3: APTITUDE QUIZ (100% INTERACTIVE) ───────── */
  function renderQuiz() {
    const { quizData, quizState } = state;
    if (!quizData) return '<div class="loading-spinner"></div>';

    if (!quizState.interest) return renderQuizStart(quizData);
    if (quizState.results) return renderQuizResults(quizState.results);
    return renderQuizQuestion(quizData);
  }

  function renderQuizStart(quizData) {
    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">🧠 Self-Discovery Engine</span>
            <h2 class="section-title gradient-text">Interest & Aptitude Assessment</h2>
            <p class="section-subtitle">Answer 8 quick psychometric questions to reveal your matching academic streams and high-growth Pakistani careers.</p>
          </div>
          <div class="quiz-start-card glass-card">
            <div class="quiz-illustration">🧠✨</div>
            <h3>Discover Your Ideal Career Stream</h3>
            <p>Select your favorite domain below to begin your personalized assessment:</p>
            <div class="form-group" style="text-align: left; margin: 20px 0;">
              <label class="form-label">Select Your Preferred Interest Domain:</label>
              <select class="sort-select quiz-interest-select" id="quiz-interest-select">
                <option value="">-- Choose an Interest Area --</option>
                ${quizData.interests.map(i => `<option value="${i.id}">${i.icon} ${i.name}</option>`).join('')}
              </select>
            </div>
            <button class="btn-primary btn-glow" onclick="NSNApp.startQuiz()">
              Launch 8-Question Quiz 🚀
            </button>
          </div>
        </div>
      </div>`;
  }

  function renderQuizQuestion(quizData) {
    const interest = quizData.interests.find(i => i.id === state.quizState.interest);
    if (!interest) return renderQuizStart(quizData);

    const q = interest.questions[state.quizState.currentQ];
    const progress = ((state.quizState.currentQ) / interest.questions.length) * 100;
    const selected = state.quizState.answers[state.quizState.currentQ];

    return `
      <div class="page-wrapper">
        <div class="container quiz-container">
          <div class="quiz-header">
            <div class="quiz-interest-tag" style="color:${interest.color}">
              ${interest.icon} ${interest.name}
            </div>
            <div class="quiz-progress-wrap">
              <div class="quiz-progress-bar">
                <div class="quiz-progress-fill" style="width:${progress}%; background:${interest.color}"></div>
              </div>
              <span class="quiz-progress-text">Question ${state.quizState.currentQ + 1} of ${interest.questions.length} (${Math.round(progress)}% Complete)</span>
            </div>
          </div>

          <div class="quiz-question-card glass-card fadeInUp">
            <div class="quiz-qnum">Q${state.quizState.currentQ + 1}</div>
            <h3 class="quiz-question-text">${q.question}</h3>
            <div class="quiz-options">
              ${q.options.map((opt, idx) => `
                <button class="quiz-option-btn ${selected === idx ? 'selected' : ''}"
                  onclick="NSNApp.selectQuizOption(${idx})"
                  style="${selected === idx ? `border-color:${interest.color}; box-shadow: 0 0 16px ${interest.color}44;` : ''}">
                  <span class="quiz-option-letter" style="${selected === idx ? `background:${interest.color}; color:#000; font-weight:700;` : ''}">${String.fromCharCode(65 + idx)}</span>
                  <span style="flex:1">${opt.text}</span>
                  ${selected === idx ? '<span class="quiz-opt-check">✓</span>' : ''}
                </button>`).join('')}
            </div>
            <div class="quiz-nav">
              ${state.quizState.currentQ > 0 ? `
                <button class="btn-ghost" onclick="NSNApp.quizPrev()">← Previous</button>` : '<span></span>'}
              <button class="btn-primary" onclick="NSNApp.quizNext()" ${selected === undefined ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''}>
                ${state.quizState.currentQ === interest.questions.length - 1 ? 'See Recommendations 🎯' : 'Next Question →'}
              </button>
            </div>
          </div>
        </div>
      </div>`;
  }

  function renderQuizResults(results) {
    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">🎯 Personalized Recommendations</span>
            <h2 class="section-title gradient-text">Your Career Matches</h2>
            <p class="section-subtitle">Based on your evaluation, here are your top recommended academic streams & career pathways in Pakistan:</p>
          </div>
          <div class="quiz-results-grid">
            ${results.map((r, i) => `
              <div class="quiz-result-card glass-card stagger-${i + 1}">
                <div class="result-rank">#${i + 1} Recommendation</div>
                <h3>${r.name}</h3>
                <p>${r.description}</p>
                <div class="result-careers">
                  <strong>🚀 Matching High-Growth Careers:</strong>
                  <div class="skills-row" style="margin-top: 8px;">
                    ${r.careers.map(c => `<span class="tag" style="background:rgba(0,212,255,0.15); color:var(--accent-cyan); border-color:rgba(0,212,255,0.3); padding:4px 10px; cursor:pointer;" onclick="NSNApp.handleSearch('${c}'); NSNApp.navigate('career-bank')">${c}</span>`).join('')}
                  </div>
                </div>
              </div>`).join('')}
          </div>
          <div class="quiz-actions" style="margin-top: 30px;">
            <button class="btn-secondary" onclick="NSNApp.resetQuiz()">🔄 Retake Assessment</button>
            <button class="btn-primary" onclick="NSNApp.navigate('career-bank')">💼 Explore All Careers in Bank →</button>
          </div>
        </div>
      </div>`;
  }

  function startQuiz() {
    const sel = document.getElementById('quiz-interest-select');
    if (!sel || !sel.value) { NSNUtils.showToast('Please select an interest area to begin!', 'warning'); return; }
    state.quizState = { interest: sel.value, answers: [], currentQ: 0, results: null };
    rerenderPage();
  }

  function selectQuizOption(idx) {
    state.quizState.answers[state.quizState.currentQ] = idx;
    rerenderPage();
  }

  function quizNext() {
    const { quizState, quizData } = state;
    if (quizState.answers[quizState.currentQ] === undefined) {
      NSNUtils.showToast('Please choose an answer to proceed!', 'warning');
      return;
    }
    const interest = quizData.interests.find(i => i.id === quizState.interest);
    if (quizState.currentQ < interest.questions.length - 1) {
      quizState.currentQ++;
    } else {
      quizState.results = calculateQuizResults(interest, quizState.answers);
      NSNUtils.showToast('Assessment evaluated successfully! 🎉', 'success');
    }
    rerenderPage();
  }

  function quizPrev() {
    if (state.quizState.currentQ > 0) {
      state.quizState.currentQ--;
      rerenderPage();
    }
  }

  function calculateQuizResults(interest, answers) {
    const scores = {};
    interest.streams.forEach(s => { scores[s.name] = 0; });

    interest.questions.forEach((q, qi) => {
      const answer = answers[qi];
      if (answer === undefined) return;
      const selectedOption = q.options[answer];
      selectedOption.streams.forEach(stream => {
        if (scores[stream] !== undefined) scores[stream] += 3;
        else scores[stream] = 3;
      });
    });

    return Object.entries(scores)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([name]) => interest.streams.find(s => s.name === name))
      .filter(Boolean);
  }

  function resetQuiz() {
    state.quizState = { interest: '', answers: [], currentQ: 0, results: null };
    rerenderPage();
  }

  /* ─── PAGE 4: MULTIMEDIA GUIDANCE ───────────────────── */
  function renderMultimedia() {
    const { multimediaData, userType, mediaFilter } = state;
    if (!multimediaData || !multimediaData.videos) return '<div class="loading-spinner"></div>';

    const catLabels = {
      'all': '🌐 All Masterclasses',
      'career-roadmaps': '🗺️ Career Roadmaps',
      'tech-coding': '💻 Tech & Coding',
      'global-scholarships': '✈️ Scholarships',
      'civil-services': '🏛️ Civil Services',
      'healthcare': '🩺 Healthcare',
      'remote-work': '💼 Remote Work'
    };

    const categories = ['all', ...new Set(multimediaData.videos.map(v => v.category))];
    const filteredVideos = multimediaData.videos.filter(v => {
      const catMatch = mediaFilter.category === 'all' || v.category === mediaFilter.category;
      return catMatch;
    });

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">🎬 Expert Masterclasses</span>
            <h2 class="section-title gradient-text">HD Masterclasses & Podcasts</h2>
            <p class="section-subtitle">12 zero-buffering masterclasses from senior Pakistani industry leaders, doctors, civil servants, and global career strategists — click any masterclass to launch.</p>
          </div>

          <div class="filter-bar">
            ${categories.map(cat => `
              <button class="filter-btn ${mediaFilter.category === cat ? 'active' : ''}"
                onclick="NSNApp.setMediaFilter('${cat}')">
                ${catLabels[cat] || cat}
              </button>`).join('')}
          </div>

          <div class="hd-video-grid">
            ${filteredVideos.map(v => `
              <div class="hd-video-card glass-card" onclick="NSNApp.openVideoModal(${v.id})">
                <div class="hd-cover-wrap">
                  <img src="${v.cover}" alt="${v.title}" class="hd-cover-img" loading="lazy" />
                                <div class="hd-meta">
                    <span class="hd-instructor">👤 ${v.instructor}</span>
                  </div>
                  <div style="display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap;">
                    <button class="btn-primary btn-sm hd-watch-btn" style="flex: 1; min-width: 130px;"
                      onclick="event.stopPropagation(); NSNApp.openVideoModal(${v.id})">
                      ▶ Launch Masterclass
                    </button>
                    ${v.youtubeUrl ? `
                    <a href="${v.youtubeUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary btn-sm"
                      onclick="event.stopPropagation();"
                      style="display: inline-flex; align-items: center; gap: 6px; text-decoration: none; padding: 6px 12px; font-size: 0.8rem; background: rgba(255,0,0,0.12); color: #ff5555; border: 1px solid rgba(255,0,0,0.3); border-radius: var(--radius-sm); font-weight: 600;">
                      <i class="fa-brands fa-youtube" style="font-size:0.95rem;"></i> YouTube ↗
                    </a>` : ''}
                  </div>
                </div>
              </div>`).join('')}
          </div>

          <h3 class="subsection-title" style="margin-top:48px">🎙️ Pakistani Career Podcasts</h3>
          <div class="podcast-grid">
            ${multimediaData.podcasts.map(p => `
              <div class="podcast-card glass-card">
                <div class="podcast-icon">${p.icon}</div>
                <div class="podcast-info">
                  <span class="badge">${p.platform}</span>
                  <h4>${p.title}</h4>
                  <p>${p.description}</p>
                  <div class="podcast-meta">
                    <span>📻 ${p.episodes} episodes</span>
                    <span class="badge badge-cyan">${p.category}</span>
                  </div>
                  <a href="${p.url || '#'}" ${p.url && p.url !== '#' ? 'target="_blank" rel="noopener noreferrer"' : ''} 
                    class="btn-primary btn-sm" 
                    onclick="${!p.url || p.url === '#' ? `NSNUtils.showToast('Connecting to ${p.title.slice(0,25)} audio stream... 🎧', 'info'); return false;` : ''}"
                    style="display: inline-block; text-decoration: none; text-align: center;">
                    Listen on ${p.platform} 🎧
                  </a>
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function setMediaFilter(category) {
    state.mediaFilter.category = category;
    rerenderPage();
  }

  function openVideoModal(id) {
    if (!state.multimediaData || !state.multimediaData.videos) return;
    const video = state.multimediaData.videos.find(v => v.id === id);
    if (!video) return;

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'video-player-modal';
    overlay.innerHTML = `
      <div class="modal-box modal-video-player glass-card" style="max-width: 860px; width: 95vw; padding: 0; overflow: hidden;" role="dialog" aria-modal="true">
        <button class="modal-close" style="top: 12px; right: 12px; z-index: 10;" onclick="document.getElementById('video-player-modal').remove()">✕</button>
        
        <!-- Video Screen Simulation -->
        <div class="video-screen-container" style="position: relative; background: #070a14; width: 100%; height: 320px; display: flex; align-items: center; justify-content: center; overflow: hidden;">
          <img src="${video.cover}" alt="${video.title}" style="position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0.38; filter: blur(2px);" />
          
          <!-- Live Playback Animation Overlay -->
          <div class="video-player-center" style="position: relative; z-index: 3; text-align: center;">
            <div class="video-play-pulse" id="video-pulse-btn" style="width: 76px; height: 76px; border-radius: 50%; background: linear-gradient(135deg, var(--accent-cyan), var(--accent-purple)); display: inline-flex; align-items: center; justify-content: center; font-size: 2rem; color: #fff; cursor: pointer; box-shadow: 0 0 35px rgba(0,212,255,0.7);"
              onclick="const b = document.getElementById('video-pulse-btn'); b.textContent = b.textContent.trim() === '▶' ? '⏸' : '▶'; NSNUtils.showToast(b.textContent.trim() === '⏸' ? 'Playing masterclass stream 🎬' : 'Paused stream', 'info');">
              ▶
            </div>
            <div style="margin-top: 14px; font-family: var(--font-heading); font-size: 0.95rem; color: #fff; text-shadow: 0 2px 8px rgba(0,0,0,0.8);">
              HD Offline Masterclass Stream
            </div>
          </div>

          <!-- Custom Controls Bar -->
          <div class="video-controls-bar" style="position: absolute; bottom: 0; left: 0; right: 0; z-index: 4; background: linear-gradient(to top, rgba(0,0,0,0.95), transparent); padding: 12px 18px; display: flex; align-items: center; gap: 14px;">
            <span style="cursor: pointer; font-size: 1.1rem; color: var(--accent-cyan);" onclick="const b = document.getElementById('video-pulse-btn'); b.click();">▶</span>
            <div style="flex: 1; height: 5px; background: rgba(255,255,255,0.2); border-radius: 3px; position: relative; cursor: pointer;" onclick="NSNUtils.showToast('Seeked timeline', 'info')">
              <div style="width: 35%; height: 100%; background: linear-gradient(90deg, var(--accent-cyan), var(--accent-purple)); border-radius: 3px;"></div>
            </div>
            <span style="font-size: 0.78rem; color: #fff; font-family: monospace;">08:30 / ${video.duration}</span>
            <span class="badge" style="background:#e11d48; color:#fff; font-size:0.65rem; padding: 2px 6px;">1080p HD</span>
            <span style="cursor: pointer; font-size: 0.85rem;" title="Volume" onclick="NSNUtils.showToast('Volume 100%', 'info')">🔊</span>
          </div>
        </div>

        <!-- Video Details & Key Notes -->
        <div style="padding: 24px; max-height: 50vh; overflow-y: auto;">
          <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 14px; flex-wrap: wrap;">
            <div>
              <span class="badge badge-cyan" style="margin-bottom: 6px;">${video.category.toUpperCase()}</span>
              <h3 style="font-size: 1.25rem; line-height: 1.35; color: #fff;">${video.title}</h3>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 0.85rem; color: var(--text-muted);">Lead Instructor</div>
              <strong style="color: var(--accent-cyan); font-size: 0.95rem;">${video.instructor}</strong>
            </div>
          </div>

          <p style="font-size: 0.9rem; color: var(--text-secondary); line-height: 1.6; margin-bottom: 18px;">${video.description}</p>

          <!-- YouTube Direct Link Banner -->
          ${video.youtubeUrl ? `
          <div style="background: rgba(255, 0, 0, 0.08); border: 1px solid rgba(255, 0, 0, 0.25); border-radius: var(--radius-md); padding: 14px 18px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px;">
            <div>
              <div style="font-size: 0.85rem; color: #ff5555; font-weight: 700; display: flex; align-items: center; gap: 6px;">
                <i class="fa-brands fa-youtube" style="font-size: 1.1rem;"></i> Static YouTube Link (From JSON Dataset):
              </div>
              <a href="${video.youtubeUrl}" target="_blank" rel="noopener noreferrer" style="font-size: 0.85rem; color: var(--accent-cyan); word-break: break-all; margin-top: 4px; display: block;">
                ${video.youtubeUrl}
              </a>
            </div>
            <a href="${video.youtubeUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary btn-sm" style="background: #ff0000; border-color: #ff0000; text-decoration: none; font-weight: 600; padding: 8px 16px;">
              Watch on YouTube ↗
            </a>
          </div>` : ''}

          <!-- Transcript Section -->
          ${video.transcript ? `
          <div style="background: rgba(255, 255, 255, 0.03); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 16px; margin-bottom: 18px;">
            <h4 style="font-size: 0.9rem; color: var(--accent-cyan); margin-bottom: 8px;">📝 Masterclass Transcript Summary:</h4>
            <p style="font-size: 0.85rem; color: var(--text-secondary); line-height: 1.6;">${video.transcript}</p>
          </div>` : ''}

          <!-- Chapter Markers -->
          <div style="background: rgba(255,255,255,0.04); border: 1px solid var(--border-subtle); border-radius: var(--radius-md); padding: 16px; margin-bottom: 18px;">
            <h4 style="font-size: 0.9rem; color: var(--accent-cyan); margin-bottom: 10px;">📑 Session Chapters:</h4>
            <div style="display: flex; flex-direction: column; gap: 8px;">
              <div style="display: flex; justify-content: space-between; font-size: 0.82rem; padding: 6px 10px; background: rgba(0,212,255,0.08); border-radius: 6px; cursor: pointer;" onclick="NSNUtils.showToast('Jumped to Chapter 1', 'info')">
                <span>01. Foundation & Pakistani Industry Landscape</span>
                <span style="color: var(--accent-cyan);">00:00</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.82rem; padding: 6px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; cursor: pointer;" onclick="NSNUtils.showToast('Jumped to Chapter 2', 'info')">
                <span>02. University Entrance & Curriculum Mastery</span>
                <span style="color: var(--accent-cyan);">08:30</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.82rem; padding: 6px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; cursor: pointer;" onclick="NSNUtils.showToast('Jumped to Chapter 3', 'info')">
                <span>03. Portfolio Development & Freelance/Job Strategy</span>
                <span style="color: var(--accent-cyan);">18:15</span>
              </div>
              <div style="display: flex; justify-content: space-between; font-size: 0.82rem; padding: 6px 10px; background: rgba(255,255,255,0.02); border-radius: 6px; cursor: pointer;" onclick="NSNUtils.showToast('Jumped to Chapter 4', 'info')">
                <span>04. Live Q&A with Pakistani Aspirants</span>
                <span style="color: var(--accent-cyan);">24:00</span>
              </div>
            </div>
          </div>

          <!-- Key Takeaways -->
          <div style="background: rgba(0,255,136,0.05); border: 1px solid rgba(0,255,136,0.2); border-radius: var(--radius-md); padding: 16px; margin-bottom: 20px;">
            <h4 style="font-size: 0.9rem; color: var(--accent-green); margin-bottom: 8px;">✅ Core Masterclass Takeaways:</h4>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px;">
              ${(video.keyPoints || []).map(kp => `<li style="font-size: 0.84rem; color: #fff;">✓ ${kp}</li>`).join('')}
            </ul>
          </div>

          <div style="display: flex; gap: 12px; flex-wrap: wrap;">
            ${video.youtubeUrl ? `<a href="${video.youtubeUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="background:#ff0000; border-color:#ff0000; text-decoration:none;">🔴 Watch Full Video on YouTube ↗</a>` : ''}
            <button class="btn-primary" onclick="NSNUtils.showToast('Masterclass summary saved to device! 📄', 'success')">📥 Download Lecture Notes</button>
            <button class="btn-secondary" onclick="document.getElementById('video-player-modal').remove()">Done Watching</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }

  /* ─── PAGE 5: SUCCESS STORIES ───────────────────────── */
  function renderStories() {
    const { storiesData, storiesFilter } = state;
    if (!storiesData) return '<div class="loading-spinner"></div>';
    const domains = ['all', ...new Set(storiesData.map(s => s.domain))];
    const filtered = storiesFilter === 'all' ? storiesData : storiesData.filter(s => s.domain === storiesFilter);

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">🌟 Inspiring Journeys</span>
            <h2 class="section-title gradient-text">Pakistani Success Stories</h2>
            <p class="section-subtitle">Real journeys of Pakistani achievers who turned their dreams into world-class careers.</p>
          </div>

          <div class="filter-bar">
            ${domains.map(d => `
              <button class="filter-btn ${storiesFilter === d ? 'active' : ''}"
                onclick="NSNApp.setStoriesFilter('${d}')">
                ${d === 'all' ? '🌐 All Domains' : d}
              </button>`).join('')}
          </div>

          <div class="stories-grid">
            ${filtered.map((story, i) => `
              <div class="story-card glass-card stagger-${(i % 4) + 1}">
                <div class="story-top">
                  ${story.photo ? `
                    <img src="${story.photo}" alt="${story.name}" class="story-avatar" style="object-fit:cover; border: 2px solid ${story.avatarColor}; padding: 0;" />` : `
                    <div class="story-avatar" style="background: linear-gradient(135deg, ${story.avatarColor}, ${story.avatarColor}88)">
                      ${story.initials}
                    </div>`}
                  <div class="story-meta">
                    <h4>${story.name}</h4>
                    <div class="story-title-role">${story.title}</div>
                    <span class="badge" style="background:${story.avatarColor}22; color:${story.avatarColor}; border:1px solid ${story.avatarColor}44;">${story.domain}</span>
                  </div>
                </div>
                <p class="story-journey">${story.journey}</p>
                <blockquote class="story-quote">"${story.quote}"</blockquote>
                <div class="story-from">${story.from}</div>
              </div>`).join('')}
          </div>
        </div>
      </div>`;
  }

  function setStoriesFilter(domain) {
    state.storiesFilter = domain;
    rerenderPage();
  }

  /* ─── PAGE 6: RESOURCE LIBRARY ──────────────────────── */
  function renderResources() {
    const { resourcesData, resourcesFilter } = state;
    if (!resourcesData) return '<div class="loading-spinner"></div>';
    const types = ['all', 'article', 'ebook', 'checklist', 'webinar'];

    let filtered = resourcesData.filter(r => {
      const typeMatch = resourcesFilter === 'all' || r.type === resourcesFilter;
      return typeMatch;
    });

    const featured = resourcesData.filter(r => r.featured).slice(0, 2);

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">📚 Knowledge Hub</span>
            <h2 class="section-title gradient-text">Digital Resource Library</h2>
            <p class="section-subtitle">20 comprehensive handbooks, checklists, and guides tailored for Pakistani students & professionals.</p>
          </div>

          ${featured.length > 0 ? `
          <div class="featured-resources">
            <h3 class="subsection-title">⭐ Featured Pakistani Handbooks</h3>
            <div class="featured-grid">
              ${featured.map(r => `
                <div class="resource-card featured-card glass-card" style="border-color:${r.color}55" onclick="NSNApp.openResourceModal(${r.id})">
                  <div class="resource-cover-wrap">
                    <img src="${r.cover || 'assets/images/resources/handbook_cover.svg'}" alt="${r.title}" class="resource-cover-img" />
                  </div>
                  <div class="resource-card-body">
                    <span class="badge resource-type-badge" style="background:${r.color}22;color:${r.color}">${r.type.toUpperCase()}</span>
                    <h4>${r.title}</h4>
                    <p>${r.description}</p>
                    <button class="btn-primary btn-sm" onclick="event.stopPropagation(); NSNApp.openResourceModal(${r.id})">Read Full Guide →</button>
                  </div>
                </div>`).join('')}
            </div>
          </div>` : ''}

          <div class="resource-tabs">
            ${types.map(t => `
              <button class="resource-tab ${resourcesFilter === t ? 'active' : ''}"
                onclick="NSNApp.setResourcesFilter('${t}')">
                ${{ all: '🌐 All (20)', article: '📰 Articles', ebook: '📖 eBooks', checklist: '✅ Checklists', webinar: '🖥️ Webinars' }[t]}
              </button>`).join('')}
          </div>

          <div class="resources-grid">
            ${filtered.length === 0 ? '<div class="empty-state">No resources found.</div>' :
              filtered.map(r => {
                const bm = NSNUtils.isBookmarked(r.id, 'resource');
                return `
                <div class="resource-card glass-card" onclick="NSNApp.openResourceModal(${r.id})">
                  <div class="resource-cover-wrap">
                    <img src="${r.cover || 'assets/images/resources/handbook_cover.svg'}" alt="${r.title}" class="resource-cover-img" />
                    <button class="bookmark-btn ${bm ? 'bookmarked' : ''}"
                      onclick="event.stopPropagation(); NSNApp.bookmarkResource(${r.id})" title="${bm ? 'Remove bookmark' : 'Bookmark resource'}">${bm ? '⭐' : '☆'}</button>
                  </div>
                  <div class="resource-card-body">
                    <span class="badge resource-type-badge" style="background:${r.color}22;color:${r.color}">${r.type.toUpperCase()}</span>
                    <h4>${r.title}</h4>
                    <p>${r.description}</p>
                    <div class="resource-tags">${r.tags.map(t => `<span class="tag">${t}</span>`).join('')}</div>
                    <button class="btn-secondary btn-sm" onclick="event.stopPropagation(); NSNApp.openResourceModal(${r.id})">Access Document →</button>
                  </div>
                </div>`;
              }).join('')}
          </div>
        </div>
      </div>`;
  }

  function setResourcesFilter(type) {
    state.resourcesFilter = type;
    rerenderPage();
  }

  function openResourceModal(id) {
    if (!state.resourcesData) return;
    const resource = state.resourcesData.find(r => r.id === id);
    if (!resource) return;

    const bm = NSNUtils.isBookmarked(resource.id, 'resource');

    const detailedGuides = {
      1: {
        chapters: [
          { title: 'FSc Pre-Engineering', content: 'Prepares students for ECAT, NET (NUST), GIKI, FAST, and NED entrance tests. Core focus on Mathematics, Physics, and Chemistry. Unlocks civil, electrical, aerospace, software, and mechanical engineering careers.' },
          { title: 'FSc Pre-Medical', content: 'Prerequisite for MDCAT, AKU, KEMU, and NUMS admissions. Intensive study of Biology, Chemistry, and Physics. Unlocks MBBS, BDS, DPT, Pharm-D, and Biotechnology pathways.' },
          { title: 'ICS (Computer Science)', content: 'Fast-track foundation for BS Computer Science, AI, Data Science, and Cybersecurity at FAST, NUST, and ITU. Replaces Chemistry with Computer Science / Programming fundamentals.' },
          { title: 'I.Com (Commerce & Business)', content: 'Best foundation for CA (ICAP / ACCA), BBA at IBA Karachi and LUMS, Banking, and Financial Economics.' }
        ]
      },
      2: {
        chapters: [
          { title: 'Situation (S)', content: 'Set the scene with context, company or university challenge, and time constraint in 2-3 concise sentences.' },
          { title: 'Task (T)', content: 'Define your exact role and specific problem ownership (what was required of you).' },
          { title: 'Action (A)', content: 'Detail the concrete technical tools, coding libraries, or leadership strategies you personally initiated.' },
          { title: 'Result (R)', content: 'Quantify your outcome with numbers: e.g. "Increased system speed by 38%" or "Reduced runtime latency by 45%".' }
        ]
      }
    };

    const extra = detailedGuides[resource.id] || {
      chapters: [
        { title: '1. Strategic Framework Overview', content: resource.description },
        { title: '2. Step-by-Step Execution Plan', content: 'Follow structured weekly milestones, build hands-on portfolio projects, and verify prerequisites across top Pakistani institutions (NUST, FAST, LUMS, AKUH, IBA) and global scholarship portals.' },
        { title: '3. Common Pitfalls to Avoid in Pakistan', content: 'Avoid unverified roadmaps, lack of practical coding/internship practice, and missing early application deadlines for Pakistani and international opportunities.' }
      ]
    };

    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.id = 'resource-reader-modal';
    overlay.innerHTML = `
      <div class="modal-box modal-resource-reader glass-card" style="max-width: 820px; width: 95vw; max-height: 90vh; overflow-y: auto; padding: 28px;" role="dialog" aria-modal="true">
        <button class="modal-close" onclick="document.getElementById('resource-reader-modal').remove()">✕</button>
        
        <div style="display: flex; gap: 20px; align-items: center; border-bottom: 1px solid var(--border-subtle); padding-bottom: 20px; margin-bottom: 20px; flex-wrap: wrap;">
          <img src="${resource.cover || 'assets/images/resources/handbook_cover.svg'}" alt="${resource.title}" style="width: 110px; height: 140px; object-fit: cover; border-radius: var(--radius-sm); border: 1px solid var(--border-glass); flex-shrink: 0;" />
          <div style="flex: 1; min-width: 240px;">
            <span class="badge" style="background:${resource.color}22; color:${resource.color}; margin-bottom: 8px;">${resource.type.toUpperCase()} • ${resource.category}</span>
            <h2 style="font-size: 1.35rem; line-height: 1.35; color: #fff; margin-bottom: 8px;">${resource.title}</h2>
            <div style="font-size: 0.82rem; color: var(--text-muted);">
              <span>⏱ 12 Min Comprehensive Read</span> • 
              <span>👥 Target Personas: ${(resource.userTypes || ['All']).join(', ')}</span>
            </div>
          </div>
        </div>

        <div class="resource-body-content">
          <p style="font-size: 0.95rem; line-height: 1.65; color: var(--text-secondary); margin-bottom: 22px;">${resource.description}</p>
          
          <h3 style="font-size: 1.1rem; color: var(--accent-cyan); margin-bottom: 16px;">📖 Complete Guide Breakdown:</h3>
          <div style="display: flex; flex-direction: column; gap: 16px; margin-bottom: 24px;">
            ${extra.chapters.map(ch => `
              <div style="background: rgba(255,255,255,0.04); border-left: 3px solid ${resource.color}; padding: 14px 18px; border-radius: 0 var(--radius-sm) var(--radius-sm) 0;">
                <h4 style="color: #fff; font-size: 0.98rem; margin-bottom: 6px;">${ch.title}</h4>
                <p style="color: var(--text-secondary); font-size: 0.88rem; line-height: 1.55; margin: 0;">${ch.content}</p>
              </div>
            `).join('')}
          </div>

          <div style="background: rgba(0,212,255,0.06); border: 1px solid rgba(0,212,255,0.2); border-radius: var(--radius-md); padding: 16px; margin-bottom: 24px;">
            <h4 style="font-size: 0.92rem; color: var(--accent-cyan); margin-bottom: 6px;">🎯 Action Steps:</h4>
            <ul style="list-style: none; display: flex; flex-direction: column; gap: 6px; font-size: 0.85rem; color: var(--text-secondary);">
              <li>1. Bookmark this document to your NextStep Career Dossier for quick revision.</li>
              <li>2. Build verified portfolio artifacts aligning with Pakistani and international requirements.</li>
              <li>3. Connect with senior alumni mentors from FAST, NUST, LUMS, KEMU, and IBA.</li>
            </ul>
          </div>
        </div>

        <div style="display: flex; gap: 12px; flex-wrap: wrap; justify-content: space-between; align-items: center; border-top: 1px solid var(--border-subtle); padding-top: 20px;">
          <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <button class="btn-primary" onclick="NSNApp.bookmarkResource(${resource.id}); NSNUtils.showToast('Bookmark updated!', 'success');">
              ${bm ? '⭐ Saved in Bookmarks' : '☆ Save to Bookmarks'}
            </button>
            <button class="btn-secondary" onclick="NSNUtils.showToast('Guide downloaded as text dossier! 📥', 'success')">
              📥 Save as Offline Guide
            </button>
          </div>
          <button class="btn-ghost" onclick="document.getElementById('resource-reader-modal').remove()">Close Reader ✕</button>
        </div>
      </div>`;
    document.body.appendChild(overlay);
  }

  function bookmarkResource(id) {
    if (!state.resourcesData) return;
    const resource = state.resourcesData.find(r => r.id === id);
    if (!resource) return;
    NSNUtils.toggleBookmark(resource, 'resource');
    rerenderPage();
  }

  /* ─── PAGE 7: ADMISSION & COACHING (PAKISTAN) ───────── */
  function renderAdmission() {
    const { userType, admissionTab } = state;
    const tabs = [
      { id: 'stream', label: '📚 Stream Selection (Post-Matric / O-Levels)' },
      { id: 'study-abroad', label: '✈️ Study Abroad & Scholarships (Fulbright / DAAD)' },
      { id: 'interview', label: '🎤 STAR Interview Techniques' },
      { id: 'resume', label: '📄 ATS Resume & CV Guidelines' },
    ];

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">🎓 Career Coaching Hub</span>
            <h2 class="section-title gradient-text">Admission & Career Coaching</h2>
            <p class="section-subtitle">Expert guidance on stream selection, university entries, CSS strategy, and global scholarships.</p>
          </div>

          <div class="admission-tabs">
            ${tabs.map(t => `
              <button class="admission-tab ${admissionTab === t.id ? 'active' : ''}"
                onclick="NSNApp.setAdmissionTab('${t.id}')">
                ${t.label}
              </button>`).join('')}
          </div>

          <div class="admission-content glass-card">
            ${renderAdmissionContent(admissionTab)}
          </div>
        </div>
      </div>`;
  }

  function renderAdmissionContent(tab) {
    const contents = {
      stream: `
        <img src="assets/images/admission/stream_selection.svg" alt="Stream Selection Guide" class="admission-banner-img" />
        <h3>📚 Stream Selection After Matric / O-Levels (Pakistan)</h3>
        <p>Choosing the right intermediate stream sets the foundation for your higher education and professional career:</p>
        <div class="step-cards">
          ${[
            { icon: '🔬', title: 'FSc Pre-Engineering', desc: 'Physics, Chemistry, Mathematics. Gateway to Software Engineering, Electrical, Mechanical, Civil, Robotics, and Architecture (ECAT, NUST NET, GIKI).', color: '#00d4ff' },
            { icon: '🧬', title: 'FSc Pre-Medical', desc: 'Physics, Chemistry, Biology. Gateway to MBBS, BDS, Doctor of Pharmacy (Pharm-D), DPT, Biotechnology, and Genetics (MDCAT).', color: '#00ff88' },
            { icon: '💻', title: 'ICS (Computer Science)', desc: 'Physics/Stats, Mathematics, Computer Science. Ideal for Software Engineering, AI, Cybersecurity, Data Science, and Game Design (FAST, NUST, PUCIT).', color: '#7b2dff' },
            { icon: '📊', title: 'I.Com / Commerce', desc: 'Accounting, Commerce, Economics, Banking. Leads to Chartered Accountancy (ICAP / ACCA), BBA, Finance, and Investment Banking (LUMS, IBA).', color: '#ff6b35' },
            { icon: '🎨', title: 'FA / Humanities & Arts', desc: 'Psychology, Political Science, Fine Arts, English Literature. Leads to Law (BA LL.B), Civil Services (CSS), Journalism, and Film (NCA, LUMS Law, QAU).', color: '#ff2d78' },
          ].map(s => `
            <div class="step-card" style="border-left-color: ${s.color}">
              <span class="step-icon">${s.icon}</span>
              <div>
                <h4>${s.title}</h4>
                <p>${s.desc}</p>
              </div>
            </div>`).join('')}
        </div>
        <div class="tip-box">
          💡 <strong>Pro Tip for Pakistani Students:</strong> Select your stream based on your genuine aptitude rather than societal stereotypes. High-income tech, design, and commerce careers thrive across all domains!
        </div>`,

      'study-abroad': `
        <img src="assets/images/admission/study_abroad.svg" alt="Study Abroad Guide" class="admission-banner-img" />
        <h3>✈️ Study Abroad & Fully Funded Scholarships from Pakistan</h3>
        <p>Step-by-step roadmap to win prestigious global scholarships with zero tuition burden:</p>
        <div class="step-cards">
          ${[
            { icon: '1️⃣', title: 'Choose Your Destination & Program', desc: 'Germany (Tuition-free public universities), USA (Fulbright), UK (Chevening), Europe (Erasmus Mundus), Australia (Australia Awards).' },
            { icon: '2️⃣', title: 'Master Language & Aptitude Exams', desc: 'Prepare for IELTS (Target Band 7.0+) or TOEFL. Take GRE for US STEM programs and GMAT for top global business schools.' },
            { icon: '3️⃣', title: 'Craft a Compelling Statement of Purpose (SOP)', desc: 'Articulate your authentic vision: How your degree will solve critical challenges in Pakistan upon return.' },
            { icon: '4️⃣', title: 'Secure Faculty Letters of Recommendation (LORs)', desc: 'Obtain 2–3 personalized letters from university professors highlighting your research acumen and leadership.' },
            { icon: '5️⃣', title: 'HEC Attestation & Embassy Visa Dossier', desc: 'Attest degrees from HEC & IBCC, compile financial affidavits/bank statement, and prepare for student visa interviews.' }
          ].map(s => `
            <div class="step-card">
              <span class="step-icon">${s.icon}</span>
              <div><h4>${s.title}</h4><p>${s.desc}</p></div>
            </div>`).join('')}
        </div>`,

      interview: `
        <img src="assets/images/admission/interview_prep.svg" alt="STAR Interview Techniques" class="admission-banner-img" />
        <h3>🎤 STAR Interview Techniques for Top Pakistani & Remote Roles</h3>
        <p>Structure your responses with the gold-standard STAR framework to impress corporate recruiters:</p>
        <div class="tips-grid">
          ${[
            { icon: '📋', title: 'The STAR Framework', tips: [
              '<strong>Situation:</strong> Set the context and background of your challenge',
              '<strong>Task:</strong> Explain what specific responsibility you owned',
              '<strong>Action:</strong> Detail the step-by-step initiative and technical actions you took',
              '<strong>Result:</strong> Quantify the outcome (e.g. "Reduced page load by 40%")'
            ] },
            { icon: '🎯', title: 'During the Interview', tips: [
              'Join virtual video calls 10 minutes early with high-speed internet',
              'Speak clearly, calmly, and maintain confident eye contact with the camera',
              'Express genuine passion for the company\'s mission and culture',
              'Ask 3 insightful questions about team roadmap and engineering culture'
            ] },
            { icon: '✅', title: 'Post-Interview Follow Up', tips: [
              'Send a concise thank-you email to interviewers within 24 hours',
              'Reflect on tricky questions to refine for future rounds',
              'Maintain active applications across multiple companies simultaneously'
            ] }
          ].map(section => `
            <div class="tip-section glass-card">
              <h4>${section.icon} ${section.title}</h4>
              <ul class="tip-list">
                ${section.tips.map(t => `<li><span class="tip-check">✓</span> ${t}</li>`).join('')}
              </ul>
            </div>`).join('')}
        </div>`,

      resume: `
        <img src="assets/images/admission/resume_guide.svg" alt="ATS Resume Guidelines" class="admission-banner-img" />
        <h3>📄 ATS-Friendly Resume & CV Guidelines</h3>
        <p>Make your single-page resume stand out to recruiters in Pakistan and global remote hiring teams:</p>
        <div class="resume-section">
          <div class="resume-do-dont">
            <div class="resume-do glass-card">
              <h4>✅ DO</h4>
              <ul class="tip-list">
                ${[
                  'Keep it strictly to 1 page (clean single column)',
                  'Use strong action verbs (Architected, Spearheaded, Engineered)',
                  'Quantify achievements with metrics (Rs. 5M revenue, 99.9% uptime)',
                  'Include clickable GitHub, LinkedIn, and Portfolio links',
                  'Tailor technical keywords to match each job description',
                  'Export strictly as a clean, text-selectable PDF'
                ].map(t => `<li><span class="tip-check">✓</span> ${t}</li>`).join('')}
              </ul>
            </div>
            <div class="resume-dont glass-card">
              <h4>❌ DON\'T</h4>
              <ul class="tip-list dont-list">
                ${[
                  'Include personal photos, marital status, or religion',
                  'Use complicated multi-column graphics that break ATS parsers',
                  'Write vague objectives like "Seeking a challenging role"',
                  'List skills you cannot demonstrate during live coding tests',
                  'Send generic uncustomized CVs to every employer'
                ].map(t => `<li><span class="tip-cross">✗</span> ${t}</li>`).join('')}
              </ul>
            </div>
          </div>
        </div>`,
    };

    return contents[tab] || contents['stream'];
  }

  function setAdmissionTab(tab) {
    state.admissionTab = tab;
    rerenderPage();
  }

  /* ─── PAGE 8: BOOKMARKS (SAVED CAREERS & NOTES) ──────── */
  function renderBookmarks() {
    const bookmarks = NSNUtils.getBookmarks();
    const careers = bookmarks.filter(b => b.type === 'career');
    const resources = bookmarks.filter(b => b.type === 'resource');

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">⭐ Your Saved Roadmap</span>
            <h2 class="section-title gradient-text">My Career Bookmarks</h2>
            <p class="section-subtitle">Review your saved careers, attach personal notes, export formatted dossiers, and share with mentors.</p>
          </div>

          ${bookmarks.length === 0 ? `
          <div class="empty-bookmarks glass-card">
            <div class="empty-icon">⭐</div>
            <h3>No Bookmarks Saved Yet</h3>
            <p>Explore the Career Bank and click the star icon (⭐) on any career card to save it here!</p>
            <button class="btn-primary" onclick="NSNApp.navigate('career-bank')" style="margin-top:16px">💼 Explore Career Bank</button>
          </div>` : `
          <div class="bookmark-actions">
            <button class="btn-secondary" onclick="NSNUtils.exportBookmarks()">📄 Download .txt Dossier</button>
            <button class="btn-ghost" onclick="NSNUtils.shareBookmarks('twitter')">🐦 Share on Twitter</button>
            <button class="btn-ghost" onclick="NSNUtils.shareBookmarks('linkedin')">💼 Share on LinkedIn</button>
            <button class="btn-ghost" onclick="NSNUtils.shareBookmarks('whatsapp')">💬 Share on WhatsApp</button>
          </div>

          ${careers.length > 0 ? `
          <h3 class="subsection-title">💼 Saved Careers (${careers.length})</h3>
          <div class="bookmark-list">
            ${careers.map(b => `
              <div class="bookmark-item glass-card" data-id="${b.id}">
                <div class="bm-header">
                  <span class="bm-icon">${b.icon || '💼'}</span>
                  <div class="bm-info">
                    <h4>${b.title}</h4>
                    <span class="badge" style="background:${b.color || '#00d4ff'}22; color:${b.color || '#00d4ff'}">${b.industry || 'Career'}</span>
                    <span class="bm-salary">💰 ${b.salaryRange || ''}</span>
                  </div>
                  <div style="display:flex; gap:8px;">
                    <button class="btn-primary btn-sm" onclick="NSNApp.openCareerDetail(${b.id})">View Details</button>
                    <button class="btn-ghost btn-sm" onclick="NSNApp.removeBookmark(${b.id}, 'career')">✕ Remove</button>
                  </div>
                </div>
                <div class="bm-note-area">
                  <textarea class="note-textarea" placeholder="Add your personal notes or preparation goals for this career..." 
                    onchange="NSNUtils.addNote(${b.id}, 'career', this.value)">${b.note || ''}</textarea>
                </div>
              </div>`).join('')}
          </div>` : ''}

          ${resources.length > 0 ? `
          <h3 class="subsection-title">📚 Saved Resources (${resources.length})</h3>
          <div class="bookmark-list">
            ${resources.map(b => `
              <div class="bookmark-item glass-card" data-id="${b.id}">
                <div class="bm-header">
                  <span class="bm-icon">${b.icon || '📚'}</span>
                  <div class="bm-info">
                    <h4>${b.title}</h4>
                    <span class="badge">${b.type}</span>
                    <p style="font-size:0.85rem; color:var(--text-muted); margin-top:4px;">${b.description || ''}</p>
                  </div>
                  <button class="btn-ghost btn-sm" onclick="NSNApp.removeBookmark(${b.id}, 'resource')">✕ Remove</button>
                </div>
                <div class="bm-note-area">
                  <textarea class="note-textarea" placeholder="Add notes for this resource..." 
                    onchange="NSNUtils.addNote(${b.id}, 'resource', this.value)">${b.note || ''}</textarea>
                </div>
              </div>`).join('')}
          </div>` : ''}
          `}
        </div>
      </div>`;
  }

  function removeBookmark(id, type) {
    let bms = NSNUtils.getBookmarks();
    bms = bms.filter(b => !(b.id === id && b.type === type));
    localStorage.setItem('nsn_bookmarks_pk', JSON.stringify(bms));
    NSNUtils.updateBookmarkCount();
    NSNUtils.showToast('Bookmark removed', 'info');
    rerenderPage();
  }

  /* ─── PAGE 9: FEEDBACK & RATING ─────────────────────── */
  function renderFeedback() {
    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">💬 Feedback & Ratings</span>
            <h2 class="section-title gradient-text">User Feedback</h2>
            <p class="section-subtitle">Help us enhance NextStep Navigator for students and professionals across Pakistan.</p>
          </div>
          <div class="feedback-wrapper">
            <div class="feedback-form glass-card" id="feedback-form-container">
              <form id="feedback-form" onsubmit="NSNApp.handleFeedbackSubmit(event)" novalidate>
                <div class="form-group">
                  <label class="form-label">Full Name <span class="required">*</span></label>
                  <input type="text" id="fb-name" class="form-input" placeholder="Your full name" maxlength="100" value="${state.username || ''}" />
                  <span class="form-error" id="fb-name-err"></span>
                </div>
                <div class="form-group">
                  <label class="form-label">Email Address <span class="required">*</span></label>
                  <input type="email" id="fb-email" class="form-input" placeholder="you@example.com" maxlength="100"/>
                  <span class="form-error" id="fb-email-err"></span>
                </div>
                <div class="form-group">
                  <label class="form-label">Overall Portal Rating</label>
                  <div class="star-rating" id="star-rating">
                    ${[1,2,3,4,5].map(n => `<span class="star" data-val="${n}" onclick="NSNApp.setRating(${n})">☆</span>`).join('')}
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">Suggestions & Message <span class="required">*</span></label>
                  <textarea id="fb-message" class="form-textarea" placeholder="Share your experience, feature requests, or questions..." maxlength="1000" rows="5"></textarea>
                  <span class="form-error" id="fb-message-err"></span>
                  <span class="char-count"><span id="char-count">0</span>/1000</span>
                </div>
                <button type="submit" class="btn-primary btn-glow btn-full">Submit Feedback 🚀</button>
              </form>
            </div>
            <div class="feedback-info">
              <div class="fi-card glass-card">
                <span class="fi-icon">💡</span>
                <h4>Continuous Innovation</h4>
                <p>Your reviews directly guide our quarterly updates for Pakistani educational boards, curricula, and salary metrics.</p>
              </div>
              <div class="fi-card glass-card">
                <span class="fi-icon">🇵🇰</span>
                <h4>Pakistan Career Passport</h4>
                <ul>
                  <li>✓ 50+ Localized Pakistani Careers</li>
                  <li>✓ Real PKR Salary Benchmarks</li>
                  <li>✓ FSc, ICS & MDCAT Guidance</li>
                  <li>✓ 100% Client-side Offline Capability</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  let feedbackRating = 5;

  function setRating(val) {
    feedbackRating = val;
    document.querySelectorAll('.star').forEach((s, i) => {
      s.textContent = i < val ? '⭐' : '☆';
      s.classList.toggle('filled', i < val);
    });
  }

  function handleFeedbackSubmit(e) {
    e.preventDefault();
    let valid = true;

    const name = document.getElementById('fb-name').value.trim();
    const email = document.getElementById('fb-email').value.trim();
    const message = document.getElementById('fb-message').value.trim();

    const nameErr = document.getElementById('fb-name-err');
    const emailErr = document.getElementById('fb-email-err');
    const msgErr = document.getElementById('fb-message-err');

    nameErr.textContent = ''; emailErr.textContent = ''; msgErr.textContent = '';

    if (!name) { nameErr.textContent = 'Name is required.'; valid = false; }
    if (!email || !/\S+@\S+\.\S+/.test(email)) { emailErr.textContent = 'Valid email address required.'; valid = false; }
    if (!message || message.length < 10) { msgErr.textContent = 'Please enter at least 10 characters.'; valid = false; }

    if (!valid) return;

    const container = document.getElementById('feedback-form-container');
    container.innerHTML = `
      <div class="feedback-success bounceIn">
        <div class="success-icon">🎉</div>
        <h3>Shukriya, ${name}!</h3>
        <p>Your feedback has been recorded successfully. We appreciate your insights to empower students across Pakistan!</p>
        <div class="rating-display">${'⭐'.repeat(feedbackRating)}</div>
        <button class="btn-primary" onclick="NSNApp.navigate('career-bank')">Explore Careers →</button>
      </div>`;
    NSNUtils.showToast('Feedback submitted successfully! Shukriya 🙏', 'success');
  }

  /* ─── PAGE 10: CONTACT US (PAKISTAN) ────────────────── */
  function renderContact() {
    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">📞 Connect With Us</span>
            <h2 class="section-title gradient-text">Contact Us</h2>
            <p class="section-subtitle">Reach out to the NextStep Navigator Pakistan support and mentoring team.</p>
          </div>
          <div class="contact-layout">
            <div class="contact-info-panel glass-card">
              <h3>🏢 National Operations Hub</h3>
              ${[
                { icon: '📍', label: 'Karachi Office', value: 'Tech Hub, Shahrah-e-Faisal, PECHS, Karachi-75400' },
                { icon: '📍', label: 'Islamabad Office', value: 'Sector H-9, Technology Zone, Islamabad 44000' },
                { icon: '📧', label: 'Support Email', value: 'support@nextstepnavigator.pk' },
                { icon: '📞', label: 'Helpline', value: '+92 21 3456 7890 (Karachi)' },
                { icon: '📞', label: 'North Pakistan', value: '+92 51 9876 5432 (Islamabad)' },
                { icon: '⏰', label: 'Office Hours', value: 'Mon–Sat: 9:00 AM – 6:00 PM PKT' },
              ].map(c => `
                <div class="contact-info-item">
                  <span class="ci-icon">${c.icon}</span>
                  <div>
                    <strong>${c.label}</strong>
                    <div style="font-size:0.85rem; color:var(--text-secondary); margin-top:2px;">${c.value}</div>
                  </div>
                </div>`).join('')}
              <div class="social-links" style="margin-top:20px;">
                <button class="social-btn" onclick="NSNUtils.showToast('Twitter / X Community 🐦', 'info')">🐦 Twitter</button>
                <button class="social-btn" onclick="NSNUtils.showToast('LinkedIn Professional Network 💼', 'info')">💼 LinkedIn</button>
                <button class="social-btn" onclick="NSNUtils.showToast('WhatsApp Support Chat 💬', 'info')">💬 WhatsApp</button>
              </div>
            </div>
            <div class="map-panel glass-card">
              <h3>📍 Pakistan Presence</h3>
              <div class="pakistan-map-visual">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 400" class="pk-map-svg">
                  <defs>
                    <linearGradient id="mapBg" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" style="stop-color:#0a0e1a"/>
                      <stop offset="100%" style="stop-color:#0f172a"/>
                    </linearGradient>
                    <radialGradient id="cityGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" style="stop-color:#00d4ff;stop-opacity:0.5"/>
                      <stop offset="100%" style="stop-color:#00d4ff;stop-opacity:0"/>
                    </radialGradient>
                  </defs>
                  <rect width="500" height="400" fill="url(#mapBg)" rx="14"/>
                  <!-- Stylized Pakistan Shape -->
                  <path d="M 100,80 L 180,60 L 260,70 L 340,90 L 380,140 L 360,200 L 320,240 L 280,300 L 240,360 L 200,360 L 170,300 L 140,250 L 110,200 L 90,160 Z"
                    fill="rgba(0,212,255,0.08)" stroke="#00d4ff" stroke-width="1.5" stroke-dasharray="4 3"/>
                  <!-- Grid lines -->
                  <path d="M0,100 L500,100 M0,200 L500,200 M0,300 L500,300 M100,0 L100,400 M250,0 L250,400 M400,0 L400,400"
                    stroke="rgba(255,255,255,0.04)" stroke-width="1"/>
                  <!-- Karachi Node -->
                  <circle cx="150" cy="310" r="14" fill="url(#cityGlow)"/>
                  <circle cx="150" cy="310" r="7" fill="#00d4ff" opacity="0.9"/>
                  <circle cx="150" cy="310" r="12" fill="none" stroke="#00d4ff" stroke-width="1.5" opacity="0.5"/>
                  <text x="168" y="314" font-family="'Poppins',sans-serif" font-size="13" font-weight="700" fill="#00d4ff">Karachi</text>
                  <text x="168" y="330" font-family="'Poppins',sans-serif" font-size="10" fill="rgba(255,255,255,0.6)">Tech Hub Office</text>
                  <!-- Lahore Node -->
                  <circle cx="260" cy="190" r="14" fill="url(#cityGlow)"/>
                  <circle cx="260" cy="190" r="7" fill="#00ff88" opacity="0.9"/>
                  <circle cx="260" cy="190" r="12" fill="none" stroke="#00ff88" stroke-width="1.5" opacity="0.5"/>
                  <text x="278" y="194" font-family="'Poppins',sans-serif" font-size="13" font-weight="700" fill="#00ff88">Lahore</text>
                  <text x="278" y="210" font-family="'Poppins',sans-serif" font-size="10" fill="rgba(255,255,255,0.6)">Innovation Centre</text>
                  <!-- Islamabad Node -->
                  <circle cx="290" cy="130" r="14" fill="url(#cityGlow)"/>
                  <circle cx="290" cy="130" r="7" fill="#ff2d78" opacity="0.9"/>
                  <circle cx="290" cy="130" r="12" fill="none" stroke="#ff2d78" stroke-width="1.5" opacity="0.5"/>
                  <text x="308" y="134" font-family="'Poppins',sans-serif" font-size="13" font-weight="700" fill="#ff2d78">Islamabad</text>
                  <text x="308" y="150" font-family="'Poppins',sans-serif" font-size="10" fill="rgba(255,255,255,0.6)">Capital Office 🏛️</text>
                  <!-- Connection lines -->
                  <line x1="150" y1="310" x2="260" y2="190" stroke="rgba(0,212,255,0.35)" stroke-width="1.5" stroke-dasharray="6 4"/>
                  <line x1="260" y1="190" x2="290" y2="130" stroke="rgba(0,255,136,0.35)" stroke-width="1.5" stroke-dasharray="6 4"/>
                  <!-- PK Flag Badge -->
                  <rect x="16" y="16" width="110" height="30" rx="8" fill="rgba(0,100,0,0.8)" stroke="rgba(255,255,255,0.2)" stroke-width="1"/>
                  <text x="71" y="36" font-family="'Orbitron',sans-serif" font-size="10" font-weight="700" fill="#ffffff" text-anchor="middle">🇵🇰 PAKISTAN</text>
                </svg>
              </div>
              <div class="contact-quick-links">
                <a href="https://www.google.com/maps/place/Karachi" target="_blank" rel="noopener" class="btn-secondary btn-sm">
                  📍 View Karachi on Maps
                </a>
                <a href="https://www.google.com/maps/place/Islamabad" target="_blank" rel="noopener" class="btn-secondary btn-sm">
                  📍 View Islamabad on Maps
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>`;
  }

  /* ─── PAGE 11: ABOUT US ─────────────────────────────── */
  function renderAbout() {
    const team = [
      { name: 'Arsalan Tariq', role: 'Lead Architect & Full Stack', initials: 'AT', color: '#00d4ff', desc: 'Crafting responsive WebGL interfaces & client-side systems.' },
      { name: 'Zainab Siddiqui', role: 'Career Content Specialist', initials: 'ZS', color: '#ff2d78', desc: 'Counselor guiding students through university roadmaps & scholarships.' },
      { name: 'Hamza Farooq', role: 'Data & Research Lead', initials: 'HF', color: '#7b2dff', desc: 'Analyzing salary metrics and emerging IT export trends in Pakistan.' },
      { name: 'Areeba Khan', role: 'UI/UX Research & Testing', initials: 'AK', color: '#00ff88', desc: 'Dedicated to accessible, high-contrast dark space glassmorphism.' },
    ];

    return `
      <div class="page-wrapper">
        <div class="container">
          <div class="section-header">
            <span class="section-tag">ℹ️ Our Vision</span>
            <h2 class="section-title gradient-text">About NextStep Navigator</h2>
          </div>

          <div class="about-mission glass-card">
            <div class="mission-icon">🧭</div>
            <h3>Our Mission</h3>
            <p>NextStep Navigator was built to solve a pressing dilemma: <strong>millions of talented Pakistani youth select academic streams without structured, transparent career information</strong>. We engineered a free, self-guided, fully interactive platform that empowers students from Karachi to Peshawar to make informed, ambitious career decisions.</p>
          </div>

          <div class="about-stats">
            ${[
              { value: '50+', label: 'Pakistani Careers' },
              { value: '5', label: 'Aptitude Domains' },
              { value: '15', label: 'Inspiring Stories' },
              { value: '20+', label: 'Guides & eBooks' },
              { value: '12+', label: 'Masterclass Videos' },
              { value: '100%', label: 'Offline / Static SPA' },
            ].map(s => `
              <div class="stat-card glass-card">
                <div class="stat-value gradient-text">${s.value}</div>
                <div class="stat-label">${s.label}</div>
              </div>`).join('')}
          </div>

          <h3 class="subsection-title">👥 Meet the Team</h3>
          <div class="team-grid">
            ${team.map(member => `
              <div class="team-card glass-card">
                <div class="team-avatar" style="background: linear-gradient(135deg, ${member.color}, ${member.color}66)">
                  ${member.initials}
                </div>
                <h4>${member.name}</h4>
                <div class="team-role" style="color:${member.color}">${member.role}</div>
                <p>${member.desc}</p>
              </div>`).join('')}
          </div>

          <div class="about-tech glass-card">
            <h3>🛠️ Technical Architecture</h3>
            <div class="tech-stack">
              ${['HTML5 Semantic SPA', 'Custom CSS3 Glassmorphism', 'JavaScript ES6+ Modular', 'Three.js 3D WebGL', 'JSON Data Store', 'Vector SVG Suite'].map(t => `
                <span class="tech-tag">${t}</span>`).join('')}
            </div>
            <p class="tech-note">Built 100% custom from scratch — zero boilerplate templates, zero server-side databases 🔥</p>
          </div>

          <div class="about-tech glass-card" style="margin-top: 24px; border-color: rgba(0, 212, 255, 0.25);">
            <h3>🎨 Visual Representation Attribution</h3>
            <p style="font-size: 0.88rem; color: var(--text-secondary); max-width: 780px; margin: 0 auto;">
              In accordance with SRS Competition Guidelines (Section 1.6): All vector SVG illustrations, custom card banners, and avatar graphics were synthesized for enhanced visual representation. All application code, CSS styling, 3D WebGL shaders, routing, and quiz scoring algorithms were developed from the ground up.
            </p>
          </div>
        </div>
      </div>`;
  }

  /* ─── AUTH MODAL (LOGIN & SIGNUP WITH CATEGORIES) ────── */
  function openAuthModal(mode = 'login') {
    state.authMode = mode;
    let modal = document.getElementById('auth-modal');
    if (!modal) {
      modal = document.createElement('div');
      modal.className = 'modal-overlay';
      modal.id = 'auth-modal';
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="modal-box modal-auth glass-card">
        <button class="modal-close" onclick="document.getElementById('auth-modal').classList.remove('active')">✕</button>
        
        <div class="auth-header">
          <img src="assets/logo.svg" alt="NextStep Navigator" height="38" style="margin-bottom:10px" />
          <h3>${mode === 'signup' ? 'Create Your Career Passport Account' : 'Welcome Back to NextStep Navigator'}</h3>
          <p style="font-size:0.85rem; color:var(--text-muted)">
            ${mode === 'signup' ? 'Select your category to personalize your career guidance:' : 'Log in with your email or test with 1-click demo accounts:'}
          </p>
        </div>

        <div class="auth-tabs">
          <button class="auth-tab ${mode === 'login' ? 'active' : ''}" onclick="NSNApp.openAuthModal('login')">🔑 Log In</button>
          <button class="auth-tab ${mode === 'signup' ? 'active' : ''}" onclick="NSNApp.openAuthModal('signup')">✨ Sign Up</button>
        </div>

        ${mode === 'login' ? renderLoginForm() : renderSignupForm()}
      </div>
    `;

    modal.classList.add('active');
    modal.onclick = (e) => { if (e.target === modal) modal.classList.remove('active'); };
  }

  function renderLoginForm() {
    return `
      <form id="login-form" onsubmit="NSNApp.handleLogin(event)">
        <div class="form-group">
          <label class="form-label">Email Address or Username</label>
          <input type="text" id="login-email" class="form-input" placeholder="e.g. student@nextstep.pk or Ali Ahmed" required />
        </div>
        <div class="form-group">
          <label class="form-label">Password</label>
          <input type="password" id="login-password" class="form-input" placeholder="Enter your password" value="password123" required />
        </div>

        <div id="login-error" class="form-error" style="margin-bottom: 12px;"></div>

        <button type="submit" class="btn-primary btn-glow btn-full" style="margin-bottom: 16px;">Log In to Career Passport 🚀</button>

        <div class="demo-accounts-box">
          <span style="font-size:0.75rem; color:var(--text-muted); display:block; margin-bottom:8px;">⚡ 1-Click Quick Demo Evaluator Logins:</span>
          <div class="demo-btns-grid">
            <button type="button" class="demo-btn" onclick="NSNApp.quickDemoLogin('student')">🎒 Student Account</button>
            <button type="button" class="demo-btn" onclick="NSNApp.quickDemoLogin('graduate')">🎓 Graduate Account</button>
            <button type="button" class="demo-btn" onclick="NSNApp.quickDemoLogin('professional')">💼 Professional Account</button>
          </div>
        </div>
      </form>
    `;
  }

  function renderSignupForm() {
    return `
      <form id="signup-form" onsubmit="NSNApp.handleSignup(event)">
        <div class="form-group">
          <label class="form-label">Full Name <span class="required">*</span></label>
          <input type="text" id="su-name" class="form-input" placeholder="e.g. Hamza Tariq" required />
        </div>
        
        <div class="form-group">
          <label class="form-label">Email Address <span class="required">*</span></label>
          <input type="email" id="su-email" class="form-input" placeholder="e.g. hamza@example.com" required />
        </div>

        <div class="form-group">
          <label class="form-label">Select Your Category <span class="required">*</span></label>
          <div class="auth-category-grid">
            <label class="auth-cat-card selected" onclick="document.querySelectorAll('.auth-cat-card').forEach(c=>c.classList.remove('selected')); this.classList.add('selected');">
              <input type="radio" name="su-userType" value="student" checked style="display:none" />
              <span>🎒 Student</span>
              <small>Matric / FSc / A-Levels</small>
            </label>
            <label class="auth-cat-card" onclick="document.querySelectorAll('.auth-cat-card').forEach(c=>c.classList.remove('selected')); this.classList.add('selected');">
              <input type="radio" name="su-userType" value="graduate" style="display:none" />
              <span>🎓 Graduate</span>
              <small>BS / Master's Degree</small>
            </label>
            <label class="auth-cat-card" onclick="document.querySelectorAll('.auth-cat-card').forEach(c=>c.classList.remove('selected')); this.classList.add('selected');">
              <input type="radio" name="su-userType" value="professional" style="display:none" />
              <span>💼 Professional</span>
              <small>Career Changer / Upskill</small>
            </label>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Institute / Target University / Company</label>
          <input type="text" id="su-institute" class="form-input" placeholder="e.g. NUST / KEMU / FAST / Freelancer" />
        </div>

        <div class="form-group">
          <label class="form-label">City in Pakistan</label>
          <select id="su-city" class="form-input" style="cursor:pointer">
            <option value="Karachi">Karachi</option>
            <option value="Lahore">Lahore</option>
            <option value="Islamabad">Islamabad</option>
            <option value="Rawalpindi">Rawalpindi</option>
            <option value="Faisalabad">Faisalabad</option>
            <option value="Peshawar">Peshawar</option>
            <option value="Multan">Multan</option>
            <option value="Quetta">Quetta</option>
            <option value="Other">Other City</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label">Password <span class="required">*</span></label>
          <input type="password" id="su-password" class="form-input" placeholder="Create password (min 6 characters)" minlength="6" required />
        </div>

        <div id="signup-error" class="form-error" style="margin-bottom: 12px;"></div>

        <button type="submit" class="btn-primary btn-glow btn-full">Create My Career Passport ✨</button>
      </form>
    `;
  }

  function handleLogin(e) {
    e.preventDefault();
    const email = document.getElementById('login-email').value;
    const password = document.getElementById('login-password').value;
    const res = NSNUtils.loginUser(email, password);

    if (res.success) {
      document.getElementById('auth-modal').classList.remove('active');
      state.username = res.user.name;
      state.userType = res.user.userType;
      NSNUtils.showToast(`Welcome back, ${res.user.name}! 🚀`, 'success');
      rerenderPage();
    } else {
      document.getElementById('login-error').textContent = res.message;
    }
  }

  function quickDemoLogin(type) {
    const emails = {
      student: 'student@nextstep.pk',
      graduate: 'graduate@nextstep.pk',
      professional: 'pro@nextstep.pk'
    };
    const res = NSNUtils.loginUser(emails[type], 'password123');
    if (res.success) {
      document.getElementById('auth-modal').classList.remove('active');
      state.username = res.user.name;
      state.userType = res.user.userType;
      NSNUtils.showToast(`Logged in as ${res.user.name} (${type.toUpperCase()})! ✨`, 'success');
      rerenderPage();
    }
  }

  function handleSignup(e) {
    e.preventDefault();
    const name = document.getElementById('su-name').value;
    const email = document.getElementById('su-email').value;
    const radio = document.querySelector('input[name="su-userType"]:checked');
    const userType = radio ? radio.value : 'student';
    const institute = document.getElementById('su-institute').value;
    const city = document.getElementById('su-city').value;
    const password = document.getElementById('su-password').value;

    const res = NSNUtils.registerUser({ name, email, userType, institute, city, password });
    if (res.success) {
      document.getElementById('auth-modal').classList.remove('active');
      state.username = res.user.name;
      state.userType = res.user.userType;
      NSNUtils.showToast(`Account created! Welcome, ${res.user.name} 🎉`, 'success');
      rerenderPage();
    } else {
      document.getElementById('signup-error').textContent = res.message;
    }
  }

  /* ─── HERO USER TYPE SUBMIT ─────────────────────────── */
  function handleUserTypeSubmit() {
    const radio = document.querySelector('input[name="userType"]:checked');
    const usernameInput = document.getElementById('username-input');

    if (!radio) { NSNUtils.showToast('Please select your profile category!', 'warning'); return; }

    const userType = radio.value;
    const username = usernameInput ? usernameInput.value.trim() : '';

    state.userType = userType;
    state.username = username;

    const currentUser = NSNUtils.getCurrentUser();
    if (currentUser && !currentUser.isGuest) {
      NSNUtils.switchUserCategory(userType);
    } else {
      NSNUtils.saveUserSession({ name: username || 'Explorer', userType, isGuest: true });
    }

    NSNUtils.showToast(`Path updated for ${userType.toUpperCase()}! 🚀`, 'success');
    updateDynamicNav();
    rerenderPage();
  }

  /* ─── PAGE EVENTS & INTERACTION ─────────────────────── */
  function bindPageEvents(page) {
    if (page === 'home') {
      document.querySelectorAll('.user-type-card input[type="radio"]').forEach(radio => {
        radio.addEventListener('change', () => {
          document.querySelectorAll('.user-type-card').forEach(c => c.classList.remove('selected'));
          radio.closest('.user-type-card').classList.add('selected');
        });
      });
    }

    if (page === 'feedback') {
      const msgInput = document.getElementById('fb-message');
      if (msgInput) {
        msgInput.addEventListener('input', () => {
          const count = document.getElementById('char-count');
          if (count) count.textContent = msgInput.value.length;
        });
      }
    }
  }

  /* ─── RERENDER PAGE ─────────────────────────────────── */
  function rerenderPage() {
    const content = document.getElementById('page-content');
    if (!content || !pages[state.currentPage]) return;
    content.innerHTML = pages[state.currentPage]();
    bindPageEvents(state.currentPage);
    if (state.currentPage === 'home') {
      setTimeout(() => { if (window.ThreeBG) ThreeBG.init('three-canvas'); }, 80);
    }
  }

  /* ─── INIT ──────────────────────────────────────────── */
  async function init() {
    await loadAllData();
    const session = NSNUtils.getCurrentUser();
    if (session) {
      state.userType = session.userType || 'student';
      state.username = session.name || '';
    }

    updateDynamicNav();
    handleRoute();
    window.addEventListener('hashchange', handleRoute);
  }

  /* ─── PUBLIC API ────────────────────────────────────── */
  return {
    init,
    navigate,
    getState: () => state,
    handleUserTypeSubmit,
    handleSearch,
    setCareersFilter,
    setMediaFilter,
    setStoriesFilter,
    setResourcesFilter,
    setAdmissionTab,
    bookmarkCareer,
    bookmarkResource,
    removeBookmark,
    openCareerDetail,
    openVideoModal,
    openResourceModal,
    startQuiz,
    selectQuizOption,
    quizNext,
    quizPrev,
    resetQuiz,
    handleFeedbackSubmit,
    setRating,
    openAuthModal,
    handleLogin,
    handleSignup,
    quickDemoLogin,
    toggleCardFlip
  };
})();

// Initialize upon DOM readiness
document.addEventListener('DOMContentLoaded', () => {
  NSNUtils.init();
  NSNApp.init();
});
