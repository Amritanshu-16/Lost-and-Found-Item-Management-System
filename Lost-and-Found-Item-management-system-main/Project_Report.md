# AI Driven Full Stack Development (AI308B) - MSE-2
## Project Report: Lost & Found Item Management System

### 1. Code

#### Backend Code

**1.1 `backend/server.js`**
```javascript
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api', require('./routes/authRoutes'));
app.use('/api', require('./routes/itemRoutes'));

const PORT = process.env.PORT || 5000;

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URI)
.then(() => {
    console.log('MongoDB Connected');
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
})
.catch(err => console.error('MongoDB connection error:', err));
```

**1.2 `backend/models/User.js`**
```javascript
const mongoose = require('mongoose');

const UserSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    email: {
        type: String,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('User', UserSchema);
```

**1.3 `backend/models/Item.js`**
```javascript
const mongoose = require('mongoose');

const ItemSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: true
    },
    itemName: {
        type: String,
        required: true
    },
    description: {
        type: String,
        required: true
    },
    type: {
        type: String,
        enum: ['Lost', 'Found'],
        required: true
    },
    location: {
        type: String,
        required: true
    },
    date: {
        type: Date,
        default: Date.now
    },
    contactInfo: {
        type: String,
        required: true
    }
}, { timestamps: true });

module.exports = mongoose.model('Item', ItemSchema);
```

**1.4 `backend/routes/authRoutes.js`**
```javascript
const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

router.post('/register', async (req, res) => {
    try {
        const { name, email, password } = req.body;
        if (!name || !email || !password) return res.status(400).json({ message: 'Please provide all required fields' });

        let user = await User.findOne({ email });
        if (user) return res.status(400).json({ message: 'User already exists' });

        user = new User({ name, email, password });
        const salt = await bcrypt.genSalt(10);
        user.password = await bcrypt.hash(password, salt);
        await user.save();

        res.status(201).json({ message: 'User registered successfully' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

router.post('/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) return res.status(400).json({ message: 'Please provide email and password' });

        const user = await User.findOne({ email });
        if (!user) return res.status(400).json({ message: 'Invalid credentials' });

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) return res.status(400).json({ message: 'Invalid credentials' });

        const payload = { userId: user.id };
        jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1d' }, (err, token) => {
            if (err) throw err;
            res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
        });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
```

**1.5 `backend/routes/itemRoutes.js`**
```javascript
const express = require('express');
const router = express.Router();
const auth = require('../middleware/auth');
const Item = require('../models/Item');

// Add new item
router.post('/items', auth, async (req, res) => {
    try {
        const { itemName, description, type, location, date, contactInfo } = req.body;
        const newItem = new Item({
            userId: req.user,
            itemName, description, type, location, date: date || Date.now(), contactInfo
        });
        const item = await newItem.save();
        res.status(201).json(item);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get all items
router.get('/items', async (req, res) => {
    try {
        const items = await Item.find().sort({ date: -1 }).populate('userId', 'name');
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Search items
router.get('/items/search', async (req, res) => {
    try {
        const { name } = req.query;
        const regex = new RegExp(name, 'i');
        const items = await Item.find({
            $or: [{ itemName: regex }, { type: regex }]
        }).populate('userId', 'name');
        res.json(items);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Get item by ID
router.get('/items/:id', async (req, res) => {
    try {
        const item = await Item.findById(req.params.id).populate('userId', 'name');
        if (!item) return res.status(404).json({ message: 'Item not found' });
        res.json(item);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Update item
router.put('/items/:id', auth, async (req, res) => {
    try {
        let item = await Item.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Item not found' });
        if (item.userId.toString() !== req.user) return res.status(401).json({ message: 'Not authorized' });

        item = await Item.findByIdAndUpdate(req.params.id, { $set: req.body }, { new: true });
        res.json(item);
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

// Delete item
router.delete('/items/:id', auth, async (req, res) => {
    try {
        const item = await Item.findById(req.params.id);
        if (!item) return res.status(404).json({ message: 'Item not found' });
        if (item.userId.toString() !== req.user) return res.status(401).json({ message: 'Not authorized' });

        await Item.findByIdAndDelete(req.params.id);
        res.json({ message: 'Item removed' });
    } catch (err) {
        res.status(500).json({ message: 'Server error' });
    }
});

module.exports = router;
```

#### Frontend Code

**1.6 `frontend/src/pages/Dashboard.jsx` (Core Logic)**
```javascript
import React, { useState, useEffect, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
// ... UI Imports

function Dashboard() {
    const { token, user, logout } = useContext(AuthContext);
    const [items, setItems] = useState([]);
    // ... state variables

    const API = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

    const fetchItems = async () => {
        const res = await axios.get(`${API}/items`);
        setItems(res.data);
    };

    useEffect(() => { fetchItems(); }, []);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!searchQuery) return fetchItems();
        const res = await axios.get(`${API}/items/search?name=${searchQuery}`);
        setItems(res.data);
    };

    const handleAddItem = async (e) => {
        e.preventDefault();
        const itemData = { itemName, description, type, location, date, contactInfo };
        if (editId) {
            await axios.put(`${API}/items/${editId}`, itemData, { headers: { Authorization: `Bearer ${token}` } });
        } else {
            await axios.post(`${API}/items`, itemData, { headers: { Authorization: `Bearer ${token}` } });
        }
        fetchItems();
    };

    const handleDelete = async (id) => {
        await axios.delete(`${API}/items/${id}`, { headers: { Authorization: `Bearer ${token}` } });
        fetchItems();
    };

    // ... UI Rendering
}
export default Dashboard;
```

---

### 2. Code Output (Screenshots)
*(Please insert screenshots of the React Frontend here: Login page, Registration page, Dashboard showing items, and searching items)*
[INSERT SCREENSHOT HERE]

### 3. Postman / Thunder Client HTTP Requests
*(Please insert screenshots of the Postman requests and JSON responses here:)*
- **POST /api/register**: 
  [INSERT SCREENSHOT HERE]
- **POST /api/login**: 
  [INSERT SCREENSHOT HERE]
- **POST /api/items**: 
  [INSERT SCREENSHOT HERE]
- **GET /api/items**: 
  [INSERT SCREENSHOT HERE]
- **PUT /api/items/:id**: 
  [INSERT SCREENSHOT HERE]
- **DELETE /api/items/:id**: 
  [INSERT SCREENSHOT HERE]
- **GET /api/items/search**: 
  [INSERT SCREENSHOT HERE]

### 4. MongoDB Items Storage Part
*(Please insert screenshot of MongoDB Atlas / Compass showing the stored "items" and "users" collections here)*
[INSERT SCREENSHOT HERE]

### 5. Render Deployment
- **Deployment Successful Screenshot**:
  *(Please insert screenshot of your Render dashboard showing "Deployed" status)*
  [INSERT SCREENSHOT HERE]
  
- **Render Live URLs for Testing**:
  *(List your live URL and endpoints here, e.g., `https://your-backend.onrender.com/api/items`)*
  [INSERT SCREENSHOT HERE]

### 6. GitHub Repository & Live Links
- **GitHub Repo Link**: `[Insert your GitHub Repository link here]`
- **Frontend Live Link (Render/Vercel)**: `[Insert your live Frontend link here]`
- **Backend Live Link (Render)**: `[Insert your live Backend link here]`
