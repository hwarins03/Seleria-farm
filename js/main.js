
/* =========================================
   SELERIA FARM
   BLACK · LAVENDER SILVER · WHITE
   ELEGANT MINIMAL DESIGN
========================================= */

/* =========================
   01. FONT & ROOT
========================= */

@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600;700&family=Playfair+Display:wght@400;500;600&display=swap');

:root {
    color-scheme: dark;

    --black: #08080b;
    --black-soft: #0e0d12;
    --black-card: #121118;
    --black-hover: #191720;

    --white: #f8f7fb;
    --white-soft: #e5e2eb;

    --lavender: #c7b9dc;
    --lavender-light: #ded5eb;
    --lavender-dark: #9484aa;

    --silver: #c7c3d0;
    --silver-soft: #918b9d;

    --text-main: #f5f3f8;
    --text-sub: #b9b4c2;
    --text-muted: #827c8c;

    --border: rgba(199, 185, 220, 0.35);
    --border-strong: rgba(199, 185, 220, 0.65);

    --shadow: 0 12px 35px rgba(0, 0, 0, 0.35);

    --radius-small: 8px;
    --radius-medium: 14px;
    --radius-large: 20px;

    --transition: 0.25s ease;
}

/* =========================
   02. RESET
========================= */

* {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
}

html {
    scroll-behavior: smooth;
    scroll-padding-top: 90px;
}

body {
    min-width: 320px;
    min-height: 100vh;

    background: var(--black);
    color: var(--text-main);

    font-family:
        'Noto Sans KR',
        sans-serif;

    font-size: 14px;
    font-weight: 400;
    line-height: 1.7;

    overflow-x: hidden;
}

body,
button,
input,
textarea,
select {
    font-family:
        'Noto Sans KR',
        sans-serif;
}

button,
input,
textarea,
select {
    font-size: inherit;
}

button {
    color: inherit;
    cursor: pointer;
}

a {
    color: inherit;
    text-decoration: none;
}

button,
input,
textarea,
select {
    outline: none;
}

button:disabled {
    cursor: not-allowed;
    opacity: 0.5;
}

[hidden] {
    display: none !important;
}

::selection {
    background: rgba(199, 185, 220, 0.35);
    color: #ffffff;
}

/* =========================
   03. BODY BACKGROUND
========================= */

body {
    background:
        radial-gradient(
            ellipse at 50% 0%,
            rgba(115, 99, 139, 0.09),
            transparent 42%
        ),
        var(--black);
}

body::before {
    content: "";
    position: fixed;
    inset: 0;
    z-index: -1;

    pointer-events: none;

    background:
        radial-gradient(
            circle at 10% 30%,
            rgba(160, 143, 184, 0.035),
            transparent 28%
        ),
        radial-gradient(
            circle at 90% 75%,
            rgba(160, 143, 184, 0.025),
            transparent 30%
        );
}

/* =========================
   04. HEADER
========================= */

.site-header {
    position: sticky;
    top: 0;
    z-index: 1000;

    width: 100%;
    min-height: 76px;

    display: flex;
    align-items: center;
    justify-content: space-between;

    padding: 0 7%;

    background: rgba(8, 8, 11, 0.94);
    border-bottom: 1px solid var(--border);

    backdrop-filter: blur(18px);
    -webkit-backdrop-filter: blur(18px);
}

.logo {
    flex-shrink: 0;

    color: var(--white);
    font-family: 'Playfair Display', serif;

    font-size: 19px;
    font-weight: 600;
    letter-spacing: 3px;

    transition: var(--transition);
}

.logo:hover {
    color: var(--lavender-light);
}

.main-nav {
    display: flex;
    align-items: center;
    gap: 34px;
}

.main-nav a {
    position: relative;

    color: var(--text-sub);

    font-size: 11px;
    font-weight: 500;
    letter-spacing: 1.8px;

    transition: var(--transition);
}

.main-nav a::after {
    content: "";
    position: absolute;

    left: 0;
    bottom: -8px;

    width: 0;
    height: 1px;

    background: var(--lavender);
    transition: width var(--transition);
}

