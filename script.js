// ---------------- DATA ----------------
const DICT = [
    { kz: 'сәлеметсіз бе', en: 'hello', ru: 'привет' }, { kz: 'рақмет', en: 'thank you', ru: 'спасибо' }, { kz: 'иә', en: 'yes', ru: 'да' }, { kz: 'жоқ', en: 'no', ru: 'нет' },
    { kz: 'ана', en: 'mother', ru: 'мама' }, { kz: 'әке', en: 'father', ru: 'папа' }, { kz: 'дос', en: 'friend', ru: 'друг' }, { kz: 'үй', en: 'house', ru: 'дом' },
    { kz: 'мысық', en: 'cat', ru: 'кошка' }, { kz: 'ит', en: 'dog', ru: 'собака' }, { kz: 'білім', en: 'knowledge', ru: 'знания' }, { kz: 'кітап', en: 'book', ru: 'книга' },
    { kz: 'мектеп', en: 'school', ru: 'школа' }, { kz: 'алма', en: 'apple', ru: 'яблоко' }, { kz: 'нан', en: 'bread', ru: 'хлеб' }, { kz: 'су', en: 'water', ru: 'вода' },
    { kz: 'қызыл', en: 'red', ru: 'красный' }, { kz: 'жасыл', en: 'green', ru: 'зеленый' }, { kz: 'көк', en: 'blue', ru: 'синий' }, { kz: 'ақ', en: 'white', ru: 'белый' },
    { kz: 'күн', en: 'sun', ru: 'солнце' }, { kz: 'ай', en: 'moon', ru: 'луна' }, { kz: 'тау', en: 'mountain', ru: 'гора' }, { kz: 'өзен', en: 'river', ru: 'река' },
    { kz: 'уақыт', en: 'time', ru: 'время' }, { kz: 'ақша', en: 'money', ru: 'деньги' }, { kz: 'жұмыс', en: 'work', ru: 'работа' }, { kz: 'сөз', en: 'word', ru: 'слово' }
];

// ---------------- UI UTILS ----------------
const UI = {
    get: id => document.getElementById(id),
    show: id => { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); UI.get(id).classList.add('active'); },
    showLobby: () => UI.show('screen-lobby'),
    showJoin: () => UI.show('screen-join'),
    log: msg => { const d = UI.get('debug-log'); d.innerHTML += `<div>${msg}</div>`; console.log(msg); },
    status: (id, msg, type = 'neutral') => { const el = UI.get(id); if (el) { el.textContent = msg; el.className = `status ${type}`; } },
    toast: (type) => {
        const t = UI.get(type === 'good' ? 'toast-correct' : 'toast-wrong');
        t.classList.add('show'); setTimeout(() => t.classList.remove('show'), 600);
        if (type === 'good') Sound.play('correct'); else Sound.play('wrong');
    }
};

// ---------------- AUDIO ENGINE (Premium Procedural) ----------------
const Sound = {
    ctx: null,
    init: () => { if (!Sound.ctx) Sound.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
    play: (type) => {
        Sound.init();
        const ctx = Sound.ctx;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        const now = ctx.currentTime;
        if (type === 'correct') {
            osc.className = 'triangle';
            osc.frequency.setValueAtTime(523.25, now); // C5
            osc.frequency.exponentialRampToValueAtTime(1046.50, now + 0.1); // C6
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.3);
            osc.start(now); osc.stop(now + 0.3);
        } else if (type === 'wrong') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(110, now); // A2
            osc.frequency.linearRampToValueAtTime(55, now + 0.2); // A1
            gain.gain.setValueAtTime(0.2, now);
            gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
            osc.start(now); osc.stop(now + 0.4);
        } else if (type === 'start') {
            osc.frequency.setValueAtTime(440, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.5);
            gain.gain.setValueAtTime(0.1, now);
            gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);
            osc.start(now); osc.stop(now + 0.6);
        }
    },
    speak: (text, langCode = 'en') => {
        if (!document.body.classList.contains('a11y-mode')) return;
        const msg = new SpeechSynthesisUtterance(text);
        if (langCode === 'kz' || langCode === 'kk') msg.lang = 'kk-KZ';
        else if (langCode === 'ru') msg.lang = 'ru-RU';
        else msg.lang = 'en-US';
        window.speechSynthesis.speak(msg);
    }
};

