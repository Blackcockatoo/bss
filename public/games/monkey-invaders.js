        const geometryPilot = window.MetaPetGeometryPilot?.create({ button: document.getElementById('geometryPilotBtn') }) || { draw: () => false };
        const canvas = document.getElementById('gameCanvas');
        const ctx = canvas.getContext('2d');
        const gameWrapper = document.getElementById('gameWrapper');
        const gameContainer = document.getElementById('gameContainer');
        const touchControls = document.getElementById('touchControls');
        const pauseOverlay = document.getElementById('pauseOverlay');
        const phoneHint = document.getElementById('phoneHint');
        const floatingNav = document.getElementById('floatingNav');
        const brandChip = document.getElementById('brandChip');
        const cabinetDecor = document.getElementById('cabinetDecor');
        const mascotMonkeyBody = document.getElementById('mascotMonkeyBody');
        const mascotMonkeyCaption = document.getElementById('mascotMonkeyCaption');
        const mascotAlienBody = document.getElementById('mascotAlienBody');
        const mascotAlienCaption = document.getElementById('mascotAlienCaption');
        const bossHud = document.getElementById('bossHud');
        const comboHud = document.getElementById('comboHud');
        const bnnTickerContent = document.getElementById('bnnTickerContent');
        const startScreen = document.getElementById('startScreen');
        const gameOverScreen = document.getElementById('gameOverScreen');
        const levelScreen = document.getElementById('levelScreen');
        const bossRewardScreen = document.getElementById('bossRewardScreen');
        const operatorMenu = document.getElementById('operatorMenu');
        const endingSequenceScreen = document.getElementById('endingSequenceScreen');
        const initialsEntryScreen = document.getElementById('initialsEntryScreen');
        const levelTextElement = document.getElementById('levelText');
        const levelSubtextElement = document.getElementById('levelSubtext');
        const audioButton = document.getElementById('audioBtn');
        const hapticsButton = document.getElementById('hapticsBtn');
        const shakeButton = document.getElementById('shakeBtn');
        const pauseAudioButton = document.getElementById('pauseAudioBtn');
        const pauseHapticsButton = document.getElementById('pauseHapticsBtn');
        const pauseShakeButton = document.getElementById('pauseShakeBtn');
        const insertCoinButton = document.getElementById('insertCoinBtn');
        const creditHud = document.getElementById('creditHud');
        const creditDisplay = document.getElementById('creditDisplay');
        const coinDisplay = document.getElementById('coinDisplay');
        const creditSignal = document.getElementById('creditSignal');
        const screenFlashOverlay = document.getElementById('screenFlashOverlay');
        const bossVisualOverlay = document.getElementById('bossVisualOverlay');
        const leaderboardRows = document.getElementById('leaderboardRows');
        const attractCrawlText = document.getElementById('attractCrawlText');
        const reviewStars = document.getElementById('reviewStars');
        const reviewQuote = document.getElementById('reviewQuote');
        const reviewByline = document.getElementById('reviewByline');
        const operatorDiagnostics = document.getElementById('operatorDiagnostics');
        const opInvincibleButton = document.getElementById('opInvincibleBtn');
        const opArsenalButton = document.getElementById('opArsenalBtn');
        const opMonkeyModeButton = document.getElementById('opMonkeyModeBtn');
        const opSkipButton = document.getElementById('opSkipBtn');
        const opAudioButton = document.getElementById('opAudioBtn');
        const opHapticsButton = document.getElementById('opHapticsBtn');
        const opShakeButton = document.getElementById('opShakeBtn');
        const opEndlessCreditsButton = document.getElementById('opEndlessCreditsBtn');
        const opMascotPartyButton = document.getElementById('opMascotPartyBtn');
        const opCreditButton = document.getElementById('opCreditBtn');
        const opTitleButton = document.getElementById('opTitleBtn');
        const operatorCloseButton = document.getElementById('operatorCloseBtn');
        const bossRewardArt = document.getElementById('bossRewardArt');
        const bossRewardStamp = document.getElementById('bossRewardStamp');
        const bossRewardFlavor = document.getElementById('bossRewardFlavor');
        const continueBossButton = document.getElementById('continueBossButton');
        const endingArt = document.getElementById('endingArt');
        const endingStamp = document.getElementById('endingStamp');
        const endingTitle = document.getElementById('endingTitle');
        const endingSubtitle = document.getElementById('endingSubtitle');
        const endingCreditsRoll = document.getElementById('endingCreditsRoll');
        const postCreditsCard = document.getElementById('postCreditsCard');
        const postCreditsTitle = document.getElementById('postCreditsTitle');
        const postCreditsText = document.getElementById('postCreditsText');
        const endingAdvanceButton = document.getElementById('endingAdvanceBtn');

        const BASE_WIDTH = 800;
        const BASE_HEIGHT = 600;
        const CABINET_WIDTH = 896;
        const CABINET_HEIGHT = 792;
        const HIGH_SCORE_KEY = 'bss-monkey-highscores-v1';
        const AUDIO_PREF_KEY = 'bss-monkey-audio-enabled';
        const HAPTICS_PREF_KEY = 'bss-monkey-haptics-enabled';
        const SHAKE_PREF_KEY = 'bss-monkey-shake-enabled';
        const FINAL_BOSS_LEVEL = 15;
        const PHONE_HINT_DISMISS_MS = 5000;
        const hasTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
        const keys = {};
        let canvasDrag = null;
        let tapShotUntil = 0;
        const isReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const INITIAL_LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
        const actionBindings = new WeakSet();

        let phoneHintTimer = null;
        let phoneHintShownOnce = false;
        let phoneHintDismissed = false;

        const difficultyPresets = {
            easy: {
                label: 'Banana Break',
                desc: 'Easy // extra life cushion, kinder drops, softer boss paperwork.',
                startLives: 4,
                alienSpeedMult: 0.88,
                powerupChanceMult: 1.28,
                absurdDropChanceMult: 1.15,
                hazardChanceMult: 0.68,
                bossHpMult: 0.84,
                bossAttackMult: 0.88,
                comboWindowMs: 2400,
                scoreMult: 0.95,
                pityDropOnLifeLoss: true,
                comboThreshold: 85,
            },
            normal: {
                label: 'Monkey Business',
                desc: 'Normal // standard B$S nonsense calibration with full slapstick liability.',
                startLives: 3,
                alienSpeedMult: 1,
                powerupChanceMult: 1,
                absurdDropChanceMult: 1,
                hazardChanceMult: 1,
                bossHpMult: 1,
                bossAttackMult: 1,
                comboWindowMs: 2000,
                scoreMult: 1,
                pityDropOnLifeLoss: false,
                comboThreshold: 100,
            },
            hard: {
                label: 'Potassium Crisis',
                desc: 'Hard // faster waves, meaner bosses, juicier points, fewer apologies.',
                startLives: 2,
                alienSpeedMult: 1.18,
                powerupChanceMult: 0.9,
                absurdDropChanceMult: 0.96,
                hazardChanceMult: 1.35,
                bossHpMult: 1.34,
                bossAttackMult: 1.2,
                comboWindowMs: 1600,
                scoreMult: 1.3,
                pityDropOnLifeLoss: false,
                comboThreshold: 110,
            },
        };

        let difficulty = localStorage.getItem('bss-monkey-difficulty') || 'normal';
        if (!difficultyPresets[difficulty]) difficulty = 'normal';

        const monkey = {
            x: 370,
            y: 520,
            width: 60,
            height: 60,
            speed: 7,
            throwCooldown: 0,
            throwRate: 300,
            bananaSpeed: 12,
            powerups: {
                double: false,
                triple: false,
                rapid: false,
                range: false,
                doubleMonkey: false,
                gun: false,
                bazooka: false,
            },
        };

        let secondMonkey = { x: 430, active: false };

        let gameRunning = false;
        let paused = false;
        let score = 0;
        let level = 1;
        let lives = difficultyPresets[difficulty].startLives;
        let levelTransition = false;
        let lastTime = 0;
        let tickerTimer = 0;
        let currentTickerIndex = 0;
        let boss = null;
        let bossAttacks = [];
        let bossPuddles = [];
        let bossRewardPending = null;

        let aliens = [];
        let formationClock = 0;
        const waveParam = new URLSearchParams(location.search).get('wave');
        const waveSeed = waveParam !== null && /^\d{1,10}$/.test(waveParam) ? Number(waveParam) >>> 0 : 0;
        function formationSample(index) {
            let value = (waveSeed + Math.imul(index + 1, 0x9e3779b9)) >>> 0;
            value = Math.imul(value ^ (value >>> 16), 0x21f0aaad);
            value = Math.imul(value ^ (value >>> 15), 0x735a2d97);
            return ((value ^ (value >>> 15)) >>> 0) / 4294967296;
        }
        let bananas = [];
        let groundBananas = [];
        let particles = [];
        let powerups = [];
        let explosions = [];
        let absurdDrops = [];
        let floatingTexts = [];
        let bgShapes = [];
        let bgTime = 0;

        const sillyFX = {
            turbo: 0,
            jam: 0,
            invert: 0,
            confetti: 0,
            bananaRain: 0,
            shake: 0,
        };

        const combo = {
            count: 0,
            timer: 0,
            pressure: 0,
            best: 0,
        };

        const powerupTimers = {};

        const MAX_ABSURD_DROPS = hasTouch ? 18 : 30;
        const MAX_FLOAT_TEXTS = hasTouch ? 8 : 14;
        const TICKER_CHANGE_INTERVAL = 8000;

        let alienDirection = 1;
        let alienSpeed = 0.5;
        let alienMoveTimer = 0;

        const bgThemes = [
            { type: 'triangles', colors: ['#1a0a3e', '#2a1a4e', '#0a1a3e'], accent: '#4a2a7e' },
            { type: 'hexagons', colors: ['#0a2a1a', '#1a3a2a', '#0a3a2a'], accent: '#2a6a4a' },
            { type: 'circles', colors: ['#2a0a1a', '#3a1a2a', '#2a1a2a'], accent: '#6a2a4a' },
            { type: 'diamonds', colors: ['#1a1a0a', '#2a2a1a', '#2a1a0a'], accent: '#5a5a2a' },
            { type: 'spiral', colors: ['#0a1a2a', '#1a2a3a', '#0a2a3a'], accent: '#3a5a7a' },
            { type: 'squares', colors: ['#1a0a2a', '#2a1a3a', '#1a1a3a'], accent: '#5a3a7a' },
            { type: 'stars', colors: ['#0a0a2a', '#1a1a3a', '#0a1a2a'], accent: '#4a4a8a' },
            { type: 'vortex', colors: ['#1a0a1a', '#2a1a2a', '#1a1a2a'], accent: '#6a3a6a' },
        ];

        const announcerLines = {
            levelStart: [
                'Level up! Time to make some cosmic compost!',
                'Wave incoming! Prepare for maximum potassium deployment!',
                'Blue Snake Studios reminds you that throwing fruit is now mandatory.',
                'New level! The aliens remain tragically underqualified.',
            ],
            bossIntro: [
                'Boss level! The paperwork has become hostile!',
                'A manager has arrived. This is never good.',
                'Maximum absurdity approaching. Tighten your banana grip.',
            ],
            bossMeltdown: [
                'Humiliation threshold exceeded! The boss is spiraling!',
                'Boss meltdown! File this under emotional damage!',
                'You embarrassed them on galactic television! Hit the weak spot!',
            ],
            bossDown: [
                'Boss defeated! Blue Snake Studios will deny all involvement.',
                'They folded under pressure. Specifically potassium pressure.',
                'Manager neutralized. Fruitkind survives another audit.',
            ],
            bossPressure: [
                'Boss integrity falling! The nonsense is getting expensive!',
                'The boss is cracking! Keep the pressure unethical!',
                'Structural embarrassment detected! Finish the job!',
            ],
            bossCue: {
                inspector: [
                    'Inspector attack! The clipboard is fully weaponized!',
                    'Audit stamp incoming! Please panic in neat lines!',
                ],
                sobzilla: [
                    'Sobzilla is crying on company time! Watch the tear lanes!',
                    'Weaponized tears incoming. Moisturize if you survive.',
                ],
                embargo: [
                    'Embargo sweep! The cargo doors are doing crimes again!',
                    'Mothership sweep incoming! That crate is not symbolic!',
                ],
            },
            powerup: [
                'Powerup acquired! You are now a regulated menace.',
                'New toy! This will age terribly for the aliens.',
                'Upgrade secured. The banana economy is booming.',
            ],
            combo: [
                'Combo building! Keep the nonsense airborne!',
                'Potassium pressure rising! Stay unreasonably effective!',
                'Now we are chain-reaction shopping. Do not stop.',
            ],
            nearDeath: [
                'One life left! The monkey is now operating on pure spite!',
                'Near death! This is where legends and paperwork diverge!',
                'Red alert! Fruitkind is hanging by a peel!',
            ],
            coin: [
                'Credit accepted. The cabinet hungers for spectacle.',
                'Coin inserted. Blue Snake Studios thanks you for the fake economy.',
                'Another credit! The arcade gods are pleased.',
            ],
            coinComped: [
                'B$S has comped a credit. Try not to waste the generosity.',
                'House credit deployed. Please make it funny.',
            ],
            lifeLost: [
                'Ouch. That was legally categorized as monkey negligence.',
                'Life lost! Shake it off before the boss notices.',
                'Critical potassium failure. Please remain dramatic.',
            ],
            pause: [
                'Game paused. The emergency broadcast is buffering.',
                'Hold everything. Fruitkind requests a short recess.',
            ],
            unpause: [
                'Resume! Return to the banana-powered consequences.',
                'Broadcast restored. Continue the nonsense.',
            ],
            bazooka: [
                'KABOOM! That was less a banana and more a policy statement.',
                'Explosive fruit deployed. Legal is panicking.',
            ],
            achievement: [
                'ACHIEVEMENT UNLOCKED: {title}',
                'B$S CERTIFIED NONSENSE: {title}',
                'AWARDED: {title}',
            ],
        };

        const bnnTickerLines = [
            'B$S // BREAKING: Aliens continue slipping in markets with weak oversight. 🍌',
            'B$S // WEATHER: Heavy banana showers and moderate humiliation expected tonight. 🌌',
            'B$S // COMMERCE: Potassium futures remain irrationally bullish. 📈',
            'B$S // SPORT: Monkey improves record to undefeated against paperwork-heavy invaders. 🏆',
            'B$S // LIFESTYLE: Experts recommend peeling before throwing for optimal scandal. ⚠️',
            'B$S // CULTURE: Blue Snake Studios denies creating this crisis and also takes full credit. 🐍',
            'B$S // HEALTH: Doctors confirm daily banana intake may repel middle management from space. 🩺',
            'B$S // ECONOMY: Fruitkind remains volatile, but morale is surprisingly high. 💹',
        ];

        const levelSubtexts = [
            'The first wave is always the most polite. Do not trust them.',
            'They brought friends and exactly zero self-awareness.',
            'Things are escalating in a way HR specifically warned about.',
            'Cosmic winds are high. So is the alien complaint volume.',
            'Boss level. A manager has entered the war zone with clipboards.',
            'Back to business. The survivors look rattled.',
            'The invaders are now improvising. That is not reassuring.',
            'Maximum density. Minimum dignity. Keep swinging.',
            'The galaxy is watching and frankly loving the mess.',
            'Boss level. Tears and invoices are expected.',
            'Pure, unlicensed nonsense. Blue Snake Studios feels great about it.',
        ];

        const gameOverSubtitles = [
            'The cosmos weeps for your potassium deficiency.',
            'Your monkey business has been terminated. Try again?',
            'The aliens are celebrating. Their dancing is embarrassing.',
            'You have been reassigned to desk duty in the fruit mines.',
            'A noble effort, but space remains aggressively litigious.',
        ];

        const bossProfiles = [
            {
                kind: 'inspector',
                name: 'Galactic Produce Inspector',
                stateLabel: 'Humiliation Required',
                subtitle: 'A clipboard-driven tyrant from the Department of Unripe Enforcement.',
                color: '#ffd24a',
                accent: '#ff8f1f',
                baseHp: 180,
                baseHumiliation: 120,
                moveSpeed: 2.3,
                attackEvery: 2350,
                summonEvery: 2900,
                attackWidth: 118,
                warningMs: 880,
                attackSpeed: 13,
            },
            {
                kind: 'sobzilla',
                name: 'Admiral Sobzilla',
                stateLabel: 'Tantrum Meter',
                subtitle: 'A crying warlord weaponizing tears and impossible neediness.',
                color: '#6ff2ff',
                accent: '#79a6ff',
                baseHp: 250,
                baseHumiliation: 150,
                moveSpeed: 2.0,
                attackEvery: 2050,
                summonEvery: 2550,
                attackWidth: 92,
                warningMs: 720,
                attackSpeed: 11,
            },
            {
                kind: 'embargo',
                name: 'Banana Embargo Mothership',
                stateLabel: 'Cargo Shame',
                subtitle: 'A bureaucratic dreadnought with lanes full of confiscation crates.',
                color: '#ff6c8c',
                accent: '#ffb347',
                baseHp: 340,
                baseHumiliation: 185,
                moveSpeed: 1.8,
                attackEvery: 1850,
                summonEvery: 2300,
                attackWidth: 150,
                warningMs: 980,
                attackSpeed: 16,
            },
        ];

        const absurdDropCatalog = [
            { bucket: 'helpful', name: 'Energy Drink', emoji: '🥤', color: '#00ff88', behavior: 'wobble', effect: 'turbo', points: 80, description: 'A sugary boost! You feel legally faster.' },
            { bucket: 'helpful', name: 'Turbo Sneakers', emoji: '👟', color: '#00ff88', behavior: 'zigzag', effect: 'turbo', points: 90, description: 'Powered by adrenaline and suspect engineering.' },
            { bucket: 'helpful', name: 'Golden Banana', emoji: '🍌', color: '#ffd700', behavior: 'spiral', effect: 'bananaRain', points: 140, description: 'The legendary fruit. Deliciously overqualified.' },
            { bucket: 'helpful', name: 'Disco Ball', emoji: '🪩', color: '#00ffff', behavior: 'drift', effect: 'confetti', points: 110, description: 'It is party time whether you consent or not.' },
            { bucket: 'mischief', name: 'Left Sock of Chaos', emoji: '🧦', color: '#ff00ff', behavior: 'wobble', effect: 'invert', points: 120, description: 'Swaps left and right because it can.' },
            { bucket: 'mischief', name: 'Sticky Jam Jar', emoji: '🍯', color: '#ffaa00', behavior: 'parachute', effect: 'jam', points: 120, description: 'Great on toast. Bad for warfare.' },
            { bucket: 'mischief', name: 'Earthquake Button', emoji: '🧨', color: '#ff6b6b', behavior: 'meteor', effect: 'shake', points: 150, description: 'Mostly rude, occasionally hilarious.' },
            { bucket: 'hazard', name: 'Cartoon Anvil', emoji: '🧱', color: '#ff4444', behavior: 'meteor', isHazard: true, points: 0, description: 'Guaranteed to ruin your day.' },
            { bucket: 'hazard', name: 'Falling Piano', emoji: '🎹', color: '#ff4444', behavior: 'meteor', isHazard: true, points: 0, description: 'Classical music with impact damage.' },
            { bucket: 'hazard', name: 'Angry Cactus', emoji: '🌵', color: '#ff4444', behavior: 'meteor', isHazard: true, points: 0, description: 'Spiky, furious, and plummeting from orbit.' },
            { bucket: 'harmless', name: 'Rubber Chicken', emoji: '🐔', color: '#ffd700', behavior: 'wobble', points: 100, description: 'Squeaks upon collection. Pure morale.' },
            { bucket: 'harmless', name: 'Whoopee Cushion', emoji: '💨', color: '#ffd700', behavior: 'bounce', points: 110, description: 'The sound of strategic disrespect.' },
            { bucket: 'harmless', name: 'Pizza Slice', emoji: '🍕', color: '#ff9500', behavior: 'drift', points: 105, description: 'A delicious distraction from cosmic law.' },
            { bucket: 'harmless', name: 'Mystery Donut', emoji: '🍩', color: '#ff69b4', behavior: 'spiral', points: 115, description: 'Glazed with the tears of defeated invaders.' },
            { bucket: 'harmless', name: 'Screaming Goat', emoji: '🐐', color: '#00bfff', behavior: 'wobble', points: 110, description: 'No gameplay value beyond vibes. Still worth points.' },
            { bucket: 'harmless', name: 'Tiny UFO', emoji: '🛸', color: '#7fff00', behavior: 'spiral', points: 120, description: 'A lost intern craft full of regret.' },
            { bucket: 'harmless', name: 'Glitter Bomb', emoji: '✨', color: '#00ffff', behavior: 'parachute', points: 110, description: 'Everything is sparkly now. Everything.' },
            { bucket: 'harmless', name: 'Bread Slapper', emoji: '🍞', color: '#ffd700', behavior: 'zigzag', points: 95, description: 'A slice of bread with authority issues.' },
            { bucket: 'harmless', name: 'Forbidden Pineapple', emoji: '🍍', color: '#ffd700', behavior: 'spiral', points: 120, description: 'Do not ask why it is forbidden.' },
            { bucket: 'harmless', name: 'Cheese Wheel', emoji: '🧀', color: '#ff9500', behavior: 'bounce', points: 110, description: 'Aged to perfection and mildly aggressive.' },
            { bucket: 'harmless', name: 'Clown Shoe', emoji: '👞', color: '#ff69b4', behavior: 'slinky', points: 110, description: 'Oversized and deeply committed to the bit.' },
            { bucket: 'harmless', name: 'Banana Peel', emoji: '🍌', color: '#ffe135', behavior: 'parachute', points: 90, groundEffect: 'peel', description: 'The classic trap. Dignity evaporates on contact.' },
            { bucket: 'harmless', name: 'Soap Bar', emoji: '🧼', color: '#00ffff', behavior: 'drift', points: 95, groundEffect: 'peel', description: 'Slippery even in vacuum conditions.' },
            { bucket: 'harmless', name: 'Skateboard', emoji: '🛹', color: '#00ff88', behavior: 'zigzag', points: 110, groundEffect: 'peel', description: 'The aliens remain terrible at this.' },
            { bucket: 'harmless', name: 'Pocket Crab', emoji: '🦀', color: '#ff6b6b', behavior: 'slinky', points: 115, description: 'He pinches, but he means well.' },
            { bucket: 'harmless', name: 'Wizard Frog', emoji: '🐸', color: '#7fff00', behavior: 'wobble', points: 110, description: 'Magical support from the swamp division.' },
            { bucket: 'harmless', name: 'Space Burrito', emoji: '🌯', color: '#00bfff', behavior: 'drift', points: 110, description: 'Contains beans and possibly a singularity.' },
            { bucket: 'harmless', name: 'Uncanny Mask', emoji: '🎭', color: '#ff69b4', behavior: 'spiral', points: 130, description: 'Stares into your soul and pays you for it.' },
            { bucket: 'harmless', name: 'The Answer (42)', emoji: '❓', color: '#9370db', behavior: 'spiral', points: 420, description: 'The answer to the ultimate question. Apparently worth points.' },
        ];

        const achievements = {
            firstPeel: false,
            doubleKill: false,
            tripleKill: false,
            bazookaBlast: false,
            bossBeat: false,
        };

        let highScores = loadHighScores();

        const audioState = {
            enabled: loadBooleanSetting(AUDIO_PREF_KEY, true),
            unlocked: false,
            context: null,
            masterGain: null,
            musicGain: null,
            sfxGain: null,
            noiseBuffer: null,
            lastShotTime: 0,
            musicTimer: 0,
            musicStep: 0,
            musicMode: 'idle',
        };

        const hapticState = {
            enabled: loadBooleanSetting(HAPTICS_PREF_KEY, hasTouch),
            lastButton: 0,
            lastShot: 0,
            lastHit: 0,
        };

        const visualState = {
            shakeEnabled: loadBooleanSetting(SHAKE_PREF_KEY, true),
        };

        const attractState = {
            active: false,
            raf: 0,
            lastTime: 0,
            monkeyX: 112,
            monkeyDir: 1,
            shotTimer: 260,
            phase: 0,
            aliens: [],
            bananas: [],
            particles: [],
            panelIndex: 0,
            panelTimer: 0,
            reviewIndex: 0,
        };

        const initialsState = {
            active: false,
            index: 0,
            letters: ['B', 'S', 'S'],
            pendingScore: 0,
            pendingDifficulty: 'normal',
        };

        const creditsState = {
            credits: 1,
            inserted: 7,
            starts: 0,
        };

        const announcerState = {
            bossCueCooldown: 0,
        };

        const cheats = {
            invincible: false,
            endlessCredits: false,
            mascotParty: false,
        };

        const operatorState = {
            open: false,
            resumeOnClose: false,
            holdTimer: null,
            fps: 60,
        };

        const mascotState = {
            mood: 'idle',
            timer: 0,
        };

        const endingState = {
            active: false,
            finalBoss: null,
            stingerRevealed: false,
            timeoutId: null,
        };

        const flashState = {
            alpha: 0,
            duration: 0,
            timer: 0,
            color: '255,255,255',
            blend: 'screen',
        };

        const cabinetReviews = [
            {
                stars: '★★★★★',
                quote: '"The only cabinet brave enough to combine alien warfare, potassium futures, and public humiliation."',
                byline: 'Potassium Weekly // 11 Bananas out of 10',
            },
            {
                stars: '★★★★★',
                quote: '"A deeply irresponsible amount of fun. We lost three hours and one sense of dignity."',
                byline: 'Joystick Crime Review // Cabinet of the Month',
            },
            {
                stars: '★★★★☆',
                quote: '"The bosses cry, the monkey thrives, and accounting still has questions."',
                byline: 'Blue Snack Quarterly // Recommended by snack scientists',
            },
        ];

        function getPreset() {
            return difficultyPresets[difficulty];
        }

        function loadBooleanSetting(key, fallback) {
            try {
                const raw = localStorage.getItem(key);
                if (raw === null) return fallback;
                return raw === 'true';
            } catch (error) {
                return fallback;
            }
        }

        function saveBooleanSetting(key, value) {
            try {
                localStorage.setItem(key, String(value));
            } catch (error) {
                console.warn('Failed to save Monkey Invaders setting:', error);
            }
        }

        function sanitizeInitials(initials) {
            const cleaned = String(initials || '')
                .toUpperCase()
                .replace(/[^A-Z]/g, '')
                .slice(0, 3);
            return (cleaned + 'BSS').slice(0, 3);
        }

        function normalizeRecord(value) {
            if (typeof value === 'number') {
                return { score: value, initials: value > 0 ? 'BSS' : '---' };
            }
            if (value && typeof value === 'object') {
                const scoreValue = Number(value.score) || 0;
                return {
                    score: scoreValue,
                    initials: scoreValue > 0 ? sanitizeInitials(value.initials || 'BSS') : '---',
                };
            }
            return { score: 0, initials: '---' };
        }

        function setCabinetState(state) {
            document.body.dataset.cabinet = state;
        }

        function updateMobileCabinetMode() {
            const compact = hasTouch && (window.innerWidth < 920 || window.innerHeight < 760);
            document.body.dataset.mobileCompact = compact ? 'true' : 'false';
        }

        function resolveCabinetState() {
            if (endingState.active || bossRewardPending) return 'reward';
            if (paused || operatorState.open) return 'pause';
            if (boss) return 'boss';
            if (gameRunning) return 'game';
            return 'title';
        }

        function updateCreditUI() {
            if (creditHud) creditHud.textContent = `Credits ${String(creditsState.credits).padStart(2, '0')}`;
            if (creditDisplay) creditDisplay.textContent = `Credits ${String(creditsState.credits).padStart(2, '0')}`;
            if (coinDisplay) coinDisplay.textContent = `Coins ${String(creditsState.inserted).padStart(2, '0')}`;
            if (creditSignal) {
                creditSignal.textContent = creditsState.credits > 0
                    ? `Starts ${String(creditsState.starts).padStart(2, '0')}`
                    : 'B$S House Credit Ready';
            }
        }

        function getDefaultMascotMood() {
            if (endingState.active) return 'celebrate';
            if (operatorState.open) return 'cheat';
            if (boss) return 'alarm';
            if (gameRunning && !paused) return 'hype';
            if (!gameRunning && startScreen.style.display !== 'none') return 'attract';
            if (paused) return 'idle';
            return 'idle';
        }

        function renderMascots() {
            if (!cabinetDecor) return;
            const mood = mascotState.mood;
            cabinetDecor.dataset.mood = mood;
            const states = {
                idle: { monkey: '🐵', monkeyCaption: 'B$S Hero', alien: '👽', alienCaption: 'Panic Intern' },
                attract: { monkey: '🎮', monkeyCaption: 'Press Start', alien: '🛸', alienCaption: 'Demo Panic' },
                hype: { monkey: '💪', monkeyCaption: 'Banana Ready', alien: '😵', alienCaption: 'System Overwhelmed' },
                alarm: { monkey: '😤', monkeyCaption: 'Boss Time', alien: '🚨', alienCaption: 'Red Alert' },
                celebrate: { monkey: '🏆', monkeyCaption: 'Fruitkind Wins', alien: '🫠', alienCaption: 'Career Ended' },
                pain: { monkey: '🙈', monkeyCaption: 'That Hurt', alien: '😬', alienCaption: 'Not Helping' },
                sad: { monkey: '😵', monkeyCaption: 'Retry Soon', alien: '😈', alienCaption: 'Tiny Victory' },
                cheat: { monkey: '🕶️', monkeyCaption: 'Operator Mode', alien: '🤖', alienCaption: 'Diagnostics' },
            };
            const current = states[mood] || states.idle;
            if (mascotMonkeyBody) mascotMonkeyBody.textContent = current.monkey;
            if (mascotMonkeyCaption) mascotMonkeyCaption.textContent = current.monkeyCaption;
            if (mascotAlienBody) mascotAlienBody.textContent = current.alien;
            if (mascotAlienCaption) mascotAlienCaption.textContent = current.alienCaption;
        }

        function setMascotMood(mood, duration = 0) {
            mascotState.mood = mood;
            mascotState.timer = duration;
            renderMascots();
        }

        function updateMascotMood(dt) {
            if (cheats.mascotParty) {
                setMascotMood('celebrate', 150);
                return;
            }
            if (mascotState.timer > 0) {
                mascotState.timer -= dt;
                if (mascotState.timer > 0) return;
            }
            const defaultMood = getDefaultMascotMood();
            if (mascotState.mood !== defaultMood) {
                mascotState.mood = defaultMood;
                renderMascots();
            }
        }

        function paintOperatorButton(button, enabled, onLabel, offLabel, accent = false) {
            if (!button) return;
            button.textContent = enabled ? onLabel : offLabel;
            button.classList.toggle('is-off', !enabled);
            button.classList.toggle('is-accent', accent && enabled);
        }

        function updateOperatorMenu() {
            paintOperatorButton(opInvincibleButton, cheats.invincible, 'Invincible On', 'Invincible Off', true);
            paintOperatorButton(opAudioButton, audioState.enabled, 'Sound On', 'Sound Off', true);
            paintOperatorButton(opHapticsButton, hapticState.enabled, 'Haptics On', 'Haptics Off');
            paintOperatorButton(opShakeButton, visualState.shakeEnabled, 'Shake On', 'Shake Off');
            paintOperatorButton(opEndlessCreditsButton, cheats.endlessCredits, 'Endless Credits On', 'Endless Credits Off', true);
            paintOperatorButton(opMascotPartyButton, cheats.mascotParty, 'Mascot Party On', 'Mascot Party Off');
            if (operatorDiagnostics) {
                operatorDiagnostics.innerHTML = [
                    ['State', gameRunning ? (boss ? 'Boss Fight' : paused ? 'Paused' : 'Live Run') : endingState.active ? 'Ending' : 'Attract'],
                    ['Level', String(level)],
                    ['Lives', String(lives)],
                    ['Score', formatScore(score)],
                    ['Boss', boss ? boss.name : 'None'],
                    ['Credits', String(creditsState.credits).padStart(2, '0')],
                    ['Cabinet', document.body.dataset.cabinet || 'title'],
                    ['FPS', `${operatorState.fps.toFixed(0)} hz`],
                ].map(([label, value]) => `
                    <div class="diag-item">
                        <span>${label}</span>
                        <strong>${value}</strong>
                    </div>
                `).join('');
            }
        }

        function openOperatorMenu() {
            if (operatorState.open) return;
            operatorState.resumeOnClose = gameRunning && !paused && !levelTransition && !bossRewardPending && !endingState.active;
            if (operatorState.resumeOnClose) pauseGame(true);
            operatorState.open = true;
            operatorMenu.style.display = 'flex';
            setMascotMood('cheat', 1200);
            updateOperatorMenu();
            setCabinetState('pause');
        }

        function closeOperatorMenu(suppressResume = false) {
            if (!operatorState.open) return;
            operatorState.open = false;
            operatorMenu.style.display = 'none';
            if (operatorState.resumeOnClose && !suppressResume && gameRunning) {
                operatorState.resumeOnClose = false;
                unpauseGame();
                return;
            }
            operatorState.resumeOnClose = false;
            setCabinetState(resolveCabinetState());
            renderMascots();
        }

        function updateAttractPanels() {
            const panels = Array.from(document.querySelectorAll('.attract-panel'));
            const dots = Array.from(document.querySelectorAll('.attract-dot'));
            panels.forEach((panel, index) => {
                panel.classList.toggle('active', index === attractState.panelIndex);
            });
            dots.forEach((dot, index) => {
                dot.classList.toggle('active', index === attractState.panelIndex);
            });
            const review = cabinetReviews[attractState.reviewIndex % cabinetReviews.length];
            if (reviewStars) reviewStars.textContent = review.stars;
            if (reviewQuote) reviewQuote.textContent = review.quote;
            if (reviewByline) reviewByline.textContent = review.byline;
        }

        function cycleAttractPanel(dt) {
            if (!attractState.active || startScreen.style.display === 'none') return;
            attractState.panelTimer -= dt;
            if (attractState.panelTimer > 0) return;
            attractState.panelIndex = (attractState.panelIndex + 1) % 3;
            if (attractState.panelIndex === 1) {
                attractState.reviewIndex = (attractState.reviewIndex + 1) % cabinetReviews.length;
            }
            attractState.panelTimer = 4200;
            updateAttractPanels();
        }

        function triggerScreenFlash(color = '255,255,255', alpha = 0.6, duration = 220, blend = 'screen') {
            flashState.color = color;
            flashState.alpha = alpha;
            flashState.duration = duration;
            flashState.timer = duration;
            flashState.blend = blend;
            updateScreenFlash(0);
        }

        function updateScreenFlash(dt) {
            if (!screenFlashOverlay) return;
            if (flashState.timer > 0) {
                flashState.timer = Math.max(0, flashState.timer - dt);
            }
            const progress = flashState.duration > 0 ? flashState.timer / flashState.duration : 0;
            screenFlashOverlay.style.opacity = String(Math.max(0, progress * flashState.alpha));
            screenFlashOverlay.style.mixBlendMode = flashState.blend;
            screenFlashOverlay.style.background = `radial-gradient(circle at 50% 42%, rgba(${flashState.color}, ${0.18 + progress * 0.5}), transparent 38%), linear-gradient(180deg, rgba(${flashState.color}, ${0.12 + progress * 0.35}), rgba(${flashState.color}, 0))`;
        }

        function loadHighScores() {
            const defaults = {
                easy: { score: 0, initials: '---' },
                normal: { score: 0, initials: '---' },
                hard: { score: 0, initials: '---' },
            };
            try {
                const raw = localStorage.getItem(HIGH_SCORE_KEY);
                if (!raw) return defaults;
                const parsed = JSON.parse(raw);
                return {
                    easy: normalizeRecord(parsed.easy),
                    normal: normalizeRecord(parsed.normal),
                    hard: normalizeRecord(parsed.hard),
                };
            } catch (error) {
                console.warn('Failed to load Monkey Invaders high scores:', error);
                return defaults;
            }
        }

        function paintToggleButton(button, enabled, onLabel, offLabel, accent = false) {
            if (!button) return;
            button.textContent = enabled ? onLabel : offLabel;
            button.classList.toggle('is-off', !enabled);
            button.classList.toggle('is-accent', accent && enabled);
        }

        function updateSettingButtons() {
            paintToggleButton(audioButton, audioState.enabled, 'Sound On', 'Sound Off', true);
            paintToggleButton(hapticsButton, hapticState.enabled, 'Haptics On', 'Haptics Off');
            paintToggleButton(shakeButton, visualState.shakeEnabled, 'Shake On', 'Shake Off');
            paintToggleButton(pauseAudioButton, audioState.enabled, 'Sound On', 'Sound Off', true);
            paintToggleButton(pauseHapticsButton, hapticState.enabled, 'Haptics On', 'Haptics Off');
            paintToggleButton(pauseShakeButton, visualState.shakeEnabled, 'Shake On', 'Shake Off');
            paintOperatorButton(opAudioButton, audioState.enabled, 'Sound On', 'Sound Off', true);
            paintOperatorButton(opHapticsButton, hapticState.enabled, 'Haptics On', 'Haptics Off');
            paintOperatorButton(opShakeButton, visualState.shakeEnabled, 'Shake On', 'Shake Off');
            paintOperatorButton(opEndlessCreditsButton, cheats.endlessCredits, 'Endless Credits On', 'Endless Credits Off', true);
            paintOperatorButton(opMascotPartyButton, cheats.mascotParty, 'Mascot Party On', 'Mascot Party Off');
            paintOperatorButton(opInvincibleButton, cheats.invincible, 'Invincible On', 'Invincible Off', true);
            updateOperatorMenu();
        }

        async function toggleAudioSetting() {
            triggerHaptic('button');
            const turningOn = !audioState.enabled;
            if (!turningOn) {
                playUiBlip();
            }
            audioState.enabled = !audioState.enabled;
            saveBooleanSetting(AUDIO_PREF_KEY, audioState.enabled);
            if (audioState.enabled) {
                await ensureAudio();
                if (audioState.masterGain && audioState.context) {
                    audioState.masterGain.gain.setTargetAtTime(0.92, audioState.context.currentTime, 0.01);
                }
                playUiBlip();
            } else if (audioState.masterGain && audioState.context) {
                audioState.masterGain.gain.setTargetAtTime(0.0001, audioState.context.currentTime, 0.02);
            }
            updateSettingButtons();
        }

        async function toggleHapticsSetting() {
            await ensureAudio();
            hapticState.enabled = !hapticState.enabled;
            saveBooleanSetting(HAPTICS_PREF_KEY, hapticState.enabled);
            if (hapticState.enabled) triggerHaptic('button');
            playUiBlip();
            updateSettingButtons();
        }

        async function toggleShakeSetting() {
            await ensureAudio();
            visualState.shakeEnabled = !visualState.shakeEnabled;
            saveBooleanSetting(SHAKE_PREF_KEY, visualState.shakeEnabled);
            playUiBlip();
            triggerHaptic('button');
            updateSettingButtons();
        }

        async function insertCoin(comped = false) {
            await ensureAudio();
            if (!comped) {
                creditsState.credits += 1;
                creditsState.inserted += 1;
                playCoinSound();
                triggerHaptic('button');
                announce('coin');
                addFloatingText(canvas.width / 2, canvas.height * 0.32, 'CREDIT ADDED', '#ffd24a', 1100, 18, 0);
            } else {
                creditsState.credits += 1;
                announce('coin', { comped: true });
                addFloatingText(canvas.width / 2, canvas.height * 0.32, 'B$S HOUSE CREDIT', '#8cc0ff', 1200, 18, 0);
            }
            setMascotMood('hype', 900);
            updateCreditUI();
        }

        async function consumeCreditForStart() {
            if (cheats.endlessCredits) {
                creditsState.starts += 1;
                updateCreditUI();
                return;
            }
            if (creditsState.credits <= 0) {
                await insertCoin(true);
            }
            creditsState.credits = Math.max(0, creditsState.credits - 1);
            creditsState.starts += 1;
            updateCreditUI();
        }

        function grantOperatorArsenal() {
            ['triple', 'rapid', 'range', 'doubleMonkey', 'bazooka'].forEach(type => applyPowerup(type));
            setMascotMood('cheat', 1200);
            addFloatingText(canvas.width / 2, canvas.height * 0.58, 'OPERATOR ARSENAL', '#ffd24a', 1500, 22, 0);
        }

        function triggerMonkeyModeCheat() {
            combo.pressure = 100;
            combo.count = Math.max(combo.count, 5);
            bumpCombo(0, 0);
            sillyFX.bananaRain = Math.max(sillyFX.bananaRain, 4200);
            sillyFX.turbo = Math.max(sillyFX.turbo, 3200);
            setMascotMood('cheat', 1200);
        }

        function skipEncounter() {
            if (boss) {
                damageBoss(boss.hp, 'operator');
                return;
            }
            aliens.forEach(alien => {
                alien.alive = false;
            });
            addFloatingText(canvas.width / 2, canvas.height * 0.58, 'ENCOUNTER SKIPPED', '#8cc0ff', 1400, 20, 0);
        }

        function updateEndingButton() {
            if (!endingAdvanceButton) return;
            endingAdvanceButton.textContent = endingState.stingerRevealed ? 'Return To Title' : 'Skip To Stinger';
        }

        function clearEndingSequenceTimeout() {
            if (endingState.timeoutId) {
                clearTimeout(endingState.timeoutId);
                endingState.timeoutId = null;
            }
        }

        function buildEndingCredits(finalBoss) {
            return [
                ['Blue Snake Studios', 'Cabinet design, fruit law, and emotional overreach'],
                ['Lead Heroics', 'One monkey with strong wrists and no fear of consequences'],
                ['Alien Compliance', `${finalBoss.name} and several now-unemployed interns`],
                ['Banana Logistics', 'Procured by B$S Potassium Division // zero refunds'],
                ['Slip Physics', 'Peer reviewed by one rubber duck and a suspicious skateboard'],
                ['Audio Hysteria', 'Recorded live inside the cabinet after midnight'],
                ['Victory Report', 'Earth saved. Paperwork ruined. Fruitkind thriving.'],
            ].map(([title, body]) => `
                <div class="credits-line">
                    <strong>${title}</strong>
                    <span>${body}</span>
                </div>
            `).join('');
        }

        function revealPostCreditsStinger() {
            if (!endingState.active || endingState.stingerRevealed) return;
            endingState.stingerRevealed = true;
            const finalBoss = endingState.finalBoss || { kind: 'inspector', name: 'Unknown Bureaucrat' };
            const stingers = {
                inspector: {
                    title: 'Post-Credits Stinger',
                    body: 'Deep inside a forgotten office cubicle, a tiny clerk stamps a fresh folder: BANANA INCIDENT // REOPEN CASE.',
                },
                sobzilla: {
                    title: 'Post-Credits Stinger',
                    body: 'Somewhere in the dark, a single tear floats through space and gently powers on a neglected war console.',
                },
                embargo: {
                    title: 'Post-Credits Stinger',
                    body: 'A damaged cargo drone blinks awake, scans one surviving peel, and whispers: "Embargo 2.0 pending..."',
                },
            };
            const current = stingers[finalBoss.kind] || stingers.inspector;
            postCreditsTitle.textContent = current.title;
            postCreditsText.textContent = current.body;
            postCreditsCard.classList.add('active');
            updateEndingButton();
            triggerScreenFlash(getBossFlashColor(finalBoss.kind, 'defeat'), 0.5, 260, 'screen');
            playBossIntroStinger(finalBoss.kind);
            setMascotMood('celebrate', 1800);
        }

        function startEndingSequence(finalBoss) {
            clearEndingSequenceTimeout();
            endingState.active = true;
            endingState.finalBoss = finalBoss;
            endingState.stingerRevealed = false;
            gameRunning = false;
            paused = false;
            levelTransition = false;
            bossRewardPending = null;
            bossRewardScreen.style.display = 'none';
            setCabinetState('reward');
            const endings = {
                inspector: {
                    art: '🐵📋',
                    stamp: 'Audit Extinguished',
                    title: 'Game Clear // Produce Justice',
                    subtitle: 'The Galactic Produce Inspector has been banished to a department where fruit can no longer be weaponized.',
                },
                sobzilla: {
                    art: '🐵💧',
                    stamp: 'Tantrum Resolved',
                    title: 'Game Clear // Tear Economy Crashed',
                    subtitle: 'Sobzilla cried so hard she flooded her own invasion plans and quietly drifted out of the broadcast.',
                },
                embargo: {
                    art: '🐵🚀',
                    stamp: 'Embargo Broken',
                    title: 'Game Clear // Fruitkind Prevails',
                    subtitle: 'The Banana Embargo collapsed under overwhelming nonsense, brilliant slips, and one deeply committed monkey.',
                },
            };
            const current = endings[finalBoss.kind] || endings.inspector;
            endingArt.textContent = current.art;
            endingStamp.textContent = current.stamp;
            endingTitle.textContent = current.title;
            endingSubtitle.textContent = current.subtitle;
            endingCreditsRoll.innerHTML = buildEndingCredits(finalBoss);
            endingCreditsRoll.classList.remove('run');
            void endingCreditsRoll.offsetWidth;
            endingCreditsRoll.classList.add('run');
            postCreditsCard.classList.remove('active');
            endingSequenceScreen.style.display = 'flex';
            updateEndingButton();
            triggerScreenFlash(getBossFlashColor(finalBoss.kind, 'defeat'), 0.75, 360, 'screen');
            setMascotMood('celebrate', 2500);
            endingState.timeoutId = setTimeout(revealPostCreditsStinger, 10500);
        }

        function closeEndingSequence() {
            clearEndingSequenceTimeout();
            endingState.active = false;
            endingState.finalBoss = null;
            endingState.stingerRevealed = false;
            endingSequenceScreen.style.display = 'none';
            postCreditsCard.classList.remove('active');
            endingCreditsRoll.classList.remove('run');
            updateEndingButton();
        }

        function advanceEndingSequence() {
            if (!endingState.active) return;
            if (!endingState.stingerRevealed) {
                revealPostCreditsStinger();
                return;
            }
            closeEndingSequence();
            returnToTitle();
        }

        function getAudioConstructor() {
            return window.AudioContext || window.webkitAudioContext || null;
        }

        function getNoiseBuffer(context) {
            if (audioState.noiseBuffer) return audioState.noiseBuffer;
            const length = context.sampleRate * 0.4;
            const buffer = context.createBuffer(1, length, context.sampleRate);
            const data = buffer.getChannelData(0);
            for (let i = 0; i < length; i++) {
                data[i] = (Math.random() * 2 - 1) * (1 - i / length);
            }
            audioState.noiseBuffer = buffer;
            return buffer;
        }

        async function ensureAudio() {
            if (!audioState.enabled) return null;
            const AudioCtor = getAudioConstructor();
            if (!AudioCtor) return null;
            if (!audioState.context) {
                const context = new AudioCtor();
                const masterGain = context.createGain();
                const musicGain = context.createGain();
                const sfxGain = context.createGain();
                masterGain.gain.value = 0.92;
                musicGain.gain.value = 0.18;
                sfxGain.gain.value = 0.64;
                musicGain.connect(masterGain);
                sfxGain.connect(masterGain);
                masterGain.connect(context.destination);
                audioState.context = context;
                audioState.masterGain = masterGain;
                audioState.musicGain = musicGain;
                audioState.sfxGain = sfxGain;
            }
            if (audioState.context.state === 'suspended') {
                await audioState.context.resume();
            }
            audioState.unlocked = true;
            return audioState.context;
        }

        function scheduleTone(options) {
            const context = audioState.context;
            if (!context || !audioState.sfxGain) return;
            const {
                when = context.currentTime,
                frequency = 440,
                duration = 0.12,
                gain = 0.1,
                type = 'triangle',
                endFrequency = frequency,
                channel = 'sfx',
            } = options;
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            const destination = channel === 'music' ? audioState.musicGain : audioState.sfxGain;
            oscillator.type = type;
            oscillator.frequency.setValueAtTime(frequency, when);
            oscillator.frequency.exponentialRampToValueAtTime(Math.max(40, endFrequency), when + duration);
            gainNode.gain.setValueAtTime(0.0001, when);
            gainNode.gain.exponentialRampToValueAtTime(gain, when + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, when + duration);
            oscillator.connect(gainNode);
            gainNode.connect(destination);
            oscillator.start(when);
            oscillator.stop(when + duration + 0.02);
        }

        function scheduleNoiseBurst(options) {
            const context = audioState.context;
            if (!context || !audioState.sfxGain) return;
            const {
                when = context.currentTime,
                duration = 0.1,
                gain = 0.06,
                frequency = 1200,
                channel = 'sfx',
            } = options;
            const source = context.createBufferSource();
            source.buffer = getNoiseBuffer(context);
            const filter = context.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(frequency, when);
            const gainNode = context.createGain();
            const destination = channel === 'music' ? audioState.musicGain : audioState.sfxGain;
            gainNode.gain.setValueAtTime(0.0001, when);
            gainNode.gain.exponentialRampToValueAtTime(gain, when + 0.01);
            gainNode.gain.exponentialRampToValueAtTime(0.0001, when + duration);
            source.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(destination);
            source.start(when);
            source.stop(when + duration + 0.02);
        }

        function playNoteSequence(notes, channel = 'sfx') {
            if (!audioState.enabled || !audioState.unlocked || !audioState.context) return;
            let cursor = audioState.context.currentTime + 0.01;
            notes.forEach(note => {
                scheduleTone({
                    when: cursor,
                    frequency: note.frequency,
                    endFrequency: note.endFrequency || note.frequency,
                    duration: note.duration,
                    gain: note.gain,
                    type: note.type || 'triangle',
                    channel,
                });
                if (note.noiseGain) {
                    scheduleNoiseBurst({
                        when: cursor,
                        duration: note.duration * 0.75,
                        gain: note.noiseGain,
                        frequency: note.noiseFrequency || 1100,
                    });
                }
                cursor += note.gap || note.duration * 0.72;
            });
        }

        function playUiBlip() {
            playNoteSequence([
                { frequency: 720, endFrequency: 620, duration: 0.08, gain: 0.05, type: 'square' },
                { frequency: 940, endFrequency: 760, duration: 0.07, gain: 0.035, type: 'triangle', gap: 0.05 },
            ]);
        }

        function playCoinSound() {
            playNoteSequence([
                { frequency: 880, duration: 0.07, gain: 0.045, type: 'square' },
                { frequency: 1320, duration: 0.1, gain: 0.05, type: 'triangle', gap: 0.05 },
                { frequency: 1760, duration: 0.14, gain: 0.038, type: 'sine', gap: 0.06 },
            ]);
        }

        function getBossPalette(kind) {
            if (kind === 'sobzilla') {
                return {
                    intro: [261.63, 246.94, 220, 293.66],
                    meltdown: [329.63, 392, 523.25, 659.25],
                    down: [392, 523.25, 659.25, 783.99],
                    hit: [311.13, 246.94],
                    attack: [493.88, 369.99],
                };
            }
            if (kind === 'embargo') {
                return {
                    intro: [164.81, 146.83, 123.47, 185],
                    meltdown: [185, 220, 277.18, 369.99],
                    down: [246.94, 311.13, 369.99, 493.88],
                    hit: [196, 146.83],
                    attack: [123.47, 164.81],
                };
            }
            return {
                intro: [196, 156, 131, 262],
                meltdown: [220, 330, 494, 740],
                down: [330, 392, 523, 659],
                hit: [220, 180],
                attack: [277.18, 220],
            };
        }

        function getBossFlashColor(kind, phase = 'intro') {
            if (kind === 'sobzilla') {
                return phase === 'defeat' ? '196,245,255' : phase === 'meltdown' ? '111,242,255' : '121,166,255';
            }
            if (kind === 'embargo') {
                return phase === 'defeat' ? '255,210,120' : phase === 'meltdown' ? '255,108,140' : '255,179,71';
            }
            return phase === 'defeat' ? '255,241,177' : phase === 'meltdown' ? '255,95,104' : '255,210,74';
        }

        function getBossRewardTheme(kind) {
            if (kind === 'sobzilla') {
                return {
                    art: '💧👑',
                    stamp: 'Tantrum Contained',
                    flavor: 'Sobzilla exhausted the tear budget, flooded her own lanes, and drifted off in a cloud of melodrama.',
                };
            }
            if (kind === 'embargo') {
                return {
                    art: '📦💥',
                    stamp: 'Embargo Shredded',
                    flavor: 'The Banana Embargo Mothership discovered that cargo shame, when overclocked, becomes confetti.',
                };
            }
            return {
                art: '📋☄️',
                stamp: 'Audit Voided',
                flavor: 'The Galactic Produce Inspector has been reassigned to harmless filing and a long, reflective nap.',
            };
        }

        function playShotSound(kind = 'banana') {
            if (!audioState.enabled || !audioState.unlocked || !audioState.context) return;
            const now = performance.now();
            if (now - audioState.lastShotTime < 60) return;
            audioState.lastShotTime = now;
            if (kind === 'bazooka') {
                playNoteSequence([
                    { frequency: 240, endFrequency: 120, duration: 0.08, gain: 0.07, type: 'square', noiseGain: 0.018, noiseFrequency: 600 },
                    { frequency: 180, endFrequency: 72, duration: 0.22, gain: 0.15, type: 'sawtooth', noiseGain: 0.08, noiseFrequency: 340, gap: 0.05 },
                    { frequency: 360, endFrequency: 110, duration: 0.16, gain: 0.06, type: 'triangle', gap: 0.04 },
                ]);
                return;
            }
            if (kind === 'gun') {
                playNoteSequence([
                    { frequency: 980, endFrequency: 440, duration: 0.05, gain: 0.06, type: 'square', noiseGain: 0.02, noiseFrequency: 2600 },
                    { frequency: 660, endFrequency: 320, duration: 0.04, gain: 0.028, type: 'square', gap: 0.04 },
                ]);
                return;
            }
            playNoteSequence([
                { frequency: 540, endFrequency: 260, duration: 0.08, gain: 0.045, type: 'triangle', noiseGain: 0.01, noiseFrequency: 1700 },
                { frequency: monkey.powerups.triple ? 720 : 640, endFrequency: 320, duration: 0.05, gain: 0.028, type: 'sine', gap: 0.05 },
            ]);
        }

        function playHitSound(strength = 'normal', variant = 'default') {
            if (!audioState.enabled || !audioState.unlocked || !audioState.context) return;
            if (strength === 'boss') {
                const palette = getBossPalette(variant);
                playNoteSequence([
                    { frequency: palette.hit[0], endFrequency: palette.hit[1], duration: 0.13, gain: 0.11, type: 'sawtooth', noiseGain: 0.038, noiseFrequency: variant === 'sobzilla' ? 980 : 720 },
                    { frequency: palette.hit[0] * 1.18, endFrequency: palette.hit[1] * 0.9, duration: 0.09, gain: 0.05, type: variant === 'sobzilla' ? 'triangle' : 'square', gap: 0.05 },
                ]);
                return;
            }
            if (variant === 'slip') {
                playNoteSequence([
                    { frequency: 460, endFrequency: 220, duration: 0.11, gain: 0.05, type: 'triangle', noiseGain: 0.012, noiseFrequency: 900 },
                    { frequency: 220, endFrequency: 150, duration: 0.08, gain: 0.032, type: 'sine', gap: 0.06 },
                ]);
                return;
            }
            playNoteSequence([
                { frequency: 360, endFrequency: 180, duration: 0.09, gain: 0.06, type: 'square', noiseGain: 0.018, noiseFrequency: 1200 },
                { frequency: 520, endFrequency: 260, duration: 0.05, gain: 0.02, type: 'triangle', gap: 0.05 },
            ]);
        }

        function playPowerupSound() {
            playNoteSequence([
                { frequency: 520, duration: 0.09, gain: 0.05, type: 'triangle' },
                { frequency: 780, duration: 0.1, gain: 0.05, type: 'triangle', gap: 0.08 },
                { frequency: 1040, duration: 0.12, gain: 0.045, type: 'sine', gap: 0.08 },
            ]);
        }

        function playBossAttackCue(kind = boss?.kind || 'inspector') {
            const palette = getBossPalette(kind);
            playNoteSequence([
                { frequency: palette.attack[0], endFrequency: palette.attack[1], duration: 0.08, gain: 0.038, type: kind === 'embargo' ? 'square' : 'triangle', noiseGain: 0.012, noiseFrequency: kind === 'sobzilla' ? 1200 : 700 },
            ]);
        }

        function playBossIntroStinger(kind = boss?.kind || 'inspector') {
            const palette = getBossPalette(kind);
            playNoteSequence([
                { frequency: palette.intro[0], duration: 0.18, gain: 0.08, type: kind === 'sobzilla' ? 'triangle' : 'sawtooth', noiseGain: 0.02, noiseFrequency: 500 },
                { frequency: palette.intro[1], duration: 0.18, gain: 0.09, type: kind === 'embargo' ? 'square' : 'sawtooth', gap: 0.12 },
                { frequency: palette.intro[2], duration: 0.24, gain: 0.11, type: 'sawtooth', gap: 0.12 },
                { frequency: palette.intro[3], duration: 0.3, gain: 0.12, type: kind === 'sobzilla' ? 'sine' : 'triangle', gap: 0.16 },
            ]);
        }

        function playBossMeltdownStinger(kind = boss?.kind || 'inspector') {
            const palette = getBossPalette(kind);
            playNoteSequence([
                { frequency: palette.meltdown[0], duration: 0.08, gain: 0.06, type: kind === 'embargo' ? 'square' : 'triangle' },
                { frequency: palette.meltdown[1], duration: 0.08, gain: 0.07, type: 'square', gap: 0.07 },
                { frequency: palette.meltdown[2], duration: 0.1, gain: 0.08, type: 'triangle', gap: 0.07 },
                { frequency: palette.meltdown[3], duration: 0.16, gain: 0.09, type: kind === 'sobzilla' ? 'sine' : 'sawtooth', noiseGain: 0.028, noiseFrequency: kind === 'sobzilla' ? 900 : 1800 },
            ]);
        }

        function playBossDownStinger(kind = 'inspector') {
            const palette = getBossPalette(kind);
            playNoteSequence([
                { frequency: palette.down[0], duration: 0.1, gain: 0.06, type: 'triangle' },
                { frequency: palette.down[1], duration: 0.1, gain: 0.07, type: kind === 'sobzilla' ? 'sine' : 'triangle', gap: 0.09 },
                { frequency: palette.down[2], duration: 0.14, gain: 0.08, type: 'triangle', gap: 0.09 },
                { frequency: palette.down[3], duration: 0.2, gain: 0.09, type: 'sine', gap: 0.1 },
                { frequency: palette.down[3] * 1.2, duration: 0.3, gain: 0.1, type: 'sine', noiseGain: 0.02, noiseFrequency: kind === 'embargo' ? 800 : 1200 },
            ]);
        }

        function playRewardRankStinger(letter) {
            const map = {
                S: [523, 659, 784, 1047],
                A: [440, 554, 659, 880],
                B: [392, 494, 587, 784],
                C: [330, 392, 494, 659],
                D: [262, 330, 392, 523],
            };
            const notes = map[letter] || map.B;
            playNoteSequence(notes.map((frequency, index) => ({
                frequency,
                duration: index === notes.length - 1 ? 0.24 : 0.12,
                gain: 0.075,
                type: index === notes.length - 1 ? 'sine' : 'triangle',
                gap: 0.09,
            })));
        }

        function playChord(frequencies, when, options = {}) {
            frequencies.filter(Boolean).forEach((frequency, index) => {
                scheduleTone({
                    when: when + index * (options.spread || 0.008),
                    frequency,
                    endFrequency: options.endFrequency || frequency * 0.99,
                    duration: options.duration || 0.18,
                    gain: options.gain || 0.02,
                    type: options.type || 'triangle',
                    channel: options.channel || 'music',
                });
            });
        }

        function scheduleMusicStep(mode) {
            if (!audioState.context || !audioState.enabled || !audioState.unlocked) return;
            const when = audioState.context.currentTime + 0.03;
            if (mode === 'title') {
                const chords = [
                    [220, 277.18, 329.63],
                    [246.94, 311.13, 369.99],
                    [261.63, 329.63, 392],
                    [246.94, 311.13, 369.99],
                ];
                const step = audioState.musicStep % 8;
                const chord = chords[Math.floor(step / 2) % chords.length];
                playChord(chord, when, { duration: 0.26, gain: 0.026, type: 'triangle' });
                scheduleTone({ when, frequency: chord[0] / 2, endFrequency: chord[0] / 2, duration: 0.28, gain: 0.022, type: 'sine', channel: 'music' });
                if (step % 2 === 1) {
                    scheduleTone({ when: when + 0.08, frequency: chord[2] * 2, duration: 0.14, gain: 0.018, type: 'square', channel: 'music' });
                }
                audioState.musicTimer = 240;
                return;
            }
            if (mode === 'game' || mode === 'boss') {
                const progressions = mode === 'boss'
                    ? [
                        [174.61, 220, 261.63],
                        [164.81, 207.65, 246.94],
                        [146.83, 196, 246.94],
                        [164.81, 207.65, 246.94],
                    ]
                    : [
                        [196, 246.94, 293.66],
                        [220, 277.18, 329.63],
                        [246.94, 311.13, 369.99],
                        [220, 277.18, 329.63],
                    ];
                const step = audioState.musicStep % 8;
                const chord = progressions[Math.floor(step / 2) % progressions.length];
                playChord(chord, when, { duration: 0.18, gain: mode === 'boss' ? 0.03 : 0.024, type: mode === 'boss' ? 'sawtooth' : 'triangle' });
                scheduleTone({ when, frequency: chord[0] / 2, endFrequency: chord[0] / 2, duration: 0.2, gain: 0.028, type: 'sine', channel: 'music' });
                if (step % 2 === 0) {
                    scheduleNoiseBurst({ when, duration: 0.07, gain: mode === 'boss' ? 0.014 : 0.01, frequency: mode === 'boss' ? 180 : 140, channel: 'music' });
                } else {
                    scheduleNoiseBurst({ when, duration: 0.05, gain: 0.009, frequency: 1600, channel: 'music' });
                }
                if (step % 4 === 3) {
                    scheduleTone({ when: when + 0.04, frequency: chord[2] * 2, duration: 0.1, gain: 0.016, type: 'square', channel: 'music' });
                }
                audioState.musicTimer = mode === 'boss' ? 180 : 210;
                return;
            }
            if (mode === 'reward') {
                const line = [523.25, 659.25, 783.99, 987.77, 1174.66, 987.77];
                const frequency = line[audioState.musicStep % line.length];
                scheduleTone({ when, frequency, duration: 0.16, gain: 0.03, type: 'sine', channel: 'music' });
                scheduleTone({ when, frequency: frequency / 2, duration: 0.22, gain: 0.016, type: 'triangle', channel: 'music' });
                audioState.musicTimer = 190;
            }
        }

        function getMusicMode() {
            if (!audioState.enabled || !audioState.unlocked || !audioState.context) return 'idle';
            if (bossRewardPending) return 'reward';
            if (gameRunning && !paused) return boss ? 'boss' : 'game';
            if (!gameRunning && startScreen.style.display !== 'none') return 'title';
            if (attractState.active) return 'title';
            return 'idle';
        }

        function updateMusicBed(dt) {
            const mode = getMusicMode();
            if (mode !== audioState.musicMode) {
                audioState.musicMode = mode;
                audioState.musicTimer = 0;
                audioState.musicStep = 0;
            }
            if (mode === 'idle') return;
            audioState.musicTimer -= dt;
            while (audioState.musicTimer <= 0) {
                scheduleMusicStep(mode);
                audioState.musicStep += 1;
            }
        }

        function triggerHaptic(kind = 'button') {
            if (!hapticState.enabled || isReducedMotion || !('vibrate' in navigator)) return;
            const now = performance.now();
            let pattern = 5;
            let cooldown = 90;
            if (kind === 'shot') {
                pattern = 8;
                cooldown = 75;
                if (now - hapticState.lastShot < cooldown) return;
                hapticState.lastShot = now;
            } else if (kind === 'meltdown') {
                pattern = [14, 35, 18];
                cooldown = 500;
                if (now - hapticState.lastHit < cooldown) return;
                hapticState.lastHit = now;
            } else if (kind === 'reward') {
                pattern = [10, 40, 10];
                cooldown = 500;
                if (now - hapticState.lastHit < cooldown) return;
                hapticState.lastHit = now;
            } else {
                if (now - hapticState.lastButton < cooldown) return;
                hapticState.lastButton = now;
            }
            try {
                navigator.vibrate(pattern);
            } catch (error) {
                console.debug('Haptic feedback failed:', error);
            }
        }

        async function armArcadeFeedback(trigger = 'button') {
            await ensureAudio();
            if (trigger === 'button') playUiBlip();
            triggerHaptic(trigger);
        }

        function saveHighScores() {
            try {
                localStorage.setItem(HIGH_SCORE_KEY, JSON.stringify(highScores));
            } catch (error) {
                console.warn('Failed to save Monkey Invaders high scores:', error);
            }
        }

        function formatScore(value) {
            return Number(value || 0).toLocaleString('en-US');
        }

        function updateHighScoreUI() {
            document.getElementById('bestEasy').textContent = formatScore(highScores.easy.score);
            document.getElementById('bestEasyInitials').textContent = highScores.easy.initials;
            document.getElementById('bestNormal').textContent = formatScore(highScores.normal.score);
            document.getElementById('bestNormalInitials').textContent = highScores.normal.initials;
            document.getElementById('bestHard').textContent = formatScore(highScores.hard.score);
            document.getElementById('bestHardInitials').textContent = highScores.hard.initials;
            const current = highScores[difficulty];
            document.getElementById('difficultyRecord').textContent = `Current best // ${difficultyPresets[difficulty].label}: ${current.initials} ${formatScore(current.score)}`;
            const ranked = [
                { rankLabel: '01', label: 'Banana Break', initials: highScores.easy.initials, score: highScores.easy.score },
                { rankLabel: '02', label: 'Monkey Business', initials: highScores.normal.initials, score: highScores.normal.score },
                { rankLabel: '03', label: 'Potassium Crisis', initials: highScores.hard.initials, score: highScores.hard.score },
            ].sort((a, b) => b.score - a.score || a.label.localeCompare(b.label));
            if (leaderboardRows) {
                leaderboardRows.innerHTML = ranked.map((entry, index) => `
                    <div class="leaderboard-row">
                        <span class="leaderboard-rank">#${String(index + 1).padStart(2, '0')}</span>
                        <span>${entry.label}</span>
                        <strong>${entry.initials}</strong>
                        <span class="leaderboard-score">${formatScore(entry.score)}</span>
                    </div>
                `).join('');
            }
            if (attractCrawlText) {
                const crawlEntries = ranked.map(entry => `${entry.label} // ${entry.initials} ${formatScore(entry.score)}`);
                attractCrawlText.textContent = `B$S HIGH SCORE CRAWL // ${crawlEntries.join(' // ')} // INSERT COIN // PRESS START // BLUE SNAKE STUDIOS CABINET SIGNAL`;
            }
        }

        function updateBossVisualOverlay() {
            if (!bossVisualOverlay) return;
            bossVisualOverlay.className = '';
            bossVisualOverlay.style.removeProperty('--boss-overlay-opacity');
            if (!boss) return;
            bossVisualOverlay.classList.add('active', `kind-${boss.kind}`);
            if (boss.vulnerableTimer > 0) {
                bossVisualOverlay.classList.add('vulnerable');
            }
            const intensity = boss.vulnerableTimer > 0 ? 0.52 : (boss.flashTimer > 0 ? 0.44 : 0.32);
            bossVisualOverlay.style.setProperty('--boss-overlay-opacity', intensity.toFixed(2));
        }

        function setHighScoreRecord(targetDifficulty, scoreValue, initials) {
            highScores[targetDifficulty] = {
                score: scoreValue,
                initials: sanitizeInitials(initials),
            };
            saveHighScores();
            updateHighScoreUI();
        }

        function hasNewHighScore() {
            return score > (highScores[difficulty]?.score || 0);
        }

        function renderInitialsEntry() {
            document.querySelectorAll('.initial-slot').forEach(slot => {
                slot.classList.toggle('active', Number(slot.dataset.slot) === initialsState.index);
            });
            initialsState.letters.forEach((letter, index) => {
                document.getElementById(`initialLetter${index}`).textContent = letter;
            });
            document.getElementById('initialsEntryScore').textContent = `${difficultyPresets[initialsState.pendingDifficulty].label} // ${formatScore(initialsState.pendingScore)}`;
        }

        function openInitialsEntry() {
            initialsState.active = true;
            initialsState.index = 0;
            initialsState.pendingScore = score;
            initialsState.pendingDifficulty = difficulty;
            const existing = highScores[difficulty]?.initials || 'BSS';
            initialsState.letters = sanitizeInitials(existing).split('');
            renderInitialsEntry();
            initialsEntryScreen.style.display = 'flex';
            playRewardRankStinger('A');
            triggerHaptic('reward');
        }

        function closeInitialsEntry() {
            initialsState.active = false;
            initialsEntryScreen.style.display = 'none';
        }

        function shiftInitial(index, delta) {
            const letters = INITIAL_LETTERS;
            const current = letters.indexOf(initialsState.letters[index]);
            const nextIndex = (current + delta + letters.length) % letters.length;
            initialsState.letters[index] = letters[nextIndex];
            renderInitialsEntry();
            playUiBlip();
            triggerHaptic('button');
        }

        function moveInitialSelection(delta) {
            initialsState.index = (initialsState.index + delta + 3) % 3;
            renderInitialsEntry();
            playUiBlip();
        }

        function saveInitialsEntry() {
            const initials = initialsState.letters.join('');
            setHighScoreRecord(initialsState.pendingDifficulty, initialsState.pendingScore, initials);
            document.getElementById('recordCallout').textContent = `New ${difficultyPresets[initialsState.pendingDifficulty].label} record // ${initials} ${formatScore(initialsState.pendingScore)}`;
            closeInitialsEntry();
            playRewardRankStinger('S');
            triggerHaptic('reward');
        }

        function getBossRank() {
            let rankScore = 20;
            rankScore += lives * 14;
            rankScore += Math.min(combo.best, 10) * 5;
            if (difficulty === 'hard') rankScore += 10;
            if (difficulty === 'easy') rankScore -= 4;
            if (rankScore >= 92) return { letter: 'S', title: 'Potassium Royalty' };
            if (rankScore >= 72) return { letter: 'A', title: 'Banana Executive' };
            if (rankScore >= 52) return { letter: 'B', title: 'Fruit Enforcer' };
            if (rankScore >= 34) return { letter: 'C', title: 'Peel Survivor' };
            return { letter: 'D', title: 'Paperwork Casualty' };
        }

        function showBossReward(defeatedBoss) {
            closeOperatorMenu(true);
            const rank = getBossRank();
            const bounty = 1500 * level;
            const rewardTheme = getBossRewardTheme(defeatedBoss.kind);
            const finale = level >= FINAL_BOSS_LEVEL;
            bossRewardPending = {
                boss: defeatedBoss,
                rank,
                bounty,
                finale,
            };
            levelTransition = true;
            paused = true;
            bossRewardScreen.dataset.kind = defeatedBoss.kind;
            document.getElementById('bossRewardTitle').textContent = `${defeatedBoss.name} Neutralized`;
            document.getElementById('bossRewardSubtext').textContent = `${defeatedBoss.subtitle} Blue Snake Studios has filed the incident as a complete banana success.`;
            document.getElementById('bossRewardRank').textContent = rank.letter;
            document.getElementById('bossRewardCaption').textContent = `B$S Clearance Rank // ${rank.title}`;
            if (bossRewardArt) bossRewardArt.textContent = rewardTheme.art;
            if (bossRewardStamp) bossRewardStamp.textContent = rewardTheme.stamp;
            if (bossRewardFlavor) bossRewardFlavor.textContent = rewardTheme.flavor;
            document.getElementById('rewardLives').textContent = String(lives);
            document.getElementById('rewardCombo').textContent = `x${combo.best}`;
            document.getElementById('rewardDifficulty').textContent = difficultyPresets[difficulty].label;
            document.getElementById('rewardBounty').textContent = formatScore(bounty);
            continueBossButton.textContent = finale ? 'Roll Credits' : 'Continue';
            setCabinetState('reward');
            setMascotMood('celebrate', 2200);
            bossRewardScreen.style.display = 'flex';
            playRewardRankStinger(rank.letter);
            triggerHaptic('reward');
        }

        function continueBossReward() {
            if (!bossRewardPending) return;
            const finalReward = bossRewardPending;
            bossRewardPending = null;
            bossRewardScreen.style.display = 'none';
            continueBossButton.textContent = 'Continue';
            if (finalReward.finale) {
                startEndingSequence(finalReward.boss);
                return;
            }
            paused = false;
            lastTime = performance.now();
            setCabinetState('game');
            nextLevel();
            requestAnimationFrame(gameLoop);
        }

        function setDifficulty(nextDifficulty) {
            if (!difficultyPresets[nextDifficulty]) return;
            difficulty = nextDifficulty;
            localStorage.setItem('bss-monkey-difficulty', difficulty);
            document.querySelectorAll('.difficulty-option').forEach(button => {
                button.classList.toggle('active', button.dataset.difficulty === difficulty);
            });
            document.getElementById('difficultyDescription').textContent = `Difficulty: ${difficultyPresets[difficulty].label} // ${difficultyPresets[difficulty].desc}`;
            updateHighScoreUI();
        }

        function isBossLevel(value) {
            return value > 0 && value % 5 === 0;
        }

        function getBossProfile(levelValue) {
            const tier = Math.max(1, Math.floor(levelValue / 5));
            const base = bossProfiles[(tier - 1) % bossProfiles.length];
            const hpScale = 1 + (tier - 1) * 0.42;
            const humiliationScale = 1 + (tier - 1) * 0.18;
            const preset = getPreset();
            return {
                ...base,
                hp: Math.round(base.baseHp * hpScale * preset.bossHpMult),
                humiliationCap: Math.round(base.baseHumiliation * humiliationScale),
                moveSpeed: base.moveSpeed * (0.96 + (tier - 1) * 0.06),
                attackEvery: base.attackEvery / preset.bossAttackMult,
                summonEvery: base.summonEvery / preset.bossAttackMult,
                attackSpeed: base.attackSpeed * preset.bossAttackMult,
            };
        }

        function addFloatingText(x, y, text, color = '#fff', life = 1400, size = 18, drift = 0.5) {
            if (floatingTexts.length >= MAX_FLOAT_TEXTS) floatingTexts.shift();
            floatingTexts.push({ x, y, text, color, life, size, drift: (Math.random() - 0.5) * drift });
        }

        function announce(event, extra = {}) {
            const allowWhileIdle = event === 'coin';
            if ((!gameRunning || paused) && !allowWhileIdle) return;
            let lines = announcerLines[event];
            if (event === 'bossCue') {
                lines = announcerLines.bossCue[extra.kind] || announcerLines.bossCue.inspector;
            } else if (event === 'coin' && extra.comped) {
                lines = announcerLines.coinComped;
            }
            if (!lines || lines.length === 0) return;
            let text = lines[Math.floor(Math.random() * lines.length)];
            if (event === 'achievement') {
                text = text.replace('{title}', extra.title);
                addFloatingText(canvas.width / 2, canvas.height / 2, text, extra.color || '#fff', 2200, 30, 0);
                return;
            }
            const floatY = allowWhileIdle ? canvas.height * 0.34 : canvas.height * 0.72;
            addFloatingText(canvas.width / 2, floatY, text, extra.color || '#ffd700', 1600, 23, 0);
        }

        function showAchievement(title, color = '#ffd700') {
            announce('achievement', { title, color });
        }

        function updateTicker(dt) {
            tickerTimer += dt;
            if (tickerTimer >= TICKER_CHANGE_INTERVAL) {
                tickerTimer = 0;
                currentTickerIndex = (currentTickerIndex + 1) % bnnTickerLines.length;
                bnnTickerContent.textContent = bnnTickerLines[currentTickerIndex];
            }
        }

        function getTheme() {
            return bgThemes[Math.min(level - 1, bgThemes.length - 1)];
        }

        function initBackground() {
            bgShapes = [];
            const count = hasTouch ? 20 : 30;
            for (let i = 0; i < count; i++) {
                bgShapes.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    size: Math.random() * 40 + 20,
                    speed: Math.random() * 0.5 + 0.1,
                    rotation: Math.random() * Math.PI * 2,
                    rotSpeed: (Math.random() - 0.5) * 0.02,
                    alpha: Math.random() * 0.3 + 0.1,
                    phase: Math.random() * Math.PI * 2,
                });
            }
        }

        function setPhoneHintVisible(visible) {
            const nextDisplay = visible ? 'block' : 'none';
            if (phoneHint.style.display === nextDisplay) return false;
            phoneHint.style.display = nextDisplay;
            return true;
        }

        function clearPhoneHintTimer() {
            if (!phoneHintTimer) return;
            window.clearTimeout(phoneHintTimer);
            phoneHintTimer = null;
        }

        function schedulePhoneHintDismiss() {
            clearPhoneHintTimer();
            phoneHintTimer = window.setTimeout(() => {
                phoneHintTimer = null;
                phoneHintDismissed = true;
                if (setPhoneHintVisible(false)) fitGameToScreen();
            }, PHONE_HINT_DISMISS_MS);
        }

        function updatePhoneHint() {
            const matchesOrientationHint = hasTouch && window.innerHeight > window.innerWidth && window.innerWidth < 920;
            const shouldForceIntroHint = hasTouch && window.innerWidth < 920 && !phoneHintShownOnce && !phoneHintDismissed;
            const shouldShow = !phoneHintDismissed && (matchesOrientationHint || shouldForceIntroHint);

            setPhoneHintVisible(shouldShow);

            if (shouldShow) {
                phoneHintShownOnce = true;
                schedulePhoneHintDismiss();
            } else {
                clearPhoneHintTimer();
            }
        }

        function getTopReserve() {
            const navHeight = floatingNav ? floatingNav.getBoundingClientRect().height : 0;
            const hintHeight = phoneHint.style.display === 'block'
                ? phoneHint.getBoundingClientRect().height + 10
                : 0;
            return navHeight + hintHeight + (window.innerWidth < 520 ? 12 : 24);
        }

        function getBottomReserve() {
            if (!touchControls || touchControls.style.display === 'none') return hasTouch ? 12 : 18;
            return touchControls.getBoundingClientRect().height + (window.innerHeight < 740 ? 6 : 12);
        }

        function fitGameToScreen() {
            updateMobileCabinetMode();
            updatePhoneHint();
            const pad = window.innerWidth < 520 ? 14 : 24;
            const availW = Math.max(220, window.innerWidth - pad);
            const availH = Math.max(220, window.innerHeight - getTopReserve() - getBottomReserve() - (window.innerHeight < 740 ? 4 : 12));
            const scale = Math.min(
                availW / (hasTouch ? BASE_WIDTH : CABINET_WIDTH),
                availH / (hasTouch ? BASE_HEIGHT : CABINET_HEIGHT),
                1,
            );
            window.currentScale = scale;
            gameWrapper.style.width = `${Math.max(220, Math.floor(BASE_WIDTH * scale))}px`;
            gameWrapper.style.height = `${Math.max(180, Math.floor(BASE_HEIGHT * scale))}px`;
            gameContainer.style.transform = `translate(0px, 0px) scale(${scale})`;
        }

        function resetAttractMode() {
            attractState.monkeyX = 112;
            attractState.monkeyDir = 1;
            attractState.shotTimer = 260;
            attractState.phase = 0;
            attractState.panelIndex = 0;
            attractState.panelTimer = 4200;
            attractState.reviewIndex = 0;
            attractState.bananas = [];
            attractState.particles = [];
            attractState.aliens = Array.from({ length: 6 }, (_, index) => ({
                x: 116 + index * 94,
                y: 138 + (index % 2) * 26,
                baseX: 116 + index * 94,
                baseY: 138 + (index % 2) * 26,
                width: 50,
                height: 45,
                type: index % 3,
                alive: true,
                crying: false,
                slipping: false,
                rotation: 0,
                flash: 0,
                wobble: Math.random() * Math.PI * 2,
            }));
            updateAttractPanels();
        }

        function startAttractMode() {
            if (gameRunning || attractState.active || startScreen.style.display === 'none') return;
            if (!attractState.aliens.length) resetAttractMode();
            attractState.active = true;
            attractState.lastTime = performance.now();
            attractState.raf = requestAnimationFrame(attractLoop);
        }

        function stopAttractMode() {
            attractState.active = false;
            if (attractState.raf) {
                cancelAnimationFrame(attractState.raf);
                attractState.raf = 0;
            }
        }

        function updateAttractMode(dt) {
            const step = dt / 16.6667;
            operatorState.fps = 1000 / Math.max(dt, 1);
            attractState.phase += dt;
            attractState.monkeyX += attractState.monkeyDir * 2.4 * step;
            if (attractState.monkeyX < 96 || attractState.monkeyX > canvas.width - 156) {
                attractState.monkeyDir *= -1;
            }
            attractState.shotTimer -= dt;
            if (attractState.shotTimer <= 0) {
                attractState.bananas.push({
                    x: attractState.monkeyX + monkey.width / 2,
                    y: monkey.y + 6,
                    vx: attractState.monkeyDir * 0.7,
                    vy: -10.8,
                    rotation: 0,
                    isBazooka: false,
                    isGun: false,
                });
                attractState.shotTimer = 360 + Math.random() * 220;
            }
            attractState.aliens.forEach((alien, index) => {
                alien.x = alien.baseX + Math.sin(attractState.phase / 620 + alien.wobble) * 24;
                alien.y = alien.baseY + Math.sin(attractState.phase / 340 + index) * 10;
                alien.flash = Math.max(0, alien.flash - dt);
            });
            for (let i = attractState.bananas.length - 1; i >= 0; i--) {
                const banana = attractState.bananas[i];
                banana.x += banana.vx * step;
                banana.y += banana.vy * step;
                banana.rotation += 0.25;
                let removed = banana.y < -20;
                for (let j = 0; j < attractState.aliens.length && !removed; j++) {
                    const alien = attractState.aliens[j];
                    if (
                        banana.x > alien.x &&
                        banana.x < alien.x + alien.width &&
                        banana.y > alien.y &&
                        banana.y < alien.y + alien.height
                    ) {
                        alien.flash = 180;
                        for (let p = 0; p < 8; p++) {
                            attractState.particles.push({
                                x: banana.x,
                                y: banana.y,
                                vx: (Math.random() - 0.5) * 4,
                                vy: (Math.random() - 0.5) * 4,
                                life: 1,
                                color: ['#ffe135', '#52d9ff', '#ff8f1f'][p % 3],
                                size: Math.random() * 4 + 1.5,
                            });
                        }
                        removed = true;
                    }
                }
                if (removed) attractState.bananas.splice(i, 1);
            }
            for (let i = attractState.particles.length - 1; i >= 0; i--) {
                const particle = attractState.particles[i];
                particle.x += particle.vx * step;
                particle.y += particle.vy * step;
                particle.life -= 0.03 * step;
                if (particle.life <= 0) attractState.particles.splice(i, 1);
            }
            cycleAttractPanel(dt);
            updateFloatingTexts(dt);
            updateMascotMood(dt);
            if (operatorState.open) updateOperatorMenu();
            updateScreenFlash(dt);
            updateMusicBed(dt);
        }

        function drawAttractMode() {
            drawBackground();
            ctx.fillStyle = '#3e3e46';
            ctx.fillRect(0, canvas.height - 25, canvas.width, 25);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.fillRect(0, canvas.height - 24, canvas.width, 2);
            attractState.aliens.forEach(alien => {
                ctx.save();
                ctx.globalAlpha = alien.flash > 0 && Math.floor(alien.flash / 40) % 2 === 0 ? 0.35 : 1;
                drawAlien(alien);
                ctx.restore();
            });
            attractState.bananas.forEach(drawBanana);
            drawMonkey(attractState.monkeyX, monkey.y);
            attractState.particles.forEach(particle => {
                ctx.save();
                ctx.globalAlpha = particle.life;
                ctx.fillStyle = particle.color;
                ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
                ctx.restore();
            });
            ctx.save();
            ctx.globalAlpha = 0.38;
            ctx.fillStyle = '#d9e5f3';
            ctx.font = '800 14px sans-serif';
            ctx.textAlign = 'center';
            ctx.fillText('DEMO LOOP // B$S ARCADE ATTRACT MODE', canvas.width / 2, canvas.height - 48);
            ctx.restore();
            drawFloatingTexts();
        }

        function attractLoop(currentTime) {
            if (!attractState.active) return;
            if (gameRunning || startScreen.style.display === 'none') {
                stopAttractMode();
                return;
            }
            const dt = Math.min(currentTime - attractState.lastTime, 34);
            attractState.lastTime = currentTime;
            updateAttractMode(dt);
            drawAttractMode();
            attractState.raf = requestAnimationFrame(attractLoop);
        }

        function clearPowerupTimers() {
            Object.keys(powerupTimers).forEach(key => {
                clearTimeout(powerupTimers[key]);
                delete powerupTimers[key];
            });
        }

        function resetCombo() {
            combo.count = 0;
            combo.timer = 0;
            combo.pressure = 0;
            updateComboUI();
        }

        function updateComboUI() {
            const active = combo.count > 1 || combo.pressure > 0;
            comboHud.classList.toggle('active', active);
            document.getElementById('comboCount').textContent = `x${Math.max(1, combo.count)}`;
            document.getElementById('comboBest').textContent = `Best ${combo.best}`;
            document.getElementById('comboPressureFill').style.width = `${Math.max(0, Math.min(100, combo.pressure))}%`;
        }

        function bumpCombo(amount = 1, pressureGain = 16, x = monkey.x + monkey.width / 2, y = monkey.y - 12) {
            combo.count += amount;
            combo.timer = getPreset().comboWindowMs;
            combo.best = Math.max(combo.best, combo.count);
            combo.pressure = Math.min(100, combo.pressure + pressureGain);
            if (combo.count === 3 || combo.count === 5 || combo.count === 8) {
                announce('combo', { color: '#ffd24a' });
                setMascotMood('hype', 900);
            }
            if (combo.count >= 3) {
                addFloatingText(x, y, `POTASSIUM x${combo.count}`, '#ffd24a', 900, 14, 0.25);
            }
            if (combo.pressure >= getPreset().comboThreshold) {
                combo.pressure = 0;
                sillyFX.bananaRain = Math.max(sillyFX.bananaRain, 4200);
                sillyFX.turbo = Math.max(sillyFX.turbo, 2800);
                addFloatingText(canvas.width / 2, canvas.height * 0.6, 'MONKEY MODE! 🍌', '#ffd24a', 1800, 28, 0);
            }
            updateComboUI();
        }

        function updateCombo(dt) {
            if (combo.timer > 0) {
                combo.timer -= dt;
                if (combo.timer <= 0) {
                    combo.count = 0;
                }
            }
            if (combo.pressure > 0 && combo.timer <= 0) {
                combo.pressure = Math.max(0, combo.pressure - dt * 0.03);
            }
            updateComboUI();
        }

        function addScore(points, sourceX, sourceY, color = '#ffd24a') {
            const comboBonus = combo.count > 1 ? 1 + Math.min(combo.count, 8) * 0.08 : 1;
            const total = Math.round(points * getPreset().scoreMult * comboBonus);
            score += total;
            updateUI();
            if (sourceX !== undefined && sourceY !== undefined && total >= 100) {
                addFloatingText(sourceX, sourceY, `+${total}`, color, 1000, 16, 0.18);
            }
        }

        function createParticles(x, y, color, count = 10) {
            for (let i = 0; i < count; i++) {
                particles.push({
                    x,
                    y,
                    vx: (Math.random() - 0.5) * 8,
                    vy: (Math.random() - 0.5) * 8,
                    life: 1,
                    color,
                    size: Math.random() * 6 + 2,
                });
            }
        }

        function createTears(x, y) {
            for (let i = 0; i < 6; i++) {
                particles.push({
                    x: x + (Math.random() - 0.5) * 20,
                    y,
                    vx: (Math.random() - 0.5) * 3,
                    vy: Math.random() * 3 + 1,
                    life: 1,
                    color: '#00bfff',
                    size: Math.random() * 4 + 3,
                    isTear: true,
                });
            }
        }

        function createExplosion(x, y, radius) {
            explosions.push({ x, y, radius: 0, maxRadius: radius, life: 1 });
            let aliensHit = 0;
            let bossHit = false;
            aliens.forEach(alien => {
                if (!alien.alive || alien.crying) return;
                const dist = Math.hypot(alien.x + alien.width / 2 - x, alien.y + alien.height / 2 - y);
                if (dist < radius) {
                    markAlienAsDefeated(alien, x, y, true);
                    aliensHit += 1;
                }
            });
            if (boss) {
                const distToBoss = Math.hypot((boss.x + boss.width / 2) - x, (boss.y + boss.height / 2) - y);
                if (distToBoss < radius + 90) {
                    bossHit = true;
                    raiseHumiliation(24, x, y, '#ffd24a');
                    if (boss.vulnerableTimer > 0) damageBoss(10, 'bazooka');
                }
            }
            if (aliensHit > 0 || bossHit) {
                announce('bazooka');
                if (!achievements.bazookaBlast) {
                    showAchievement('BAZOOKA BANANZA!', '#ff0066');
                    achievements.bazookaBlast = true;
                }
            }
            createParticles(x, y, '#ff6600', 28);
            createParticles(x, y, '#ffff00', 18);
        }

        function applyAbsurdEffect(effect) {
            switch (effect) {
                case 'turbo':
                    sillyFX.turbo = Math.max(sillyFX.turbo, 6500);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'SUGAR RUSH! 🥤', '#00ff88');
                    break;
                case 'jam':
                    sillyFX.jam = Math.max(sillyFX.jam, 5200);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'STICKY HANDS! 🍯', '#ffaa00');
                    break;
                case 'invert':
                    sillyFX.invert = Math.max(sillyFX.invert, 4200);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'LEFT IS RIGHT! 🧦', '#ff00ff');
                    break;
                case 'confetti':
                    sillyFX.confetti = Math.max(sillyFX.confetti, 5200);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'DISCO TIME! 🪩', '#00ffff');
                    break;
                case 'bananaRain':
                    sillyFX.bananaRain = Math.max(sillyFX.bananaRain, 3600);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'BANANA RAIN! 🍌', '#ffd700');
                    break;
                case 'shake':
                    sillyFX.shake = Math.max(sillyFX.shake, 2600);
                    addFloatingText(monkey.x + monkey.width / 2, monkey.y - 10, 'EARTHQUAKE! 🧨', '#ff6b6b');
                    break;
            }
        }

        function pickAbsurdDrop() {
            const preset = getPreset();
            const hazardCutoff = 0.02 * preset.hazardChanceMult;
            const mischiefCutoff = hazardCutoff + 0.08;
            const helpfulCutoff = mischiefCutoff + 0.2 * preset.absurdDropChanceMult;
            const r = Math.random();
            let bucket = 'harmless';
            if (r < hazardCutoff) bucket = 'hazard';
            else if (r < mischiefCutoff) bucket = 'mischief';
            else if (r < helpfulCutoff) bucket = 'helpful';
            const options = absurdDropCatalog.filter(drop => (drop.bucket || 'harmless') === bucket);
            return options[Math.floor(Math.random() * options.length)] || absurdDropCatalog[0];
        }

        function spawnAbsurdDrop(x, y, force = false) {
            const chance = Math.min(0.8, 0.45 * getPreset().absurdDropChanceMult);
            if (!force && Math.random() > chance) return;
            if (absurdDrops.length >= MAX_ABSURD_DROPS) return;
            const pick = pickAbsurdDrop();
            const baseFall = (1.6 + Math.random() * 1.4 + Math.min(level * 0.08, 0.9)) * (pick.isHazard ? 1.8 : 1);
            absurdDrops.push({
                x,
                y,
                startX: x,
                startY: y,
                size: pick.isHazard ? 52 : 44,
                emoji: pick.emoji,
                name: pick.name,
                color: pick.color,
                behavior: pick.behavior || 'straight',
                effect: pick.effect || 'points',
                groundEffect: pick.groundEffect || 'splat',
                isHazard: !!pick.isHazard,
                points: pick.points || 90,
                vx: (Math.random() - 0.5) * 2.5,
                vy: baseFall,
                rot: Math.random() * Math.PI * 2,
                rotSpeed: (Math.random() - 0.5) * 0.25,
                t: Math.random() * 1000,
                bounces: 0,
                description: pick.description,
            });
        }

        function handleDropGround(item) {
            const gy = canvas.height - 25;
            if (item.groundEffect === 'peel') {
                groundBananas.push({ x: item.x, y: gy, rotation: Math.random() * Math.PI, timer: 1800, alpha: 1 });
                createParticles(item.x, gy - 10, '#ffe135', hasTouch ? 8 : 14);
                addFloatingText(item.x, gy - 25, 'SLIPPERY! 🧼', '#ffe135');
                if (!achievements.firstPeel) {
                    showAchievement('FIRST PEEL!', '#ffe135');
                    achievements.firstPeel = true;
                }
            } else {
                createParticles(item.x, gy - 10, item.color, hasTouch ? 6 : 10);
            }
        }

        function collectAbsurdDrop(item) {
            if (item.isHazard) return;
            addScore((item.points || 90) * level, item.x, item.y, item.color);
            bumpCombo(1, 12, item.x, item.y);
            createParticles(item.x, item.y, item.color, hasTouch ? 10 : 16);
            addFloatingText(item.x, item.y - 10, `${item.emoji} ${item.name}`, item.color, 1600, 16, 0.35);
            if (item.effect && item.effect !== 'points') applyAbsurdEffect(item.effect);
        }

        function spawnBonusBanana(x) {
            bananas.push({
                x,
                y: monkey.y - 6,
                vx: (Math.random() - 0.5) * 1.2,
                vy: -(monkey.bananaSpeed * 0.9),
                rotation: 0,
                width: 30,
                height: 15,
                isBazooka: false,
                isGun: false,
                explosionRadius: 0,
                isBonus: true,
            });
        }

        function updateUI() {
            document.getElementById('scoreValue').textContent = score;
            document.getElementById('levelValue').textContent = level;
            document.getElementById('livesValue').textContent = lives;
        }

        function updatePowerupUI() {
            Object.keys(monkey.powerups).forEach(key => {
                const element = document.getElementById(`pw-${key}`);
                if (element) element.classList.toggle('active', monkey.powerups[key]);
            });
        }

        function updateBossHUD() {
            const active = !!boss;
            bossHud.classList.toggle('active', active);
            if (!active) return;
            document.getElementById('bossName').textContent = boss.name;
            document.getElementById('bossStateLabel').textContent = boss.vulnerableTimer > 0 ? 'Vulnerable // Hit Hard' : boss.stateLabel;
            document.getElementById('bossHpFill').style.width = `${Math.max(0, (boss.hp / boss.maxHp) * 100)}%`;
            document.getElementById('bossHumiliationFill').style.width = `${Math.max(0, Math.min(100, (boss.humiliation / boss.maxHumiliation) * 100))}%`;
        }

        function showBossBanner(profile) {
            levelTextElement.textContent = `BOSS LEVEL ${level}`;
            levelSubtextElement.textContent = `${profile.name} // ${profile.subtitle}`;
        }

        function spawnPowerup(x, y, forcedType) {
            const chance = Math.min(0.48, 0.18 * getPreset().powerupChanceMult);
            if (!forcedType && Math.random() > chance) return;
            const types = ['double', 'triple', 'rapid', 'range', 'doubleMonkey', 'gun', 'bazooka'];
            const weights = [20, 14, 20, 16, 10, 12, 8];
            let type = forcedType;
            if (!type) {
                let rand = Math.random() * weights.reduce((a, b) => a + b, 0);
                for (let i = 0; i < types.length; i++) {
                    rand -= weights[i];
                    if (rand <= 0) {
                        type = types[i];
                        break;
                    }
                }
            }
            const colors = {
                double: '#ff6b6b',
                triple: '#ff00ff',
                rapid: '#00ffff',
                range: '#00ff88',
                doubleMonkey: '#ffaa00',
                gun: '#ff4444',
                bazooka: '#ff0066',
            };
            const symbols = {
                double: '2x',
                triple: '3x',
                rapid: '⚡',
                range: '↑',
                doubleMonkey: '🐵🐵',
                gun: '🔫',
                bazooka: '💥',
            };
            powerups.push({ x, y, type, color: colors[type], symbol: symbols[type], vy: 2.5, pulse: 0 });
        }

        function applyPowerup(type) {
            if (type === 'double' || type === 'triple') {
                monkey.powerups.double = false;
                monkey.powerups.triple = false;
            }
            if (type === 'gun' || type === 'bazooka') {
                monkey.powerups.gun = false;
                monkey.powerups.bazooka = false;
            }
            monkey.powerups[type] = true;
            if (type === 'doubleMonkey') {
                secondMonkey.x = monkey.x + 100;
                secondMonkey.active = true;
            }
            if (powerupTimers[type]) clearTimeout(powerupTimers[type]);
            powerupTimers[type] = setTimeout(() => {
                monkey.powerups[type] = false;
                if (type === 'doubleMonkey') secondMonkey.active = false;
                updatePowerupUI();
                delete powerupTimers[type];
            }, type === 'bazooka' ? 8000 : 12000);
            updatePowerupUI();
            announce('powerup');
            playPowerupSound();
        }

        function resetTransientState() {
            canvasDrag = null;
            tapShotUntil = 0;
            monkey.x = 370;
            monkey.throwCooldown = 0;
            bananas = [];
            groundBananas = [];
            particles = [];
            powerups = [];
            explosions = [];
            absurdDrops = [];
            floatingTexts = [];
            boss = null;
            bossAttacks = [];
            bossPuddles = [];
            bossRewardPending = null;
            bossRewardScreen.style.display = 'none';
            closeEndingSequence();
            closeOperatorMenu(true);
            closeInitialsEntry();
            announcerState.bossCueCooldown = 0;
            flashState.timer = 0;
            flashState.alpha = 0;
            clearPowerupTimers();
            Object.keys(monkey.powerups).forEach(key => {
                monkey.powerups[key] = false;
            });
            Object.keys(sillyFX).forEach(key => {
                sillyFX[key] = 0;
            });
            secondMonkey.x = 430;
            secondMonkey.active = false;
            resetCombo();
            updatePowerupUI();
            updateBossHUD();
            updateBossVisualOverlay();
            updateScreenFlash(0);
            setMascotMood('idle');
        }

        function createBoss(levelValue) {
            const profile = getBossProfile(levelValue);
            boss = {
                ...profile,
                x: canvas.width / 2 - 110,
                y: 112,
                width: 220,
                height: 108,
                vx: profile.moveSpeed,
                maxHp: profile.hp,
                hp: profile.hp,
                maxHumiliation: profile.humiliationCap,
                humiliation: 0,
                vulnerableTimer: 0,
                attackCooldown: 1500,
                summonCooldown: 1900,
                flashTimer: 0,
                introTimer: 1400,
                pressureCallout: false,
            };
            bossAttacks = [];
            bossPuddles = [];
            setCabinetState('boss');
            setMascotMood('alarm', 1800);
            triggerScreenFlash(getBossFlashColor(profile.kind, 'intro'), 0.42, 260, 'screen');
            updateBossHUD();
            updateBossVisualOverlay();
        }

        function createAliens() {
            aliens = [];
            formationClock = 0;
            if (isBossLevel(level)) {
                createBoss(level);
                return;
            }
            setCabinetState('game');
            const rows = Math.min(3 + Math.floor(level / 2), 5);
            const cols = Math.min(6 + Math.floor(level / 3), 9);
            const alienWidth = 50;
            const alienHeight = 45;
            const padding = 15;
            const startX = (canvas.width - (cols * (alienWidth + padding))) / 2 + 30;
            const startY = 60;
            for (let row = 0; row < rows; row++) {
                for (let col = 0; col < cols; col++) {
                    aliens.push({
                        x: startX + col * (alienWidth + padding),
                        y: startY + row * (alienHeight + padding),
                        width: alienWidth,
                        height: alienHeight,
                        type: row % 3,
                        alive: true,
                        crying: false,
                        cryTimer: 0,
                        fallSpeed: 0,
                        rotation: 0,
                        bobOffset: (formationSample(level * 41 + row) + col / cols) * Math.PI * 2,
                        bobDisplacement: 0,
                        bobPeriod: 310 + 160 * formationSample(level * 73 + row),
                        slipping: false,
                        slipDir: 0,
                        isMinion: false,
                    });
                }
            }
            alienDirection = 1;
            alienSpeed = (0.5 + level * 0.12) * getPreset().alienSpeedMult;
            alienMoveTimer = 0;
        }

        function spawnBossMinion() {
            if (!boss) return;
            const minionCount = aliens.filter(alien => alien.alive && alien.isMinion).length;
            if (minionCount >= 6) return;
            aliens.push({
                x: boss.x + 20 + Math.random() * (boss.width - 40),
                y: boss.y + boss.height - 8,
                width: 42,
                height: 38,
                type: Math.floor(Math.random() * 3),
                alive: true,
                crying: false,
                cryTimer: 0,
                fallSpeed: 0,
                rotation: 0,
                bobOffset: Math.random() * Math.PI * 2,
                slipping: false,
                slipDir: 0,
                isMinion: true,
                vx: (Math.random() > 0.5 ? 1 : -1) * (1.2 + Math.random() * 1.4),
                vy: 0.85 + Math.random() * 0.55 + level * 0.03,
            });
        }

        function raiseHumiliation(amount, x, y, color = '#52d9ff') {
            if (!boss) return;
            boss.humiliation = Math.min(boss.maxHumiliation, boss.humiliation + amount);
            boss.flashTimer = 120;
            createParticles(x, y, color, 8);
            updateBossHUD();
            if (boss.humiliation >= boss.maxHumiliation && boss.vulnerableTimer <= 0) {
                boss.humiliation = 0;
                boss.vulnerableTimer = Math.max(2400, 4800 / getPreset().bossAttackMult);
                boss.flashTimer = 260;
                updateBossHUD();
                updateBossVisualOverlay();
                announce('bossMeltdown', { color: '#7de8ff' });
                addFloatingText(boss.x + boss.width / 2, boss.y - 10, 'MELTDOWN! HIT HARD!', '#7de8ff', 1900, 26, 0);
                triggerScreenFlash(getBossFlashColor(boss.kind, 'meltdown'), 0.52, 240, 'screen');
                playBossMeltdownStinger(boss.kind);
                triggerHaptic('meltdown');
            }
        }

        function damageBoss(amount, reason) {
            if (!boss) return;
            boss.hp = Math.max(0, boss.hp - amount);
            boss.flashTimer = 200;
            addScore(70 * level, boss.x + boss.width / 2, boss.y + boss.height / 2, boss.accent);
            bumpCombo(1, 18, boss.x + boss.width / 2, boss.y + boss.height / 2);
            playHitSound('boss', boss.kind);
            if (reason === 'bazooka') {
                createParticles(boss.x + boss.width / 2, boss.y + boss.height / 2, boss.accent, 18);
            }
            updateBossHUD();
            if (boss.hp <= 0) {
                defeatBoss();
            }
        }

        function defeatBoss() {
            if (!boss) return;
            const defeatX = boss.x + boss.width / 2;
            const defeatY = boss.y + boss.height / 2;
            const defeatedBoss = { ...boss };
            boss = null;
            updateBossHUD();
            updateBossVisualOverlay();
            triggerScreenFlash(getBossFlashColor(defeatedBoss.kind, 'defeat'), 0.78, 360, 'screen');
            createExplosion(defeatX, defeatY, 120);
            createParticles(defeatX, defeatY, defeatedBoss.accent, 36);
            createParticles(defeatX, defeatY, '#fff1b0', 22);
            addScore(1500 * level, defeatX, defeatY, '#ffd24a');
            spawnPowerup(defeatX - 48, defeatY + 12, 'rapid');
            spawnPowerup(defeatX + 48, defeatY + 12, 'bazooka');
            aliens = aliens.filter(alien => !alien.isMinion);
            bossAttacks = [];
            if (!achievements.bossBeat) {
                showAchievement('BOSS PAPERWORK REVOKED!', defeatedBoss.color);
                achievements.bossBeat = true;
            }
            announce('bossDown', { color: defeatedBoss.color });
            playBossDownStinger(defeatedBoss.kind);
            showBossReward(defeatedBoss);
        }

        function spawnBossAttack() {
            if (!boss) return;
            playBossAttackCue(boss.kind);
            if (announcerState.bossCueCooldown <= 0) {
                announce('bossCue', { kind: boss.kind, color: boss.accent });
                announcerState.bossCueCooldown = 2600;
            }
            const attackCount = boss.kind === 'embargo' ? 2 : 1;
            const extraAttack = boss.hp / boss.maxHp < 0.45 ? 1 : 0;
            const totalAttacks = attackCount + extraAttack;
            for (let i = 0; i < totalAttacks; i++) {
                if (boss.kind === 'embargo') {
                    const width = 108 + Math.random() * 26;
                    const side = Math.random() < 0.5 ? 'left' : 'right';
                    bossAttacks.push({
                        mode: 'horizontal',
                        kind: boss.kind,
                        x: side === 'left' ? -width - 20 : canvas.width + 20,
                        y: 150 + Math.random() * 250,
                        width,
                        height: 56,
                        warning: boss.warningMs,
                        speed: boss.attackSpeed,
                        vx: side === 'left' ? boss.attackSpeed : -boss.attackSpeed,
                        color: boss.color,
                        accent: boss.accent,
                    });
                } else {
                    const width = boss.attackWidth;
                    const x = Math.max(0, Math.min(canvas.width - width, Math.random() * (canvas.width - width)));
                    bossAttacks.push({
                        mode: 'vertical',
                        kind: boss.kind,
                        leavesPuddle: boss.kind === 'sobzilla',
                        x,
                        width,
                        y: boss.y + boss.height,
                        height: boss.kind === 'sobzilla' ? 32 : 44,
                        warning: boss.warningMs,
                        speed: boss.attackSpeed,
                        color: boss.color,
                        accent: boss.accent,
                    });
                }
            }
        }

        function createBossPuddle(attack) {
            bossPuddles.push({
                x: attack.x,
                width: attack.width,
                y: canvas.height - 39,
                height: 14,
                timer: 3400,
                pulse: Math.random() * Math.PI * 2,
            });
        }

        function markAlienAsDefeated(alien, hitX, hitY, exploded = false) {
            if (!alien || !alien.alive || alien.crying) return;
            alien.crying = true;
            alien.cryTimer = 1000;
            alien.fallSpeed = exploded ? -5 : -3;
            playHitSound(exploded ? 'boss' : 'normal', exploded && boss ? boss.kind : 'default');
            createParticles(hitX, hitY, '#ffe135', exploded ? 16 : 12);
            createTears(alien.x + alien.width / 2, alien.y);
            addScore(100 * level, alien.x + alien.width / 2, alien.y, '#ffe135');
            bumpCombo(1, exploded ? 20 : 14, alien.x + alien.width / 2, alien.y + alien.height / 2);
            spawnPowerup(alien.x + alien.width / 2, alien.y + alien.height / 2);
            spawnAbsurdDrop(alien.x + alien.width / 2, alien.y + alien.height / 2, false);
        }

        function drawBackground() {
            const theme = getTheme();
            bgTime += isReducedMotion ? 0.003 : 0.01;
            const cx = canvas.width / 2;
            const cy = canvas.height / 2;
            const rad = Math.max(canvas.width, canvas.height) * 0.85;
            const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, rad);
            grad.addColorStop(0, theme.colors[0]);
            grad.addColorStop(0.5, theme.colors[1]);
            grad.addColorStop(1, theme.colors[2]);
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            bgShapes.forEach(shape => {
                ctx.save();
                ctx.translate(shape.x, shape.y);
                ctx.rotate(shape.rotation);
                ctx.globalAlpha = shape.alpha + Math.sin(bgTime + shape.phase) * 0.1;
                ctx.strokeStyle = theme.accent;
                ctx.lineWidth = 1.5;
                const s = shape.size + Math.sin(bgTime * 2 + shape.phase) * 5;
                switch (theme.type) {
                    case 'triangles':
                        ctx.beginPath();
                        ctx.moveTo(0, -s);
                        ctx.lineTo(s * 0.866, s * 0.5);
                        ctx.lineTo(-s * 0.866, s * 0.5);
                        ctx.closePath();
                        ctx.stroke();
                        break;
                    case 'hexagons':
                        ctx.beginPath();
                        for (let i = 0; i < 6; i++) {
                            const angle = i * Math.PI / 3;
                            const px = Math.cos(angle) * s;
                            const py = Math.sin(angle) * s;
                            if (i === 0) ctx.moveTo(px, py);
                            else ctx.lineTo(px, py);
                        }
                        ctx.closePath();
                        ctx.stroke();
                        break;
                    case 'circles':
                        ctx.beginPath();
                        ctx.arc(0, 0, s * 0.6, 0, Math.PI * 2);
                        ctx.stroke();
                        break;
                    case 'diamonds':
                        ctx.beginPath();
                        ctx.moveTo(0, -s);
                        ctx.lineTo(s * 0.7, 0);
                        ctx.lineTo(0, s);
                        ctx.lineTo(-s * 0.7, 0);
                        ctx.closePath();
                        ctx.stroke();
                        break;
                    case 'spiral':
                        ctx.beginPath();
                        for (let i = 0; i < 50; i++) {
                            const angle = i * 0.3 + bgTime;
                            const r = i * s / 50;
                            const px = Math.cos(angle) * r;
                            const py = Math.sin(angle) * r;
                            if (i === 0) ctx.moveTo(px, py);
                            else ctx.lineTo(px, py);
                        }
                        ctx.stroke();
                        break;
                    case 'squares':
                        ctx.strokeRect(-s / 2, -s / 2, s, s);
                        ctx.strokeRect(-s / 3, -s / 3, s * 2 / 3, s * 2 / 3);
                        break;
                    case 'stars':
                        ctx.beginPath();
                        for (let i = 0; i < 5; i++) {
                            const angle1 = (i * 4 * Math.PI / 5) - Math.PI / 2;
                            const angle2 = ((i + 0.5) * 4 * Math.PI / 5) - Math.PI / 2;
                            ctx.lineTo(Math.cos(angle1) * s, Math.sin(angle1) * s);
                            ctx.lineTo(Math.cos(angle2) * s * 0.4, Math.sin(angle2) * s * 0.4);
                        }
                        ctx.closePath();
                        ctx.stroke();
                        break;
                    default:
                        ctx.beginPath();
                        for (let i = 0; i < 30; i++) {
                            const angle = i * 0.5 + bgTime * 2;
                            const r = s * (1 - i / 30);
                            ctx.lineTo(Math.cos(angle) * r, Math.sin(angle) * r);
                        }
                        ctx.stroke();
                        ctx.beginPath();
                        ctx.arc(0, 0, s * 0.3, 0, Math.PI * 2);
                        ctx.stroke();
                        break;
                }
                ctx.restore();
                shape.y += shape.speed;
                shape.rotation += shape.rotSpeed;
                if (shape.y > canvas.height + shape.size) {
                    shape.y = -shape.size;
                    shape.x = Math.random() * canvas.width;
                }
            });
            ctx.fillStyle = 'rgba(0, 0, 0, 0.03)';
            for (let y = 0; y < canvas.height; y += 4) {
                ctx.fillRect(0, y, canvas.width, 2);
            }
        }

        function drawMonkey(x, y, mirrored = false) {
            ctx.save();
            ctx.translate(x + monkey.width / 2, y + monkey.height / 2);
            if (mirrored) ctx.scale(-1, 1);
            // Cosmetic pilot swap: the original 60x60 physics and weapons remain shared.
            if (!geometryPilot.draw(ctx, -40, -40, 80, 80)) {
                ctx.fillStyle = '#8b4513';
                ctx.beginPath();
                ctx.ellipse(0, 5, 25, 28, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#deb887';
                ctx.beginPath();
                ctx.ellipse(0, 0, 18, 20, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.ellipse(-7, -5, 5, 6, 0, 0, Math.PI * 2);
                ctx.ellipse(7, -5, 5, 6, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(-7, -4, 3, 0, Math.PI * 2);
                ctx.arc(7, -4, 3, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.arc(-8, -6, 1.5, 0, Math.PI * 2);
                ctx.arc(6, -6, 1.5, 0, Math.PI * 2);
                ctx.fill();
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 2, 8, 0.2, Math.PI - 0.2);
                ctx.stroke();
                ctx.fillStyle = '#8b4513';
                ctx.beginPath();
                ctx.arc(-22, -5, 10, 0, Math.PI * 2);
                ctx.arc(22, -5, 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#deb887';
                ctx.beginPath();
                ctx.arc(-22, -5, 6, 0, Math.PI * 2);
                ctx.arc(22, -5, 6, 0, Math.PI * 2);
                ctx.fill();
            }
            if (monkey.powerups.bazooka) {
                ctx.fillStyle = '#444';
                ctx.fillRect(8, -8, 35, 12);
                ctx.fillStyle = '#666';
                ctx.fillRect(8, -5, 35, 6);
                ctx.fillStyle = '#333';
                ctx.beginPath();
                ctx.arc(43, -2, 6, 0, Math.PI * 2);
                ctx.fill();
            } else if (monkey.powerups.gun) {
                ctx.fillStyle = '#555';
                ctx.fillRect(12, -3, 25, 8);
                ctx.fillStyle = '#777';
                ctx.fillRect(12, -1, 25, 4);
            }
            ctx.restore();
        }

        function drawAlien(alien) {
            ctx.save();
            ctx.translate(alien.x + alien.width / 2, alien.y + alien.height / 2);
            if (alien.crying || alien.slipping) ctx.rotate(alien.rotation);
            const colors = ['#7fff00', '#ff69b4', '#9370db'];
            const bodyColor = colors[alien.type];
            if (!alien.crying) {
                ctx.shadowColor = bodyColor;
                ctx.shadowBlur = alien.isMinion ? 6 : 10;
            }
            ctx.fillStyle = bodyColor;
            ctx.beginPath();
            ctx.ellipse(0, 5, alien.isMinion ? 18 : 22, alien.isMinion ? 14 : 18, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(0, -8, alien.isMinion ? 14 : 18, alien.isMinion ? 12 : 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            if (alien.crying) {
                ctx.lineWidth = 3;
                ctx.strokeStyle = '#000';
                ctx.beginPath();
                ctx.moveTo(-10, -10); ctx.lineTo(-4, -8);
                ctx.moveTo(-10, -6); ctx.lineTo(-4, -8);
                ctx.moveTo(10, -10); ctx.lineTo(4, -8);
                ctx.moveTo(10, -6); ctx.lineTo(4, -8);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.ellipse(-8, -10, alien.isMinion ? 6 : 8, alien.isMinion ? 8 : 10, 0, 0, Math.PI * 2);
                ctx.ellipse(8, -10, alien.isMinion ? 6 : 8, alien.isMinion ? 8 : 10, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(-8, -8, alien.isMinion ? 3 : 4, 0, Math.PI * 2);
                ctx.arc(8, -8, alien.isMinion ? 3 : 4, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = '#ff0000';
                ctx.beginPath();
                ctx.arc(-8, -8, 2, 0, Math.PI * 2);
                ctx.arc(8, -8, 2, 0, Math.PI * 2);
                ctx.fill();
            }
            if (alien.crying) {
                ctx.strokeStyle = '#000';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.arc(0, 8, 6, Math.PI + 0.3, -0.3);
                ctx.stroke();
            } else {
                ctx.fillStyle = '#000';
                ctx.beginPath();
                ctx.arc(0, 2, 6, 0, Math.PI);
                ctx.fill();
            }
            ctx.strokeStyle = bodyColor;
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.moveTo(-8, -22); ctx.lineTo(-12, -32);
            ctx.moveTo(8, -22); ctx.lineTo(12, -32);
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-12, -32, 4, 0, Math.PI * 2);
            ctx.arc(12, -32, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawBoss() {
            if (!boss) return;
            ctx.save();
            ctx.translate(boss.x + boss.width / 2, boss.y + boss.height / 2);
            const wobble = boss.vulnerableTimer > 0 ? Math.sin(Date.now() / 70) * 0.08 : 0;
            ctx.rotate(wobble);
            if (boss.flashTimer > 0) {
                ctx.shadowColor = boss.accent;
                ctx.shadowBlur = 18;
            }
            ctx.fillStyle = boss.color;
            ctx.beginPath();
            ctx.ellipse(0, 12, 92, 48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(0, -24, 76, 58, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.ellipse(-26, -34, 16, 20, 0, 0, Math.PI * 2);
            ctx.ellipse(26, -34, 16, 20, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = boss.vulnerableTimer > 0 ? '#ff3158' : '#000';
            ctx.beginPath();
            ctx.arc(-24, -31, 8, 0, Math.PI * 2);
            ctx.arc(24, -31, 8, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-27, -35, 2.4, 0, Math.PI * 2);
            ctx.arc(21, -35, 2.4, 0, Math.PI * 2);
            ctx.fill();

            ctx.strokeStyle = '#1c1c1c';
            ctx.lineWidth = 4;
            ctx.beginPath();
            if (boss.vulnerableTimer > 0) ctx.arc(0, -4, 24, 0.15, Math.PI - 0.15);
            else ctx.arc(0, 10, 18, Math.PI + 0.25, -0.25);
            ctx.stroke();

            ctx.strokeStyle = boss.color;
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.moveTo(-30, -70); ctx.lineTo(-44, -92);
            ctx.moveTo(30, -70); ctx.lineTo(44, -92);
            ctx.stroke();
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(-44, -92, 8, 0, Math.PI * 2);
            ctx.arc(44, -92, 8, 0, Math.PI * 2);
            ctx.fill();

            if (boss.kind === 'inspector') {
                ctx.fillStyle = '#364153';
                ctx.fillRect(48, -10, 52, 68);
                ctx.fillStyle = '#9db0c7';
                ctx.fillRect(54, -2, 40, 50);
                ctx.fillStyle = '#ff8f1f';
                ctx.fillRect(60, 8, 28, 8);
                ctx.fillStyle = '#101826';
                ctx.font = 'bold 14px sans-serif';
                ctx.fillText('B$S', 64, 26);
            } else if (boss.kind === 'sobzilla') {
                ctx.fillStyle = '#52d9ff';
                ctx.beginPath();
                ctx.ellipse(-32, -6, 8, 22, 0, 0, Math.PI * 2);
                ctx.ellipse(32, -6, 8, 22, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#5d3946';
                ctx.fillRect(-56, 32, 112, 42);
                ctx.strokeStyle = '#ffb347';
                ctx.lineWidth = 3;
                ctx.strokeRect(-56, 32, 112, 42);
                ctx.fillStyle = '#ffd24a';
                ctx.fillRect(-10, 40, 20, 28);
            }

            if (boss.vulnerableTimer > 0) {
                ctx.strokeStyle = '#fff0a0';
                ctx.lineWidth = 3;
                ctx.beginPath();
                ctx.arc(0, 0, 28 + Math.sin(Date.now() / 60) * 4, 0, Math.PI * 2);
                ctx.stroke();
            }
            ctx.restore();
        }

        function drawBanana(banana) {
            ctx.save();
            ctx.translate(banana.x, banana.y);
            ctx.rotate(banana.rotation);
            const scale = banana.isBazooka ? 1.8 : (banana.isGun ? 0.8 : 1);
            ctx.scale(scale, scale);
            if (banana.isBazooka) {
                ctx.fillStyle = '#ff0066';
                ctx.fillRect(-15, -10, 30, 20);
                ctx.fillStyle = '#ff6600';
                ctx.beginPath();
                ctx.moveTo(15, -10);
                ctx.lineTo(25, 0);
                ctx.lineTo(15, 10);
                ctx.fill();
                ctx.fillStyle = `rgba(255, 100, 0, ${Math.random() * 0.8 + 0.2})`;
                ctx.beginPath();
                ctx.arc(-20, 0, Math.random() * 8 + 4, 0, Math.PI * 2);
                ctx.fill();
            } else if (banana.isGun) {
                ctx.fillStyle = '#ffff00';
                ctx.beginPath();
                ctx.ellipse(0, 0, 10, 5, 0, 0, Math.PI * 2);
                ctx.fill();
            } else {
                ctx.fillStyle = '#ffe135';
                ctx.beginPath();
                ctx.arc(0, 0, 10, 0, Math.PI, true);
                ctx.lineTo(0, 0);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(0, 0, 10, Math.PI, Math.PI * 2, true);
                ctx.lineTo(0, 0);
                ctx.fill();
                ctx.fillStyle = '#8b4513';
                ctx.fillRect(-2, -10, 4, 20);
            }
            ctx.restore();
        }

        function drawGroundBanana(banana) {
            ctx.save();
            ctx.translate(banana.x, banana.y);
            ctx.rotate(banana.rotation);
            ctx.globalAlpha = banana.alpha;
            ctx.fillStyle = '#ffe135';
            ctx.beginPath();
            ctx.moveTo(-20, 0);
            ctx.lineTo(20, 0);
            ctx.lineTo(10, -15);
            ctx.lineTo(-10, -15);
            ctx.closePath();
            ctx.fill();
            ctx.restore();
        }

        function drawPowerup(powerup) {
            ctx.save();
            ctx.translate(powerup.x, powerup.y);
            powerup.pulse += 0.1;
            const scale = 1 + Math.sin(powerup.pulse) * 0.1;
            ctx.scale(scale, scale);
            ctx.shadowColor = powerup.color;
            ctx.shadowBlur = 15;
            ctx.fillStyle = powerup.color;
            ctx.beginPath();
            ctx.arc(0, 0, 15, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.fillStyle = '#000';
            ctx.font = 'bold 16px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(powerup.symbol, 0, 2);
            ctx.restore();
        }

        function drawAbsurdDrop(item) {
            ctx.save();
            ctx.translate(item.x, item.y);
            ctx.rotate(item.rot);
            ctx.shadowColor = item.color;
            ctx.shadowBlur = 10;
            ctx.font = `${item.size}px sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(item.emoji, 0, 0);
            ctx.restore();
        }

        function drawBossPuddles() {
            bossPuddles.forEach(puddle => {
                ctx.save();
                const shimmer = 0.78 + Math.sin(Date.now() / 140 + puddle.pulse) * 0.12;
                ctx.globalAlpha = puddle.timer < 800 ? puddle.timer / 800 : 0.78;
                ctx.fillStyle = `rgba(82, 217, 255, ${shimmer})`;
                ctx.fillRect(puddle.x, puddle.y, puddle.width, puddle.height);
                ctx.fillStyle = 'rgba(255, 255, 255, 0.2)';
                ctx.fillRect(puddle.x + 6, puddle.y + 2, Math.max(0, puddle.width - 12), 3);
                ctx.restore();
            });
        }

        function drawBossAttacks() {
            bossAttacks.forEach(attack => {
                ctx.save();
                if (attack.warning > 0) {
                    if (attack.mode === 'horizontal') {
                        ctx.fillStyle = 'rgba(255, 108, 140, 0.18)';
                        ctx.fillRect(0, attack.y, canvas.width, attack.height);
                    } else {
                        ctx.fillStyle = attack.kind === 'sobzilla' ? 'rgba(82, 217, 255, 0.18)' : 'rgba(255, 95, 104, 0.18)';
                        ctx.fillRect(attack.x, 0, attack.width, canvas.height);
                    }
                    ctx.fillStyle = attack.accent;
                    ctx.font = 'bold 12px sans-serif';
                    ctx.textAlign = 'center';
                    if (attack.mode === 'horizontal') {
                        ctx.fillText('EMBARGO SWEEP', canvas.width / 2, attack.y - 10);
                    } else {
                        ctx.fillText(attack.kind === 'sobzilla' ? 'TEAR LANE' : 'WARNING', attack.x + attack.width / 2, 80);
                    }
                } else {
                    if (attack.mode === 'horizontal') {
                        ctx.fillStyle = '#5d3946';
                        ctx.fillRect(attack.x, attack.y, attack.width, attack.height);
                        ctx.strokeStyle = attack.accent;
                        ctx.lineWidth = 3;
                        ctx.strokeRect(attack.x, attack.y, attack.width, attack.height);
                        ctx.fillStyle = '#ffd24a';
                        ctx.fillRect(attack.x + attack.width * 0.35, attack.y + 10, attack.width * 0.3, attack.height - 20);
                    } else {
                        ctx.fillStyle = attack.color;
                        ctx.fillRect(attack.x, attack.y, attack.width, attack.height);
                        ctx.strokeStyle = attack.accent;
                        ctx.lineWidth = 2;
                        ctx.strokeRect(attack.x, attack.y, attack.width, attack.height);
                        if (attack.kind === 'sobzilla') {
                            ctx.fillStyle = 'rgba(255,255,255,0.22)';
                            ctx.fillRect(attack.x + 8, attack.y + 4, Math.max(0, attack.width - 16), 5);
                        }
                    }
                }
                ctx.restore();
            });
        }

        function drawFloatingTexts() {
            floatingTexts.forEach(text => {
                ctx.save();
                ctx.globalAlpha = Math.max(0, text.life / 1600);
                ctx.font = `bold ${text.size}px sans-serif`;
                ctx.fillStyle = text.color;
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.shadowColor = 'rgba(0, 0, 0, 0.8)';
                ctx.shadowBlur = 5;
                ctx.fillText(text.text, text.x, text.y);
                ctx.restore();
            });
        }

        function drawExplosion(explosion) {
            ctx.save();
            ctx.globalAlpha = explosion.life;
            ctx.fillStyle = '#ff6600';
            ctx.shadowColor = '#ffff00';
            ctx.shadowBlur = 20;
            ctx.beginPath();
            ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }

        function drawParticles() {
            particles.forEach(particle => {
                ctx.save();
                ctx.globalAlpha = particle.life;
                ctx.fillStyle = particle.color;
                if (particle.isTear) {
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size / 2, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillRect(particle.x, particle.y, particle.size, particle.size);
                }
                ctx.restore();
            });
        }

        function drawGroundBananas() { groundBananas.forEach(drawGroundBanana); }
        function drawPowerups() { powerups.forEach(drawPowerup); }
        function drawAbsurdDrops() { absurdDrops.forEach(drawAbsurdDrop); }
        function drawBananas() { bananas.forEach(drawBanana); }
        function drawAliens() { aliens.forEach(alien => { if (alien.alive) drawAlien(alien); }); }
        function drawExplosions() { explosions.forEach(drawExplosion); }

        function throwBanana(fromX, ignoreCooldown = false) {
            if (!ignoreCooldown && monkey.throwCooldown > 0) return;
            const isBazooka = monkey.powerups.bazooka;
            const isGun = monkey.powerups.gun;
            let shots = 1;
            if (monkey.powerups.triple) shots = 3;
            else if (monkey.powerups.double) shots = 2;
            const spread = shots > 1 ? 12 : 0;
            const speed = monkey.bananaSpeed * (monkey.powerups.range ? 1.5 : 1) * (isGun ? 1.8 : 1);
            for (let i = 0; i < shots; i++) {
                const angle = shots === 1 ? 0 : (i - (shots - 1) / 2) * spread;
                const radians = (angle - 90) * Math.PI / 180;
                bananas.push({
                    x: fromX,
                    y: monkey.y,
                    vx: Math.cos(radians) * speed * 0.3,
                    vy: -speed,
                    rotation: 0,
                    width: isBazooka ? 50 : 30,
                    height: isBazooka ? 25 : 15,
                    isBazooka,
                    isGun,
                    explosionRadius: isBazooka ? 80 : 0,
                });
            }
            let cooldown = monkey.powerups.rapid ? monkey.throwRate / 2.5 : (isGun ? monkey.throwRate / 3 : monkey.throwRate);
            if (sillyFX.jam > 0) cooldown *= 1.7;
            if (!ignoreCooldown) {
                playShotSound(isBazooka ? 'bazooka' : (isGun ? 'gun' : 'banana'));
                triggerHaptic('shot');
            }
            if (!ignoreCooldown) monkey.throwCooldown = cooldown;
        }

        function checkRectHit(x, y, target) {
            return x > target.x && x < target.x + target.width && y > target.y && y < target.y + target.height;
        }

        function updateMonkey(dt) {
            if (levelTransition) return;
            const step = dt / 16.6667;
            const speedMult = sillyFX.turbo > 0 ? 1.45 : 1;
            const speed = monkey.speed * speedMult * step;
            const leftPressed = keys.ArrowLeft || keys.KeyA;
            const rightPressed = keys.ArrowRight || keys.KeyD;
            const invert = sillyFX.invert > 0;
            if (invert ? rightPressed : leftPressed) {
                monkey.x -= speed;
                if (monkey.powerups.doubleMonkey) secondMonkey.x -= speed;
            }
            if (invert ? leftPressed : rightPressed) {
                monkey.x += speed;
                if (monkey.powerups.doubleMonkey) secondMonkey.x += speed;
            }
            if (canvasDrag?.moved && !leftPressed && !rightPressed) {
                const shift = Math.max(-speed * 1.8, Math.min(speed * 1.8, canvasDrag.targetX - monkey.x));
                monkey.x += shift;
                if (monkey.powerups.doubleMonkey) secondMonkey.x += shift;
            }
            monkey.x = Math.max(0, Math.min(canvas.width - monkey.width, monkey.x));
            if (monkey.powerups.doubleMonkey) {
                secondMonkey.x = Math.max(0, Math.min(canvas.width - monkey.width, secondMonkey.x));
            }
            if (monkey.throwCooldown > 0) monkey.throwCooldown -= dt;
            if (keys.Space || performance.now() < tapShotUntil) {
                const canShoot = monkey.throwCooldown <= 0;
                if (canShoot) tapShotUntil = 0;
                throwBanana(monkey.x + monkey.width / 2);
                if (monkey.powerups.doubleMonkey && canShoot) throwBanana(secondMonkey.x + monkey.width / 2, true);
            }
        }

        function updateBoss(dt) {
            if (!boss || levelTransition) return;
            const step = dt / 16.6667;
            announcerState.bossCueCooldown = Math.max(0, announcerState.bossCueCooldown - dt);
            if (boss.introTimer > 0) boss.introTimer -= dt;
            boss.x += boss.vx * step;
            if (boss.x < 20 || boss.x + boss.width > canvas.width - 20) boss.vx *= -1;
            boss.attackCooldown -= dt;
            boss.summonCooldown -= dt;
            boss.flashTimer = Math.max(0, boss.flashTimer - dt);
            if (boss.vulnerableTimer > 0) {
                boss.vulnerableTimer -= dt;
            } else if (boss.humiliation > 0) {
                boss.humiliation = Math.max(0, boss.humiliation - dt * 0.01);
            }
            if (!boss.pressureCallout && boss.hp / boss.maxHp <= 0.45) {
                boss.pressureCallout = true;
                announce('bossPressure', { color: boss.accent });
            }
            if (boss.attackCooldown <= 0 && boss.introTimer <= 0) {
                spawnBossAttack();
                boss.attackCooldown = boss.attackEvery * (boss.hp / boss.maxHp < 0.45 ? 0.75 : 1);
            }
            if (boss.summonCooldown <= 0 && boss.introTimer <= 0) {
                spawnBossMinion();
                if (boss.kind === 'embargo' && Math.random() < 0.45) spawnBossMinion();
                boss.summonCooldown = boss.summonEvery;
            }

            for (let i = bossPuddles.length - 1; i >= 0; i--) {
                const puddle = bossPuddles[i];
                puddle.timer -= dt;
                const hitsMonkey = monkey.x + monkey.width > puddle.x && monkey.x < puddle.x + puddle.width && monkey.y + monkey.height > puddle.y && monkey.y < puddle.y + puddle.height + 12;
                const hitsBuddy = monkey.powerups.doubleMonkey && secondMonkey.active && secondMonkey.x + monkey.width > puddle.x && secondMonkey.x < puddle.x + puddle.width && monkey.y + monkey.height > puddle.y && monkey.y < puddle.y + puddle.height + 12;
                if (hitsMonkey || hitsBuddy) {
                    createParticles(puddle.x + puddle.width / 2, puddle.y, '#52d9ff', 10);
                    applyAbsurdEffect('jam');
                    bossPuddles.splice(i, 1);
                    continue;
                }
                if (puddle.timer <= 0) bossPuddles.splice(i, 1);
            }

            for (let i = bossAttacks.length - 1; i >= 0; i--) {
                const attack = bossAttacks[i];
                if (attack.warning > 0) {
                    attack.warning -= dt;
                } else {
                    if (attack.mode === 'horizontal') {
                        attack.x += attack.vx * step;
                    } else {
                        attack.y += attack.speed * step;
                    }
                    const hitsMonkey = monkey.x + monkey.width > attack.x && monkey.x < attack.x + attack.width && monkey.y + monkey.height > attack.y && monkey.y < attack.y + attack.height;
                    const hitsBuddy = monkey.powerups.doubleMonkey && secondMonkey.active && secondMonkey.x + monkey.width > attack.x && secondMonkey.x < attack.x + attack.width && monkey.y + monkey.height > attack.y && monkey.y < attack.y + attack.height;
                    if (hitsMonkey || hitsBuddy) {
                        bossAttacks.splice(i, 1);
                        loseLife();
                        continue;
                    }
                    if (attack.mode === 'horizontal') {
                        if ((attack.vx > 0 && attack.x > canvas.width + 40) || (attack.vx < 0 && attack.x + attack.width < -40)) {
                            bossAttacks.splice(i, 1);
                        }
                    } else if (attack.y + attack.height >= canvas.height - 25) {
                        if (attack.leavesPuddle) {
                            createBossPuddle(attack);
                        } else {
                            createParticles(attack.x + attack.width / 2, canvas.height - 36, attack.accent, 8);
                        }
                        bossAttacks.splice(i, 1);
                    } else if (attack.y > canvas.height + 40) {
                        bossAttacks.splice(i, 1);
                    }
                }
            }
            updateBossHUD();
            updateBossVisualOverlay();
        }

        function updateAliens(dt) {
            if (levelTransition) return;
            if (boss) {
                const step = dt / 16.6667;
                aliens.forEach(alien => {
                    if (!alien.alive) return;
                    if (!alien.crying && !alien.slipping) {
                        alien.x += alien.vx * step;
                        alien.y += alien.vy * step;
                        if (alien.x <= 0 || alien.x >= canvas.width - alien.width) alien.vx *= -1;
                        if (alien.y > canvas.height - 96) {
                            alien.alive = false;
                            loseLife();
                        }
                    }
                    if (alien.crying) {
                        alien.cryTimer -= dt;
                        alien.fallSpeed += 0.5;
                        alien.y += alien.fallSpeed;
                        alien.rotation += 0.1 * (alien.slipDir || 1);
                        if (Math.random() < 0.3) createTears(alien.x + alien.width / 2, alien.y + alien.height / 2);
                        if (alien.y > canvas.height + 50) alien.alive = false;
                    }
                    if (alien.slipping && !alien.crying) {
                        alien.x += alien.slipDir * 8;
                        alien.rotation += alien.slipDir * 0.2;
                        if (Math.abs(alien.rotation) > 1) {
                            alien.crying = true;
                            alien.cryTimer = 1000;
                            createParticles(alien.x + alien.width / 2, alien.y + alien.height / 2, '#ffff00', 15);
                        }
                    }
                });
                return;
            }

            formationClock += dt;
            alienMoveTimer += dt;
            if (alienMoveTimer > 16) {
                alienMoveTimer = 0;
                let hitEdge = false;
                let lowestY = 0;
                aliens.forEach(alien => {
                    if (!alien.alive) return;
                    if (!alien.crying && !alien.slipping) {
                        alien.x += alienDirection * alienSpeed;
                        const bob = 5 * Math.sin(formationClock / alien.bobPeriod + alien.bobOffset);
                        alien.y += bob - alien.bobDisplacement;
                        alien.bobDisplacement = bob;
                        if (alien.x <= 10 || alien.x >= canvas.width - alien.width - 10) hitEdge = true;
                        lowestY = Math.max(lowestY, alien.y);
                    }
                });
                if (hitEdge) {
                    alienDirection *= -1;
                    aliens.forEach(alien => {
                        if (alien.alive && !alien.crying && !alien.slipping) alien.y += 12;
                    });
                }
                if (lowestY > canvas.height - 100) loseLife();
            }
            aliens.forEach(alien => {
                if (alien.crying) {
                    alien.cryTimer -= dt;
                    alien.fallSpeed += 0.5;
                    alien.y += alien.fallSpeed;
                    alien.rotation += 0.1 * (alien.slipDir || 1);
                    if (Math.random() < 0.3) createTears(alien.x + alien.width / 2, alien.y + alien.height / 2);
                    if (alien.y > canvas.height + 50) alien.alive = false;
                }
                if (alien.slipping && !alien.crying) {
                    alien.x += alien.slipDir * 8;
                    alien.rotation += alien.slipDir * 0.2;
                    if (Math.abs(alien.rotation) > 1) {
                        alien.crying = true;
                        alien.cryTimer = 1000;
                        createParticles(alien.x + alien.width / 2, alien.y + alien.height / 2, '#ffff00', 15);
                    }
                }
            });
        }

        function updateBananas() {
            for (let i = bananas.length - 1; i >= 0; i--) {
                const banana = bananas[i];
                banana.x += banana.vx;
                banana.y += banana.vy;
                banana.rotation += banana.isGun ? 0.5 : 0.3;
                let hit = false;
                let aliensHitCount = 0;

                if (boss && checkRectHit(banana.x, banana.y, boss)) {
                    hit = true;
                    if (banana.isBazooka) {
                        createExplosion(banana.x, banana.y, banana.explosionRadius);
                    } else {
                        raiseHumiliation(banana.isGun ? 12 : 10, banana.x, banana.y);
                        if (boss.vulnerableTimer > 0) {
                            damageBoss(banana.isGun ? 3 : 2, banana.isGun ? 'gun' : 'banana');
                        } else {
                            addFloatingText(banana.x, banana.y - 10, 'EMBARRASSED!', '#52d9ff', 700, 13, 0.12);
                        }
                    }
                    createParticles(banana.x, banana.y, banana.isBazooka ? '#ff7d5e' : '#52d9ff', 12);
                }

                aliens.forEach(alien => {
                    if (!alien.alive || alien.crying || hit) return;
                    if (checkRectHit(banana.x, banana.y, alien)) {
                        hit = true;
                        aliensHitCount += 1;
                        if (banana.isBazooka) createExplosion(banana.x, banana.y, banana.explosionRadius);
                        else markAlienAsDefeated(alien, banana.x, banana.y);
                        groundBananas.push({ x: banana.x, y: canvas.height - 25, rotation: Math.random() * Math.PI, timer: 1500, alpha: 1 });
                    }
                });

                if (aliensHitCount === 2 && !achievements.doubleKill) {
                    showAchievement('DOUBLE MONKEY MAYHEM!', '#ff00ff');
                    achievements.doubleKill = true;
                } else if (aliensHitCount >= 3 && !achievements.tripleKill) {
                    showAchievement('TRIPLE THREAT TOSS!', '#ff00ff');
                    achievements.tripleKill = true;
                }

                if (hit || banana.y < -30 || banana.x < -20 || banana.x > canvas.width + 20) {
                    bananas.splice(i, 1);
                }
            }
        }

        function updateGroundBananas(dt) {
            for (let i = groundBananas.length - 1; i >= 0; i--) {
                const banana = groundBananas[i];
                banana.timer -= dt;
                if (banana.timer < 500) banana.alpha = banana.timer / 500;
                aliens.forEach(alien => {
                    if (!alien.alive || alien.crying || alien.slipping) return;
                    const dist = Math.abs(alien.x + alien.width / 2 - banana.x);
                    if (dist < 30 && alien.y > canvas.height - 150) {
                        alien.slipping = true;
                        alien.slipDir = alien.x > banana.x ? 1 : -1;
                        playHitSound('normal', 'slip');
                        createParticles(banana.x, banana.y, '#ffe135', 8);
                        addScore(150 * level, alien.x + alien.width / 2, alien.y, '#ffe135');
                        bumpCombo(1, 18, alien.x + alien.width / 2, alien.y);
                        spawnAbsurdDrop(alien.x + alien.width / 2, alien.y + alien.height / 2, false);
                    }
                });
                if (banana.timer <= 0) groundBananas.splice(i, 1);
            }
        }

        function updatePowerups() {
            for (let i = powerups.length - 1; i >= 0; i--) {
                const powerup = powerups[i];
                powerup.y += powerup.vy;
                const hitsMonkey = powerup.x > monkey.x && powerup.x < monkey.x + monkey.width && powerup.y > monkey.y && powerup.y < monkey.y + monkey.height;
                const hitsBuddy = monkey.powerups.doubleMonkey && powerup.x > secondMonkey.x && powerup.x < secondMonkey.x + monkey.width && powerup.y > monkey.y && powerup.y < monkey.y + monkey.height;
                if (hitsMonkey || hitsBuddy) {
                    applyPowerup(powerup.type);
                    createParticles(powerup.x, powerup.y, powerup.color, 24);
                    powerups.splice(i, 1);
                    continue;
                }
                if (powerup.y > canvas.height + 30) powerups.splice(i, 1);
            }
        }

        function updateAbsurdDrops(dt) {
            for (let i = absurdDrops.length - 1; i >= 0; i--) {
                const item = absurdDrops[i];
                item.t += dt;
                switch (item.behavior) {
                    case 'wobble':
                        item.x = item.startX + Math.sin(item.t / 200) * 15;
                        item.y += item.vy * (dt / 16.6667);
                        break;
                    case 'zigzag':
                        item.x += Math.sin(item.t / 100) * 3 * (dt / 16.6667);
                        item.y += item.vy * (dt / 16.6667);
                        break;
                    case 'spiral':
                        item.x = item.startX + Math.cos(item.t / 150) * 30;
                        item.y = item.startY + item.t / 10;
                        break;
                    case 'drift':
                        item.x += Math.sin(item.t / 500) * 1 * (dt / 16.6667);
                        item.y += item.vy * 0.8 * (dt / 16.6667);
                        break;
                    case 'parachute':
                        item.y += item.vy * 0.5 * (dt / 16.6667);
                        break;
                    case 'meteor':
                        item.y += item.vy * 1.5 * (dt / 16.6667);
                        break;
                    case 'bounce':
                        item.y += item.vy * (dt / 16.6667);
                        if (item.y > canvas.height - 25 && item.bounces < 3) {
                            item.vy *= -0.6;
                            item.bounces += 1;
                        }
                        break;
                    case 'slinky':
                        item.y += item.vy * (dt / 16.6667);
                        item.x += Math.sin(item.t / 50) * 5 * (dt / 16.6667);
                        break;
                    default:
                        item.y += item.vy * (dt / 16.6667);
                        break;
                }
                item.rot += item.rotSpeed * (dt / 16.6667);
                const hitsMonkey = item.x > monkey.x && item.x < monkey.x + monkey.width && item.y > monkey.y && item.y < monkey.y + monkey.height;
                const hitsBuddy = monkey.powerups.doubleMonkey && item.x > secondMonkey.x && item.x < secondMonkey.x + monkey.width && item.y > monkey.y && item.y < monkey.y + monkey.height;
                if (hitsMonkey || hitsBuddy) {
                    if (item.isHazard) loseLife();
                    else collectAbsurdDrop(item);
                    absurdDrops.splice(i, 1);
                    continue;
                }
                if (item.y > canvas.height - 25) {
                    handleDropGround(item);
                    absurdDrops.splice(i, 1);
                }
            }
        }

        function updateFloatingTexts(dt) {
            for (let i = floatingTexts.length - 1; i >= 0; i--) {
                const text = floatingTexts[i];
                text.life -= dt;
                text.y -= 0.5 * (dt / 16.6667);
                text.x += text.drift * (dt / 16.6667);
                if (text.life <= 0) floatingTexts.splice(i, 1);
            }
        }

        function updateExplosions(dt) {
            for (let i = explosions.length - 1; i >= 0; i--) {
                const explosion = explosions[i];
                explosion.radius += (explosion.maxRadius / 10) * (dt / 16.6667);
                explosion.life -= 0.05 * (dt / 16.6667);
                if (explosion.life <= 0) explosions.splice(i, 1);
            }
        }

        function updateParticles(dt) {
            for (let i = particles.length - 1; i >= 0; i--) {
                const particle = particles[i];
                particle.x += particle.vx * (dt / 16.6667);
                particle.y += particle.vy * (dt / 16.6667);
                particle.life -= 0.02 * (dt / 16.6667);
                if (particle.isTear) particle.vy += 0.1;
                if (particle.life <= 0) particles.splice(i, 1);
            }
        }

        function updateSillyFX(dt) {
            Object.keys(sillyFX).forEach(key => {
                if (sillyFX[key] > 0) {
                    sillyFX[key] -= dt;
                    if (sillyFX[key] < 0) sillyFX[key] = 0;
                }
            });
        }

        function loseLife() {
            if (cheats.invincible) {
                addFloatingText(monkey.x + monkey.width / 2, monkey.y - 18, 'INVINCIBLE', '#8cc0ff', 900, 16, 0);
                setMascotMood('cheat', 1000);
                return;
            }
            if (!gameRunning || levelTransition) return;
            lives -= 1;
            updateUI();
            announce('lifeLost');
            resetCombo();
            setMascotMood('pain', 1200);
            if (lives === 1) {
                announce('nearDeath', { color: '#ff8a8f' });
            }
            if (lives <= 0) {
                setMascotMood('sad', 2200);
                gameOver();
                return;
            }
            monkey.x = 370;
            monkey.throwCooldown = 0;
            bananas = [];
            bossAttacks = [];
            clearPowerupTimers();
            Object.keys(monkey.powerups).forEach(key => {
                monkey.powerups[key] = false;
            });
            secondMonkey.x = 430;
            secondMonkey.active = false;
            updatePowerupUI();
            if (getPreset().pityDropOnLifeLoss) {
                spawnPowerup(canvas.width / 2, canvas.height * 0.4, Math.random() > 0.5 ? 'rapid' : 'double');
            }
        }

        function pauseGame(silent = false) {
            if (!gameRunning || paused || levelTransition || bossRewardPending) return;
            paused = true;
            canvasDrag = null;
            tapShotUntil = 0;
            setCabinetState('pause');
            setMascotMood('idle', 1200);
            pauseOverlay.style.display = 'flex';
            if (!silent) announce('pause');
        }

        function unpauseGame() {
            if (!gameRunning || !paused || bossRewardPending) return;
            paused = false;
            pauseOverlay.style.display = 'none';
            setCabinetState(boss ? 'boss' : 'game');
            setMascotMood(boss ? 'alarm' : 'hype', 1200);
            announce('unpause');
            lastTime = performance.now();
            requestAnimationFrame(gameLoop);
        }

        function returnToTitle() {
            gameRunning = false;
            paused = false;
            levelTransition = false;
            score = 0;
            level = 1;
            lives = getPreset().startLives;
            startScreen.style.display = 'flex';
            gameOverScreen.style.display = 'none';
            levelScreen.style.display = 'none';
            pauseOverlay.style.display = 'none';
            bossRewardScreen.style.display = 'none';
            closeEndingSequence();
            closeOperatorMenu(true);
            closeInitialsEntry();
            resetTransientState();
            currentTickerIndex = 0;
            tickerTimer = 0;
            bnnTickerContent.textContent = bnnTickerLines[currentTickerIndex];
            updateUI();
            updateCreditUI();
            initBackground();
            resetAttractMode();
            setCabinetState('title');
            setMascotMood('attract');
            startAttractMode();
        }

        async function startGame() {
            stopAttractMode();
            startScreen.style.display = 'none';
            gameOverScreen.style.display = 'none';
            pauseOverlay.style.display = 'none';
            bossRewardScreen.style.display = 'none';
            closeEndingSequence();
            closeOperatorMenu(true);
            closeInitialsEntry();
            await consumeCreditForStart();
            score = 0;
            level = 1;
            lives = getPreset().startLives;
            gameRunning = true;
            paused = false;
            levelTransition = false;
            setCabinetState('game');
            aliens = [];
            resetTransientState();
            Object.keys(achievements).forEach(key => {
                achievements[key] = false;
            });
            currentTickerIndex = 0;
            tickerTimer = 0;
            bnnTickerContent.textContent = bnnTickerLines[currentTickerIndex];
            document.getElementById('recordCallout').textContent = '';
            updateUI();
            initBackground();
            createAliens();
            setMascotMood('hype', 1500);
            lastTime = performance.now();
            requestAnimationFrame(gameLoop);
        }

        function nextLevel() {
            level += 1;
            levelTransition = true;
            canvasDrag = null;
            tapShotUntil = 0;
            keys.ArrowLeft = false;
            keys.ArrowRight = false;
            keys.KeyA = false;
            keys.KeyD = false;
            keys.Space = false;
            let bossProfile = null;
            if (isBossLevel(level)) {
                bossProfile = getBossProfile(level);
                levelTextElement.textContent = `BOSS LEVEL ${level}`;
                levelSubtextElement.textContent = `${bossProfile.name} // ${bossProfile.subtitle}`;
            } else {
                levelTextElement.textContent = `LEVEL ${level}`;
                levelSubtextElement.textContent = levelSubtexts[Math.min(level - 1, levelSubtexts.length - 1)] || levelSubtexts[levelSubtexts.length - 1];
            }
            levelScreen.style.display = 'flex';
            bananas = [];
            groundBananas = [];
            powerups = [];
            absurdDrops = [];
            if (isBossLevel(level)) {
                announce('bossIntro');
                playBossIntroStinger(bossProfile.kind);
            } else {
                announce('levelStart');
            }
            setTimeout(() => {
                levelScreen.style.display = 'none';
                levelTransition = false;
                bananas = [];
                groundBananas = [];
                powerups = [];
                absurdDrops = [];
                initBackground();
                createAliens();
                updateUI();
                updateBossHUD();
            }, 2500);
        }

        function gameOver() {
            gameRunning = false;
            paused = false;
            boss = null;
            bossAttacks = [];
            bossPuddles = [];
            bossRewardPending = null;
            setCabinetState('title');
            bossRewardScreen.style.display = 'none';
            updateBossHUD();
            updateBossVisualOverlay();
            const isNewRecord = hasNewHighScore();
            document.getElementById('finalScore').textContent = score;
            document.getElementById('gameOverSubtitle').textContent = gameOverSubtitles[Math.floor(Math.random() * gameOverSubtitles.length)];
            document.getElementById('recordCallout').textContent = isNewRecord
                ? `New ${difficultyPresets[difficulty].label} record // enter initials`
                : `Best ${difficultyPresets[difficulty].label} // ${highScores[difficulty].initials} ${formatScore(highScores[difficulty].score)}`;
            gameOverScreen.style.display = 'flex';
            if (isNewRecord) {
                openInitialsEntry();
            }
        }

        function bindCanvasTouch() {
            canvas.addEventListener('pointerdown', event => {
                if (event.pointerType !== 'touch' || canvasDrag || !gameRunning || paused || levelTransition) return;
                const width = canvas.getBoundingClientRect().width;
                if (!width) return;
                event.preventDefault();
                canvas.setPointerCapture(event.pointerId);
                canvasDrag = {
                    id: event.pointerId,
                    startX: event.clientX,
                    startY: event.clientY,
                    anchor: monkey.x,
                    factor: canvas.width / width,
                    targetX: monkey.x,
                    moved: false,
                };
            });
            canvas.addEventListener('pointermove', event => {
                if (canvasDrag?.id !== event.pointerId) return;
                const dx = event.clientX - canvasDrag.startX;
                const dy = event.clientY - canvasDrag.startY;
                if (!canvasDrag.moved && Math.hypot(dx, dy) < 7) return;
                canvasDrag.moved = true;
                const target = canvasDrag.anchor + dx * canvasDrag.factor;
                canvasDrag.targetX = Math.max(0, Math.min(canvas.width - monkey.width, target));
            });
            const finish = event => {
                if (canvasDrag?.id !== event.pointerId) return;
                if (event.type === 'pointerup' && !canvasDrag.moved && gameRunning && !paused && !levelTransition) {
                    tapShotUntil = performance.now() + 240;
                }
                canvasDrag = null;
            };
            canvas.addEventListener('pointerup', finish);
            canvas.addEventListener('pointercancel', finish);
            canvas.addEventListener('lostpointercapture', finish);
        }

        function bindHold(button, keyCode) {
            if (!button) return;
            let down = false;
            let activePointerId = null;
            const set = value => {
                down = value;
                keys[keyCode] = value;
                button.classList.toggle('pressed', value);
            };
            const removeGlobalListeners = () => {
                window.removeEventListener('pointerup', onUp);
                window.removeEventListener('pointercancel', onUp);
                window.removeEventListener('blur', onUp);
            };
            const onDown = event => {
                event.preventDefault();
                if (down) return;
                ensureAudio();
                if (keyCode !== 'Space') triggerHaptic('button');
                activePointerId = event.pointerId;
                window.addEventListener('pointerup', onUp, { passive: false });
                window.addEventListener('pointercancel', onUp, { passive: false });
                window.addEventListener('blur', onUp);
                try {
                    if (button.setPointerCapture) button.setPointerCapture(event.pointerId);
                } catch (error) {
                    void error;
                }
                set(true);
            };
            const onUp = event => {
                if (event && activePointerId !== null && 'pointerId' in event && event.pointerId !== activePointerId) return;
                if (event && event.preventDefault) event.preventDefault();
                removeGlobalListeners();
                activePointerId = null;
                if (!down) return;
                set(false);
            };
            if (window.PointerEvent) {
                button.addEventListener('pointerdown', onDown, { passive: false });
                button.addEventListener('pointerup', onUp, { passive: false });
                button.addEventListener('pointercancel', onUp, { passive: false });
                button.addEventListener('lostpointercapture', onUp, { passive: false });
            } else {
                button.addEventListener('touchstart', event => { event.preventDefault(); set(true); }, { passive: false });
                button.addEventListener('touchend', onUp, { passive: false });
                button.addEventListener('touchcancel', onUp, { passive: false });
                button.addEventListener('mousedown', event => { event.preventDefault(); set(true); });
                button.addEventListener('mouseup', onUp);
                button.addEventListener('mouseleave', onUp);
            }
            button.addEventListener('contextmenu', event => event.preventDefault());
        }

        function bindPressAction(button, handler, options = {}) {
            if (!button || actionBindings.has(button)) return;
            actionBindings.add(button);

            const { feedback = 'button' } = options;
            let activePointerId = null;

            const clearPressed = () => {
                activePointerId = null;
                button.classList.remove('pressed');
            };

            const run = async event => {
                if (event?.preventDefault) event.preventDefault();
                if (event?.stopPropagation) event.stopPropagation();
                clearPressed();
                await armArcadeFeedback(feedback);
                await handler(event);
            };

            if (window.PointerEvent) {
                button.addEventListener('pointerdown', event => {
                    if (event.pointerType === 'mouse' && event.button !== 0) return;
                    activePointerId = event.pointerId;
                    button.classList.add('pressed');
                }, { passive: true });
                button.addEventListener('pointerup', async event => {
                    if (activePointerId !== null && event.pointerId !== activePointerId) return;
                    await run(event);
                }, { passive: false });
                ['pointercancel', 'pointerleave', 'lostpointercapture'].forEach(name => {
                    button.addEventListener(name, clearPressed, { passive: true });
                });
            } else {
                button.addEventListener('touchstart', () => {
                    button.classList.add('pressed');
                }, { passive: true });
                button.addEventListener('touchend', run, { passive: false });
                button.addEventListener('touchcancel', clearPressed, { passive: true });
                button.addEventListener('mousedown', () => button.classList.add('pressed'));
                button.addEventListener('mouseup', run);
                button.addEventListener('mouseleave', clearPressed);
            }

            button.addEventListener('click', event => event.preventDefault());
            button.addEventListener('contextmenu', event => event.preventDefault());
        }

        function gameLoop(currentTime) {
            if (!gameRunning || paused) return;
            const dt = Math.min(currentTime - lastTime, 34);
            lastTime = currentTime;
            operatorState.fps = 1000 / Math.max(dt, 1);
            let shakeX = 0;
            let shakeY = 0;
            if (sillyFX.shake > 0 && visualState.shakeEnabled) {
                shakeX = (Math.random() - 0.5) * 10;
                shakeY = (Math.random() - 0.5) * 10;
            }
            const scale = window.currentScale || 1;
            gameContainer.style.transform = `translate(${shakeX}px, ${shakeY}px) scale(${scale})`;

            updateSillyFX(dt);
            updateMusicBed(dt);
            updateCombo(dt);
            updateTicker(dt);
            updateScreenFlash(dt);
            updateMascotMood(dt);
            updateMonkey(dt);
            updateBoss(dt);
            updateAliens(dt);
            updateBananas(dt);
            updateGroundBananas(dt);
            updatePowerups(dt);
            updateAbsurdDrops(dt);
            updateExplosions(dt);
            updateParticles(dt);
            updateFloatingTexts(dt);
            if (operatorState.open) updateOperatorMenu();

            const aliveAliens = aliens.filter(alien => alien.alive).length;
            if (!boss && aliveAliens === 0 && !levelTransition) nextLevel();

            drawBackground();
            ctx.fillStyle = '#3e3e46';
            ctx.fillRect(0, canvas.height - 25, canvas.width, 25);
            ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
            ctx.fillRect(0, canvas.height - 24, canvas.width, 2);
            drawGroundBananas();
            drawBossPuddles();
            drawPowerups();
            drawAbsurdDrops();
            drawBossAttacks();
            if (boss) drawBoss();
            drawMonkey(monkey.x, monkey.y);
            if (monkey.powerups.doubleMonkey && secondMonkey.active) drawMonkey(secondMonkey.x, monkey.y, true);
            drawBananas();
            drawAliens();
            drawExplosions();
            drawParticles();
            drawFloatingTexts();

            if (sillyFX.confetti > 0) {
                for (let i = 0; i < (hasTouch ? 2 : 5); i++) {
                    createParticles(
                        Math.random() * canvas.width,
                        Math.random() * canvas.height,
                        ['#ff00ff', '#00ffff', '#ffff00', '#ff6b6b'][Math.floor(Math.random() * 4)],
                        1,
                    );
                }
            }

            if (sillyFX.bananaRain > 0 && Math.random() < 0.1) {
                spawnBonusBanana(Math.random() * canvas.width);
            }

            requestAnimationFrame(gameLoop);
        }

        document.querySelectorAll('.difficulty-option').forEach(button => {
            bindPressAction(button, async () => {
                setDifficulty(button.dataset.difficulty);
                if (hasTouch && !gameRunning && startScreen.style.display !== 'none') {
                    await startGame();
                }
            });
        });

        bindPressAction(document.getElementById('startButton'), async () => {
            await startGame();
        });
        bindPressAction(document.getElementById('playAgainButton'), async () => {
            await startGame();
        });
        bindPressAction(document.getElementById('resumeButton'), async () => {
            unpauseGame();
        });
        bindPressAction(document.getElementById('pauseRestartBtn'), async () => {
            await startGame();
        });
        bindPressAction(document.getElementById('pauseTitleBtn'), async () => {
            returnToTitle();
        });
        bindPressAction(opInvincibleButton, async () => {
            cheats.invincible = !cheats.invincible;
            updateSettingButtons();
        });
        bindPressAction(opArsenalButton, async () => {
            grantOperatorArsenal();
            updateSettingButtons();
        });
        bindPressAction(opMonkeyModeButton, async () => {
            triggerMonkeyModeCheat();
            updateSettingButtons();
        });
        bindPressAction(opSkipButton, async () => {
            skipEncounter();
            updateSettingButtons();
        });
        bindPressAction(opEndlessCreditsButton, async () => {
            cheats.endlessCredits = !cheats.endlessCredits;
            updateSettingButtons();
        });
        bindPressAction(opMascotPartyButton, async () => {
            cheats.mascotParty = !cheats.mascotParty;
            updateSettingButtons();
            renderMascots();
        });
        bindPressAction(opCreditButton, async () => {
            await insertCoin(false);
            updateSettingButtons();
        });
        bindPressAction(opTitleButton, async () => {
            closeOperatorMenu(true);
            returnToTitle();
        });
        bindPressAction(operatorCloseButton, async () => {
            closeOperatorMenu();
        });
        bindPressAction(insertCoinButton, async () => {
            await ensureAudio();
            await insertCoin(false);
        }, { feedback: 'coin' });
        bindPressAction(document.getElementById('continueBossButton'), async () => {
            continueBossReward();
        });
        bindPressAction(endingAdvanceButton, async () => {
            advanceEndingSequence();
        });

        document.querySelectorAll('.initial-step').forEach(button => {
            bindPressAction(button, async () => {
                await ensureAudio();
                initialsState.index = Number(button.dataset.slot);
                shiftInitial(Number(button.dataset.slot), Number(button.dataset.step));
            });
        });

        document.querySelectorAll('.initial-slot').forEach(slot => {
            bindPressAction(slot, async () => {
                initialsState.index = Number(slot.dataset.slot);
                renderInitialsEntry();
                playUiBlip();
            });
        });

        bindPressAction(document.getElementById('initialPrev'), async () => {
            await ensureAudio();
            moveInitialSelection(-1);
        });

        bindPressAction(document.getElementById('initialNext'), async () => {
            await ensureAudio();
            moveInitialSelection(1);
        });

        bindPressAction(document.getElementById('saveInitialsButton'), async () => {
            await ensureAudio();
            saveInitialsEntry();
        });

        [audioButton, pauseAudioButton].forEach(button => {
            button.addEventListener('click', toggleAudioSetting);
        });

        [hapticsButton, pauseHapticsButton].forEach(button => {
            button.addEventListener('click', toggleHapticsSetting);
        });

        [shakeButton, pauseShakeButton].forEach(button => {
            button.addEventListener('click', toggleShakeSetting);
        });

        [opAudioButton].forEach(button => {
            button.addEventListener('click', toggleAudioSetting);
        });

        [opHapticsButton].forEach(button => {
            button.addEventListener('click', toggleHapticsSetting);
        });

        [opShakeButton].forEach(button => {
            button.addEventListener('click', toggleShakeSetting);
        });

        const clearOperatorHold = () => {
            if (operatorState.holdTimer) {
                clearTimeout(operatorState.holdTimer);
                operatorState.holdTimer = null;
            }
        };

        if (brandChip) {
            brandChip.addEventListener('pointerdown', () => {
                clearOperatorHold();
                operatorState.holdTimer = setTimeout(() => {
                    ensureAudio();
                    openOperatorMenu();
                    playUiBlip();
                    triggerHaptic('button');
                }, 950);
            });
            ['pointerup', 'pointercancel', 'pointerleave', 'lostpointercapture'].forEach(name => {
                brandChip.addEventListener(name, clearOperatorHold);
            });
        }

        bindPressAction(document.getElementById('fullscreenBtn'), async () => {
            try {
                if (document.fullscreenElement) await document.exitFullscreen();
                else await document.documentElement.requestFullscreen();
            } catch (error) {
                console.warn('Fullscreen unavailable:', error);
            }
        });

        window.addEventListener('keydown', event => {
            if (event.ctrlKey && event.altKey && event.code === 'KeyO') {
                event.preventDefault();
                ensureAudio().then(() => {
                    if (operatorState.open) closeOperatorMenu();
                    else openOperatorMenu();
                });
                return;
            }
            if (event.code === 'Escape') {
                if (operatorState.open) {
                    event.preventDefault();
                    closeOperatorMenu();
                    return;
                }
                if (endingState.active) {
                    event.preventDefault();
                    advanceEndingSequence();
                    return;
                }
            }
            if ((event.code === 'Digit5' || event.code === 'KeyC') && !gameRunning && !initialsState.active) {
                event.preventDefault();
                ensureAudio().then(() => insertCoin(false));
                return;
            }
            if (initialsState.active) {
                if (event.code === 'ArrowLeft') {
                    event.preventDefault();
                    moveInitialSelection(-1);
                    return;
                }
                if (event.code === 'ArrowRight') {
                    event.preventDefault();
                    moveInitialSelection(1);
                    return;
                }
                if (event.code === 'ArrowUp' || event.code === 'KeyW') {
                    event.preventDefault();
                    shiftInitial(initialsState.index, 1);
                    return;
                }
                if (event.code === 'ArrowDown' || event.code === 'KeyS') {
                    event.preventDefault();
                    shiftInitial(initialsState.index, -1);
                    return;
                }
                if (event.code === 'Enter' || event.code === 'Space') {
                    event.preventDefault();
                    saveInitialsEntry();
                    return;
                }
            }
            if (operatorState.open) {
                if (event.code === 'Enter' && document.activeElement === operatorCloseButton) {
                    event.preventDefault();
                    closeOperatorMenu();
                }
                return;
            }
            if (endingState.active) {
                if (event.code === 'Enter' || event.code === 'Space') {
                    event.preventDefault();
                    advanceEndingSequence();
                }
                return;
            }
            if (!gameRunning && startScreen.style.display !== 'none' && (event.code === 'Enter' || event.code === 'Space')) {
                event.preventDefault();
                armArcadeFeedback('button').then(() => startGame());
                return;
            }
            if (bossRewardPending && (event.code === 'Enter' || event.code === 'Space')) {
                event.preventDefault();
                playUiBlip();
                continueBossReward();
                return;
            }
            keys[event.code] = true;
            if (event.code === 'Space' && gameRunning && !paused) event.preventDefault();
            if (event.code === 'KeyP' && gameRunning) {
                if (bossRewardPending) return;
                if (paused) unpauseGame();
                else pauseGame();
            }
        });

        window.addEventListener('keyup', event => {
            keys[event.code] = false;
        });

        document.addEventListener('visibilitychange', () => {
            if (document.hidden) pauseGame(true);
        });

        window.addEventListener('blur', () => {
            if (!document.hidden) pauseGame(true);
        });

        window.addEventListener('resize', fitGameToScreen, { passive: true });
        window.addEventListener('orientationchange', fitGameToScreen, { passive: true });

        if (hasTouch && touchControls) {
            touchControls.style.display = 'flex';
            if (window.PointerEvent) bindCanvasTouch();
            const startButton = document.getElementById('startButton');
            if (startButton) startButton.textContent = 'Tap Level To Start';
            bindHold(document.getElementById('btnLeft'), 'ArrowLeft');
            bindHold(document.getElementById('btnRight'), 'ArrowRight');
            const fireButton = document.getElementById('btnFire');
            bindHold(fireButton, 'Space');
            fireButton?.addEventListener('pointerdown', () => {
                if (gameRunning && !paused && !levelTransition) tapShotUntil = performance.now() + 240;
            });
        }

        bnnTickerContent.textContent = bnnTickerLines[currentTickerIndex];
        updateSettingButtons();
        setDifficulty(difficulty);
        fitGameToScreen();
        updateUI();
        updateCreditUI();
        updatePowerupUI();
        updateBossHUD();
        updateComboUI();
        initBackground();
        resetAttractMode();
        setCabinetState('title');
        setMascotMood('attract');
        updateOperatorMenu();
        startAttractMode();
    