.main-nav a:hover {
    color: var(--white);
}

.main-nav a:hover::after {
    width: 100%;
}

.header-actions {
    display: flex;
    align-items: center;
    gap: 10px;
}

.header-button,
.icon-button {
    min-height: 36px;

    display: inline-flex;
    align-items: center;
    justify-content: center;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--silver);

    font-size: 10px;
    font-weight: 600;
    letter-spacing: 1.2px;

    transition: var(--transition);
}

.header-button {
    padding: 0 16px;
}

.icon-button {
    width: 36px;
    font-size: 16px;
}

.header-button:hover,
.icon-button:hover {
    background: rgba(199, 185, 220, 0.1);
    border-color: var(--lavender);
    color: var(--white);
}

.menu-toggle {
    display: none;

    width: 38px;
    height: 38px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--lavender-light);

    font-size: 20px;
}

/* =========================
   05. HERO
========================= */

.hero-section {
    position: relative;

    min-height: 590px;

    display: flex;
    align-items: center;
    justify-content: center;

    padding: 100px 24px;

    overflow: hidden;

    text-align: center;

    background:
        radial-gradient(
            ellipse at center,
            rgba(129, 111, 158, 0.12),
            transparent 58%
        ),
        linear-gradient(
            180deg,
            #0d0c12,
            #08080b
        );

    border-bottom: 1px solid var(--border);
}

.hero-content {
    position: relative;
    z-index: 1;

    width: 100%;
    max-width: 850px;
}

.hero-eyebrow {
    margin-bottom: 22px;

    color: var(--lavender);

    font-size: 11px;
    font-weight: 500;
    letter-spacing: 5px;
}

.hero-content h1 {
    color: var(--white);

    font-family: 'Playfair Display', serif;

    font-size: clamp(38px, 7vw, 76px);
    font-weight: 500;
    letter-spacing: 5px;
    line-height: 1.2;
}

.hero-description {
    margin-top: 25px;

    color: var(--text-sub);

    font-size: 14px;
    font-weight: 300;
    letter-spacing: 1.5px;
}

.hero-button {
    min-width: 150px;
    min-height: 44px;

    display: inline-flex;
    align-items: center;
    justify-content: center;

    margin-top: 42px;
    padding: 0 26px;

    border: 1px solid var(--border-strong);
    border-radius: var(--radius-small);

    background: rgba(199, 185, 220, 0.08);
    color: var(--lavender-light);

    font-size: 10px;
    font-weight: 600;
    letter-spacing: 2px;

    transition: var(--transition);
}

.hero-button:hover {
    background: var(--lavender);
    border-color: var(--lavender-light);
    color: var(--black);

    transform: translateY(-2px);
}

/* =========================
   06. CONTENT SECTIONS
========================= */

.content-section {
    width: 100%;
    max-width: 1200px;

    margin: 0 auto;
    padding: 105px 40px;

    color: var(--text-main);
}

.section-heading {
    margin-bottom: 48px;
    text-align: center;
}

.section-heading > span {
    display: block;

    margin-bottom: 12px;

    color: var(--lavender);

    font-size: 10px;
    font-weight: 600;
    letter-spacing: 3px;
}

.section-heading h2 {
    color: var(--white);

    font-family: 'Playfair Display', serif;

    font-size: 32px;
    font-weight: 500;
    letter-spacing: 2px;
}

.section-heading p {
    margin-top: 14px;

    color: var(--text-muted);

    font-size: 13px;
    font-weight: 300;
}

/* =========================
   07. ABOUT
========================= */

.about-content {
    max-width: 760px;

    margin: 0 auto;
    padding: 35px 30px;

    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);

    text-align: center;
}

.about-content p {
    color: var(--text-sub);

    font-size: 14px;
    font-weight: 300;
    line-height: 2.2;
}

/* =========================
   08. CONTENT CARDS
========================= */

.content-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 20px;
}

.content-card {
    min-height: 185px;

    display: flex;
    flex-direction: column;
    justify-content: center;

    padding: 28px;

    background: var(--black-card);

    border: 1px solid var(--border);
    border-radius: var(--radius-medium);

    transition:
        border-color var(--transition),
        background var(--transition),
        transform var(--transition);
}

