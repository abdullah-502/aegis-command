/* =====================================================================
   TactikOps Pro API — Isolated Cloudflare Worker (worker/src/index.js)
   Gate 2: Zero-Retention RAM-Only Vision Scanner, 4 Anti-Sharing Locks,
           Gateway-Agnostic Polar Webhook & Gift Pass Code Engine
   Version: tactikops26 | Zero Hardcoded Secrets | Zero Image Persistence
   ===================================================================== */

const WORKER_VERSION = 'tactikops26';
const DEFAULT_MONTHLY_LIMIT = 120;
const DEFAULT_RATE_LIMIT_PER_MIN = 5;
const DEFAULT_MAX_DEVICES = 2;
const DEFAULT_MAX_IMAGES = 3;
const DEFAULT_MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB per image
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const WEBHOOK_TOLERANCE_SECONDS = 300; // 5 minutes replay window
const ALLOWED_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const GIFT_CODE_REGEX = /^TACTIK-[A-Z0-9]{4}-[A-Z0-9]{4}$/;
const SUB_KEY_REGEX = /^PRO-[A-Z0-9]{4}-[A-Z0-9]{4}(?:-[A-Z0-9]{4})?$/;
const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

// Verified real game default tier points & T9 base time (1d 07:41:41 / 871 = 131s/troop)
const VERIFIED_TIER_POINTS = {
  T1: 1, T2: 2, T3: 3, T4: 4, T5: 6,
  T6: 9, T7: 12, T8: 17, T9: 22, T10: 30
};
const T9_VERIFIED_BASE_TIME_SEC = 131;
const ALLOWED_RESOURCE_MAP = {
  food: 'food', meat: 'food', grain: 'food', bread: 'food',
  wood: 'wood', lumber: 'wood', timber: 'wood',
  coal: 'coal', fuel: 'coal',
  iron: 'iron', steel: 'iron', ore: 'iron'
};

const DEFAULT_ALLOWED_ORIGINS = [
  'https://tactikops.pages.dev',
  'https://tactikops.com',
  'https://www.tactikops.com'
];

const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

// ---------------------------------------------------------------------
// 1. ENVIRONMENT & STRICT CORS HELPERS
// ---------------------------------------------------------------------
function parsePositiveInt(val, fallback) {
  const n = Number.parseInt(String(val ?? ''), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function isSandboxMode(env = {}) {
  const flag = String(env.SANDBOX_MODE ?? '').trim().toLowerCase();
  if (flag === 'true' || flag === '1') return true;
  if (!String(env.GEMINI_VISION_API_KEY ?? '').trim()) return true;
  return false;
}

function getAllowedOrigins(env = {}) {
  const raw = String(env.ALLOWED_ORIGINS || '').trim();
  if (!raw) return DEFAULT_ALLOWED_ORIGINS;
  return raw
    .split(',')
    .map(s => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
}

export function isOriginAllowed(origin, env = {}) {
  if (!origin) return true; // Non-browser / server-to-server request (e.g. Polar webhook, curl)
  const clean = String(origin).trim().replace(/\/+$/, '');
  const allowed = getAllowedOrigins(env);
  if (allowed.includes(clean)) return true;
  // Localhost dev origins strictly limited to http://localhost[:port] or http://127.0.0.1[:port]
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/.test(clean)) return true;
  return false;
}

function buildHeaders(origin, env, extra = {}) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store, no-cache, must-revalidate',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'no-referrer',
    ...extra
  };
  if (origin && isOriginAllowed(origin, env)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Vary'] = 'Origin';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-Device-Fingerprint, X-Admin-Secret';
    headers['Access-Control-Max-Age'] = '86400';
  }
  return headers;
}

function jsonResponse(body, status, origin, env, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: buildHeaders(origin, env, extraHeaders)
  });
}

