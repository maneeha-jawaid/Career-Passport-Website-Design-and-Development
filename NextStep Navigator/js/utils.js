/**
 * NextStep Navigator — Utility Module
 * Authentication, visitor counter, real-time clock (PKT), geolocation, bookmarks, recently viewed
 */

const NSNUtils = (function () {
  'use strict';

  /* ─── AUTH & USER ACCOUNTS ─────────────────────────────── */
  const USERS_KEY = 'nsn_registered_users';
  const SESSION_KEY = 'nsn_current_user';

  // Seed default demo accounts for instant testing
  function getRegisteredUsers() {
    try {
      let users = JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
      if (users.length === 0) {
        users = [
          {
            id: 'u1',
            name: 'Ali Ahmed',
            email: 'student@nextstep.pk',
            password: 'password123',
            userType: 'student',
            institute: 'Army Public School / FSc Pre-Engineering',
            city: 'Islamabad',
            createdAt: Date.now()
          },
          {
            id: 'u2',
            name: 'Fatima Noor',
            email: 'graduate@nextstep.pk',
            password: 'password123',
            userType: 'graduate',
            institute: 'NUST / BS Computer Science',
            city: 'Lahore',
            createdAt: Date.now()
          },
          {
            id: 'u3',
            name: 'Zubair Khan',
            email: 'pro@nextstep.pk',
            password: 'password123',
            userType: 'professional',
            institute: 'Systems Ltd / Senior Software Engineer',
            city: 'Karachi',
            createdAt: Date.now()
          }
        ];
        localStorage.setItem(USERS_KEY, JSON.stringify(users));
      }
      return users;
    } catch {
      return [];
    }
  }

  function registerUser(userData) {
    const users = getRegisteredUsers();
    // Check if email already exists
    if (users.some(u => u.email.toLowerCase() === userData.email.toLowerCase())) {
      return { success: false, message: 'An account with this email already exists!' };
    }
    const newUser = {
      id: 'u_' + Date.now(),
      name: userData.name.trim(),
      email: userData.email.trim().toLowerCase(),
      password: userData.password,
      userType: userData.userType || 'student',
      institute: userData.institute || 'Student / Professional',
      city: userData.city || 'Pakistan',
      createdAt: Date.now()
    };
    users.push(newUser);
    localStorage.setItem(USERS_KEY, JSON.stringify(users));
    // Auto-login the newly registered user
    loginUser(newUser.email, newUser.password);
    return { success: true, user: newUser };
  }

  function loginUser(email, password) {
    const users = getRegisteredUsers();
    const user = users.find(u => 
      (u.email.toLowerCase() === email.trim().toLowerCase() || u.name.toLowerCase() === email.trim().toLowerCase()) && 
      u.password === password
    );

    if (user) {
      saveUserSession(user);
      return { success: true, user };
    } else {
      return { success: false, message: 'Invalid email or password. Please try again or sign up!' };
    }
  }

  function saveUserSession(user) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(user));
    // Also save in sessionStorage for session-based top bar
    sessionStorage.setItem('nsn_username', user.name);
    sessionStorage.setItem('nsn_usertype', user.userType);
    updateUserBar();
  }

  function getCurrentUser() {
    try {
      const stored = localStorage.getItem(SESSION_KEY);
      if (stored) return JSON.parse(stored);
    } catch {}
    // Fallback to session storage if set from hero form
    const uname = sessionStorage.getItem('nsn_username');
    const utype = sessionStorage.getItem('nsn_usertype');
    if (uname || utype) {
      return { name: uname || 'Guest User', userType: utype || 'student', email: '', isGuest: true };
    }
    return null;
  }

  function logoutUser() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem('nsn_username');
    sessionStorage.removeItem('nsn_usertype');
    updateUserBar();
    showToast('Logged out successfully. See you soon! 👋', 'info');
  }

  function switchUserCategory(newCategory) {
    const user = getCurrentUser();
    if (user) {
      user.userType = newCategory;
      if (!user.isGuest) {
        // Update in registered users list
        const users = getRegisteredUsers();
        const idx = users.findIndex(u => u.id === user.id);
        if (idx >= 0) {
          users[idx].userType = newCategory;
          localStorage.setItem(USERS_KEY, JSON.stringify(users));
        }
      }
      saveUserSession(user);
      showToast(`Category switched to ${newCategory.toUpperCase()}! 🚀`, 'success');
    } else {
      sessionStorage.setItem('nsn_usertype', newCategory);
    }
    updateUserBar();
  }

  /* ─── VISITOR COUNTER ─────────────────────────────────── */
  function initVisitorCounter() {
    const el = document.getElementById('visitor-count');
    if (!el) return;
    let count = parseInt(localStorage.getItem('nsn_visitors_pk') || '0', 10);
    // Realistic initial seed
    if (count === 0) count = Math.floor(Math.random() * 2500) + 14200;
    count++;
    localStorage.setItem('nsn_visitors_pk', count);
    el.textContent = count.toLocaleString('en-PK');
  }

  /* ─── REAL-TIME CLOCK (Pakistan Standard Time) ───────── */
  function initClock() {
    const el = document.getElementById('live-clock');
    if (!el) return;

    function updateClock() {
      const now = new Date();
      // Format time
      const h = String(now.getHours()).padStart(2, '0');
      const m = String(now.getMinutes()).padStart(2, '0');
      const s = String(now.getSeconds()).padStart(2, '0');
      el.textContent = `${h}:${m}:${s} PKT`;
    }
    updateClock();
    setInterval(updateClock, 1000);
  }

  /* ─── GEOLOCATION ─────────────────────────────────────── */
  function initGeolocation() {
    const el = document.getElementById('user-location');
    if (!el) return;

    if (!navigator.geolocation) {
      el.textContent = '📍 Pakistan (PKT)';
      return;
    }

    navigator.geolocation.getCurrentPosition(
      pos => {
        const { latitude, longitude } = pos.coords;
        fetch(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json`)
          .then(r => r.json())
          .then(data => {
            const city = data.address?.city || data.address?.town || data.address?.state_district || 'Pakistan';
            const country = data.address?.country_code?.toUpperCase() || 'PK';
            el.textContent = `📍 ${city}, ${country}`;
          })
          .catch(() => {
            el.textContent = `📍 ${latitude.toFixed(2)}°N, ${longitude.toFixed(2)}°E (PK)`;
          });
      },
      () => {
        el.textContent = '📍 Pakistan 🇵🇰';
      },
      { timeout: 4000 }
    );
  }

  /* ─── BOOKMARKS SYSTEM ────────────────────────────────── */
  const BOOKMARKS_KEY = 'nsn_bookmarks_pk';

  function getBookmarks() {
    try {
      return JSON.parse(localStorage.getItem(BOOKMARKS_KEY) || '[]');
    } catch { return []; }
  }

  function saveBookmarks(bookmarks) {
    localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarks));
    updateBookmarkCount();
  }

  function isBookmarked(id, type) {
    return getBookmarks().some(b => b.id === id && b.type === type);
  }

  function toggleBookmark(item, type, note = '') {
    let bookmarks = getBookmarks();
    const idx = bookmarks.findIndex(b => b.id === item.id && b.type === type);
    if (idx >= 0) {
      bookmarks.splice(idx, 1);
      showToast('Bookmark removed', 'info');
    } else {
      bookmarks.push({ ...item, type, note, addedAt: Date.now() });
      showToast('Saved to My Bookmarks! ⭐', 'success');
    }
    saveBookmarks(bookmarks);
    return idx < 0; // true if added
  }

  function addNote(id, type, note) {
    let bookmarks = getBookmarks();
    const bm = bookmarks.find(b => b.id === id && b.type === type);
    if (bm) {
      bm.note = note;
      saveBookmarks(bookmarks);
      showToast('Personal note saved! 📝', 'success');
    }
  }

  function updateBookmarkCount() {
    const countEl = document.getElementById('bookmark-count');
    if (countEl) {
      const n = getBookmarks().length;
      countEl.textContent = n;
      countEl.style.display = n > 0 ? 'inline-flex' : 'none';
    }
  }

  function exportBookmarks() {
    const bms = getBookmarks();
    if (bms.length === 0) { showToast('No bookmarks to export yet!', 'info'); return; }

    const user = getCurrentUser();
    const lines = [
      '======================================================',
      '      NEXTSTEP NAVIGATOR — MY CAREER PASSPORT DOSSIER',
      '======================================================',
      `Candidate Name  : ${user?.name || 'Explorer'}`,
      `Target Profile  : ${(user?.userType || 'Student').toUpperCase()}`,
      `Exported On     : ${new Date().toLocaleString()}`,
      `Total Saved     : ${bms.length} items`,
      '======================================================\n'
    ];

    bms.forEach((b, i) => {
      lines.push(`${i + 1}. [${b.type?.toUpperCase()}] ${b.title || b.name}`);
      if (b.industry) lines.push(`   Industry     : ${b.industry}`);
      if (b.salaryRange) lines.push(`   Salary Range : ${b.salaryRange}`);
      if (b.education) lines.push(`   Education    : ${b.education}`);
      if (b.description) lines.push(`   Overview     : ${b.description}`);
      if (b.note) lines.push(`   📝 My Personal Note: ${b.note}`);
      lines.push('------------------------------------------------------');
    });

    lines.push('\nGenerated by NextStep Navigator | Career Passport Pakistan 🇵🇰');

    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `NextStep-Career-Bookmarks-${new Date().toISOString().slice(0,10)}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Exported formatted dossier! 📄', 'success');
  }

  function shareBookmarks(platform) {
    const bms = getBookmarks();
    const count = bms.length;
    const text = encodeURIComponent(`I am exploring my career roadmap on NextStep Navigator! Saved ${count} career path${count !== 1 ? 's' : ''} tailored for Pakistan. 🚀 #CareerPassport #PakistanTech`);
    const urls = {
      twitter: `https://twitter.com/intent/tweet?text=${text}`,
      linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=https%3A%2F%2Fnextstepnavigator.pk&summary=${text}`,
      whatsapp: `https://wa.me/?text=${text}`,
    };
    if (urls[platform]) window.open(urls[platform], '_blank', 'noopener');
  }

  /* ─── RECENTLY VIEWED ─────────────────────────────────── */
  const RECENT_KEY = 'nsn_recent_pk';

  function addRecentlyViewed(item, type) {
    try {
      let recent = JSON.parse(sessionStorage.getItem(RECENT_KEY) || '[]');
      recent = recent.filter(r => !(r.id === item.id && r.type === type));
      recent.unshift({ ...item, type, viewedAt: Date.now() });
      if (recent.length > 8) recent = recent.slice(0, 8);
      sessionStorage.setItem(RECENT_KEY, JSON.stringify(recent));
    } catch {}
  }

  function getRecentlyViewed() {
    try {
      return JSON.parse(sessionStorage.getItem(RECENT_KEY) || '[]');
    } catch { return []; }
  }

  /* ─── TOAST NOTIFICATIONS ─────────────────────────────── */
  function showToast(message, type = 'info') {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      document.body.appendChild(container);
    }

    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    const icons = { success: '✅', error: '❌', info: 'ℹ️', warning: '⚠️' };
    toast.innerHTML = `<span class="toast-icon">${icons[type] || '🔔'}</span><span>${message}</span>`;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('toast-show'));

    setTimeout(() => {
      toast.classList.remove('toast-show');
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  /* ─── TOP NAV USER BAR UPDATE ─────────────────────────── */
  function updateUserBar() {
    const user = getCurrentUser();
    const navActions = document.querySelector('.nav-actions');
    if (!navActions) return;

    // Check if user is logged in
    if (user && user.name) {
      const typeLabels = {
        student: '🎒 Student',
        graduate: '🎓 Graduate',
        professional: '💼 Professional'
      };

      const userHtml = `
        <a href="#bookmarks" class="bookmark-nav-btn" onclick="NSNApp.navigate('bookmarks'); return false;" title="My Bookmarks">
          ⭐ <span id="bookmark-count" class="bookmark-badge" style="display:${getBookmarks().length > 0 ? 'inline-flex' : 'none'}">${getBookmarks().length}</span>
        </a>
        <div class="user-profile-menu-wrap">
          <button class="user-profile-btn" onclick="document.getElementById('user-dropdown').classList.toggle('show')">
            <span class="user-nav-avatar">${user.name.charAt(0).toUpperCase()}</span>
            <span class="user-nav-name">${user.name.split(' ')[0]}</span>
            <span class="badge badge-cyan user-nav-badge">${typeLabels[user.userType] || user.userType}</span>
            <span class="dropdown-arrow">▼</span>
          </button>
          <div class="user-dropdown-card glass-card" id="user-dropdown">
            <div class="udd-header">
              <div class="udd-avatar">${user.name.charAt(0).toUpperCase()}</div>
              <div>
                <strong>${user.name}</strong>
                <div class="udd-email">${user.email || user.institute || 'Active Explorer'}</div>
                <span class="badge badge-cyan" style="margin-top:4px">${typeLabels[user.userType] || user.userType}</span>
              </div>
            </div>
            <div class="udd-divider"></div>
            <div class="udd-switch-label">Switch Category:</div>
            <div class="udd-switch-btns">
              <button class="udd-subbtn ${user.userType === 'student' ? 'active' : ''}" onclick="NSNUtils.switchUserCategory('student'); NSNApp.navigate(NSNApp.getState().currentPage);">🎒 Student</button>
              <button class="udd-subbtn ${user.userType === 'graduate' ? 'active' : ''}" onclick="NSNUtils.switchUserCategory('graduate'); NSNApp.navigate(NSNApp.getState().currentPage);">🎓 Graduate</button>
              <button class="udd-subbtn ${user.userType === 'professional' ? 'active' : ''}" onclick="NSNUtils.switchUserCategory('professional'); NSNApp.navigate(NSNApp.getState().currentPage);">💼 Pro</button>
            </div>
            <div class="udd-divider"></div>
            <a href="#bookmarks" class="udd-link" onclick="NSNApp.navigate('bookmarks'); document.getElementById('user-dropdown').classList.remove('show'); return false;">⭐ My Saved Careers (${getBookmarks().length})</a>
            <a href="#quiz" class="udd-link" onclick="NSNApp.navigate('quiz'); document.getElementById('user-dropdown').classList.remove('show'); return false;">🧠 Take Aptitude Quiz</a>
            <div class="udd-divider"></div>
            <button class="btn-ghost btn-sm btn-full" onclick="NSNUtils.logoutUser(); document.getElementById('user-dropdown').classList.remove('show'); NSNApp.navigate('home');" style="color:var(--accent-pink)">🚪 Log Out</button>
          </div>
        </div>
      `;
      navActions.innerHTML = userHtml;
    } else {
      // Guest state with Login & Sign Up buttons
      navActions.innerHTML = `
        <a href="#bookmarks" class="bookmark-nav-btn" onclick="NSNApp.navigate('bookmarks'); return false;" title="My Bookmarks">
          ⭐ <span id="bookmark-count" class="bookmark-badge" style="display:${getBookmarks().length > 0 ? 'inline-flex' : 'none'}">${getBookmarks().length}</span>
        </a>
        <button class="btn-ghost btn-sm" onclick="NSNApp.openAuthModal('login')" aria-label="Login">🔑 Login</button>
        <button class="btn-primary btn-sm" onclick="NSNApp.openAuthModal('signup')" aria-label="Sign Up">✨ Sign Up</button>
      `;
    }

    // Update session indicators
    const bar = document.getElementById('user-bar');
    const barName = document.getElementById('user-bar-name');
    const barType = document.getElementById('user-bar-type');
    if (bar && user) {
      bar.style.display = 'block';
      if (barName) barName.textContent = `Assalam-o-Alaikum, ${user.name} 👋`;
      if (barType) {
        barType.style.display = 'inline-flex';
        barType.textContent = user.userType.toUpperCase();
      }
    }
  }

  /* ─── CLOSE DROPDOWNS ON OUTSIDE CLICK ────────────────── */
  document.addEventListener('click', (e) => {
    const dropdown = document.getElementById('user-dropdown');
    const profileWrap = document.querySelector('.user-profile-menu-wrap');
    if (dropdown && profileWrap && !profileWrap.contains(e.target)) {
      dropdown.classList.remove('show');
    }
  });

  /* ─── INIT ALL UTILITIES ──────────────────────────────── */
  function init() {
    // Seed demo accounts
    getRegisteredUsers();
    initVisitorCounter();
    initClock();
    initGeolocation();
    updateBookmarkCount();
    updateUserBar();
  }

  /* ─── PUBLIC API ──────────────────────────────────────── */
  return {
    init,
    updateUserBar,
    showToast,
    registerUser,
    loginUser,
    logoutUser,
    getCurrentUser,
    switchUserCategory,
    saveUserSession,
    getRegisteredUsers,
    isBookmarked,
    toggleBookmark,
    getBookmarks,
    addNote,
    exportBookmarks,
    shareBookmarks,
    addRecentlyViewed,
    getRecentlyViewed,
    updateBookmarkCount,
  };
})();
