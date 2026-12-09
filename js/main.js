/* =========================
   SELERIA FARM
   MAIN WEBSITE DESIGN
========================= */

@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@300;400;500;600&display=swap');

:root {
    --lavender: #d9c8f5;
    --silver: #e8e4f0;
    --purple: #a991d1;
    --dark: #171326;
    --deep: #0c0a18;
    --text: #f2edf9;
}

* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

html {
    scroll-behavior: smooth;
}

body {
    background: var(--deep);
    color: var(--text);
    font-family: "Noto Sans KR", sans-serif;
    overflow-x: hidden;
    transition: background 0.4s, color 0.4s;
}

[hidden] {
    display: none !important;
}


/* =========================
   HEADER
========================= */

.header {
    width: 100%;
    min-height: 85px;
    padding: 15px 7%;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 15px;
    background: rgba(18, 14, 34, 0.94);
    border-bottom: 1px solid rgba(217, 200, 245, 0.25);
    position: relative;
    z-index: 10;
}

.logo {
    text-decoration: none;
    color: var(--silver);
    display: flex;
    flex-direction: column;
    align-items: center;
    letter-spacing: 4px;
}

.logo span {
    font-family: "Cormorant Garamond", serif;
    font-size: 37px;
    font-weight: 500;
    font-style: italic;
    letter-spacing: -2px;
    background: linear-gradient(
        120deg,
        #ffffff,
        #d9c8f5,
        #ffffff,
        #a995ca
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: drop-shadow(0 0 8px #cbb2ff);
}

.logo small {
    font-size: 10px;
    text-align: center;
    letter-spacing: 7px;
    margin-top: 5px;
}

.navigation {
    display: flex;
    align-items: center;
    gap: 30px;
}

.navigation a {
    color: #d6cce7;
    text-decoration: none;
    font-size: 12px;
    letter-spacing: 2px;
    transition: 0.3s;
}

.navigation a:hover {
    color: white;
    text-shadow: 0 0 12px #c5a7ff;
}

.menu-button {
    display: none;
    background: none;
    border: none;
    color: white;
    font-size: 25px;
    cursor: pointer;
}


/* =========================
   ACCOUNT CONTROLS
========================= */

.account-controls {
    display: flex;
    align-items: center;
    gap: 10px;
}

.utility-button {
    padding: 10px 14px;
    border: 1px solid rgba(220, 205, 245, 0.45);
    background: rgba(220, 205, 245, 0.08);
    color: #e9dffa;
    font-size: 10px;
    letter-spacing: 1px;
    cursor: pointer;
    transition: 0.3s;
    white-space: nowrap;
}

.utility-button:hover {
    background: rgba(220, 205, 245, 0.2);
    box-shadow: 0 0 15px rgba(190, 160, 240, 0.2);
}

.admin-button {
    border-color: #c7a9f0;
}


/* =========================
   HERO
========================= */

.hero {
    min-height: 680px;
    height: calc(100svh - 85px);
    max-height: 900px;
    position: relative;
    display: flex;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    background:
        radial-gradient(
            ellipse at 50% 42%,
            rgba(145, 115, 190, 0.38),
            transparent 45%
        ),
        radial-gradient(
            ellipse at 15% 80%,
            rgba(100, 80, 150, 0.25),
            transparent 40%
        ),
        linear-gradient(
            145deg,
            #29203f,
            #171326 55%,
            #0c0a18
        );
}

.hero::before {
    content: "";
    position: absolute;
    inset: 0;
    background-image:
        radial-gradient(2px 2px at 15% 20%, white 50%, transparent),
        radial-gradient(1px 1px at 35% 70%, white 50%, transparent),
        radial-gradient(2px 2px at 80% 30%, white 50%, transparent),
        radial-gradient(1px 1px at 65% 15%, white 50%, transparent),
        radial-gradient(2px 2px at 90% 75%, white 50%, transparent),
        radial-gradient(1px 1px at 45% 45%, white 50%, transparent),
        radial-gradient(1px 1px at 25% 85%, white 50%, transparent);
    background-size: 230px 230px;
    opacity: 0.8;
    animation: stars 8s linear infinite;
    pointer-events: none;
}

.hero::after {
    content: "";
    position: absolute;
    width: 500px;
    height: 500px;
    border: 1px solid rgba(224, 209, 255, 0.22);
    border-radius: 50%;
    box-shadow:
        0 0 40px rgba(191, 157, 255, 0.12),
        inset 0 0 40px rgba(191, 157, 255, 0.08);
    pointer-events: none;
}

@keyframes stars {
    0%, 100% { opacity: 0.55; }
    50% { opacity: 1; }
}

.hero-content {
    position: relative;
    z-index: 2;
    text-align: center;
    padding: 25px;
}

.eyebrow {
    color: #d5c1f5;
    font-size: 11px;
    letter-spacing: 5px;
}

.minecraft-symbol {
    margin-top: 35px;
    color: #e9dfff;
    font-size: 36px;
    text-shadow: 0 0 25px #c6a7ff;
}

.hero .main-logo {
    font-family: "Cormorant Garamond", serif;
    font-size: clamp(90px, 17vw, 155px);
    font-weight: 500;
    font-style: italic;
    letter-spacing: -5px;
    background: linear-gradient(
        180deg,
        #ffffff 5%,
        #e7dcfa 45%,
        #a995c9 75%,
        #ffffff 100%
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    text-shadow: 0 0 25px rgba(211, 188, 255, 0.25);
}

.hero h2 {
    font-family: "Cormorant Garamond", serif;
    font-size: 22px;
    letter-spacing: 15px;
    font-weight: 400;
    color: #eee5fa;
}

.ornament {
    margin: 25px 0;
    color: #d6c1f6;
    letter-spacing: 8px;
}

.hero-content p {
    line-height: 2;
    font-size: 14px;
    color: #e0d6ef;
}

.main-button {
    display: inline-block;
    margin-top: 35px;
    padding: 15px 35px;
    border: 1px solid #e2d6f3;
    background: linear-gradient(
        135deg,
        #eee8f7,
        #b9a7d5,
        #e8e0f2
    );
    color: #302340;
    text-decoration: none;
    font-size: 11px;
    letter-spacing: 3px;
    transition: 0.3s;
}

.main-button:hover {
    box-shadow: 0 0 25px rgba(211, 185, 255, 0.5);
    transform: translateY(-3px);
}

.hero-bottom {
    position: absolute;
    bottom: 25px;
    font-size: 9px;
    letter-spacing: 5px;
    color: #a99bbd;
}


/* =========================
   COMMON SECTIONS
========================= */

.section {
    padding: 100px 8%;
    text-align: center;
}

.section-label {
    color: #bca3e4;
    font-size: 10px;
    letter-spacing: 4px;
}

.section h2 {
    margin: 18px 0 30px;
    color: #eee5fa;
    font-family: Georgia, serif;
    font-size: 30px;
    font-weight: normal;
    letter-spacing: 3px;
}

.section p {
    color: #c5bbd5;
    font-size: 13px;
    line-height: 2.2;
}


/* =========================
   ABOUT
========================= */

.about {
    background: linear-gradient(180deg, #171326, #211a33);
}


/* =========================
   CONTENTS
========================= */

.contents {
    background: #211a33;
}

.content-grid {
    max-width: 900px;
    margin: 45px auto 0;
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 18px;
}

.content-card {
    padding: 35px 12px;
    border: 1px solid rgba(218, 202, 245, 0.25);
    background: linear-gradient(
        145deg,
        rgba(190, 164, 231, 0.12),
        rgba(255, 255, 255, 0.02)
    );
    transition: 0.3s;
}

.content-card:hover {
    transform: translateY(-6px);
    border-color: #d8c2fa;
    box-shadow: 0 8px 25px rgba(179, 142, 237, 0.15);
}

.content-card span {
    color: #d8c2fa;
    font-size: 30px;
}

.content-card h3 {
    margin: 15px 0 8px;
    color: #e9dffa;
    font-family: Georgia, serif;
    letter-spacing: 2px;
}

.content-card p {
    font-size: 11px;
}


/* =========================
   NOTICE
========================= */

.notice {
    background: #171326;
}

.notice-empty {
    max-width: 650px;
    margin: 35px auto 0;
    padding: 35px 15px;
    border-top: 1px solid rgba(216, 194, 250, 0.3);
    border-bottom: 1px solid rgba(216, 194, 250, 0.3);
    color: #a99dbb;
    font-size: 12px;
}


/* =========================
   RANKING
========================= */

.ranking {
    background: #211a33;
}


/* =========================
   FOOTER
========================= */

.footer {
    padding: 55px 20px;
    text-align: center;
    background: #0c0a18;
    border-top: 1px solid rgba(216, 194, 250, 0.2);
}

.footer-logo {
    font-family: Georgia, serif;
    letter-spacing: 5px;
    color: #e1d5f4;
    font-size: 20px;
}

.footer p {
    margin: 15px 0 25px;
    color: #a99bbd;
    font-size: 9px;
    letter-spacing: 4px;
}

.footer small {
    color: #71677f;
    font-size: 9px;
}


/* =========================
   MEMBER MODAL
========================= */

.modal-overlay {
    position: fixed;
    inset: 0;
    z-index: 9999;
    display: none;
    align-items: center;
    justify-content: center;
    padding: 20px;
    background: rgba(7, 5, 15, 0.82);
    backdrop-filter: blur(10px);
    -webkit-backdrop-filter: blur(10px);
}

.modal-overlay.active {
    display: flex;
}

.login-modal {
    position: relative;
    width: 100%;
    max-width: 390px;
    max-height: 90vh;
    overflow-y: auto;
    padding: 45px 30px;
    background: linear-gradient(145deg, #29203f, #120f20);
    border: 1px solid #a995ca;
    box-shadow: 0 0 40px rgba(185, 151, 240, 0.2);
    animation: modalAppear 0.25s ease-out;
}

@keyframes modalAppear {
    from {
        opacity: 0;
        transform: translateY(15px) scale(0.97);
    }

    to {
        opacity: 1;
        transform: translateY(0) scale(1);
    }
}

.modal-close {
    position: absolute;
    top: 12px;
    right: 17px;
    background: none;
    border: none;
    color: #e8def5;
    font-size: 28px;
    cursor: pointer;
}

.modal-logo {
    text-align: center;
    color: #eee5fa;
    font-family: "Cormorant Garamond", serif;
    font-size: 48px;
    font-style: italic;
}

.modal-subtitle {
    margin: 5px 0 35px;
    color: #bca3e4;
    text-align: center;
    font-size: 10px;
    letter-spacing: 4px;
}

.login-modal form {
    display: flex;
    flex-direction: column;
    gap: 12px;
}

.login-modal label {
    color: #d9c8f5;
    font-size: 10px;
    letter-spacing: 2px;
}

.login-modal input {
    width: 100%;
    padding: 14px;
    margin-bottom: 10px;
    background: rgba(255, 255, 255, 0.06);
    border: 1px solid rgba(220, 205, 245, 0.3);
    color: white;
    outline: none;
}

.login-modal input:focus {
    border-color: #c9b0ed;
}

.login-submit {
    margin-top: 15px;
    padding: 15px;
    border: none;
    background: linear-gradient(120deg, #eee8f7, #b9a7d5);
    color: #302340;
    letter-spacing: 3px;
    cursor: pointer;
    transition: 0.3s;
}

.login-submit:hover {
    box-shadow: 0 0 18px rgba(190, 160, 240, 0.25);
}

.login-submit:disabled {
    opacity: 0.6;
    cursor: wait;
}

.login-message {
    margin-top: 22px;
    text-align: center;
    color: #bca3e4;
    font-size: 10px;
}


/* LOGIN / REGISTER SWITCH */

#showRegister,
#showLogin {
    display: block;
    margin: 18px auto 0;
    padding: 8px 12px;
    background: transparent;
    border: none;
    color: #c9b8ec;
    font-family: inherit;
    font-size: 12px;
    letter-spacing: 1px;
    cursor: pointer;
    transition: color 0.2s;
}

#showRegister:hover,
#showLogin:hover {
    color: #ffffff;
    text-decoration: underline;
}


/* =========================
   LIGHT THEME
========================= */

body[data-theme="light"] {
    background: #F5EBDD;
    color: #594735;
}


/* HEADER */

body[data-theme="light"] .header {
    background: rgba(250, 242, 229, 0.96);
    border-color: #E6CBB3;
}

body[data-theme="light"] .logo span {
    background: linear-gradient(120deg, #9B6C4D, #D89B72, #80583F);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: none;
}

body[data-theme="light"] .navigation a {
    color: #79553E;
    text-shadow: none;
}

body[data-theme="light"] .navigation a:hover {
    color: #B77F5B;
}

body[data-theme="light"] .utility-button {
    color: #79553E;
    background: #F3E4D3;
    border-color: #DFC2A7;
}


/* HERO */

body[data-theme="light"] .hero {
    background:
        radial-gradient(
            ellipse at 50% 85%,
            rgba(238, 166, 117, 0.55),
            transparent 55%
        ),
        radial-gradient(
            ellipse at 50% 10%,
            rgba(255, 225, 192, 0.8),
            transparent 60%
        ),
        linear-gradient(
            180deg,
            #F7EBDD,
            #EFCDB5,
            #E9B18E
        );
}

body[data-theme="light"] .hero::before {
    opacity: 0.55;
}

body[data-theme="light"] .hero::after {
    border-color: rgba(165, 112, 77, 0.25);
}

body[data-theme="light"] .hero .main-logo {
    background: linear-gradient(
        180deg,
        #A87551,
        #80583F,
        #C58B64
    );
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    text-shadow: none;
}

body[data-theme="light"] .hero h2,
body[data-theme="light"] .hero-content p,
body[data-theme="light"] .hero .minecraft-symbol {
    color: #80583F;
    text-shadow: 0 2px 12px rgba(255, 255, 255, 0.5);
}

body[data-theme="light"] .eyebrow,
body[data-theme="light"] .ornament,
body[data-theme="light"] .hero-bottom {
    color: #A67552;
}

body[data-theme="light"] .main-button {
    background: linear-gradient(135deg, #FFF7EC, #E9C3A3, #F7E7D5);
    color: #65452F;
    border-color: #D9AF8E;
}


/* SECTIONS */

body[data-theme="light"] .about,
body[data-theme="light"] .notice {
    background: #FFF8EF;
}

body[data-theme="light"] .contents,
body[data-theme="light"] .ranking {
    background: #F0E2D2;
}

body[data-theme="light"] .section h2 {
    color: #75533D;
}

body[data-theme="light"] .section p {
    color: #92765F;
}

body[data-theme="light"] .section-label {
    color: #BD8866;
}


/* CONTENT CARDS */

body[data-theme="light"] .content-card {
    background: rgba(255, 249, 240, 0.7);
    border-color: #E5C9B0;
}

body[data-theme="light"] .content-card h3,
body[data-theme="light"] .content-card span {
    color: #B77F5B;
}

body[data-theme="light"] .content-card p {
    color: #92765F;
}


/* NOTICE */

body[data-theme="light"] .notice-empty {
    color: #92765F;
    border-color: #E5C9B0;
}


/* FOOTER */

body[data-theme="light"] .footer {
    background: #E9D8C6;
    border-color: #D9BDA4;
}

body[data-theme="light"] .footer-logo {
    color: #75533D;
}

body[data-theme="light"] .footer p,
body[data-theme="light"] .footer small {
    color: #96765D;
}


/* MEMBER MODAL */

body[data-theme="light"] .login-modal {
    background: linear-gradient(145deg, #FFF8EF, #F0DFCF);
    border-color: #D9AF8E;
}

body[data-theme="light"] .modal-logo {
    color: #80583F;
}

body[data-theme="light"] .modal-subtitle,
body[data-theme="light"] .login-modal label,
body[data-theme="light"] .login-message {
    color: #A67552;
}

body[data-theme="light"] .login-modal input {
    background: #FFFDF9;
    border-color: #DFC2A7;
    color: #594735;
}

body[data-theme="light"] .modal-close {
    color: #80583F;
}

body[data-theme="light"] .login-submit {
    background: linear-gradient(120deg, #F8E7D7, #E9B18E);
    color: #65452F;
}

body[data-theme="light"] #showRegister,
body[data-theme="light"] #showLogin {
    color: #9B6C4D;
}

body[data-theme="light"] #showRegister:hover,
body[data-theme="light"] #showLogin:hover {
    color: #80583F;
}


/* =========================
   MOBILE
========================= */

@media (max-width: 700px) {

    .header {
        min-height: 70px;
        padding: 12px 6%;
        flex-wrap: wrap;
    }

    .logo span {
        font-size: 30px;
    }

    .menu-button {
        display: block;
        order: 2;
    }

    .account-controls {
        order: 3;
        width: 100%;
        justify-content: center;
        padding-top: 8px;
    }

    .navigation {
        display: none;
        position: absolute;
        top: 100%;
        left: 0;
        width: 100%;
        padding: 25px;
        background: #171326;
        border-bottom: 1px solid #77648f;
        flex-direction: column;
        align-items: center;
        gap: 25px;
    }

    .navigation.active {
        display: flex;
    }

    body[data-theme="light"] .navigation {
        background: #FAF2E5;
        border-color: #E6CBB3;
    }

    .hero {
        min-height: 620px;
        height: calc(100svh - 70px);
    }

    .hero::after {
        width: 300px;
        height: 300px;
    }

    .hero .main-logo {
        font-size: 65px;
        letter-spacing: -2px;
    }

    .hero h2 {
        font-size: 15px;
        letter-spacing: 9px;
    }

    .eyebrow {
        font-size: 9px;
        letter-spacing: 3px;
    }

    .section {
        padding: 75px 6%;
    }

    .section h2 {
        font-size: 24px;
    }

    .content-grid {
        grid-template-columns: repeat(2, 1fr);
        gap: 12px;
    }

    .content-card {
        padding: 28px 8px;
    }

    .login-modal {
        padding: 40px 22px;
    }
}


/* =========================
   MEMBER PROFILE SIDEBAR
========================= */

.profile-sidebar {
    display: none;
    position: fixed;
    top: 85px;
    left: 0;
    bottom: 0;
    z-index: 1000;

    width: 270px;
    padding: 25px 22px;

    flex-direction: column;

    background:
        linear-gradient(
            160deg,
            #211a33,
            #110e1e 75%,
            #0c0a18
        );

    border-right: 1px solid rgba(217, 200, 245, 0.3);

    box-shadow:
        8px 0 30px rgba(0, 0, 0, 0.2);

    overflow-y: auto;
}

body.profile-panel-open .profile-sidebar {
    display: flex;
}

.profile-sidebar-header {
    display: flex;
    align-items: center;
    justify-content: space-between;

    padding-bottom: 18px;

    border-bottom: 1px solid rgba(217, 200, 245, 0.2);

    color: #bca3e4;
    font-size: 9px;
    letter-spacing: 3px;
}

.profile-close {
    width: 28px;
    height: 28px;

    background: transparent;
    border: none;

    color: #d9c8f5;
    font-size: 24px;

    cursor: pointer;
}

.profile-avatar {
    width: 78px;
    height: 78px;

    margin: 35px auto 18px;

    display: flex;
    align-items: center;
    justify-content: center;

    border: 1px solid rgba(217, 200, 245, 0.7);
    border-radius: 50%;

    background:
        radial-gradient(
            circle,
            rgba(190, 164, 231, 0.2),
            rgba(255, 255, 255, 0.02)
        );

    box-shadow:
        0 0 25px rgba(190, 160, 240, 0.15);
}

.profile-avatar span {
    color: #e8def5;
    font-size: 31px;
    text-shadow: 0 0 15px #c5a7ff;
}

.profile-welcome {
    text-align: center;
}

.profile-welcome > span {
    color: #a995ca;
    font-size: 8px;
    letter-spacing: 2px;
}

.profile-welcome h2 {
    margin-top: 10px;

    color: #f2edf9;
    font-family: "Cormorant Garamond", serif;
    font-size: 27px;
    font-weight: 500;
    letter-spacing: 1px;

    overflow-wrap: anywhere;
}

.profile-welcome p {
    display: inline-block;

    margin-top: 10px;
    padding: 5px 13px;

    color: #d9c8f5;
    background: rgba(217, 200, 245, 0.1);
    border: 1px solid rgba(217, 200, 245, 0.25);

    font-size: 10px;
    letter-spacing: 1px;
}

.profile-divider {
    margin: 27px 0;

    color: #a995ca;
    text-align: center;
    font-size: 10px;
    letter-spacing: 2px;
}

.profile-information {
    display: flex;
    flex-direction: column;
    gap: 20px;
}

.profile-info-item {
    display: flex;
    flex-direction: column;
    gap: 7px;

    padding-bottom: 13px;

    border-bottom: 1px solid rgba(217, 200, 245, 0.12);
}

.profile-info-label {
    color: #a995ca;
    font-size: 8px;
    letter-spacing: 2px;
}

.profile-info-item strong {
    color: #e8def5;
    font-size: 11px;
    font-weight: 400;
    overflow-wrap: anywhere;
}

.profile-sidebar-footer {
    margin-top: auto;
    padding-top: 35px;
}

.profile-sidebar-footer button {
    width: 100%;
    padding: 13px;

    background: rgba(217, 200, 245, 0.06);
    border: 1px solid rgba(217, 200, 245, 0.35);

    color: #d9c8f5;
    font-family: inherit;
    font-size: 10px;
    letter-spacing: 3px;

    cursor: pointer;
    transition: 0.3s;
}

.profile-sidebar-footer button:hover {
    background: rgba(217, 200, 245, 0.16);
    border-color: #d9c8f5;
}

.profile-sidebar-footer button:disabled {
    opacity: 0.5;
    cursor: wait;
}


/* =========================
   PROFILE PAGE LAYOUT
========================= */

body.profile-panel-open main,
body.profile-panel-open .footer {
    margin-left: 270px;
    transition: margin-left 0.3s ease;
}

.profile-backdrop {
    display: none;
}


/* =========================
   PROFILE LIGHT THEME
========================= */

body[data-theme="light"] .profile-sidebar {
    background:
        linear-gradient(
            160deg,
            #fff8ef,
            #f0e2d2
        );

    border-right-color: #dfc2a7;

    box-shadow:
        8px 0 30px rgba(100, 70, 45, 0.1);
}

body[data-theme="light"] .profile-sidebar-header {
    color: #a67552;
    border-color: #e5c9b0;
}

body[data-theme="light"] .profile-close {
    color: #80583f;
}

body[data-theme="light"] .profile-avatar {
    background: #f8eadb;
    border-color: #d9af8e;
    box-shadow: 0 0 20px rgba(180, 130, 90, 0.12);
}

body[data-theme="light"] .profile-avatar span {
    color: #a67552;
    text-shadow: none;
}

body[data-theme="light"] .profile-welcome > span,
body[data-theme="light"] .profile-info-label {
    color: #a67552;
}

body[data-theme="light"] .profile-welcome h2 {
    color: #75533d;
}

body[data-theme="light"] .profile-welcome p {
    color: #80583f;
    background: #f3e4d3;
    border-color: #dfc2a7;
}

body[data-theme="light"] .profile-divider {
    color: #bd8866;
}

body[data-theme="light"] .profile-info-item {
    border-color: #e5c9b0;
}

body[data-theme="light"] .profile-info-item strong {
    color: #75533d;
}

body[data-theme="light"] .profile-sidebar-footer button {
    color: #80583f;
    background: rgba(255, 255, 255, 0.35);
    border-color: #d9af8e;
}

body[data-theme="light"] .profile-sidebar-footer button:hover {
    background: #f3e4d3;
}


/* =========================
   PROFILE MOBILE
========================= */

@media (max-width: 700px) {

    .profile-sidebar {
        top: 0;
        bottom: 0;
        width: min(300px, 85vw);

        padding: 25px 22px;

        z-index: 1001;

        transform: translateX(-100%);
        transition: transform 0.3s ease;
    }

    body.profile-panel-open .profile-sidebar {
        transform: translateX(0);
    }

    body.profile-panel-open main,
    body.profile-panel-open .footer {
        margin-left: 0;
    }

    .profile-backdrop {
        position: fixed;
        inset: 0;
        z-index: 1000;

        background: rgba(7, 5, 15, 0.65);
        backdrop-filter: blur(4px);
        -webkit-backdrop-filter: blur(4px);
    }

    body.profile-panel-open .profile-backdrop {
        display: block;
    }

    body[data-theme="light"] .profile-backdrop {
        background: rgba(70, 45, 25, 0.3);
    }

}

이거 적용시키면 어떻게 되는지 미리보기로 보여줘