// ---------------------------------------------------------------------
// 2. CRYPTOGRAPHIC PRIMITIVES (Web Crypto API — Workers + Node 20+)
// ---------------------------------------------------------------------
function toBase64Url(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(str) {
  const padded = String(str).replace(/-/g, '+').replace(/_/g, '/')
    + '='.repeat((4 - (String(str).length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function bytesToBase64(bytes) {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function base64ToBytes(b64) {
  const clean = String(b64 || '').replace(/\s+/g, '');
  const binary = atob(clean);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function timingSafeEqualBytes(a, b) {
  if (!(a instanceof Uint8Array) || !(b instanceof Uint8Array)) return false;
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

export function timingSafeEqualStrings(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  return timingSafeEqualBytes(TEXT_ENCODER.encode(a), TEXT_ENCODER.encode(b));
}

async function sha256Hex(input) {
  const data = typeof input === 'string' ? TEXT_ENCODER.encode(input) : input;
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

async function hmacSha256Raw(secretBytes, messageStr) {
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(messageStr));
  return new Uint8Array(sig);
}

function resolveJwtSecret(env = {}) {
  const secret = String(env.JWT_SIGNING_SECRET || '').trim();
  if (secret.length >= 16) return secret;
  if (isSandboxMode(env)) {
    // Ephemeral non-production fallback ONLY when SANDBOX_MODE is enabled without a provisioned secret.
    return 'tactikops-sandbox-only-dev-key-do-not-use-live';
  }
  return null;
}

export async function signJwt(payload, secret) {
  if (!secret) throw new Error('JWT_SECRET_MISSING');
  const header = { alg: 'HS256', typ: 'JWT' };
  const h64 = toBase64Url(TEXT_ENCODER.encode(JSON.stringify(header)));
  const p64 = toBase64Url(TEXT_ENCODER.encode(JSON.stringify(payload)));
  const signingInput = `${h64}.${p64}`;
  const sigBytes = await hmacSha256Raw(TEXT_ENCODER.encode(secret), signingInput);
  return `${signingInput}.${toBase64Url(sigBytes)}`;
}

export async function verifyJwt(token, secret, nowSec = Math.floor(Date.now() / 1000)) {
  if (!token || typeof token !== 'string' || !secret) {
    return { valid: false, error: 'INVALID_TOKEN' };
  }
  const parts = token.split('.');
  if (parts.length !== 3) return { valid: false, error: 'MALFORMED_TOKEN' };
  const [h64, p64, s64] = parts;
  let header;
  let payload;
  try {
    header = JSON.parse(TEXT_DECODER.decode(fromBase64Url(h64)));
    payload = JSON.parse(TEXT_DECODER.decode(fromBase64Url(p64)));
  } catch {
    return { valid: false, error: 'MALFORMED_TOKEN' };
  }
  if (!header || header.alg !== 'HS256' || header.typ !== 'JWT') {
    return { valid: false, error: 'UNSUPPORTED_JWT_ALG' };
  }
  let providedSig;
  try {
    providedSig = fromBase64Url(s64);
  } catch {
    return { valid: false, error: 'MALFORMED_SIGNATURE' };
  }
  const expectedSig = await hmacSha256Raw(TEXT_ENCODER.encode(secret), `${h64}.${p64}`);
  if (!timingSafeEqualBytes(providedSig, expectedSig)) {
    return { valid: false, error: 'INVALID_SIGNATURE' };
  }
  if (typeof payload.exp !== 'number' || payload.exp <= nowSec) {
    return { valid: false, error: 'TOKEN_EXPIRED' };
  }
  if (!payload.sub || !payload.did || !payload.sid) {
    return { valid: false, error: 'INCOMPLETE_TOKEN_CLAIMS' };
  }
  return { valid: true, payload };
}

function randomCodeSegment(len) {
  const buf = new Uint8Array(len);
  crypto.getRandomValues(buf);
  let out = '';
  for (let i = 0; i < len; i++) {
    out += CODE_ALPHABET[buf[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function generateGiftPassCode() {
  return `TACTIK-${randomCodeSegment(4)}-${randomCodeSegment(4)}`;
}

export function generateSubscriptionKey() {
  return `PRO-${randomCodeSegment(4)}-${randomCodeSegment(4)}-${randomCodeSegment(4)}`;
}

function generateSessionId() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return toBase64Url(bytes);
}

// ---------------------------------------------------------------------
// 3. LOCK #3: STRICT IMAGE BINARY MAGIC-BYTE & SIZE VALIDATOR
// ---------------------------------------------------------------------
export function detectImageMimeFromBytes(bytes) {
  if (!(bytes instanceof Uint8Array) || bytes.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47 &&
    bytes[4] === 0x0D && bytes[5] === 0x0A && bytes[6] === 0x1A && bytes[7] === 0x0A
  ) {
    return 'image/png';
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) {
    return 'image/jpeg';
  }
  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return 'image/webp';
  }
  return null;
}

export function validateImageBuffer(bytes, declaredMime, maxBytes = DEFAULT_MAX_IMAGE_BYTES) {
  if (!(bytes instanceof Uint8Array) || bytes.length === 0) {
    return { ok: false, status: 400, error: 'EMPTY_IMAGE' };
  }
  if (bytes.length > maxBytes) {
    return { ok: false, status: 413, error: 'FILE_TOO_LARGE', maxBytes, receivedBytes: bytes.length };
  }
  const detectedMime = detectImageMimeFromBytes(bytes);
  if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
    return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE' };
  }
  const cleanDeclared = String(declaredMime || '').trim().toLowerCase().split(';')[0];
  if (cleanDeclared && !ALLOWED_MIME_TYPES.has(cleanDeclared)) {
    return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE' };
  }
  return { ok: true, mimeType: detectedMime, sizeBytes: bytes.length };
}

// ---------------------------------------------------------------------
// 4. KV DATA ACCESS HELPERS (Zero Image Data Ever Stored)
// ---------------------------------------------------------------------
async function kvGetJson(store, key) {
  if (!store) return null;
  const raw = await store.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function kvPutJson(store, key, value, options) {
  if (!store) throw new Error('KV_STORE_MISSING');
  await store.put(key, JSON.stringify(value), options);
}

function getMonthKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

function getMinuteBucket(nowMs = Date.now()) {
  return Math.floor(nowMs / 60000);
}

// Lock #1: Enforce max 2 active devices; activating a 3rd evicts the oldest device automatically
function registerDeviceOnAccount(account, deviceHash, deviceLabel, maxDevices, nowMs) {
  const list = Array.isArray(account.devices) ? [...account.devices] : [];
  const sessionId = generateSessionId();
  const safeLabel = String(deviceLabel || 'Device').trim().slice(0, 48);

  const existingIdx = list.findIndex(d => d.deviceHash === deviceHash);
  if (existingIdx >= 0) {
    list[existingIdx] = {
      ...list[existingIdx],
      sessionId,
      label: safeLabel || list[existingIdx].label,
      lastSeenAt: nowMs
    };
  } else {
    list.push({
      deviceHash,
      sessionId,
      label: safeLabel,
      activatedAt: nowMs,
      lastSeenAt: nowMs
    });
  }

  // Sort oldest-first and evict excess devices beyond maxDevices
  let evictedCount = 0;
  if (list.length > maxDevices) {
    list.sort((a, b) => (a.activatedAt || 0) - (b.activatedAt || 0));
    evictedCount = list.length - maxDevices;
    list.splice(0, evictedCount);
  }

  account.devices = list;
  account.updatedAt = nowMs;
  return { sessionId, evictedCount, activeDevices: list.length };
}

// ---------------------------------------------------------------------
// 5. LOCK #4: ZERO-RETENTION VISION ENGINE (SANDBOX + GEMINI FLASH LIVE)
// ---------------------------------------------------------------------
function splitSecondsToDHM(totalSec) {
  const safe = Math.max(0, Math.floor(Number(totalSec) || 0));
  const days = Math.floor(safe / 86400);
  const hours = Math.floor((safe % 86400) / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return { days, hours, mins, secs, totalSec: safe };
}

export function computeBarracksProjections({
  batchSize,
  defaultTimeSec,
  actualTimeSec,
  trainingSpeedupSec,
  generalSpeedupSec,
  pointsPerTroop
}) {
  const safeBatch = Math.max(1, Math.round(Number(batchSize) || 871));
  const safeActual = Math.max(1, Math.round(Number(actualTimeSec) || 37484));
  const safeDefault = Math.max(0, Math.round(Number(defaultTimeSec) || 0));
  const deducedSpeedRatio = safeDefault > 0 ? Math.max(0, (safeDefault / safeActual) - 1) : 0;
  const trainingSpeedPct = Number((deducedSpeedRatio * 100).toFixed(2));

  const safeTrainSec = Math.max(0, Math.floor(Number(trainingSpeedupSec) || 0));
  const safeGenSec = Math.max(0, Math.floor(Number(generalSpeedupSec) || 0));
  const combinedSec = safeTrainSec + safeGenSec;
  const pts = Math.max(0, Number(pointsPerTroop) || 0);

  const trainingOnlyTroops = Math.floor((safeTrainSec * safeBatch) / safeActual);
  const trainingOnlyPoints = Math.round(trainingOnlyTroops * pts);
  const combinedTroops = Math.floor((combinedSec * safeBatch) / safeActual);
  const combinedPoints = Math.round(combinedTroops * pts);

  return {
    secPerTroopActual: Number((safeActual / safeBatch).toFixed(4)),
    secPerTroopBase: safeDefault > 0 ? Number((safeDefault / safeBatch).toFixed(4)) : null,
    deducedSpeedRatio: Number(deducedSpeedRatio.toFixed(6)),
    trainingSpeedPct,
    trainingOnly: {
      troops: trainingOnlyTroops,
      points: trainingOnlyPoints,
      ...splitSecondsToDHM(safeTrainSec)
    },
    trainingPlusGeneral: {
      troops: combinedTroops,
      points: combinedPoints,
      ...splitSecondsToDHM(combinedSec)
    }
  };
}

export function buildSandboxVisionData(scanType, lang, imageCount = 3) {
  const isEn = lang === 'en';
  if (scanType === 'barracks_speedups') {
    // Verified real game snapshot:
    // Training speedups: 13h 46m (49,560s) | General speedups: 3d 21h 34m (336,840s)
    // T9 batch: 871 troops | Default time: 1d 07:41:41 (114,101s => 131s/troop) | Actual: 10:24:44 (37,484s)
    // Points per T9 troop: 22
    const trainingSpeedupSec = 13 * 3600 + 46 * 60; // 49,560s
    const generalSpeedupSec = 3 * 86400 + 21 * 3600 + 34 * 60; // 336,840s
    const defaultTimeSec = 1 * 86400 + 7 * 3600 + 41 * 60 + 41; // 114,101s
    const actualTimeSec = 10 * 3600 + 24 * 60 + 44; // 37,484s
    const batchSize = 871;
    const pointsPerTroop = VERIFIED_TIER_POINTS.T9; // 22

    const proj = computeBarracksProjections({
      batchSize,
      defaultTimeSec,
      actualTimeSec,
      trainingSpeedupSec,
      generalSpeedupSec,
      pointsPerTroop
    });

    const combined = proj.trainingPlusGeneral;
    return {
      unitClass: 'shielder',
      tier: 'T9',
      batchSize,
      batchHours: 10,
      batchMins: 24,
      batchSecs: 44,
      defaultTimeSec,
      actualTimeSec,
      defaultTimeText: '1d 07:41:41',
      actualTimeText: '10:24:44',
      baseSecPerTroop: T9_VERIFIED_BASE_TIME_SEC,
      trainingSpeedPct: proj.trainingSpeedPct,
      pointsPerTroop,
      tierPoints: { T5: 6, T6: 9, T7: 12, T8: 17, T9: 22, T10: 30 },
      trainingSpeedupSec,
      generalSpeedupSec,
      combinedSpeedupSec: combined.totalSec,
      totalSpeedupHours: Number((combined.totalSec / 3600).toFixed(2)),
      speedDays: combined.days,
      speedHours: combined.hours,
      speedMins: combined.mins,
      trainingOnly: proj.trainingOnly,
      trainingPlusGeneral: proj.trainingPlusGeneral,
      resources: {
        status: 'sufficient',
        missing: []
      },
      screenshotsProcessed: Math.max(1, Math.min(DEFAULT_MAX_IMAGES, Number(imageCount) || 1)),
      confidence: 0.98,
      notes: isEn
        ? 'Verified T9 Infantry batch (871 troops, default 1d 07:41:41, actual 10:24:44, 22 pts/troop) + 13h 46m training & 3d 21h 34m general speedups.'
        : 'تمت قراءة دفعة مشاة T9 (871 جندي، افتراضي 1d 07:41:41، فعلي 10:24:44، 22 نقطة/جندي) + 13س 46د تدريب و3ي 21س 34د عام.'
    };
  }

  return {
    outcome: 'defeat',
    troopRatio: {
      ally: '118,400',
      enemy: '132,000',
      ratioText: '1 : 1.11'
    },
    losses: {
      allyWounded: 18420,
      allyLost: 3150,
      enemyWounded: 14100,
      enemyLost: 1890
    },
    heroGearGap: {
      summary: isEn
        ? 'Enemy frontline holds +19% Infantry Defense and +14% Marksman Lethality advantage from Mythic gear tiers.'
        : 'تفوّق الخصم بنسبة +19% في دفاع المشاة و+14% في فتك الرماة نتيجة فارق ترقية عتاد الأبطال.',
      attackGapPct: -14,
      defenseGapPct: -19,
      lethalityGapPct: -11,
      primaryWeakness: isEn ? 'Frontline Infantry Defense & Charm Level' : 'صمود خط المشاة الأمامي ومستوى التمائم'
    },
    recommendations: isEn
      ? [
          'Shift march composition from 45/30/25 to 55% Infantry / 20% Lancer / 25% Marksman to absorb opening volley.',
          'Prioritize Infantry Belt & Gloves gear upgrades before the next SvS window to close the -19% defense gap.',
          'Hold rally joiners with pure defense/health lead skills and trigger +20% combat buff prior to impact.'
        ]
      : [
          'عدّل توزيع المسيرة إلى 55% مشاة / 20% فرسان / 25% رماة لامتصاص الضربة الافتتاحية وتقليل سقوط الرماة.',
          'وجّه ترقية العتاد فوراً لحزام وقفازات أبطال المشاة لسد فجوة الدفاع البالغة -19% قبل جولة SvS القادمة.',
          'وحّد قادة الانضمام للحشد بمهارات دفاع/صحة صافية مع تفعيل بوف القتال +20% قبل لحظة الاصطدام.'
        ],
    confidence: 0.94
  };
}

export function buildVisionPrompt(scanType, lang) {
  const outLang = lang === 'en' ? 'English' : 'Arabic';
  const notificationGuard = [
    'STRICT PRIVACY & NOTIFICATION IGNORE RULE:',
    '- Completely ignore the phone top status bar, system notifications, push notification banners, floating chat heads, Dynamic Island, clock/battery overlays, and any non-game popups.',
    '- NEVER extract, quote, mention, or return any text, usernames, sender names, phone numbers, or message contents from notifications or the top status bar.'
  ].join('\n');

  if (scanType === 'barracks_speedups') {
    return [
      'You are TactikOps Vision Extractor for Last Beacon Survival (4X mobile strategy game).',
      'You will receive 1 to 3 game screenshots in memory (any combination of: Bag speedups, Event Point Sources, and Barracks training screen).',
      'Merge values cleanly across the provided screenshots and return STRICT JSON ONLY (no markdown fences, no emojis).',
      notificationGuard,
      'If any image contains banking, payment, password, or personal identity documents, return {"rejected":true,"reason":"SENSITIVE_CONTENT"}.',
      'Extract:',
      '- From Bag screenshot: training speedup total (trainingSpeedupSec) AND general speedup total (generalSpeedupSec).',
      '- From Event Point Sources screenshot: troop points per tier (tierPoints for T1..T10 and pointsPerTroop for active tier). Default verified fallback if absent: T5=6, T6=9, T7=12, T8=17, T9=22, T10=30.',
      '- From Barracks screenshot: unitClass (shielder/ranger/rider), tier (T1..T10), batchSize, defaultTimeSec (0%-buff struck-through/original time), actualTimeSec (current shown batch time), and resources status (sufficient/insufficient/unknown + missing canonical resource keys: food, wood, coal, iron).',
      'If both defaultTimeSec and actualTimeSec are visible, deduce trainingSpeedPct = max(0, ((defaultTimeSec / actualTimeSec) - 1) * 100).',
      `Write the short "notes" string in ${outLang} (game metrics only, zero external text or sender names).`,
      'Required JSON schema:',
      '{',
      '  "unitClass": "shielder" | "ranger" | "rider",',
      '  "tier": "T1".."T10",',
      '  "batchSize": integer (>=1),',
      '  "defaultTimeSec": integer (>=0),',
      '  "actualTimeSec": integer (>=1),',
      '  "batchHours": integer (>=0),',
      '  "batchMins": integer (0..59),',
      '  "batchSecs": integer (0..59),',
      '  "trainingSpeedPct": number (>=0),',
      '  "pointsPerTroop": number (>=0),',
      '  "tierPoints": { "T5": 6, "T6": 9, "T7": 12, "T8": 17, "T9": 22, "T10": 30 },',
      '  "trainingSpeedupSec": integer (>=0),',
      '  "generalSpeedupSec": integer (>=0),',
      '  "resources": { "status": "sufficient" | "insufficient" | "unknown", "missing": ["food"|"wood"|"coal"|"iron"] },',
      '  "confidence": number (0..1),',
      '  "notes": string',
      '}'
    ].join('\n');
  }

  return [
    'You are TactikOps Tactical Battle Analyst for Last Beacon Survival (4X mobile strategy game).',
    'Analyze the 1 to 3 battle report screenshots in memory and return STRICT JSON ONLY (no markdown fences, no emojis).',
    notificationGuard,
    'If any image contains banking, payment, password, or personal identity documents, return {"rejected":true,"reason":"SENSITIVE_CONTENT"}.',
    `Write summary, primaryWeakness, and exactly 3 sharp, direct tactical recommendations in ${outLang} (no fluff, no emojis, zero notification text).`,
    'Required JSON schema:',
    '{',
    '  "outcome": "victory" | "defeat",',
    '  "troopRatio": { "ally": string, "enemy": string, "ratioText": string },',
    '  "losses": { "allyWounded": integer, "allyLost": integer, "enemyWounded": integer, "enemyLost": integer },',
    '  "heroGearGap": { "summary": string, "attackGapPct": number, "defenseGapPct": number, "lethalityGapPct": number, "primaryWeakness": string },',
    '  "recommendations": [string, string, string],',
    '  "confidence": number (0..1)',
    '}'
  ].join('\n');
}

export function sanitizeBarracksPayload(raw, lang, imageCount = 1) {
  const validUnits = new Set(['shielder', 'ranger', 'rider']);
  const validTiers = new Set(['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10']);
  const unitClass = validUnits.has(raw?.unitClass) ? raw.unitClass : 'shielder';
  const tier = validTiers.has(String(raw?.tier || '').toUpperCase()) ? String(raw.tier).toUpperCase() : 'T9';
  const batchSize = Math.max(1, Math.min(1000000, Math.round(Number(raw?.batchSize) || 871)));

  let actualTimeSec = Math.max(0, Math.min(10000000, Math.round(Number(raw?.actualTimeSec) || 0)));
  let batchHours = Math.max(0, Math.min(999, Math.floor(Number(raw?.batchHours) || 0)));
  let batchMins = Math.max(0, Math.min(59, Math.floor(Number(raw?.batchMins) || 0)));
  let batchSecs = Math.max(0, Math.min(59, Math.floor(Number(raw?.batchSecs) || 0)));

  if (actualTimeSec > 0) {
    batchHours = Math.floor(actualTimeSec / 3600);
    batchMins = Math.floor((actualTimeSec % 3600) / 60);
    batchSecs = actualTimeSec % 60;
  } else {
    actualTimeSec = Math.max(60, batchHours * 3600 + batchMins * 60 + batchSecs);
    batchHours = Math.floor(actualTimeSec / 3600);
    batchMins = Math.floor((actualTimeSec % 3600) / 60);
    batchSecs = actualTimeSec % 60;
  }

  let defaultTimeSec = Math.max(0, Math.min(100000000, Math.round(Number(raw?.defaultTimeSec) || 0)));
  if (defaultTimeSec === 0 && tier === 'T9') {
    defaultTimeSec = batchSize * T9_VERIFIED_BASE_TIME_SEC;
  }

  let trainingSpeedPct = Math.max(0, Math.min(5000, Number(raw?.trainingSpeedPct) || 0));
  if (defaultTimeSec > 0 && actualTimeSec > 0) {
    const deduced = Math.max(0, ((defaultTimeSec / actualTimeSec) - 1) * 100);
    if (trainingSpeedPct === 0 || Math.abs(trainingSpeedPct - deduced) > 0.5) {
      trainingSpeedPct = Number(deduced.toFixed(2));
    }
  }

  // Sanitize tierPoints map and active pointsPerTroop
  const tierPoints = { ...VERIFIED_TIER_POINTS };
  if (raw?.tierPoints && typeof raw.tierPoints === 'object') {
    for (const k of validTiers) {
      const val = Number(raw.tierPoints[k]);
      if (Number.isFinite(val) && val > 0 && val <= 100000) {
        tierPoints[k] = Number(val.toFixed(2));
      }
    }
  }
  const rawPts = Number(raw?.pointsPerTroop);
  const pointsPerTroop = (Number.isFinite(rawPts) && rawPts > 0 && rawPts <= 100000)
    ? Number(rawPts.toFixed(2))
    : (tierPoints[tier] || VERIFIED_TIER_POINTS.T9);

  // Sanitize training & general speedups
  let trainingSpeedupSec = Math.max(0, Math.min(500000000, Math.floor(Number(raw?.trainingSpeedupSec) || 0)));
  let generalSpeedupSec = Math.max(0, Math.min(500000000, Math.floor(Number(raw?.generalSpeedupSec) || 0)));

  if (trainingSpeedupSec === 0 && generalSpeedupSec === 0) {
    const legacyHours = Math.max(0, Math.min(100000, Number(raw?.totalSpeedupHours) || 0));
    const legacyDays = Math.max(0, Math.min(999, Math.floor(Number(raw?.speedDays) || 0)));
    const legacyH = Math.max(0, Math.min(23, Math.floor(Number(raw?.speedHours) || 0)));
    const legacyM = Math.max(0, Math.min(59, Math.floor(Number(raw?.speedMins) || 0)));
    const legacySec = legacyHours > 0
      ? Math.round(legacyHours * 3600)
      : (legacyDays * 86400 + legacyH * 3600 + legacyM * 60);
    trainingSpeedupSec = legacySec;
  }

  const proj = computeBarracksProjections({
    batchSize,
    defaultTimeSec,
    actualTimeSec,
    trainingSpeedupSec,
    generalSpeedupSec,
    pointsPerTroop
  });

  // Strictly whitelist resource keys to prevent any external/notification text leakage
  const rawResStatus = String(raw?.resources?.status || 'unknown').trim().toLowerCase();
  const resStatus = (rawResStatus === 'sufficient' || rawResStatus === 'insufficient')
    ? rawResStatus
    : 'unknown';
  const missingSet = new Set();
  if (Array.isArray(raw?.resources?.missing)) {
    for (const item of raw.resources.missing.slice(0, 8)) {
      const key = ALLOWED_RESOURCE_MAP[String(item || '').trim().toLowerCase()];
      if (key) missingSet.add(key);
    }
  }

  const combined = proj.trainingPlusGeneral;
  return {
    unitClass,
    tier,
    batchSize,
    batchHours,
    batchMins,
    batchSecs,
    defaultTimeSec,
    actualTimeSec,
    baseSecPerTroop: proj.secPerTroopBase || (tier === 'T9' ? T9_VERIFIED_BASE_TIME_SEC : null),
    trainingSpeedPct: Number(trainingSpeedPct.toFixed(2)),
    pointsPerTroop,
    tierPoints,
    trainingSpeedupSec,
    generalSpeedupSec,
    combinedSpeedupSec: combined.totalSec,
    totalSpeedupHours: Number((combined.totalSec / 3600).toFixed(2)),
    speedDays: combined.days,
    speedHours: combined.hours,
    speedMins: combined.mins,
    trainingOnly: proj.trainingOnly,
    trainingPlusGeneral: proj.trainingPlusGeneral,
    resources: {
      status: resStatus,
      missing: Array.from(missingSet)
    },
    screenshotsProcessed: Math.max(1, Math.min(DEFAULT_MAX_IMAGES, Number(imageCount) || 1)),
    confidence: Math.max(0, Math.min(1, Number(raw?.confidence) || 0.85)),
    notes: String(raw?.notes || (lang === 'en' ? 'Extracted from screenshots in memory.' : 'تم استخراج القيم لحظياً في الذاكرة.')).slice(0, 320)
  };
}

function sanitizeBattleReportPayload(raw, lang) {
  const recs = Array.isArray(raw?.recommendations)
    ? raw.recommendations.map(s => String(s || '').trim()).filter(Boolean).slice(0, 3)
    : [];
  while (recs.length < 3) {
    recs.push(lang === 'en'
      ? 'Verify hero gear tiers and march troop balance before next engagement.'
      : 'راجع ترقية عتاد الأبطال ونسبة توزيع القوات قبل الاشتباك القادم.');
  }
  return {
    outcome: raw?.outcome === 'victory' ? 'victory' : 'defeat',
    troopRatio: {
      ally: String(raw?.troopRatio?.ally || '—').slice(0, 32),
      enemy: String(raw?.troopRatio?.enemy || '—').slice(0, 32),
      ratioText: String(raw?.troopRatio?.ratioText || '1 : 1.00').slice(0, 32)
    },
    losses: {
      allyWounded: Math.max(0, Math.round(Number(raw?.losses?.allyWounded) || 0)),
      allyLost: Math.max(0, Math.round(Number(raw?.losses?.allyLost) || 0)),
      enemyWounded: Math.max(0, Math.round(Number(raw?.losses?.enemyWounded) || 0)),
      enemyLost: Math.max(0, Math.round(Number(raw?.losses?.enemyLost) || 0))
    },
    heroGearGap: {
      summary: String(raw?.heroGearGap?.summary || '—').slice(0, 360),
      attackGapPct: Math.max(-500, Math.min(500, Number(raw?.heroGearGap?.attackGapPct) || 0)),
      defenseGapPct: Math.max(-500, Math.min(500, Number(raw?.heroGearGap?.defenseGapPct) || 0)),
      lethalityGapPct: Math.max(-500, Math.min(500, Number(raw?.heroGearGap?.lethalityGapPct) || 0)),
      primaryWeakness: String(raw?.heroGearGap?.primaryWeakness || '—').slice(0, 140)
    },
    recommendations: recs,
    confidence: Math.max(0, Math.min(1, Number(raw?.confidence) || 0.85))
  };
}

async function runGeminiFlashVision(images, scanType, lang, env) {
  const apiKey = String(env.GEMINI_VISION_API_KEY || '').trim();
  if (!apiKey) throw new Error('GEMINI_VISION_API_KEY_MISSING');

  const model = String(env.GEMINI_VISION_MODEL || 'gemini-2.5-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  const parts = [{ text: buildVisionPrompt(scanType, lang) }];
  for (const img of images) {
    parts.push({
      inline_data: {
        mime_type: img.mimeType,
        data: bytesToBase64(img.bytes)
      }
    });
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts
          }
        ],
        generationConfig: {
          temperature: 0.1,
          responseMimeType: 'application/json'
        }
      })
    });

    if (!res.ok) {
      throw new Error(`VISION_UPSTREAM_HTTP_${res.status}`);
    }

    const payload = await res.json();
    const text = payload?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const cleaned = text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
    const parsed = JSON.parse(cleaned);
    if (parsed && parsed.rejected) {
      const err = new Error('SENSITIVE_CONTENT_REJECTED');
      err.code = 'SENSITIVE_CONTENT_REJECTED';
      throw err;
    }

    return scanType === 'barracks_speedups'
      ? sanitizeBarracksPayload(parsed, lang, images.length)
      : sanitizeBattleReportPayload(parsed, lang);
  } finally {
    // Explicit RAM drop — Zero-Retention guarantee for all screenshots
    for (const part of parts) {
      if (part && part.inline_data) part.inline_data.data = null;
    }
    parts.length = 0;
  }
}

// ---------------------------------------------------------------------
// 6. POLAR WEBHOOK SIGNATURE VERIFICATION (Standard Webhooks Spec)
// ---------------------------------------------------------------------
function decodeWebhookSecretBytes(secretStr) {
  const raw = String(secretStr || '').trim();
  if (!raw) return null;
  // Standard Webhooks secrets may start with whsec_ or polar_whs_ (base64 or UTF-8)
  if (raw.startsWith('whsec_')) {
    const tail = raw.slice(6);
    try {
      return base64ToBytes(tail);
    } catch {
      return TEXT_ENCODER.encode(tail);
    }
  }
  return TEXT_ENCODER.encode(raw);
}

export async function verifyPolarWebhookSignature(rawBody, headers, secretStr, nowSec = Math.floor(Date.now() / 1000)) {
  const secretBytes = decodeWebhookSecretBytes(secretStr);
  if (!secretBytes || secretBytes.length === 0) {
    return { ok: false, status: 500, error: 'WEBHOOK_SECRET_NOT_CONFIGURED' };
  }

  const webhookId = headers.get('webhook-id') || headers.get('Webhook-Id') || '';
  const webhookTimestamp = headers.get('webhook-timestamp') || headers.get('Webhook-Timestamp') || '';
  const webhookSignature = headers.get('webhook-signature') || headers.get('Webhook-Signature') || '';

  if (!webhookId || !webhookTimestamp || !webhookSignature) {
    return { ok: false, status: 401, error: 'MISSING_WEBHOOK_SIGNATURE' };
  }

  const tsNum = Number.parseInt(webhookTimestamp, 10);
  if (!Number.isFinite(tsNum) || Math.abs(nowSec - tsNum) > WEBHOOK_TOLERANCE_SECONDS) {
    return { ok: false, status: 401, error: 'STALE_WEBHOOK_TIMESTAMP' };
  }

  const signedContent = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const expectedSigBytes = await hmacSha256Raw(secretBytes, signedContent);
  const expectedB64 = bytesToBase64(expectedSigBytes);

  const candidates = webhookSignature
    .split(/\s+/)
    .map(part => part.trim())
    .filter(Boolean);

  for (const cand of candidates) {
    const commaIdx = cand.indexOf(',');
    if (commaIdx <= 0) continue;
    const version = cand.slice(0, commaIdx);
    const sigVal = cand.slice(commaIdx + 1);
    if (version === 'v1' && timingSafeEqualStrings(sigVal, expectedB64)) {
      return { ok: true, webhookId, timestamp: tsNum };
    }
  }

  return { ok: false, status: 401, error: 'INVALID_WEBHOOK_SIGNATURE' };
}

// ---------------------------------------------------------------------
// 7. ROUTE HANDLERS
// ---------------------------------------------------------------------
async function handleHealth(origin, env) {
  return jsonResponse({
    ok: true,
    service: 'tactikops-pro-api',
    version: WORKER_VERSION,
    mode: isSandboxMode(env) ? 'sandbox' : 'live',
    zeroRetention: true,
    limits: {
      maxActiveDevices: parsePositiveInt(env.MAX_ACTIVE_DEVICES, DEFAULT_MAX_DEVICES),
      monthlyScans: parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT),
      perMinuteRateLimit: parsePositiveInt(env.PER_MINUTE_RATE_LIMIT, DEFAULT_RATE_LIMIT_PER_MIN),
      maxImagesPerRequest: DEFAULT_MAX_IMAGES,
      maxImageBytes: parsePositiveInt(env.MAX_IMAGE_BYTES, DEFAULT_MAX_IMAGE_BYTES),
      allowedImageTypes: Array.from(ALLOWED_MIME_TYPES)
    },
    timestamp: new Date().toISOString()
  }, 200, origin, env);
}

async function handleActivate(request, origin, env) {
  if (!env.PRO_STORE) {
    return jsonResponse({ ok: false, error: 'KV_NOT_CONFIGURED' }, 500, origin, env);
  }
  const jwtSecret = resolveJwtSecret(env);
  if (!jwtSecret) {
    return jsonResponse({ ok: false, error: 'SERVER_MISCONFIGURED' }, 500, origin, env);
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, origin, env);
  }

  const rawCode = String(body?.code || '').trim().toUpperCase();
  const deviceFp = String(body?.deviceFingerprint || request.headers.get('X-Device-Fingerprint') || '').trim();
  const deviceLabel = String(body?.deviceLabel || 'Web Client').trim().slice(0, 48);

  if (!rawCode) {
    return jsonResponse({ ok: false, error: 'MISSING_ACTIVATION_CODE' }, 400, origin, env);
  }
  if (deviceFp.length < 8) {
    return jsonResponse({ ok: false, error: 'INVALID_DEVICE_FINGERPRINT' }, 400, origin, env);
  }

  const nowMs = Date.now();
  const maxDevices = parsePositiveInt(env.MAX_ACTIVE_DEVICES, DEFAULT_MAX_DEVICES);
  const monthlyLimit = parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT);
  const deviceHash = await sha256Hex(`tactikops-fp:${deviceFp}`);

  let account = null;

  if (GIFT_CODE_REGEX.test(rawCode)) {
    const giftKey = `gift:${rawCode}`;
    const gift = await kvGetJson(env.PRO_STORE, giftKey);
    if (!gift) {
      return jsonResponse({ ok: false, error: 'INVALID_GIFT_CODE' }, 404, origin, env);
    }
    if (gift.status === 'redeemed') {
      return jsonResponse({ ok: false, error: 'GIFT_ALREADY_REDEEMED' }, 409, origin, env);
    }
    if (gift.status !== 'unused') {
      return jsonResponse({ ok: false, error: 'GIFT_CODE_REVOKED' }, 403, origin, env);
    }

    const durationDays = parsePositiveInt(gift.durationDays, 30);
    const accountId = `acct_gift_${(await sha256Hex(rawCode)).slice(0, 16)}`;
    const personalKey = generateSubscriptionKey();

    account = {
      accountId,
      plan: 'gift_pass',
      status: 'active',
      provider: gift.source || 'gift',
      providerRef: rawCode,
      activationKey: personalKey,
      monthlyLimit: parsePositiveInt(gift.monthlyLimit, monthlyLimit),
      expiresAt: nowMs + durationDays * 86400 * 1000,
      createdAt: nowMs,
      updatedAt: nowMs,
      devices: []
    };

    // Redeem gift pass atomically (single-use enforcement) and issue personal multi-device key
    gift.status = 'redeemed';
    gift.redeemedAt = nowMs;
    gift.redeemedByAccount = accountId;
    await kvPutJson(env.PRO_STORE, giftKey, gift);
    await kvPutJson(env.PRO_STORE, `subkey:${personalKey}`, { accountId, provider: 'gift', createdAt: nowMs });
  } else if (SUB_KEY_REGEX.test(rawCode)) {
    const subMap = await kvGetJson(env.PRO_STORE, `subkey:${rawCode}`);
    if (!subMap || !subMap.accountId) {
      return jsonResponse({ ok: false, error: 'INVALID_SUBSCRIPTION_KEY' }, 404, origin, env);
    }
    account = await kvGetJson(env.PRO_STORE, `acct:${subMap.accountId}`);
    if (!account) {
      return jsonResponse({ ok: false, error: 'ACCOUNT_NOT_FOUND' }, 404, origin, env);
    }
    if (account.status !== 'active') {
      return jsonResponse({ ok: false, error: 'SUBSCRIPTION_INACTIVE' }, 403, origin, env);
    }
    if (typeof account.expiresAt === 'number' && account.expiresAt <= nowMs) {
      return jsonResponse({ ok: false, error: 'SUBSCRIPTION_EXPIRED' }, 403, origin, env);
    }
  } else {
    return jsonResponse({ ok: false, error: 'INVALID_CODE_FORMAT' }, 400, origin, env);
  }

  // Apply Lock #1: Max 2 Active Devices (3rd device evicts oldest automatically)
  const reg = registerDeviceOnAccount(account, deviceHash, deviceLabel, maxDevices, nowMs);
  await kvPutJson(env.PRO_STORE, `acct:${account.accountId}`, account);

  const nowSec = Math.floor(nowMs / 1000);
  const accountExpSec = Math.floor((account.expiresAt || (nowMs + SESSION_TTL_SECONDS * 1000)) / 1000);
  const expSec = Math.min(nowSec + SESSION_TTL_SECONDS, accountExpSec);

  const token = await signJwt({
    sub: account.accountId,
    did: deviceHash,
    sid: reg.sessionId,
    plan: account.plan,
    iat: nowSec,
    exp: expSec
  }, jwtSecret);

  const monthKey = getMonthKey(nowMs);
  const usageRec = (await kvGetJson(env.PRO_STORE, `usage:${account.accountId}:${monthKey}`)) || { count: 0 };
  const acctLimit = parsePositiveInt(account.monthlyLimit, monthlyLimit);

  return jsonResponse({
    ok: true,
    mode: isSandboxMode(env) ? 'sandbox' : 'live',
    token,
    session: {
      accountId: account.accountId,
      plan: account.plan,
      expiresAt: account.expiresAt,
      personalKey: account.activationKey || null,
      evictedOldestDevice: reg.evictedCount > 0
    },
    quota: {
      used: usageRec.count || 0,
      remaining: Math.max(0, acctLimit - (usageRec.count || 0)),
      limit: acctLimit,
      month: monthKey,
      activeDevices: reg.activeDevices,
      maxDevices
    }
  }, 200, origin, env);
}

async function authenticateRequest(request, env, nowMs = Date.now()) {
  if (!env.PRO_STORE) return { ok: false, status: 500, error: 'KV_NOT_CONFIGURED' };
  const jwtSecret = resolveJwtSecret(env);
  if (!jwtSecret) return { ok: false, status: 500, error: 'SERVER_MISCONFIGURED' };

  const authHeader = request.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'MISSING_BEARER_TOKEN' };
  }
  const token = authHeader.slice(7).trim();
  const verified = await verifyJwt(token, jwtSecret, Math.floor(nowMs / 1000));
  if (!verified.valid) {
    return { ok: false, status: 401, error: verified.error };
  }

  const { sub, did, sid } = verified.payload;

  // Optional device fingerprint binding header cross-check
  const headerFp = String(request.headers.get('X-Device-Fingerprint') || '').trim();
  if (headerFp) {
    const headerHash = await sha256Hex(`tactikops-fp:${headerFp}`);
    if (!timingSafeEqualStrings(headerHash, did)) {
      return { ok: false, status: 401, error: 'DEVICE_MISMATCH' };
    }
  }

  const account = await kvGetJson(env.PRO_STORE, `acct:${sub}`);
  if (!account) {
    return { ok: false, status: 401, error: 'ACCOUNT_NOT_FOUND' };
  }
  if (account.status !== 'active') {
    return { ok: false, status: 403, error: 'SUBSCRIPTION_INACTIVE' };
  }
  if (typeof account.expiresAt === 'number' && account.expiresAt <= nowMs) {
    return { ok: false, status: 403, error: 'SUBSCRIPTION_EXPIRED' };
  }

  // Lock #1 Check: Device & Session MUST still be in the active devices list
  const devices = Array.isArray(account.devices) ? account.devices : [];
  const activeDevice = devices.find(d => d.deviceHash === did && d.sessionId === sid);
  if (!activeDevice) {
    return { ok: false, status: 401, error: 'DEVICE_REVOKED' };
  }

  return { ok: true, account, activeDevice, payload: verified.payload };
}

async function handleSessionStatus(request, origin, env) {
  const nowMs = Date.now();
  const auth = await authenticateRequest(request, env, nowMs);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status, origin, env);
  }
  const maxDevices = parsePositiveInt(env.MAX_ACTIVE_DEVICES, DEFAULT_MAX_DEVICES);
  const monthlyLimit = parsePositiveInt(auth.account.monthlyLimit, parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT));
  const monthKey = getMonthKey(nowMs);
  const usageRec = (await kvGetJson(env.PRO_STORE, `usage:${auth.account.accountId}:${monthKey}`)) || { count: 0 };

  return jsonResponse({
    ok: true,
    mode: isSandboxMode(env) ? 'sandbox' : 'live',
    session: {
      accountId: auth.account.accountId,
      plan: auth.account.plan,
      expiresAt: auth.account.expiresAt
    },
    quota: {
      used: usageRec.count || 0,
      remaining: Math.max(0, monthlyLimit - (usageRec.count || 0)),
      limit: monthlyLimit,
      month: monthKey,
      activeDevices: (auth.account.devices || []).length,
      maxDevices
    }
  }, 200, origin, env);
}