.content-card:hover {
    background: var(--black-hover);
    border-color: var(--border-strong);

    transform: translateY(-4px);
}

.content-card > span {
    margin-bottom: 15px;

    color: var(--lavender-dark);

    font-family: 'Playfair Display', serif;
    font-size: 13px;
    letter-spacing: 2px;
}

.content-card h3 {
    color: var(--white);

    font-family: 'Playfair Display', serif;

    font-size: 19px;
    font-weight: 500;
    letter-spacing: 1.5px;
}

.content-card p {
    margin-top: 10px;

    color: var(--text-muted);

    font-size: 12px;
    line-height: 1.8;
}

/* =========================
   09. NOTICE & RANKING
========================= */

.notice-list,
.ranking-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.empty-state {
    padding: 35px 20px;

    border: 1px solid var(--border);
    border-radius: var(--radius-medium);

    background: var(--black-card);

    color: var(--text-muted);

    font-size: 13px;
    text-align: center;
}

/* =========================
   10. FOOTER
========================= */

.site-footer {
    padding: 45px 20px;

    border-top: 1px solid var(--border);

    background: #07070a;

    text-align: center;
}

.footer-logo {
    color: var(--lavender-light);

    font-family: 'Playfair Display', serif;

    font-size: 17px;
    font-weight: 500;
    letter-spacing: 3px;
}

.site-footer p {
    margin-top: 12px;

    color: var(--text-muted);

    font-size: 9px;
    letter-spacing: 1.5px;
}

/* =========================
   11. PROFILE BACKDROP
========================= */

.profile-backdrop {
    position: fixed;
    inset: 0;
    z-index: 1090;

    visibility: hidden;
    opacity: 0;

    background: rgba(0, 0, 0, 0.7);

    backdrop-filter: blur(3px);
    -webkit-backdrop-filter: blur(3px);

    transition:
        opacity var(--transition),
        visibility var(--transition);
}

body.profile-panel-open .profile-backdrop {
    visibility: visible;
    opacity: 1;
}

/* =========================
   12. PROFILE SIDEBAR
========================= */

.profile-sidebar {
    position: fixed;
    top: 0;
    right: 0;
    z-index: 1100;

    width: min(390px, 90vw);
    height: 100dvh;

    display: flex;
    flex-direction: column;

    padding: 28px;

    overflow-y: auto;

    background: #111017;

    border-left: 1px solid var(--border-strong);

    box-shadow: var(--shadow);

    transform: translateX(105%);
    visibility: hidden;

    transition:
        transform 0.35s ease,
        visibility 0.35s ease;
}

body.profile-panel-open .profile-sidebar {
    transform: translateX(0);
    visibility: visible;
}

.profile-sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    padding-bottom: 20px;

    border-bottom: 1px solid var(--border);

    color: var(--lavender-light);

    font-family: 'Playfair Display', serif;
    font-size: 15px;
    letter-spacing: 2px;
}

.profile-sidebar-header button {
    width: 32px;
    height: 32px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--silver);

    font-size: 21px;

    transition: var(--transition);
}

.profile-sidebar-header button:hover {
    border-color: var(--lavender);
    color: var(--white);
}

.profile-user-heading {
    padding: 28px 0 24px;
}

.profile-user-heading h2 {
    color: var(--white);

    font-size: 21px;
    font-weight: 500;
}

.profile-user-heading > span {
    display: inline-block;

    margin-top: 10px;
    padding: 4px 11px;

    border: 1px solid var(--border);
    border-radius: 4px;

    color: var(--lavender);

    font-size: 10px;
    letter-spacing: 1px;
}

.profile-info {
    display: flex;
    flex-direction: column;
}

.profile-info-row {
    display: flex;
    flex-direction: column;
    gap: 5px;

    padding: 15px 0;

    border-bottom: 1px solid rgba(199, 185, 220, 0.16);
}

.profile-info-row > span {
    color: var(--text-muted);
    font-size: 11px;
}

