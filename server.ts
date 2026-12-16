import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type Request, type Response, type NextFunction } from 'express';
import nodemailer from 'nodemailer';
import dotenv from 'dotenv';

dotenv.config();

interface StoredUserRecord {
  uid: string;
  fullName: string;
  mobileNumber: string;
  email: string;
  passwordSalt: string;
  passwordHash: string;
  pushEnabled: boolean;
  smsEnabled: boolean;
  createdAt: string;
  updatedAt: string;
}

interface OtpRecord {
  code: string;
  expiresAtMs: number;
  attempts: number;
  resetToken?: string;
  resetExpiresAtMs?: number;
}

interface StoredItemRecord {
  id: string;
  ownerId: string;
  catalogItemId: string;
  itemName: string;
  categoryId: string;
  categoryName: string;
  quantity: string;
  storageDate: string;
  storageTime: string;
  storageTimestampMs: number;
  durationTier: 'low' | 'medium' | 'max' | 'medicine_expiry';
  durationLabel: string;
  expectedEndTimestampMs: number;
  expectedEndDate: string;
  expectedEndTime: string;
  recommendedTemp: string;
  storageLocation: string;
  isMedicine: boolean;
  manufacturingDate: string;
  expiryDate: string;
  notes: string;
  createdAtMs: number;
  updatedAtMs: number;
}

interface HistoryRecord {
  id: string;
  ownerId: string;
  catalogItemId: string;
  itemName: string;
  categoryId: string;
  categoryName: string;
  quantity: string;
  storageDate: string;
  expectedEndDate: string;
  removedReason: 'consumed' | 'expired' | 'removed';
  removedAtMs: number;
}

interface NotificationRecord {
  id: string;
  ownerId: string;
  itemId: string;
  itemName: string;
  type: 'near_end' | 'completed' | 'medicine_near_expiry' | 'medicine_expired';
  message: string;
  channel: 'push' | 'sms' | 'in_app';
  read: boolean;
  createdAtMs: number;
}

interface LocalDatabase {
  users: Record<string, StoredUserRecord>;
  items: Record<string, StoredItemRecord[]>;
  history: Record<string, HistoryRecord[]>;
  notifications: Record<string, NotificationRecord[]>;
}

const DATA_DIR = path.resolve(process.cwd(), '.data');
const DB_FILE = path.resolve(DATA_DIR, 'cold-storage-store.json');
const SESSION_SECRET = process.env.AUTH_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');
const OTP_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const otpStore = new Map<string, OtpRecord>();

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function readDb(): LocalDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    return { users: {}, items: {}, history: {}, notifications: {} };
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<LocalDatabase>;
    return {
      users: parsed.users ?? {},
      items: parsed.items ?? {},
      history: parsed.history ?? {},
      notifications: parsed.notifications ?? {},
    };
  } catch {
    return { users: {}, items: {}, history: {}, notifications: {} };
  }
}