// ---------------- GAME LOGIC ----------------
const Game = {
    mode: 'single', // 'single' or 'multi'
    peer: null,
    conn: null,
    myName: 'Player',
    oppName: 'Bot',
    scoreMe: 0,
    scoreOpp: 0,
    timer: 90,
    interval: null,
    botInterval: null,
    currentQ: null,
    isHost: false,

    init: () => {
        UI.get('inp-ans').addEventListener('keydown', e => { if (e.key === 'Enter') Game.checkAnswer(); });

        // Keyboard Shortcuts for Accessibility
        window.addEventListener('keydown', e => {
            if (e.code === 'Space' && document.activeElement.tagName !== 'INPUT') {
                e.preventDefault();
                Game.initVoice();
            }
        });
    },

    createRoom: () => {
        Game.myName = UI.get('inp-name').value.trim() || 'Host';
        Game.isHost = true;
        Game.mode = 'multi';
        const code = Math.random().toString(36).substring(2, 7).toUpperCase();

        UI.status('status-lobby', 'Starting server...');

        try {
            Game.peer = new Peer('kztb-' + code);
            Game.peer.on('open', id => {
                UI.show('screen-host');
                UI.get('host-code').textContent = code;
                UI.log(`Room created: ${code}`);
            });
            Game.peer.on('connection', conn => {
                Game.conn = conn;
                Game.setupConn();
                UI.log('Player connected!');
            });
            Game.peer.on('error', err => {
                if (err.type === 'unavailable-id') {
                    setTimeout(Game.createRoom, 500); // Retry
                } else {
                    UI.status('status-lobby', 'Error: ' + err.type, 'error');
                }
            });
        } catch (e) { UI.status('status-lobby', 'PeerJS missing?', 'error'); }
    },

    joinRoom: () => {
        Game.myName = UI.get('inp-name').value.trim() || 'Guest';
        Game.isHost = false;
        Game.mode = 'multi';
        const code = UI.get('inp-code').value.trim().toUpperCase();

        UI.status('status-join', 'Connecting...');

        try {
            Game.peer = new Peer();
            Game.peer.on('open', id => {
                Game.conn = Game.peer.connect('kztb-' + code);
                Game.setupConn();
                setTimeout(() => {
                    if (!Game.conn.open) UI.status('status-join', 'Room not found or busy.', 'error');
                }, 5000);
            });
        } catch (e) { UI.status('status-join', 'Connection error', 'error'); }
    },

    setupConn: () => {
        Game.conn.on('open', () => {
            Game.conn.send({ t: 'hello', name: Game.myName });
        });
        Game.conn.on('data', d => {
            if (d.t === 'hello') {
                Game.oppName = d.name;
                if (Game.isHost) {
                    Game.conn.send({ t: 'start', name: Game.myName });
                    Game.start();
                }
            }
            if (d.t === 'start') {
                Game.oppName = d.name;
                Game.start();
            }
            if (d.t === 'score') {
                Game.scoreOpp = d.val;
                Game.updateHUD();
                UI.toast('opp'); // maybe different color
            }
            if (d.t === 'end') {
                Game.end();
            }
        });
    },

    startSinglePlayer: () => {
        Game.mode = 'single';
        Game.myName = UI.get('inp-name').value.trim() || 'Player';
        Game.oppName = 'Bot (Hard)';
        Game.start();
    },

    toggleA11y: () => {
        document.body.classList.toggle('a11y-mode');
        const isA11y = document.body.classList.contains('a11y-mode');
        const btn = UI.get('btn-a11y');
        if (btn) btn.textContent = isA11y ? "👁️ Disable Accessibility" : "👁️ Accessibility Mode";

        const bg = document.getElementById('shader-lines-bg');
        if (bg) bg.style.display = isA11y ? 'none' : 'block';
        if (isA11y) Sound.init();
    },

    toggleZen: () => {
        document.body.classList.toggle('zen-active');
        const isZen = document.body.classList.contains('zen-active');
        const btn = UI.get('btn-zen');
        if (btn) btn.textContent = isZen ? "🧘 Disable Zen Mode" : "🧘 Zen Mode (No Timer)";
    },

    initVoice: () => {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert("Voice input not supported in this browser.");
            return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = 'en-US'; // Default to English for answers? Or detect?
        // Game.currentQ.a usually determines the target language.
        // If question is KZ, answer is EN/RU. Detection might be tricky.
        // Let's assume EN for now or based on Game.currentQ context?

        recognition.continuous = false;
        recognition.interimResults = false;

        const micBtn = document.getElementById('mic-btn');
        micBtn.classList.add('listening');

        recognition.onresult = (event) => {
            let transcript = event.results[0][0].transcript;
            // Remove trailing punctuation (dots, commas, etc.) which annoy users
            transcript = transcript.replace(/[.,!?;:]+$/, '').trim();

            const inputEl = UI.get('inp-ans');
            if (inputEl) {
                inputEl.value = transcript;
                // If in a11y mode, maybe we don't auto-submit? 
                // "user speaks, word is written" -> implies they want to see it. 
                // But efficient play needs auto-submit. 
                // Let's keep auto-submit for flow, but ensure it's visible.
                Game.checkAnswer();
            }
            const micBtn = document.getElementById('mic-btn');
            if (micBtn) micBtn.classList.remove('listening');
        };

        recognition.onerror = (event) => {
            console.error(event.error);
            micBtn.classList.remove('listening');
        };

        recognition.onend = () => {
            micBtn.classList.remove('listening');
        };

        recognition.start();
    },

    startReviewMode: () => {
        Game.mode = 'review'; // New mode
        Game.start();
        Game.timer = 120; // 2 minutes
        UI.get('timer').textContent = Game.timer;
        UI.get('label-opp').textContent = "Time Attack";
        // In review mode, Opponent Score could track "Mistakes" or just be hidden?
        // Let's make Opponent Score = Best Streak? Or just hide it?
        // For simplicity, let's keep Opponent Score as 0 (no bot).
        if (Game.botInterval) clearInterval(Game.botInterval);
    },

    start: () => {
        UI.show('screen-game');
        Game.scoreMe = 0;
        Game.scoreOpp = 0;
        Game.timer = (Game.mode === 'review') ? 120 : 60;

        const isZen = document.body.classList.contains('zen-active');

        if (Game.mode !== 'review') {
            UI.get('label-opp').textContent = Game.oppName;
        }

        Game.updateHUD();
        Game.nextQ();
        UI.get('inp-ans').focus();
        Sound.play('start');

        if (!isZen) {
            Game.interval = setInterval(() => {
                Game.timer--;
                UI.get('timer').textContent = Game.timer;
                if (Game.timer <= 0) Game.end();
            }, 1000);
        }

        if (Game.mode === 'single') {
            // Bot logic: randomly score 1 point every 3-7 seconds
            Game.botInterval = setInterval(() => {
                // Smarter bot: difficult increases probability?
                if (Math.random() > 0.4) {
                    Game.scoreOpp++;
                    Game.updateHUD();
                }
            }, 4000);
        }
    },

    nextQ: () => {
        const lang = localStorage.getItem('language') || 'en';
        const targetLang = (lang === 'ru') ? 'ru' : 'en'; // Default to English if not Russian

        const item = DICT[Math.floor(Math.random() * DICT.length)];
        const isKz = Math.random() > 0.5;

        // If isKz=true: Question is KZ, Answer is Target (EN/RU)
        // If isKz=false: Question is Target (EN/RU), Answer is KZ

        Game.currentQ = {
            q: isKz ? item.kz : item[targetLang],
            a: isKz ? item[targetLang] : item.kz,
            task: isKz ? (translations[lang]['game.ctx_' + targetLang] || 'Kazakh → ' + targetLang.toUpperCase())
                : (targetLang.toUpperCase() + ' → Kazakh') // Simplified, needs localization if revers
        };

        // Fix context label: Use translations if possible
        if (translations && translations[lang]) {
            if (isKz) {
                Game.currentQ.task = translations[lang]['game.ctx_' + targetLang] || Game.currentQ.task;
            } else {
                // Reverse context not strictly in dict, but let's approximate or just hardcode for now
                // Actually, let's just use the 'ctx_' keys which imply direction. 
                // Ideally we need 'game.ctx_en_rev' etc.
                // For now, let's keep it simple: just show the languages.
                const t = translations[lang];
                Game.currentQ.task = isKz ? (t['game.ctx_' + targetLang] || 'Kazakh → ' + targetLang.toUpperCase())
                    : (targetLang.toUpperCase() + ' → Kazakh');
            }
        }

        UI.get('q-ctx').textContent = Game.currentQ.task;
        UI.get('q-text').textContent = Game.currentQ.q;
        UI.get('inp-ans').value = '';
        UI.get('inp-ans').focus();

        Sound.speak(Game.currentQ.q, isKz ? 'kz' : targetLang);
    },

    checkAnswer: () => {
        const val = UI.get('inp-ans').value.trim().toLowerCase();
        if (!val) return;

        const target = Game.currentQ.a.toLowerCase();

        // Simple check
        if (val === target) {
            Game.scoreMe++;
            UI.toast('good');
            if (Game.mode === 'multi') Game.conn.send({ t: 'score', val: Game.scoreMe });
            Game.nextQ();
        } else {
            UI.toast('bad');
            // Don't clear immediately, so user can see what they got wrong (especially for voice)
            // UI.get('inp-ans').value = ''; 
            UI.get('inp-ans').select(); // Highlight for easy overwrite
            UI.get('inp-ans').style.borderColor = 'var(--error-color, red)';
            setTimeout(() => UI.get('inp-ans').style.borderColor = 'var(--border-color, #ccc)', 300);
        }
        Game.updateHUD();
    },

    updateHUD: () => {
        UI.get('score-me').textContent = Game.scoreMe;
        UI.get('score-opp').textContent = Game.scoreOpp;
    },

    end: () => {
        clearInterval(Game.interval);
        if (Game.botInterval) clearInterval(Game.botInterval);
        if (Game.mode === 'multi' && Game.conn) Game.conn.send({ t: 'end' });

        UI.show('screen-results');
        UI.get('res-me').textContent = Game.scoreMe;
        UI.get('res-opp').textContent = Game.scoreOpp;

        const won = Game.scoreMe > Game.scoreOpp;
        const tie = Game.scoreMe === Game.scoreOpp;

        const lang = localStorage.getItem('language') || 'en';
        const t = (translations && translations[lang]) ? translations[lang] : translations['en'];

        const msg = tie ? (t['game.draw'] || "It's a Draw!") : (won ? (t['game.won'] || 'You Won!') : (t['game.lost'] || 'You Lost!'));
        UI.get('res-msg').textContent = msg;
        const bg = document.getElementById('shader-lines-bg');
        if (bg) bg.style.display = isA11y ? 'none' : 'block';
        if (isA11y) Sound.init();
    },

    toggleZen: () => {
        document.body.classList.toggle('zen-active');
        const isZen = document.body.classList.contains('zen-active');
        const btn = UI.get('btn-zen');
        if (btn) btn.textContent = isZen ? "🧘 Disable Zen Mode" : "🧘 Zen Mode (No Timer)";
    },

    initVoice: () => {
        if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
            alert("Voice input not supported in this browser.");
            return;
        }
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        const recognition = new SpeechRecognition();

        recognition.lang = 'en-US'; // Default to English for answers? Or detect?
        // Game.currentQ.a usually determines the target language.
        // If question is KZ, answer is EN/RU. Detection might be tricky.
        // Let's assume EN for now or based on Game.currentQ context?

        recognition.continuous = false;
        recognition.interimResults = false;

        const micBtn = document.getElementById('mic-btn');
        micBtn.classList.add('listening');

        recognition.onresult = (event) => {
            let transcript = event.results[0][0].transcript;
            // Remove trailing punctuation (dots, commas, etc.) which annoy users
            transcript = transcript.replace(/[.,!?;:]+$/, '').trim();

            const inputEl = UI.get('inp-ans');
            if (inputEl) {
                inputEl.value = transcript;
                // If in a11y mode, maybe we don't auto-submit? 
                // "user speaks, word is written" -> implies they want to see it. 
                // But efficient play needs auto-submit. 
                // Let's keep auto-submit for flow, but ensure it's visible.
                Game.checkAnswer();
            }
            const micBtn = document.getElementById('mic-btn');
            if (micBtn) micBtn.classList.remove('listening');
        };

        recognition.onerror = (event) => {
            console.error(event.error);
            micBtn.classList.remove('listening');
        };

        recognition.onend = () => {
            micBtn.classList.remove('listening');
        };

        recognition.start();
    },

    startReviewMode: () => {
        Game.mode = 'review'; // New mode
        Game.start();
        Game.timer = 120; // 2 minutes
        UI.get('timer').textContent = Game.timer;
        UI.get('label-opp').textContent = "Time Attack";
        // In review mode, Opponent Score could track "Mistakes" or just be hidden?
        // Let's make Opponent Score = Best Streak? Or just hide it?
        // For simplicity, let's keep Opponent Score as 0 (no bot).
        if (Game.botInterval) clearInterval(Game.botInterval);
    },

    start: () => {
        UI.show('screen-game');
        Game.scoreMe = 0;
        Game.scoreOpp = 0;
        Game.timer = (Game.mode === 'review') ? 120 : 60;

        const isZen = document.body.classList.contains('zen-active');

        if (Game.mode !== 'review') {
            UI.get('label-opp').textContent = Game.oppName;
        }

        Game.updateHUD();
        Game.nextQ();
        UI.get('inp-ans').focus();
        Sound.play('start');

        if (!isZen) {
            Game.interval = setInterval(() => {
                Game.timer--;
                UI.get('timer').textContent = Game.timer;
                if (Game.timer <= 0) Game.end();
            }, 1000);
        }

        if (Game.mode === 'single') {
            // Bot logic: randomly score 1 point every 3-7 seconds
            Game.botInterval = setInterval(() => {
                // Smarter bot: difficult increases probability?
                if (Math.random() > 0.4) {
                    Game.scoreOpp++;
                    Game.updateHUD();
                }
            }, 4000);
        }
    },

    nextQ: () => {
        const lang = localStorage.getItem('language') || 'en';
        const targetLang = (lang === 'ru') ? 'ru' : 'en'; // Default to English if not Russian

        const item = DICT[Math.floor(Math.random() * DICT.length)];
        const isKz = Math.random() > 0.5;

        // If isKz=true: Question is KZ, Answer is Target (EN/RU)
        // If isKz=false: Question is Target (EN/RU), Answer is KZ

        Game.currentQ = {
            q: isKz ? item.kz : item[targetLang],
            a: isKz ? item[targetLang] : item.kz,
            task: isKz ? (translations[lang]['game.ctx_' + targetLang] || 'Kazakh → ' + targetLang.toUpperCase())
                : (targetLang.toUpperCase() + ' → Kazakh') // Simplified, needs localization if revers
        };

        // Fix context label: Use translations if possible
        if (translations && translations[lang]) {
            if (isKz) {
                Game.currentQ.task = translations[lang]['game.ctx_' + targetLang] || Game.currentQ.task;
            } else {
                // Reverse context not strictly in dict, but let's approximate or just hardcode for now
                // Actually, let's just use the 'ctx_' keys which imply direction. 
                // Ideally we need 'game.ctx_en_rev' etc.
                // For now, let's keep it simple: just show the languages.
                const t = translations[lang];
                Game.currentQ.task = isKz ? (t['game.ctx_' + targetLang] || 'Kazakh → ' + targetLang.toUpperCase())
                    : (targetLang.toUpperCase() + ' → Kazakh');
            }
        }

        UI.get('q-ctx').textContent = Game.currentQ.task;
        UI.get('q-text').textContent = Game.currentQ.q;
        UI.get('inp-ans').value = '';
        UI.get('inp-ans').focus();

        Sound.speak(Game.currentQ.q, isKz ? 'kz' : targetLang);
    },

    checkAnswer: () => {
        const val = UI.get('inp-ans').value.trim().toLowerCase();
        if (!val) return;

        const target = Game.currentQ.a.toLowerCase();

        // Simple check
        if (val === target) {
            Game.scoreMe++;
            UI.toast('good');
            if (Game.mode === 'multi') Game.conn.send({ t: 'score', val: Game.scoreMe });
            Game.nextQ();
        } else {
            UI.toast('bad');
            // Don't clear immediately, so user can see what they got wrong (especially for voice)
            // UI.get('inp-ans').value = ''; 
            UI.get('inp-ans').select(); // Highlight for easy overwrite
            UI.get('inp-ans').style.borderColor = 'var(--error-color, red)';
            setTimeout(() => UI.get('inp-ans').style.borderColor = 'var(--border-color, #ccc)', 300);
        }
        Game.updateHUD();
    },

    updateHUD: () => {
        UI.get('score-me').textContent = Game.scoreMe;
        UI.get('score-opp').textContent = Game.scoreOpp;
    },

    end: () => {
        clearInterval(Game.interval);
        if (Game.botInterval) clearInterval(Game.botInterval);
        if (Game.mode === 'multi' && Game.conn) Game.conn.send({ t: 'end' });

        UI.show('screen-results');
        UI.get('res-me').textContent = Game.scoreMe;
        UI.get('res-opp').textContent = Game.scoreOpp;

        const won = Game.scoreMe > Game.scoreOpp;
        const tie = Game.scoreMe === Game.scoreOpp;

        const lang = localStorage.getItem('language') || 'en';
        const t = (translations && translations[lang]) ? translations[lang] : translations['en'];

        const msg = tie ? (t['game.draw'] || "It's a Draw!") : (won ? (t['game.won'] || 'You Won!') : (t['game.lost'] || 'You Lost!'));
        UI.get('res-msg').textContent = msg;
        UI.get('res-msg').style.color = tie ? 'var(--accent)' : (won ? 'var(--success)' : 'var(--danger)');
    }
};

