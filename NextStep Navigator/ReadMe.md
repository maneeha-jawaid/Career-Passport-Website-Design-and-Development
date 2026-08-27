# NextStep Navigator — Career Passport Pakistan 🇵🇰

## 🚀 Overview
**NextStep Navigator (Pakistan Edition)** is a responsive Single Page Application (SPA) for comprehensive career guidance and academic pathway navigation across Pakistan. Built specifically for the **Ticket to TechWiz** competition under the theme **Career Passport (NextGen Responsive Website Development)**.

---

## 🌟 Key Highlights & Standout Features

1. **3D WebGL Particle Galaxy & Starfield**: Powered by custom Three.js integration with real-time mouse interaction, responsive camera tracking, and orbiting neon planetary nodes.
2. **Interactive 3D Career Bank (50+ Pakistani Profiles)**:
   - Salary ranges benchmarked in **PKR (Pakistani Rupees)** (e.g. PKR 1.8M - 6.5M / annum).
   - Education roadmaps tailored to Pakistani universities (NUST, FAST, LUMS, AKU, GIKI, IBA, UET, KEMU).
   - Real-time **Live Search Bar** (search by title, skill, or industry) + Industry Pill Filters + Salary Sorting.
   - 3D Card flips (`transform-style: preserve-3d`) with mobile tap-to-flip support, revealing skill matrices, degrees, and full roadmaps.
3. **Category-Aware Authentication & Profile System**:
   - **Login & Sign Up Modals** tailored for:
     - 🎒 **School / College Students** (Matric, FSc Pre-Eng / Pre-Med, ICS, O/A Levels)
     - 🎓 **Graduates** (BS, Master's, Job Seekers)
     - 💼 **Working Professionals** (Career Changers, Tech Upskilling)
   - ⚡ **1-Click Quick Demo Evaluator Logins** for instant test drive.
   - **Interactive User Navigation Bar**: Displays user avatar, name, category badge, and dropdown with quick category switcher and logout.
4. **Self-Assessment Interest Quiz Engine**: 5 interest domains (Technology, Healthcare, Business, Arts, Science) with 40 psychometric questions evaluating matching streams in Pakistan with zero server lag.
5. **Zero-Buffering HD Masterclasses & Podcast Hub**: 12 local HD masterclass cards with key takeaways and duration badges (no YouTube buffering or broken embeds) + 6 curated career podcast series.
6. **Inspirational Pakistani Success Journeys**: 15 real-world journey cards with custom SVG avatar badges and quotes.
7. **Comprehensive Bookmarking & Export**: LocalStorage persistence, personal notes attachment, formatted `.txt` dossier export, and social sharing.
8. **Real-time Utility Suite**:
   - 👁️ Simulated persistent visitor counter (`localStorage`)
   - 🕐 Real-time digital clock in **Pakistan Standard Time (PKT)**
   - 📍 Browser geolocation detection with Pakistani city fallback (Karachi, Lahore, Islamabad)
   - 💬 Interactive feedback form with star ratings and client-side validation
   - 📞 Contact Us with balanced layout & stylized Pakistan interactive presence map

---

## 🛠️ Technology Stack
- **Architecture**: Single Page Application (SPA) with Hash-based Router
- **Frontend Core**: Semantic HTML5, Custom CSS3 (Glassmorphism & Neon Design System), JavaScript (ES6+ Modular)
- **3D Graphics**: Three.js WebGL Particle Engine
- **Data Layer**: Client-side JSON datasets + `data-bundle.js` for 100% offline `file:///` compatibility
- **Design System**: Orbitron & Poppins Google Typography, Font Awesome, Custom SVG Vector Suite

---

## 📂 Project Structure
```
NextStep Navigator/
├── index.html                  # Main SPA entry point
├── css/
│   ├── main.css                # Global tokens, navigation, glassmorphism, footer
│   ├── components.css          # 3D cards, search, auth modal, quiz, filters, forms
│   └── animations.css          # Fluid transitions, glow pulses, typewriter effect
├── js/
│   ├── app.js                  # SPA routing, auth handlers, live search & quiz engine
│   ├── three-bg.js             # Three.js interactive 3D particle galaxy
│   └── utils.js                # Auth accounts, PKT clock, visitor counter & bookmarks
├── data/
│   ├── data-bundle.js          # Offline bundle ensuring 100% functionality everywhere
│   ├── careers.json            # 50 career profiles in PKR across 8 industries
│   ├── quiz.json               # 5 interest areas x 8 questions (40 total)
│   ├── stories.json            # 15 Pakistani success stories across 6 domains
│   ├── multimedia.json         # 12 offline HD masterclasses & 6 podcasts
│   └── resources.json          # 20 Pakistani guides, eBooks, checklists & webinars
├── assets/
│   ├── logo.svg                # High-res gradient compass brand logo
│   └── images/
│       ├── careers/            # 50 custom SVG card visual assets
│       ├── stories/            # 15 custom SVG story avatar badges
│       ├── videos/             # 12 custom HD video masterclass covers
│       ├── resources/          # 5 custom resource book cover SVGs
│       └── admission/          # 4 admission stream illustration banners
├── ReadMe.md                   # Quick reference and assumptions
└── PROJECT_REPORT.md           # Comprehensive competition project report & DFDs
```

---

## ⚡ How to Run & Test
1. **Direct Double-Click**: Open `index.html` directly in any modern browser (Chrome, Edge, Firefox, Safari). Thanks to `data-bundle.js`, all data, search, quiz, and auth features work 100% without any local server required!
2. **Local Static Server**:
   ```bash
   python -m http.server 8000
   ```
   and open `http://localhost:8000`.

---

## 🧪 Demo Accounts for Evaluators
- **Student**: `student@nextstep.pk` / `password123`
- **Graduate**: `graduate@nextstep.pk` / `password123`
- **Professional**: `pro@nextstep.pk` / `password123`
*(Or simply click the 1-Click Demo buttons inside the Login Modal!)*