function writeDb(db: LocalDatabase): void {
  ensureDataDir();
  const tmpFile = path.resolve(DATA_DIR, `cold-storage-store.${crypto.randomUUID()}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function hashPassword(password: string, salt: string): string {
  return crypto.scryptSync(password, salt, 64).toString('hex');
}

function verifyPassword(password: string, salt: string, expectedHex: string): boolean {
  const actual = Buffer.from(hashPassword(password, salt), 'hex');
  const expected = Buffer.from(expectedHex, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function signSessionToken(uid: string, email: string): string {
  const payload = Buffer.from(
    JSON.stringify({ uid, email, exp: Date.now() + SESSION_TTL_MS }),
    'utf-8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string): { uid: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig, 'utf-8');
  const expBuf = Buffer.from(expectedSig, 'utf-8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid?: string;
      email?: string;
      exp?: number;
    };
    if (!parsed.uid || !parsed.email || !parsed.exp || Date.now() > parsed.exp) {
      return null;
    }
    return { uid: parsed.uid, email: parsed.email };
  } catch {
    return null;
  }
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function sanitizePublicUser(user: StoredUserRecord) {
  return {
    uid: user.uid,
    fullName: user.fullName,
    mobileNumber: user.mobileNumber,
    email: user.email,
    pushEnabled: user.pushEnabled,
    smsEnabled: user.smsEnabled,
    authProvider: 'password' as const,
  };
}

interface AuthedRequest extends Request {
  userUid?: string;
  userEmail?: string;
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const session = verifySessionToken(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired session.' });
    return;
  }
  req.userUid = session.uid;
  req.userEmail = session.email;
  next();
}

async function sendGmailOtp(email: string, otpCode: string, fullName: string): Promise<'smtp' | 'demo'> {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPass = process.env.SMTP_PASS?.trim();
  if (smtpUser && smtpPass) {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST?.trim() || 'smtp.gmail.com',
      port: Number(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: { user: smtpUser, pass: smtpPass },
    });
    await transporter.sendMail({
      from: `"COLD STORAGE SYSTEM" <${smtpUser}>`,
      to: email,
      subject: 'Your Cold Storage System Password Reset OTP',
      text: `Hello ${fullName},\n\nYour 6-digit verification code is: ${otpCode}\nThis code expires in 10 minutes.\n\nIf you did not request a password reset, please ignore this email.`,
      html: `<div style="font-family:sans-serif;padding:20px;color:#0A2540"><h2>COLD STORAGE SYSTEM</h2><p>Hello ${fullName},</p><p>Your 6-digit verification code for password reset is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#1D4ED8">${otpCode}</p><p>This code expires in 10 minutes.</p></div>`,
    });
    return 'smtp';
  }
  return 'demo';
}

async function sendTwilioSms(toNumber: string, message: string): Promise<'twilio' | 'simulated'> {
  const sid = process.env.TWILIO_ACCOUNT_SID?.trim();
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const from = process.env.TWILIO_FROM_NUMBER?.trim();
  if (sid && token && from && toNumber) {
    const body = new URLSearchParams({ To: toNumber, From: from, Body: message });
    const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${Buffer.from(`${sid}:${token}`).toString('base64')}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: body.toString(),
    });
    if (!resp.ok) {
      throw new Error(`SMS provider returned ${resp.status}`);
    }
    return 'twilio';
  }
  return 'simulated';
}