.profile-info-row strong {
    color: var(--white-soft);
    font-size: 13px;
    font-weight: 500;

    overflow-wrap: anywhere;
}

.profile-management {
    margin-top: 24px;
}

.profile-management button,
.logout-button {
    width: 100%;
    min-height: 42px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--silver);

    font-size: 11px;
    font-weight: 600;
    letter-spacing: 1px;

    transition: var(--transition);
}

.profile-management button:hover,
.logout-button:hover {
    border-color: var(--lavender);
    background: rgba(199, 185, 220, 0.09);
    color: var(--white);
}

.logout-button {
    margin-top: auto;
    flex-shrink: 0;
    margin-top: 30px;
}

/* =========================
   13. NICKNAME EDITOR
========================= */

.nickname-editor {
    display: flex;
    flex-direction: column;
    gap: 10px;

    margin-top: 15px;
}

.nickname-editor button {
    min-height: 35px;

    padding: 0 13px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--silver);

    font-size: 11px;

    transition: var(--transition);
}

.nickname-editor button:hover {
    border-color: var(--lavender);
    color: var(--white);
}

.nickname-edit-input {
    width: 100%;
    min-height: 40px;
}

.nickname-edit-actions {
    display: flex;
    gap: 8px;
}

.nickname-edit-actions button {
    flex: 1;
}

.nickname-save-button {
    background: rgba(199, 185, 220, 0.12) !important;
    border-color: var(--lavender) !important;
    color: var(--lavender-light) !important;
}

.nickname-edit-message {
    color: var(--text-sub);
    font-size: 11px;
}

.nickname-edit-message[data-type="success"] {
    color: #b8d8c2;
}

.nickname-edit-message[data-type="error"] {
    color: #e4a9b2;
}

/* =========================
   14. MODAL OVERLAY
========================= */

.modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 2000;

    display: none;
    align-items: center;
    justify-content: center;

    padding: 20px;

    overflow-y: auto;

    background: rgba(0, 0, 0, 0.82);

    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
}

.modal-overlay.active {
    display: flex;
}

/* =========================
   15. AUTH MODAL
========================= */

.auth-modal,
.member-modal,
.member-profile-modal {
    position: relative;

    width: 100%;
    max-width: 440px;
    max-height: calc(100dvh - 40px);

    padding: 38px;

    overflow-y: auto;

    background: #121118;

    border: 1px solid var(--border-strong);
    border-radius: var(--radius-large);

    box-shadow: var(--shadow);
}

.modal-close {
    position: absolute;
    top: 17px;
    right: 17px;

    width: 32px;
    height: 32px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: transparent;
    color: var(--silver);

    font-size: 20px;

    transition: var(--transition);
}

.modal-close:hover {
    border-color: var(--lavender);
    color: var(--white);
}

/* =========================
   16. AUTH HEADING
========================= */

.auth-heading {
    margin-bottom: 28px;
    text-align: center;
}

.auth-heading > span {
    display: block;

    margin-bottom: 10px;

    color: var(--lavender);

    font-family: 'Playfair Display', serif;
    font-size: 11px;
    letter-spacing: 3px;
}

.auth-heading h2 {
    color: var(--white);

    font-family: 'Playfair Display', serif;
    font-size: 25px;
    font-weight: 500;
    letter-spacing: 1px;
}

.auth-heading p {
    margin-top: 10px;

    color: var(--text-muted);
    font-size: 12px;
}

/* =========================
   17. AUTH TABS
========================= */

.auth-tabs {
    display: grid;
    grid-template-columns: 1fr 1fr;

    margin-bottom: 25px;

    border-bottom: 1px solid var(--border);
}

.auth-tabs button {
    padding: 13px 8px;

    border: 0;
    border-bottom: 2px solid transparent;

    background: transparent;
    color: var(--text-muted);

    font-size: 11px;
    font-weight: 600;
    letter-spacing: 1.5px;

    transition: var(--transition);
}

.auth-tabs button.active {
    border-bottom-color: var(--lavender);
    color: var(--lavender-light);
}

/* =========================
   18. FORM ELEMENTS
========================= */

