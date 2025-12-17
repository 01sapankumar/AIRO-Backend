const path = require('path');
const fs = require('fs');
const HeroImage = require('../models/HeroImage');

// Public: get active images ordered
exports.getActiveHeroImages = async (req, res) => {
  try {
    const items = await HeroImage.find({ active: true }).sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    console.error('getActiveHeroImages error:', err);
    res.status(500).json({ success: false, message: 'Failed to load hero images' });
  }
};

// Admin: get all
exports.getAllHeroImages = async (req, res) => {
  try {
    const items = await HeroImage.find().sort({ order: 1, createdAt: -1 });
    res.json({ success: true, data: items });
  } catch (err) {
    console.error('getAllHeroImages error:', err);
    res.status(500).json({ success: false, message: 'Failed to load hero images' });
  }
};

// Admin: create via upload (multer sets req.file)
exports.createHeroImage = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Image file is required' });
    }
    const host = `${req.protocol}://${req.get('host')}`;
    const url = `${host}/uploads/hero/${req.file.filename}`;
    const { title = '', active = true, order = 0 } = req.body || {};
    const item = await HeroImage.create({ url, title, active: String(active) !== 'false', order: Number(order) || 0 });
    res.status(201).json({ success: true, data: item });
  } catch (err) {
    console.error('createHeroImage error:', err);
    res.status(500).json({ success: false, message: 'Failed to upload hero image' });
  }
};

// Admin: update meta
exports.updateHeroImage = async (req, res) => {
  try {
    const { id } = req.params;
    const updates = {};
    if (typeof req.body.title !== 'undefined') updates.title = req.body.title;
    if (typeof req.body.active !== 'undefined') updates.active = req.body.active === 'true' || req.body.active === true;
    if (typeof req.body.order !== 'undefined') updates.order = Number(req.body.order) || 0;
    const item = await HeroImage.findByIdAndUpdate(id, updates, { new: true });
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });
    res.json({ success: true, data: item });
  } catch (err) {
    console.error('updateHeroImage error:', err);
    res.status(500).json({ success: false, message: 'Failed to update hero image' });
  }
};

// Admin: delete image and file
exports.deleteHeroImage = async (req, res) => {
  try {
    const { id } = req.params;
    const item = await HeroImage.findById(id);
    if (!item) return res.status(404).json({ success: false, message: 'Not found' });

    // unlink file if inside /uploads
    try {
      let relPath = item.url;
      if (/^https?:\/\//i.test(relPath)) {
        const u = new URL(relPath);
        relPath = u.pathname; // /uploads/hero/xxx
      }
      if (typeof relPath === 'string' && relPath.startsWith('/uploads/')) {
        const abs = path.join(__dirname, '..', relPath);
        if (fs.existsSync(abs)) fs.unlinkSync(abs);
      }
    } catch (e) {
      console.error('Delete hero file error:', e);
    }

    await HeroImage.findByIdAndDelete(id);
    res.json({ success: true, message: 'Deleted' });
  } catch (err) {
    console.error('deleteHeroImage error:', err);
    res.status(500).json({ success: false, message: 'Failed to delete hero image' });
  }
};
