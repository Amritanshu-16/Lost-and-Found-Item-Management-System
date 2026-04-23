const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Item = require('../models/Item');

// @route   POST /api/items
// @desc    Add new item
// @access  Private
router.post('/items', auth, async (req, res) => {
    try {
        const { itemName, description, type, location, date, contactInfo } = req.body;

        if (!itemName || !description || !type || !location || !contactInfo) {
            return res.status(400).json({ message: 'Please provide all required fields' });
        }

        const newItem = new Item({
            userId: req.user,
            itemName,
            description,
            type,
            location,
            date: date || Date.now(),
            contactInfo
        });

        const item = await newItem.save();
        res.status(201).json(item);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/items
// @desc    Get all items
// @access  Public
router.get('/items', async (req, res) => {
    try {
        const items = await Item.find().sort({ date: -1 }).populate('userId', 'name');
        res.json(items);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/items/search
// @desc    Search items by name or category(type)
// @access  Public
router.get('/items/search', async (req, res) => {
    try {
        const { name } = req.query;
        if (!name) {
            return res.status(400).json({ message: 'Please provide a search term' });
        }

        const regex = new RegExp(name, 'i'); // case-insensitive search
        const items = await Item.find({
            $or: [
                { itemName: regex },
                { type: regex }
            ]
        }).populate('userId', 'name');

        res.json(items);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   GET /api/items/:id
// @desc    Get item by ID
// @access  Public
router.get('/items/:id', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id).populate('userId', 'name');
        if (!item) {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.json(item);
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   PUT /api/items/:id
// @desc    Update item
// @access  Private
router.put('/items/:id', auth, async (req, res) => {
    try {
        let item = await Item.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Item not found' });

        // Make sure user owns item
        if (item.userId.toString() !== req.user) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        const { itemName, description, type, location, date, contactInfo } = req.body;

        const itemFields = {};
        if (itemName) itemFields.itemName = itemName;
        if (description) itemFields.description = description;
        if (type) itemFields.type = type;
        if (location) itemFields.location = location;
        if (date) itemFields.date = date;
        if (contactInfo) itemFields.contactInfo = contactInfo;

        item = await Item.findByIdAndUpdate(
            req.params.id,
            { $set: itemFields },
            { new: true }
        );

        res.json(item);
    } catch (err) {
        console.error(err.message);
        res.status(500).json({ message: 'Server error' });
    }
});

// @route   DELETE /api/items/:id
// @desc    Delete item
// @access  Private
router.delete('/items/:id', auth, async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Item not found' });

        // Make sure user owns item
        if (item.userId.toString() !== req.user) {
            return res.status(401).json({ message: 'Not authorized' });
        }

        await Item.findByIdAndDelete(req.params.id);

        res.json({ message: 'Item removed' });
    } catch (err) {
        console.error(err.message);
        if (err.kind === 'ObjectId') {
            return res.status(404).json({ message: 'Item not found' });
        }
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