.auth-modal form {
    display: flex;
    flex-direction: column;
}

.auth-modal label {
    margin: 15px 0 7px;

    color: var(--silver);

    font-size: 11px;
    font-weight: 500;
}

input,
textarea,
select {
    width: 100%;
    min-height: 43px;

    padding: 10px 13px;

    border: 1px solid rgba(199, 185, 220, 0.32);
    border-radius: var(--radius-small);

    background: #0b0a10;
    color: var(--white);

    font-size: 12px;

    transition: var(--transition);
}

input:focus,
textarea:focus,
select:focus {
    border-color: var(--lavender);
    box-shadow: 0 0 0 3px rgba(199, 185, 220, 0.08);
}

input::placeholder,
textarea::placeholder {
    color: #716b7a;
}

select {
    cursor: pointer;
}

select option {
    background: #121118;
    color: var(--white);
}

.form-notice,
.form-hint {
    margin-top: 8px;

    color: var(--text-muted);

    font-size: 10px;
    line-height: 1.8;
}

.form-notice {
    color: #c9aeb5;
}

.form-message {
    min-height: 18px;
    margin-top: 12px;

    color: #e4a9b2;

    font-size: 11px;
    line-height: 1.7;
}

.form-message[data-type="success"] {
    color: #b8d8c2;
}

.form-message[data-type="info"] {
    color: var(--lavender);
}

.submit-button {
    width: 100%;
    min-height: 46px;

    margin-top: 18px;

    border: 1px solid var(--lavender-light);
    border-radius: var(--radius-small);

    background: var(--lavender);
    color: #17131d;

    font-size: 11px;
    font-weight: 700;
    letter-spacing: 1.5px;

    transition: var(--transition);
}

.submit-button:hover {
    background: var(--lavender-light);
    border-color: var(--white);
}

/* =========================
   19. MEMBER MANAGEMENT
========================= */

.member-modal {
    max-width: 760px;
}

.member-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.member-card {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 20px;

    padding: 18px;

    border: 1px solid var(--border);
    border-radius: var(--radius-medium);

    background: var(--black-card);

    transition: var(--transition);
}

.member-card:hover {
    border-color: var(--border-strong);
}

.member-card-info {
    min-width: 0;
    flex: 1;
}

.member-card-info strong {
    display: block;

    color: var(--white);

    font-size: 14px;
    font-weight: 500;
}

.member-card-info p {
    margin-top: 4px;

    color: var(--text-sub);
    font-size: 11px;

    overflow-wrap: anywhere;
}

.member-card-info small {
    display: block;

    margin-top: 5px;

    color: var(--text-muted);
    font-size: 10px;
}

.member-role-area {
    min-width: 130px;

    display: flex;
    flex-direction: column;
    gap: 8px;
}

.member-role-area > span {
    color: var(--lavender);
    font-size: 11px;
}

.member-role-area select {
    min-height: 35px;
}

.member-role-area button {
    min-height: 35px;

    border: 1px solid var(--border);
    border-radius: var(--radius-small);

    background: rgba(199, 185, 220, 0.08);
    color: var(--silver);

    font-size: 10px;

    transition: var(--transition);
}

.member-role-area button:hover {
    border-color: var(--lavender);
    color: var(--white);
}

/* =========================
   20. PUBLIC MEMBER PROFILE
========================= */

.member-profile-modal {
    max-width: 420px;
}

.member-profile-heading {
    margin: 25px 0;

    padding: 22px 15px;

    border-top: 1px solid var(--border);
    border-bottom: 1px solid var(--border);

    text-align: center;
}

.member-profile-heading h3 {
    color: var(--white);
    font-size: 19px;
    font-weight: 500;
}

.member-profile-heading span {
    display: inline-block;

    margin-top: 10px;

    color: var(--lavender);
    font-size: 11px;
}

.member-profile-info {
    display: flex;
    flex-direction: column;
}

/* =========================
   21. SUPPORT BUTTON
========================= */

.support-button {
    position: fixed;
    right: 28px;
    bottom: 28px;
    z-index: 900;

    width: 48px;
    height: 48px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 1px solid var(--border-strong);
    border-radius: 50%;

    background: #15121d;
    color: var(--lavender-light);

    font-size: 21px;

    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.35);

    transition: var(--transition);
}