function clearImageArray(list) {
  if (!Array.isArray(list)) return;
  for (const item of list) {
    if (item && typeof item === 'object') item.bytes = null;
  }
  list.length = 0;
}

export async function extractScanInput(request, maxBytes, maxImages = DEFAULT_MAX_IMAGES) {
  const contentType = String(request.headers.get('Content-Type') || '').toLowerCase();

  if (contentType.includes('multipart/form-data')) {
    let form;
    try {
      form = await request.formData();
    } catch {
      return { ok: false, status: 400, error: 'INVALID_MULTIPART' };
    }
    const scanType = String(form.get('scanType') || 'barracks_speedups').trim();
    const lang = String(form.get('lang') || 'ar').trim().toLowerCase() === 'en' ? 'en' : 'ar';

    const rawEntries = [
      ...form.getAll('images'),
      ...form.getAll('image'),
      ...form.getAll('image1'),
      ...form.getAll('image2'),
      ...form.getAll('image3')
    ].filter(entry => entry && typeof entry !== 'string' && typeof entry.arrayBuffer === 'function');

    if (rawEntries.length === 0) {
      return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE' };
    }
    if (rawEntries.length > maxImages) {
      return {
        ok: false,
        status: 400,
        error: 'TOO_MANY_IMAGES',
        maxImages,
        receivedImages: rawEntries.length
      };
    }

    const images = [];
    for (let i = 0; i < rawEntries.length; i++) {
      const file = rawEntries[i];
      if (typeof file.size === 'number' && file.size > maxBytes) {
        clearImageArray(images);
        return {
          ok: false,
          status: 413,
          error: 'FILE_TOO_LARGE',
          maxBytes,
          receivedBytes: file.size,
          imageIndex: i
        };
      }
      const buf = new Uint8Array(await file.arrayBuffer());
      images.push({ bytes: buf, declaredMime: file.type || '' });
    }
    return { ok: true, scanType, lang, images };
  }

  if (contentType.includes('application/json')) {
    let body;
    try {
      body = await request.json();
    } catch {
      return { ok: false, status: 400, error: 'INVALID_JSON' };
    }
    const scanType = String(body?.scanType || 'barracks_speedups').trim();
    const lang = String(body?.lang || 'ar').trim().toLowerCase() === 'en' ? 'en' : 'ar';

    let rawItems = [];
    if (Array.isArray(body?.images)) {
      rawItems = body.images;
    } else if (body?.imageBase64) {
      rawItems = [{ imageBase64: body.imageBase64, mimeType: body.mimeType || '' }];
    }

    if (rawItems.length === 0) {
      return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE' };
    }
    if (rawItems.length > maxImages) {
      return {
        ok: false,
        status: 400,
        error: 'TOO_MANY_IMAGES',
        maxImages,
        receivedImages: rawItems.length
      };
    }

    const images = [];
    for (let i = 0; i < rawItems.length; i++) {
      const item = rawItems[i];
      const rawB64 = String(typeof item === 'string' ? item : (item?.imageBase64 || '')).trim();
      if (!rawB64) {
        clearImageArray(images);
        return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE', imageIndex: i };
      }
      let declaredMime = String(typeof item === 'object' && item ? (item.mimeType || '') : '').trim().toLowerCase();
      let pureB64 = rawB64;
      const dataUriMatch = rawB64.match(/^data:([^;]+);base64,(.+)$/i);
      if (dataUriMatch) {
        declaredMime = declaredMime || dataUriMatch[1].toLowerCase();
        pureB64 = dataUriMatch[2];
      }
      const estimatedBytes = Math.floor((pureB64.length * 3) / 4);
      if (estimatedBytes > maxBytes + 64) {
        clearImageArray(images);
        return { ok: false, status: 413, error: 'FILE_TOO_LARGE', maxBytes, receivedBytes: estimatedBytes, imageIndex: i };
      }
      let bytes;
      try {
        bytes = base64ToBytes(pureB64);
      } catch {
        clearImageArray(images);
        return { ok: false, status: 415, error: 'UNSUPPORTED_MEDIA_TYPE', imageIndex: i };
      }
      images.push({ bytes, declaredMime });
    }
    return { ok: true, scanType, lang, images };
  }

  return { ok: false, status: 415, error: 'UNSUPPORTED_CONTENT_TYPE' };
}