async function createApp(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true, timestamp: Date.now() });
  });

  // Register account
  app.post('/api/auth/register', (req: Request, res: Response) => {
    const { fullName, mobileNumber, email, password, confirmPassword } = req.body ?? {};
    if (
      typeof fullName !== 'string' ||
      typeof mobileNumber !== 'string' ||
      typeof email !== 'string' ||
      typeof password !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      res.status(400).json({ error: 'All registration fields are required.' });
      return;
    }

    const cleanName = fullName.trim();
    const cleanPhone = mobileNumber.trim();
    const cleanEmail = normalizeEmail(email);

    if (cleanName.length < 2 || cleanName.length > 100) {
      res.status(400).json({ error: 'Full Name must be between 2 and 100 characters.' });
      return;
    }
    if (!/^[+\d][\d\s\-()]{6,20}$/.test(cleanPhone)) {
      res.status(400).json({ error: 'Please enter a valid mobile number.' });
      return;
    }
    if (!isValidEmail(cleanEmail)) {
      res.status(400).json({ error: 'Please enter a valid Gmail address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be at least 6 characters.' });
      return;
    }
    if (password !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const db = readDb();
    const existing = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (existing) {
      res.status(409).json({ error: 'An account with this Gmail address already exists.' });
      return;
    }

    const uid = `usr_${crypto.randomUUID().replace(/-/g, '')}`;
    const salt = crypto.randomBytes(16).toString('hex');
    const nowIso = new Date().toISOString();
    const newUser: StoredUserRecord = {
      uid,
      fullName: cleanName,
      mobileNumber: cleanPhone,
      email: cleanEmail,
      passwordSalt: salt,
      passwordHash: hashPassword(password, salt),
      pushEnabled: true,
      smsEnabled: true,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    db.users[uid] = newUser;
    writeDb(db);

    const token = signSessionToken(uid, cleanEmail);
    res.status(201).json({ token, user: sanitizePublicUser(newUser) });
  });

  // Login
  app.post('/api/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ error: 'Gmail address and password are required.' });
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const db = readDb();
    const user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user || !verifyPassword(password, user.passwordSalt, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid Gmail address or password.' });
      return;
    }

    const token = signSessionToken(user.uid, user.email);
    res.json({ token, user: sanitizePublicUser(user) });
  });

  // Step 1 & 2 of Forgot Password: Request Gmail OTP
  app.post('/api/auth/request-otp', async (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !isValidEmail(normalizeEmail(email))) {
      res.status(400).json({ error: 'Please enter a valid registered Gmail address.' });
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const db = readDb();
    const user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user) {
      res.status(404).json({ error: 'No account is registered with this Gmail address.' });
      return;
    }

    const otpCode = String(crypto.randomInt(100000, 999999));
    otpStore.set(cleanEmail, {
      code: otpCode,
      expiresAtMs: Date.now() + OTP_TTL_MS,
      attempts: 0,
    });

    try {
      const deliveryMode = await sendGmailOtp(cleanEmail, otpCode, user.fullName);
      res.json({
        ok: true,
        deliveryMode,
        ...(deliveryMode === 'demo' ? { previewOtp: otpCode } : {}),
        message:
          deliveryMode === 'smtp'
            ? `A 6-digit OTP has been sent to ${cleanEmail}.`
            : `OTP generated for ${cleanEmail}. Configure SMTP_USER/SMTP_PASS for live Gmail inbox delivery.`,
      });
    } catch {
      res.status(500).json({ error: 'Unable to dispatch OTP right now. Please try again.' });
    }
  });

  // Step 3 of Forgot Password: Verify OTP
  app.post('/api/auth/verify-otp', (req: Request, res: Response) => {
    const { email, otp } = req.body ?? {};
    if (typeof email !== 'string' || typeof otp !== 'string') {
      res.status(400).json({ error: 'Gmail address and 6-digit OTP are required.' });
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const cleanOtp = otp.trim();
    const record = otpStore.get(cleanEmail);
    if (!record) {
      res.status(400).json({ error: 'No active OTP found. Please request a new code.' });
      return;
    }
    if (Date.now() > record.expiresAtMs) {
      otpStore.delete(cleanEmail);
      res.status(400).json({ error: 'OTP has expired. Please request a new code.' });
      return;
    }
    if (record.attempts >= 5) {
      otpStore.delete(cleanEmail);
      res.status(429).json({ error: 'Too many invalid attempts. Request a new OTP.' });
      return;
    }

    const codeBuf = Buffer.from(record.code, 'utf-8');
    const inputBuf = Buffer.from(cleanOtp, 'utf-8');
    if (codeBuf.length !== inputBuf.length || !crypto.timingSafeEqual(codeBuf, inputBuf)) {
      record.attempts += 1;
      res.status(400).json({ error: 'Incorrect OTP code. Please try again.' });
      return;
    }

    const resetToken = crypto.randomBytes(24).toString('hex');
    record.resetToken = resetToken;
    record.resetExpiresAtMs = Date.now() + 5 * 60 * 1000;
    res.json({ ok: true, resetToken });
  });

  // Step 4 & 5 of Forgot Password: Reset Password
  app.post('/api/auth/reset-password', (req: Request, res: Response) => {
    const { email, resetToken, newPassword, confirmPassword } = req.body ?? {};
    if (
      typeof email !== 'string' ||
      typeof resetToken !== 'string' ||
      typeof newPassword !== 'string' ||
      typeof confirmPassword !== 'string'
    ) {
      res.status(400).json({ error: 'Missing required reset fields.' });
      return;
    }

    const cleanEmail = normalizeEmail(email);
    const record = otpStore.get(cleanEmail);
    if (
      !record ||
      !record.resetToken ||
      !record.resetExpiresAtMs ||
      Date.now() > record.resetExpiresAtMs
    ) {
      res.status(400).json({ error: 'Verification session expired. Please verify OTP again.' });
      return;
    }

    const expectedBuf = Buffer.from(record.resetToken, 'utf-8');
    const providedBuf = Buffer.from(resetToken, 'utf-8');
    if (expectedBuf.length !== providedBuf.length || !crypto.timingSafeEqual(expectedBuf, providedBuf)) {
      res.status(403).json({ error: 'Invalid reset verification token.' });
      return;
    }

    if (newPassword.length < 6 || newPassword.length > 128) {
      res.status(400).json({ error: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      res.status(400).json({ error: 'Passwords do not match.' });
      return;
    }

    const db = readDb();
    const user = Object.values(db.users).find((u) => u.email === cleanEmail);
    if (!user) {
      res.status(404).json({ error: 'User account not found.' });
      return;
    }

    const salt = crypto.randomBytes(16).toString('hex');
    user.passwordSalt = salt;
    user.passwordHash = hashPassword(newPassword, salt);
    user.updatedAt = new Date().toISOString();
    writeDb(db);
    otpStore.delete(cleanEmail);

    res.json({ ok: true, message: 'Password reset successfully. You can now sign in.' });
  });

  // Current user profile
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const user = req.userUid ? db.users[req.userUid] : undefined;
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }
    res.json({ user: sanitizePublicUser(user) });
  });

  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const db = readDb();
    const user = db.users[uid];
    if (!user) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    const { fullName, mobileNumber, pushEnabled, smsEnabled } = req.body ?? {};
    if (typeof fullName === 'string' && fullName.trim().length >= 2 && fullName.trim().length <= 100) {
      user.fullName = fullName.trim();
    }
    if (typeof mobileNumber === 'string' && mobileNumber.trim().length <= 24) {
      user.mobileNumber = mobileNumber.trim();
    }
    if (typeof pushEnabled === 'boolean') user.pushEnabled = pushEnabled;
    if (typeof smsEnabled === 'boolean') user.smsEnabled = smsEnabled;
    user.updatedAt = new Date().toISOString();
    writeDb(db);
    res.json({ user: sanitizePublicUser(user) });
  });

  // Stored items CRUD (for password-auth accounts)
  app.get('/api/items', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const items = db.items[req.userUid!] ?? [];
    res.json({ items });
  });

  app.post('/api/items', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const body = req.body ?? {};
    if (typeof body.itemName !== 'string' || typeof body.categoryId !== 'string' || typeof body.quantity !== 'string') {
      res.status(400).json({ error: 'Invalid item payload.' });
      return;
    }
    const db = readDb();
    const nowMs = Date.now();
    const newItem: StoredItemRecord = {
      id: typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id) ? body.id : `itm_${crypto.randomUUID().replace(/-/g, '')}`,
      ownerId: uid,
      catalogItemId: String(body.catalogItemId || 'custom').slice(0, 80),
      itemName: body.itemName.trim().slice(0, 120),
      categoryId: body.categoryId.trim().slice(0, 64),
      categoryName: String(body.categoryName || '').slice(0, 80),
      quantity: body.quantity.trim().slice(0, 60),
      storageDate: String(body.storageDate || '').slice(0, 16),
      storageTime: String(body.storageTime || '').slice(0, 12),
      storageTimestampMs: Number(body.storageTimestampMs) || nowMs,
      durationTier: ['low', 'medium', 'max', 'medicine_expiry'].includes(body.durationTier) ? body.durationTier : 'medium',
      durationLabel: String(body.durationLabel || '').slice(0, 80),
      expectedEndTimestampMs: Number(body.expectedEndTimestampMs) || nowMs + 86400000,
      expectedEndDate: String(body.expectedEndDate || '').slice(0, 16),
      expectedEndTime: String(body.expectedEndTime || '').slice(0, 12),
      recommendedTemp: String(body.recommendedTemp || '').slice(0, 60),
      storageLocation: String(body.storageLocation || '').slice(0, 120),
      isMedicine: Boolean(body.isMedicine),
      manufacturingDate: String(body.manufacturingDate || '').slice(0, 16),
      expiryDate: String(body.expiryDate || '').slice(0, 16),
      notes: String(body.notes || '').slice(0, 300),
      createdAtMs: nowMs,
      updatedAtMs: nowMs,
    };

    db.items[uid] = [newItem, ...(db.items[uid] ?? [])];
    writeDb(db);
    res.status(201).json({ item: newItem });
  });

  app.patch('/api/items/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const itemId = req.params.id;
    const db = readDb();
    const list = db.items[uid] ?? [];
    const idx = list.findIndex((i) => i.id === itemId);
    if (idx === -1) {
      res.status(404).json({ error: 'Stored item not found.' });
      return;
    }

    const curr = list[idx];
    const body = req.body ?? {};
    const updated: StoredItemRecord = {
      ...curr,
      itemName: typeof body.itemName === 'string' ? body.itemName.trim().slice(0, 120) : curr.itemName,
      quantity: typeof body.quantity === 'string' ? body.quantity.trim().slice(0, 60) : curr.quantity,
      storageDate: typeof body.storageDate === 'string' ? body.storageDate.slice(0, 16) : curr.storageDate,
      storageTime: typeof body.storageTime === 'string' ? body.storageTime.slice(0, 12) : curr.storageTime,
      storageTimestampMs: typeof body.storageTimestampMs === 'number' ? body.storageTimestampMs : curr.storageTimestampMs,
      durationTier: ['low', 'medium', 'max', 'medicine_expiry'].includes(body.durationTier) ? body.durationTier : curr.durationTier,
      durationLabel: typeof body.durationLabel === 'string' ? body.durationLabel.slice(0, 80) : curr.durationLabel,
      expectedEndTimestampMs: typeof body.expectedEndTimestampMs === 'number' ? body.expectedEndTimestampMs : curr.expectedEndTimestampMs,
      expectedEndDate: typeof body.expectedEndDate === 'string' ? body.expectedEndDate.slice(0, 16) : curr.expectedEndDate,
      expectedEndTime: typeof body.expectedEndTime === 'string' ? body.expectedEndTime.slice(0, 12) : curr.expectedEndTime,
      manufacturingDate: typeof body.manufacturingDate === 'string' ? body.manufacturingDate.slice(0, 16) : curr.manufacturingDate,
      expiryDate: typeof body.expiryDate === 'string' ? body.expiryDate.slice(0, 16) : curr.expiryDate,
      notes: typeof body.notes === 'string' ? body.notes.slice(0, 300) : curr.notes,
      updatedAtMs: Date.now(),
    };
    list[idx] = updated;
    db.items[uid] = list;
    writeDb(db);
    res.json({ item: updated });
  });

  app.delete('/api/items/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const db = readDb();
    db.items[uid] = (db.items[uid] ?? []).filter((i) => i.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // History endpoints
  app.get('/api/history', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    res.json({ history: db.history[req.userUid!] ?? [] });
  });

  app.post('/api/history', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const body = req.body ?? {};
    const db = readDb();
    const entry: HistoryRecord = {
      id: typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id) ? body.id : `hst_${crypto.randomUUID().replace(/-/g, '')}`,
      ownerId: uid,
      catalogItemId: String(body.catalogItemId || 'custom').slice(0, 80),
      itemName: String(body.itemName || 'Item').slice(0, 120),
      categoryId: String(body.categoryId || 'other').slice(0, 64),
      categoryName: String(body.categoryName || 'Other').slice(0, 80),
      quantity: String(body.quantity || '1').slice(0, 60),
      storageDate: String(body.storageDate || '').slice(0, 16),
      expectedEndDate: String(body.expectedEndDate || '').slice(0, 16),
      removedReason: ['consumed', 'expired', 'removed'].includes(body.removedReason) ? body.removedReason : 'removed',
      removedAtMs: Number(body.removedAtMs) || Date.now(),
    };
    db.history[uid] = [entry, ...(db.history[uid] ?? [])].slice(0, 200);
    writeDb(db);
    res.status(201).json({ entry });
  });

  app.delete('/api/history/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const db = readDb();
    db.history[uid] = (db.history[uid] ?? []).filter((h) => h.id !== req.params.id);
    writeDb(db);
    res.json({ ok: true });
  });

  // Notification logs
  app.get('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const db = readDb();
    res.json({ notifications: db.notifications[req.userUid!] ?? [] });
  });

  app.post('/api/notifications', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const body = req.body ?? {};
    const db = readDb();
    const record: NotificationRecord = {
      id: typeof body.id === 'string' && /^[a-zA-Z0-9_-]{3,80}$/.test(body.id) ? body.id : `ntf_${crypto.randomUUID().replace(/-/g, '')}`,
      ownerId: uid,
      itemId: String(body.itemId || '').slice(0, 128),
      itemName: String(body.itemName || '').slice(0, 120),
      type: ['near_end', 'completed', 'medicine_near_expiry', 'medicine_expired'].includes(body.type)
        ? body.type
        : 'near_end',
      message: String(body.message || '').slice(0, 400),
      channel: ['push', 'sms', 'in_app'].includes(body.channel) ? body.channel : 'in_app',
      read: Boolean(body.read),
      createdAtMs: Number(body.createdAtMs) || Date.now(),
    };
    db.notifications[uid] = [record, ...(db.notifications[uid] ?? [])].slice(0, 150);
    writeDb(db);
    res.status(201).json({ notification: record });
  });

  app.patch('/api/notifications/:id/read', requireAuth, (req: AuthedRequest, res: Response) => {
    const uid = req.userUid!;
    const db = readDb();
    const list = db.notifications[uid] ?? [];
    const target = list.find((n) => n.id === req.params.id);
    if (target) {
      target.read = true;
      writeDb(db);
    }
    res.json({ ok: true });
  });

  // SMS notification dispatch (supports real Twilio when configured, graceful simulated mode otherwise)
  app.post('/api/notifications/sms', async (req: Request, res: Response) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required for SMS alerts.' });
      return;
    }
    const token = authHeader.slice('Bearer '.length).trim();
    const localSession = verifySessionToken(token);
    if (!localSession) {
      // Check Firebase ID token format & verify signature against Google x509 certs
      try {
        const segments = token.split('.');
        if (segments.length !== 3) throw new Error('Invalid token');
        const header = JSON.parse(Buffer.from(segments[0], 'base64url').toString('utf-8')) as { kid?: string; alg?: string };
        const payload = JSON.parse(Buffer.from(segments[1], 'base64url').toString('utf-8')) as { aud?: string; exp?: number; sub?: string };
        const configRaw = fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf-8');
        const fbConfig = JSON.parse(configRaw) as { projectId?: string };
        if (
          header.alg !== 'RS256' ||
          !header.kid ||
          !payload.sub ||
          payload.aud !== fbConfig.projectId ||
          !payload.exp ||
          payload.exp * 1000 < Date.now()
        ) {
          throw new Error('Unauthorized token');
        }
        const certsRes = await fetch('https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com');
        const certs = (await certsRes.json()) as Record<string, string>;
        const cert = certs[header.kid];
        if (!cert) throw new Error('Unknown key id');
        const verifier = crypto.createVerify('RSA-SHA256');
        verifier.update(`${segments[0]}.${segments[1]}`);
        const valid = verifier.verify(cert, segments[2], 'base64url');
        if (!valid) throw new Error('Signature mismatch');
      } catch {
        res.status(401).json({ error: 'Invalid or expired authentication token.' });
        return;
      }
    }

    const { mobileNumber, message } = req.body ?? {};
    if (typeof mobileNumber !== 'string' || typeof message !== 'string' || message.trim().length === 0) {
      res.status(400).json({ error: 'Mobile number and alert message are required.' });
      return;
    }
    const cleanPhone = mobileNumber.trim();
    if (!/^[+\d][\d\s\-()]{6,20}$/.test(cleanPhone)) {
      res.status(400).json({ error: 'Valid mobile number required for SMS delivery.' });
      return;
    }
    try {
      const mode = await sendTwilioSms(cleanPhone, message.trim().slice(0, 320));
      res.json({ ok: true, mode });
    } catch (err) {
      res.status(502).json({ error: err instanceof Error ? err.message : 'SMS dispatch failed.' });
    }
  });

  // Vite dev middleware or production static assets
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`COLD STORAGE SYSTEM server running on http://0.0.0.0:${port}`);
  });
}

createApp().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