Game.init();
// ---------------- LANGUAGE UTILS ----------------
let currentLanguage = 'en';

function switchLanguage(lang) {
    currentLanguage = lang;
    localStorage.setItem('language', lang);
    updateStaticText();

    // Update active state of buttons
    document.querySelectorAll('.lang-btn').forEach(btn => {
        const btnLang = btn.dataset.lang;
        if (btnLang) {
            btn.classList.toggle('active', btnLang === lang);
        }
    });

    // Update placeholders specifically if needed
    const nameInput = document.getElementById('inp-name');
    if (nameInput && translations[lang] && translations[lang]['game.name_placeholder']) {
        nameInput.placeholder = translations[lang]['game.name_placeholder'];
    }
    const roomInput = document.getElementById('inp-code');
    if (roomInput && translations[lang] && translations[lang]['game.room_code_placeholder']) {
        roomInput.placeholder = translations[lang]['game.room_code_placeholder'];
    }
}

function updateStaticText() {
    if (!translations[currentLanguage]) return;

    document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.dataset.i18n;
        if (translations[currentLanguage][key]) {
            el.textContent = translations[currentLanguage][key];
        }
    });

    document.querySelectorAll('[data-i18n-placeholder]').forEach(el => {
        const key = el.dataset.i18nPlaceholder;
        if (translations[currentLanguage][key]) {
            el.placeholder = translations[currentLanguage][key];
        }
    });
}

// Initialize Language on Load
document.addEventListener('DOMContentLoaded', () => {
    const savedLang = localStorage.getItem('language') || 'en';
    // Delay slightly to ensure translations.js is loaded
    setTimeout(() => switchLanguage(savedLang), 10);
});