async function handleVisionScan(request, origin, env) {
  const nowMs = Date.now();
  const auth = await authenticateRequest(request, env, nowMs);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status, origin, env);
  }

  const maxDevices = parsePositiveInt(env.MAX_ACTIVE_DEVICES, DEFAULT_MAX_DEVICES);
  const monthlyLimit = parsePositiveInt(auth.account.monthlyLimit, parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT));
  const perMinLimit = parsePositiveInt(env.PER_MINUTE_RATE_LIMIT, DEFAULT_RATE_LIMIT_PER_MIN);
  const maxImageBytes = parsePositiveInt(env.MAX_IMAGE_BYTES, DEFAULT_MAX_IMAGE_BYTES);
  const maxImages = DEFAULT_MAX_IMAGES;

  // Lock #2A: Per-minute rate limit (5 req/min per user)
  const minuteBucket = getMinuteBucket(nowMs);
  const rlKey = `rl:${auth.account.accountId}:${minuteBucket}`;
  const rlRec = (await kvGetJson(env.PRO_STORE, rlKey)) || { count: 0 };
  if (rlRec.count >= perMinLimit) {
    const retryAfterSec = Math.max(1, 60 - Math.floor((nowMs % 60000) / 1000));
    return jsonResponse(
      { ok: false, error: 'RATE_LIMIT_EXCEEDED', limitPerMinute: perMinLimit, retryAfterSec },
      429,
      origin,
      env,
      { 'Retry-After': String(retryAfterSec) }
    );
  }

  // Lock #2B: Monthly fair-use quota cap (120 scans/month)
  const monthKey = getMonthKey(nowMs);
  const usageKey = `usage:${auth.account.accountId}:${monthKey}`;
  const usageRec = (await kvGetJson(env.PRO_STORE, usageKey)) || { count: 0 };
  if (usageRec.count >= monthlyLimit) {
    return jsonResponse({
      ok: false,
      error: 'MONTHLY_QUOTA_EXCEEDED',
      quota: {
        used: usageRec.count,
        remaining: 0,
        limit: monthlyLimit,
        month: monthKey,
        activeDevices: (auth.account.devices || []).length,
        maxDevices
      }
    }, 429, origin, env);
  }

  // Lock #3: Extract and strictly validate 1-3 images (<= 4MB each, PNG/JPEG/WebP magic bytes each)
  const extracted = await extractScanInput(request, maxImageBytes, maxImages);
  if (!extracted.ok) {
    return jsonResponse(
      {
        ok: false,
        error: extracted.error,
        maxBytes: extracted.maxBytes,
        maxImages: extracted.maxImages,
        receivedImages: extracted.receivedImages,
        imageIndex: extracted.imageIndex
      },
      extracted.status,
      origin,
      env
    );
  }

  let { images, scanType, lang } = extracted;
  if (scanType !== 'barracks_speedups' && scanType !== 'battle_report') {
    clearImageArray(images);
    return jsonResponse({ ok: false, error: 'INVALID_SCAN_TYPE' }, 400, origin, env);
  }

  const validatedImages = [];
  for (let i = 0; i < images.length; i++) {
    const imgCheck = validateImageBuffer(images[i].bytes, images[i].declaredMime, maxImageBytes);
    if (!imgCheck.ok) {
      clearImageArray(images);
      clearImageArray(validatedImages);
      return jsonResponse(
        { ok: false, error: imgCheck.error, maxBytes: imgCheck.maxBytes, imageIndex: i },
        imgCheck.status,
        origin,
        env
      );
    }
    validatedImages.push({
      bytes: images[i].bytes,
      mimeType: imgCheck.mimeType,
      sizeBytes: imgCheck.sizeBytes
    });
  }

  // Record per-minute rate limit hit before calling Vision engine
  await kvPutJson(env.PRO_STORE, rlKey, { count: rlRec.count + 1 }, { expirationTtl: 120 });

  // Lock #4: Zero-Retention RAM-Only Processing (all image buffers dropped immediately after inference)
  const sandbox = isSandboxMode(env);
  let resultData;
  const imageCount = validatedImages.length;
  try {
    if (sandbox) {
      resultData = buildSandboxVisionData(scanType, lang, imageCount);
    } else {
      resultData = await runGeminiFlashVision(validatedImages, scanType, lang, env);
    }
  } catch (err) {
    if (err && err.code === 'SENSITIVE_CONTENT_REJECTED') {
      return jsonResponse({ ok: false, error: 'SENSITIVE_CONTENT_REJECTED' }, 422, origin, env);
    }
    return jsonResponse({ ok: false, error: 'VISION_PROCESSING_FAILED' }, 502, origin, env);
  } finally {
    // Drop every image byte buffer reference immediately — NEVER write to KV/R2/Logs
    clearImageArray(validatedImages);
    clearImageArray(images);
    images = null;
  }

  // Increment monthly usage counter in KV (metadata only — zero image bytes)
  const nextUsed = usageRec.count + 1;
  await kvPutJson(
    env.PRO_STORE,
    usageKey,
    { count: nextUsed, updatedAt: nowMs },
    { expirationTtl: 60 * 60 * 24 * 35 }
  );

  return jsonResponse({
    ok: true,
    mode: sandbox ? 'sandbox' : 'live',
    scanType,
    lang,
    imageCount,
    zeroRetention: true,
    data: resultData,
    quota: {
      used: nextUsed,
      remaining: Math.max(0, monthlyLimit - nextUsed),
      limit: monthlyLimit,
      month: monthKey,
      activeDevices: (auth.account.devices || []).length,
      maxDevices
    }
  }, 200, origin, env);
}

