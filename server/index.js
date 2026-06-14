const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const { v4: uuidv4 } = require('uuid');

const chatRoutes = require('./routes/chat');
const productRoutes = require('./routes/products');
const orderRoutes = require('./routes/orders');
const userRoutes = require('./routes/users');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({ 
  origin: (origin, callback) => {
    // Allow localhost on any port for development
    if (!origin || origin.includes('localhost') || origin.includes('127.0.0.1')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));
app.use(express.json());

// MongoDB Connection
mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/agentcart')
  .then(() => {
    console.log('✓ MongoDB connected');

    // Ensure admin user from environment exists
    (async () => {
      try {
        const adminEmail = process.env.ADMIN_EMAIL;
        const adminPassword = process.env.ADMIN_PASSWORD;
        if (adminEmail && adminPassword) {
          const existing = await User.findOne({ email: adminEmail });
          if (!existing) {
            const hashed = await bcrypt.hash(adminPassword, 10);
            const admin = new User({ id: uuidv4(), name: 'Admin', email: adminEmail, password: hashed, role: 'admin' });
            await admin.save();
            console.log('✓ Admin user created from env');
          } else {
            console.log('Admin user already exists');
          }
        } else {
          console.log('Admin credentials not set in env; skipping admin seed');
        }
      } catch (err) {
        console.error('Error ensuring admin user:', err);
      }
    })();

    // Routes
    app.use('/api/chat', chatRoutes);
    app.use('/api/products', productRoutes);
    app.use('/api/orders', orderRoutes);
    app.use('/api/users', userRoutes);

    // Health check
    app.get('/api/health', (req, res) => {
      res.json({ status: 'ok', timestamp: new Date().toISOString() });
    });

    app.listen(PORT,"0.0.0.0", () => {
      console.log(`AgentCart server running on http://localhost:${PORT}`);
    });
  })
  .catch(err => {
    console.error('MongoDB connection error:', err);
    process.exit(1);
  });

