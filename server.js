require('dotenv').config();
const express = require('express');
const multer = require('multer');
const { createClient } = require('@supabase/supabase-js');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;

// Initialize Supabase Client
const supabaseUrl = 'https://xjbkxzwgdejauuxmszaz.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InhqYmt4endnZGVqYXV1eG1zemF6Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4Nzg2MDMwNCwiZXhwIjoyMTAzNDM2MzA0fQ.CfrPPDVZitQb-kkunO22tC9HEPtachVbp0dITIFiXJw';
const supabase = createClient(supabaseUrl, supabaseKey);

const BUCKET_NAME = 'uploads';

// Multer memory storage (files stored in buffer before uploading to Supabase)
const storage = multer.memoryStorage();
const upload = multer({ storage: storage });

app.use(express.json());
app.use(express.static('public'));

// 1. Get List of Files
app.get('/api/files', async (req, res) => {
  try {
    const { data, error } = await supabase.storage.from(BUCKET_NAME).list('', {
      limit: 100,
      offset: 0,
      sortBy: { column: 'created_at', order: 'desc' },
    });

    if (error) throw error;

    const files = data.map((file) => {
      const { data: publicUrlData } = supabase.storage
        .from(BUCKET_NAME)
        .getPublicUrl(file.name);

      return {
        name: file.name,
        size: file.metadata ? file.metadata.size : 0,
        url: publicUrlData.publicUrl,
        createdAt: file.created_at,
      };
    });

    res.json(files);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// 2. Upload File to Supabase
app.post('/api/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const cleanFileName = req.file.originalname.replace(/[^a-zA-Z0-9.-]/g, '_');
const fileName = `${Date.now()}_${cleanFileName}`;
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .upload(fileName, req.file.buffer, {
        contentType: req.file.mimetype,
      });

    if (error) throw error;

    res.json({ message: 'File uploaded successfully', data });
  } catch (error) {
    console.log("UPLOAD ERROR:", error);
    res.status(500).json({ error: error.message });
  }
});

// 3. Delete File from Supabase
app.delete('/api/files/:filename', async (req, res) => {
  try {
    const filename = req.params.filename;
    const { data, error } = await supabase.storage
      .from(BUCKET_NAME)
      .remove([filename]);

    if (error) throw error;

    res.json({ message: 'File deleted successfully', data });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});