async function handlePolarWebhook(request, origin, env) {
  if (!env.PRO_STORE) {
    return jsonResponse({ ok: false, error: 'KV_NOT_CONFIGURED' }, 500, origin, env);
  }
  const rawBody = await request.text();
  const sigCheck = await verifyPolarWebhookSignature(rawBody, request.headers, env.POLAR_WEBHOOK_SECRET);
  if (!sigCheck.ok) {
    return jsonResponse({ ok: false, error: sigCheck.error }, sigCheck.status, origin, env);
  }

  // Idempotency check
  const idemKey = `webhook:polar:${sigCheck.webhookId}`;
  const already = await kvGetJson(env.PRO_STORE, idemKey);
  if (already) {
    return jsonResponse({ ok: true, duplicate: true }, 200, origin, env);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: 'INVALID_JSON' }, 400, origin, env);
  }

  const eventType = String(event?.type || '').trim();
  const data = event?.data || {};
  const nowMs = Date.now();
  const monthlyLimit = parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT);
  const outcome = { eventType, provisioned: null };

  if (eventType === 'subscription.created' || eventType === 'subscription.active' || eventType === 'subscription.updated') {
    const subId = String(data.id || '').trim();
    if (!subId) {
      return jsonResponse({ ok: false, error: 'MISSING_SUBSCRIPTION_ID' }, 400, origin, env);
    }
    const accountId = `acct_polar_${(await sha256Hex(subId)).slice(0, 16)}`;
    const existing = await kvGetJson(env.PRO_STORE, `acct:${accountId}`);
    const activationKey = existing?.activationKey || generateSubscriptionKey();
    const periodEndMs = data.current_period_end
      ? Date.parse(data.current_period_end)
      : (nowMs + 31 * 86400 * 1000);

    const statusRaw = String(data.status || 'active').toLowerCase();
    const mappedStatus = (statusRaw === 'active' || statusRaw === 'trialing') ? 'active' : 'revoked';

    const account = {
      accountId,
      plan: 'pro_monthly',
      status: mappedStatus,
      provider: 'polar',
      providerRef: subId,
      activationKey,
      monthlyLimit,
      expiresAt: Number.isFinite(periodEndMs) ? periodEndMs : (nowMs + 31 * 86400 * 1000),
      createdAt: existing?.createdAt || nowMs,
      updatedAt: nowMs,
      devices: Array.isArray(existing?.devices) ? existing.devices : []
    };

    await kvPutJson(env.PRO_STORE, `acct:${accountId}`, account);
    await kvPutJson(env.PRO_STORE, `subkey:${activationKey}`, { accountId, provider: 'polar', createdAt: nowMs });
    outcome.provisioned = { type: 'subscription', accountId, activationKey, status: mappedStatus };
  } else if (eventType === 'subscription.revoked' || eventType === 'subscription.canceled') {
    const subId = String(data.id || '').trim();
    if (subId) {
      const accountId = `acct_polar_${(await sha256Hex(subId)).slice(0, 16)}`;
      const existing = await kvGetJson(env.PRO_STORE, `acct:${accountId}`);
      if (existing) {
        existing.status = 'revoked';
        existing.devices = [];
        existing.updatedAt = nowMs;
        await kvPutJson(env.PRO_STORE, `acct:${accountId}`, existing);
      }
      outcome.provisioned = { type: 'subscription_revoked', accountId };
    }
  } else if (eventType === 'order.paid' || eventType === 'order.created') {
    const meta = data.metadata || data.product?.metadata || {};
    const productKind = String(meta.tactikops_kind || meta.gift_pack || '').trim().toLowerCase();
    const giftCount = productKind === 'gift_pack_3'
      ? 3
      : (productKind === 'gift_single' ? 1 : parsePositiveInt(meta.gift_count, 0));

    if (giftCount > 0 && giftCount <= 10) {
      const codes = [];
      const orderRef = String(data.id || sigCheck.webhookId);
      const durationDays = parsePositiveInt(meta.duration_days, 30);
      for (let i = 0; i < giftCount; i++) {
        let code = generateGiftPassCode();
        // Ensure uniqueness in KV
        while (await kvGetJson(env.PRO_STORE, `gift:${code}`)) {
          code = generateGiftPassCode();
        }
        await kvPutJson(env.PRO_STORE, `gift:${code}`, {
          code,
          status: 'unused',
          durationDays,
          monthlyLimit,
          source: 'polar',
          orderRef,
          createdAt: nowMs,
          redeemedAt: null,
          redeemedByAccount: null
        });
        codes.push(code);
      }
      outcome.provisioned = { type: 'gift_pass', count: codes.length, codes, orderRef };
    } else {
      outcome.provisioned = { type: 'order_ignored' };
    }
  } else {
    outcome.provisioned = { type: 'event_ignored' };
  }

  await kvPutJson(env.PRO_STORE, idemKey, { processedAt: nowMs, eventType }, { expirationTtl: 60 * 60 * 24 * 7 });
  return jsonResponse({ ok: true, ...outcome }, 200, origin, env);
}

