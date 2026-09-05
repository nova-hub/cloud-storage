require('dotenv').config();
const express = require('express');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = process.env.PORT || 3000;

// ---------- Config ----------
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-secret-change-me';
const TOKEN_EXPIRY = process.env.TOKEN_EXPIRY || '7d';

// Supabase
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const BUCKET_NAME = process.env.SUPABASE_BUCKET || 'uploads';

let supabase = null;
if (SUPABASE_URL && SUPABASE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
} else {
  console.warn('WARNING: SUPABASE_URL/SUPABASE_KEY not set. File storage will be disabled.');
}

// ---------- Local file-based user store ----------
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');

function ensureDataStore() {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(USERS_FILE)) fs.writeFileSync(USERS_FILE, '[]');
}

function readUsers() {
  ensureDataStore();
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
  } catch {
    return [];
  }
}

function writeUsers(users) {
  ensureDataStore();
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

// ---------- Middleware ----------
app.use(express.json());
app.use(cors());
app.use(express.static('public'));

// Multer memory storage (files stored in buffer before uploading to Supabase)
const storage = multer.memoryStorage();
const upload = multer({
  storage,
  limits: { fileSize: parseInt(process.env.MAX_FILE_SIZE || '26214400', 10) }, // 25MB default
});

// JWT Auth middleware
function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const token = header.split(' ')[1];
  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

function requireStorage(req, res, next) {
  if (!supabase) {
    return res.status(503).json({ error: 'File storage not configured' });
  }
  next();
}

// Sanitize a user-supplied relative path: allow [a-zA-Z0-9._-] and single slashes only,
// reject traversal like ".." and leading slashes.
function sanitizePath(input) {
  const raw = String(input || '')
    .replace(/\\/g, '/')
    .trim()
    .replace(/^\/+/, '')
    .replace(/\/+$/, '');
  const segments = raw.split('/').filter(Boolean);
  const clean = segments.filter((seg) => !/[^a-zA-Z0-9._\u0900-\u097F-]/.test(seg));
  if (clean.some((seg) => seg === '..')) return '';
  return clean.length && clean.every((seg) => seg !== '.') ? clean.join('/') : '';
}

// Prefix a relative path with the user's private folder
function userPath(userId, relPath) {
  const rel = sanitizePath(relPath);
  return rel ? `${userId}/${rel}` : userId;
}

// Recursively walk a prefix and collect all files (with sizes)
async function walkFiles(prefix, results) {
  const { data, error } = await supabase.storage.from(BUCKET_NAME).list(prefix, {
    limit: 1000,
    offset: 0,
    sortBy: { column: 'name', order: 'asc' },
  });
  if (error) throw error;

  for (const item of data) {
    const full = prefix ? `${prefix}/${item.name}` : item.name;
    if (item.id === null) {
      await walkFiles(full, results);
    } else {
      results.push({ name: full, size: item.metadata ? item.metadata.size : 0, createdAt: item.created_at });
    }
  }
}

// ---------- Auth Routes ----------
app.post('/api/auth/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ error: 'Invalid email address' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const users = readUsers();
    const normalizedEmail = email.toLowerCase().trim();

    if (users.find((u) => u.email === normalizedEmail)) {
      return res.status(409).json({ error: 'An account with this email already exists' });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 8),
      name: name.trim(),
      email: normalizedEmail,
      password: hashedPassword,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    writeUsers(users);

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
      expiresIn: TOKEN_EXPIRY,
    });

    res.status(201).json({
      message: 'Account created successfully',
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
    });
  } catch (error) {
    console.error('REGISTER ERROR:', error.message);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required' });
    }

    const users = readUsers();
    const user = users.find((u) => u.email === email.toLowerCase().trim());

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const token = jwt.sign({ id: user.id, email: user.email, name: user.name }, JWT_SECRET, {
      expiresIn: TOKEN_EXPIRY,
    });

    res.json({
      message: 'Login successful',
      token,
      user: { id: user.id, name: user.name, email: user.email, createdAt: user.createdAt },
    });
  } catch (error) {
    console.error('LOGIN ERROR:', error.message);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

app.get('/api/auth/me', authenticate, (req, res) => {
  res.json({ user: { id: req.user.id, email: req.user.email, name: req.user.name } });
});

app.post('/api/auth/change-password', authenticate, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({ error: 'Current and new password are required' });
    }
    if (newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters' });
    }

    const users = readUsers();
    const idx = users.findIndex((u) => u.id === req.user.id);
    if (idx === -1) return res.status(404).json({ error: 'User not found' });

    const ok = await bcrypt.compare(currentPassword, users[idx].password);
    if (!ok) return res.status(401).json({ error: 'Current password is incorrect' });

    users[idx].password = await bcrypt.hash(newPassword, 10);
    writeUsers(users);

    res.json({ message: 'Password updated successfully' });
  } catch (error) {
    console.error('PASSWORD ERROR:', error.message);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

app.delete('/api/auth/account', authenticate, async (req, res) => {
  try {
    // Remove the user's stored files first
    if (supabase) {
      const files = [];
      await walkFiles(req.user.id, files);
      if (files.length > 0) {
        await supabase.storage.from(BUCKET_NAME).remove(files.map((f) => f.name));
      }
    }

    const users = readUsers();
    const remaining = users.filter((u) => u.id !== req.user.id);
    writeUsers(remaining);

    res.json({ message: 'Account deleted successfully' });
  } catch (error) {
    console.error('DELETE ACCOUNT ERROR:', error.message);
    res.status(500).json({ error: 'Something went wrong' });
  }
});

// ---------- Storage Stats ----------
app.get('/api/stats', authenticate, requireStorage, async (req, res) => {
  try {
    const files = [];
    await walkFiles(req.user.id, files);

    const visible = files.filter((f) => !f.name.endsWith('/.keep'));
    const bytes = visible.reduce((sum, f) => sum + f.size, 0);

    res.json({
      files: visible.length,
      storageBytes: bytes,
      storageMB: Math.round((bytes / 1048576) * 100) / 100,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ---------- File Routes (protected) ----------

// List files/folders inside a user's folder
app.get('/api/files', authenticate, requireStorage, async (req, res) => {
  try {
    const folder = sanitizePath(req.query.folder);
    const target = userPath(req.user.id, folder);

    const { data, error } = await supabase.storage.from(BUCKET_NAME).list(target, {
      limit: 1000,
      offset: 0,
      sortBy: { column: 'name', order: 'asc' },
    });

    if (error) throw error;

    const items = data
      .filter((item) => item.name !== '.keep')
      .map((item) => {
        const isDirectory = item.id === null;
        const fullPath = folder ? `${folder}/${item.name}` : item.name;
        const itemPath = target + '/' + item.name;
        let url = null;

        if (!isDirectory) {
          const { data: publicUrlData } = supabase.storage.from(BUCKET_NAME).getPublicUrl(itemPath);
          url = publicUrlData.publicUrl;
        }

        return {
          name: item.name,
          path: fullPath,
          isDirectory,
          size: item.metadata ? item.metadata.size : 0,
          url,
          createdAt: item.created_at,
        };
      });

    res.json(items);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Upload a file to the user's folder
app.post('/api/upload', authenticate, requireStorage, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const folder = sanitizePath(req.body.folderName);
    const cleanFileName = req.file.originalname.replace(/[^a-zA-Z0-9.\u0900-\u097F-]/g, '_');
    const fileName = `${Date.now()}_${cleanFileName}`;
    const uploadPath = folder ? `${userPath(req.user.id, folder)}/${fileName}` : `${req.user.id}/${fileName}`;

    const { data, error } = await supabase.storage.from(BUCKET_NAME).upload(uploadPath, req.file.buffer, {
      contentType: req.file.mimetype,
    });

    if (error) throw error;

    res.json({ message: 'File uploaded successfully', data });
  } catch (error) {
    console.error('UPLOAD ERROR:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Create a folder (using a hidden .keep placeholder)
app.post('/api/create-folder', authenticate, requireStorage, async (req, res) => {
  try {
    const folderName = sanitizePath(req.body.folderName);
    if (!folderName) {
      return res.status(400).json({ error: 'A valid folder name is required' });
    }

    const target = `${userPath(req.user.id, folderName)}/.keep`;

    const { error } = await supabase.storage.from(BUCKET_NAME).upload(target, Buffer.alloc(0), {
      contentType: 'application/octet-stream',
    });

    if (error && !String(error.message || '').toLowerCase().includes('already exists')) {
      throw error;
    }

    res.json({ message: 'Folder created successfully', path: folderName });
  } catch (error) {
    console.error('CREATE FOLDER ERROR:', error.message);
    res.status(500).json({ error: error.message });
  }
});

// Delete a file or a folder (recursively)
app.delete('/api/files', authenticate, requireStorage, async (req, res) => {
  try {
    const rel = sanitizePath(req.query.path);
    if (!rel) return res.status(400).json({ error: 'A valid path is required' });

    const target = userPath(req.user.id, rel);

    // Check if it is a directory
    const { data: contents, error: listError } = await supabase.storage.from(BUCKET_NAME).list(target, {
      limit: 1000,
      offset: 0,
    });

    if (!listError && Array.isArray(contents) && contents.length > 0) {
      // Directory: collect all nested files and delete them (also removes the folder)
      const files = [];
      await walkFiles(target, files);
      const names = files.map((f) => f.name);
      if (names.length === 0) names.push(target + '/.keep');

      const { error: rmError } = await supabase.storage.from(BUCKET_NAME).remove(names);
      if (rmError) throw rmError;

      return res.json({ message: 'Folder deleted successfully' });
    }

    // Single file
    const { error: rmError } = await supabase.storage.from(BUCKET_NAME).remove([target]);
    if (rmError) {
      // File might not exist anymore -> treat as success for idempotency
      if (/not found|does not exist/i.test(String(rmError.message || ''))) {
        return res.json({ message: 'Item deleted' });
      }
      throw rmError;
    }

    res.json({ message: 'File deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 404 fallback
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});