.support-button:hover {
    background: var(--lavender);
    border-color: var(--white);
    color: var(--black);

    transform: translateY(-3px);
}

/* =========================
   22. SCROLLBAR
========================= */

* {
    scrollbar-width: thin;
    scrollbar-color: #746981 #0b0a10;
}

::-webkit-scrollbar {
    width: 7px;
    height: 7px;
}

::-webkit-scrollbar-track {
    background: #0b0a10;
}

::-webkit-scrollbar-thumb {
    background: #746981;
    border-radius: 10px;
}

::-webkit-scrollbar-thumb:hover {
    background: var(--lavender);
}

/* =========================
   23. RESPONSIVE TABLET
========================= */

@media (max-width: 1000px) {
    .site-header {
        padding: 0 4%;
    }

    .main-nav {
        gap: 18px;
    }

    .content-section {
        padding: 85px 30px;
    }

    .content-grid {
        grid-template-columns: repeat(2, minmax(0, 1fr));
    }
}

/* =========================
   24. RESPONSIVE MOBILE
========================= */

@media (max-width: 720px) {
    html {
        scroll-padding-top: 75px;
    }

    .site-header {
        min-height: 68px;
        padding: 0 20px;
    }

    .logo {
        font-size: 16px;
        letter-spacing: 2px;
    }

    .menu-toggle {
        display: inline-flex;
        align-items: center;
        justify-content: center;

        order: 3;
    }

    .main-nav {
        position: absolute;
        top: 68px;
        left: 0;
        right: 0;

        display: none;
        flex-direction: column;
        align-items: stretch;
        gap: 0;

        padding: 12px 20px 20px;

        background: #0d0c12;
        border-bottom: 1px solid var(--border);
    }

    .main-nav.active {
        display: flex;
    }

    .main-nav a {
        padding: 13px 5px;

        border-bottom: 1px solid rgba(199, 185, 220, 0.12);

        font-size: 11px;
    }

    .main-nav a::after {
        display: none;
    }

    .header-actions {
        gap: 6px;
        margin-left: auto;
        margin-right: 10px;
    }

    .header-button {
        min-height: 33px;
        padding: 0 10px;

        font-size: 9px;
    }

    .icon-button {
        width: 33px;
        min-height: 33px;
    }

    .hero-section {
        min-height: 490px;
        padding: 80px 20px;
    }

    .hero-content h1 {
        font-size: clamp(34px, 9vw, 52px);
        letter-spacing: 2px;
    }

    .hero-description {
        font-size: 12px;
    }

    .content-section {
        padding: 75px 22px;
    }

    .section-heading {
        margin-bottom: 35px;
    }

    .section-heading h2 {
        font-size: 27px;
    }

    .content-grid {
        grid-template-columns: 1fr;
        gap: 13px;
    }

    .content-card {
        min-height: 155px;
        padding: 24px;
    }

    .about-content {
        padding: 25px 15px;
    }

    .about-content p {
        font-size: 12px;
    }

    .auth-modal,
    .member-modal,
    .member-profile-modal {
        padding: 32px 22px;
    }

    .member-card {
        align-items: stretch;
        flex-direction: column;
        gap: 14px;
    }

    .member-role-area {
        width: 100%;
    }

    .support-button {
        right: 18px;
        bottom: 18px;

        width: 44px;
        height: 44px;
    }
}

/* =========================
   25. SMALL MOBILE
========================= */

@media (max-width: 390px) {
    .site-header {
        padding: 0 12px;
    }

    .logo {
        font-size: 14px;
        letter-spacing: 1px;
    }

    .header-actions {
        gap: 4px;
        margin-right: 6px;
    }

    .header-button {
        padding: 0 7px;
        font-size: 8px;
    }

    .menu-toggle {
        width: 34px;
        height: 34px;
    }

    .hero-content h1 {
        font-size: 32px;
    }

    .content-section {
        padding-right: 17px;
        padding-left: 17px;
    }
}