async function handleAdminGenerateGift(request, origin, env) {
  if (!env.PRO_STORE) {
    return jsonResponse({ ok: false, error: 'KV_NOT_CONFIGURED' }, 500, origin, env);
  }
  const adminSecret = String(env.ADMIN_API_SECRET || '').trim();
  if (!adminSecret) {
    return jsonResponse({ ok: false, error: 'ADMIN_SECRET_NOT_CONFIGURED' }, 500, origin, env);
  }

  const provided = String(request.headers.get('X-Admin-Secret') || '').trim();
  if (!provided || !timingSafeEqualStrings(provided, adminSecret)) {
    return jsonResponse({ ok: false, error: 'UNAUTHORIZED' }, 401, origin, env);
  }

  let body = {};
  try {
    body = await request.json();
  } catch {
    body = {};
  }

  const count = Math.max(1, Math.min(25, parsePositiveInt(body?.count, 1)));
  const durationDays = Math.max(1, Math.min(365, parsePositiveInt(body?.durationDays, 30)));
  const monthlyLimit = Math.max(1, Math.min(1000, parsePositiveInt(body?.monthlyLimit, parsePositiveInt(env.MONTHLY_SCAN_LIMIT, DEFAULT_MONTHLY_LIMIT))));
  const note = String(body?.note || 'admin_generated').trim().slice(0, 80);
  const nowMs = Date.now();
  const codes = [];

  for (let i = 0; i < count; i++) {
    let code = generateGiftPassCode();
    while (await kvGetJson(env.PRO_STORE, `gift:${code}`)) {
      code = generateGiftPassCode();
    }
    await kvPutJson(env.PRO_STORE, `gift:${code}`, {
      code,
      status: 'unused',
      durationDays,
      monthlyLimit,
      source: 'admin',
      note,
      createdAt: nowMs,
      redeemedAt: null,
      redeemedByAccount: null
    });
    codes.push(code);
  }

  return jsonResponse({
    ok: true,
    count: codes.length,
    durationDays,
    monthlyLimit,
    codes
  }, 201, origin, env);
}

// ---------------------------------------------------------------------
// 8. MAIN WORKER ROUTER
// ---------------------------------------------------------------------
export default {
  async fetch(request, env = {}, ctx = null) {
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/+$/, '') || '/';
    const method = request.method.toUpperCase();
    const origin = request.headers.get('Origin') || '';

    // Strict Origin Enforcement for browser requests (webhooks are server-to-server)
    if (origin && path !== '/api/webhooks/polar' && !isOriginAllowed(origin, env)) {
      return jsonResponse({ ok: false, error: 'ORIGIN_NOT_ALLOWED' }, 403, '', env);
    }

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: buildHeaders(origin, env) });
    }

    if (method === 'GET' && path === '/api/health') {
      return handleHealth(origin, env);
    }
    if (method === 'POST' && path === '/api/auth/activate') {
      return handleActivate(request, origin, env);
    }
    if (method === 'GET' && path === '/api/auth/session') {
      return handleSessionStatus(request, origin, env);
    }
    if (method === 'POST' && path === '/api/vision/scan') {
      return handleVisionScan(request, origin, env);
    }
    if (method === 'POST' && path === '/api/webhooks/polar') {
      return handlePolarWebhook(request, origin, env);
    }
    if (method === 'POST' && path === '/api/admin/generate-gift') {
      return handleAdminGenerateGift(request, origin, env);
    }

    return jsonResponse({ ok: false, error: 'NOT_FOUND' }, 404, origin, env);
  }
};
