/**
 * Subz API Server
 * Backend Node.js + Express + MongoDB (Mongoose)
 * 
 * Architecture:
 * - Authentification par session
 * - CRUD Abonnements
 * - Statistiques avec agrégation MongoDB
 */

const express = require('express');
const session = require('express-session');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const { v4: uuidv4 } = require('uuid');
const MongoStore = require('connect-mongo');
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

// Import des modèles
const Subscription = require('./models/Subscription');
const User = require('./models/User');

// Import des routes
const statsRoutes = require('./routes/stats');

// Configuration
const PORT = process.env.PORT || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || 'change-me-in-prod';
const COOKIE_SECURE = process.env.COOKIE_SECURE === 'true';
const FRONTEND_ORIGINS = (process.env.FRONTEND_ORIGINS || 'http://localhost:8081,http://localhost:19006,http://10.0.2.2:8081,http://192.168.1.100:8081')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/subz';

const app = express();

// Connexion MongoDB avec Mongoose
async function connectDB() {
  try {
    await mongoose.connect(MONGO_URI);
    console.log('✅ MongoDB connecté avec Mongoose');
  } catch (error) {
    console.error('❌ Erreur connexion MongoDB:', error);
    process.exit(1);
  }
}

// CORS Configuration
app.use(cors({
  origin: (origin, callback) => {
    // Autoriser les requêtes sans origin (mobile apps, Postman)
    if (!origin) return callback(null, true);
    // Autoriser les origins configurées
    if (FRONTEND_ORIGINS.includes(origin)) return callback(null, true);
    // Autoriser localhost avec n'importe quel port
    if (origin.includes('localhost') || origin.includes('127.0.0.1') || origin.includes('10.0.2.2')) {
      return callback(null, true);
    }
    console.warn('CORS blocked:', origin);
    return callback(new Error('Not allowed by CORS'));
  },
  credentials: true,
}));

app.use(express.json());
app.use(cookieParser());

// Configuration des sessions avec MongoDB Store
app.use(
  session({
    name: 'subz.sid',
    secret: SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    store: MongoStore.create({ 
      mongoUrl: MONGO_URI, 
      stringify: false,
      ttl: 7 * 24 * 60 * 60, // 7 jours
    }),
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: COOKIE_SECURE,
      maxAge: 1000 * 60 * 60 * 24 * 7, // 7 jours
    },
  })
);

// Constantes
const frequencies = new Set(['monthly', 'annual', 'quarterly', 'weekly']);

// Helpers
const sanitizeSub = (sub) => {
  const obj = sub.toObject ? sub.toObject() : sub;
  return {
    ...obj,
    id: obj._id?.toString() || obj.id,
    _id: undefined,
  };
};

// Middleware d'authentification
function requireAuth(req, res, next) {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Non authentifié' });
  }
  next();
}

// ===== ROUTES SANTÉ =====
app.get('/health', (_req, res) => {
  res.json({ 
    status: 'ok',
    timestamp: new Date().toISOString(),
    mongodb: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
  });
});

// ===== ROUTES STATISTIQUES =====
app.use('/stats', statsRoutes);

// ===== ROUTES AUTH =====
app.post('/auth/register', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ message: 'Email et mot de passe requis' });
    }
    
    const normalizedEmail = String(email).toLowerCase().trim();

    // Vérifier si l'utilisateur existe
    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res.status(400).json({ message: 'Compte existant' });
    }

    // Créer l'utilisateur
    const passwordHash = await bcrypt.hash(String(password), 10);
    const user = await User.create({
      id: uuidv4(),
      email: normalizedEmail,
      passwordHash,
    });

    req.session.user = { id: user.id, email: user.email };
    
    // Sauvegarder la session et renvoyer le sessionId
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.status(500).json({ message: 'Erreur de session' });
      }
      console.log('✅ Utilisateur créé:', user.email, 'Session ID:', req.sessionID);
      return res.json({ 
        data: { 
          user: req.session.user,
          sessionId: req.sessionID // Renvoyer l'ID de session explicitement
        } 
      });
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
});

app.post('/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body || {};
    const normalizedEmail = String(email || '').toLowerCase().trim();
    
    const user = await User.findOne({ email: normalizedEmail });
    if (!user) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }
    
    const ok = await bcrypt.compare(String(password || ''), user.passwordHash);
    if (!ok) {
      return res.status(401).json({ message: 'Identifiants invalides' });
    }
    
    req.session.user = { id: user.id, email: user.email };
    
    // Sauvegarder la session et renvoyer le sessionId
    req.session.save((err) => {
      if (err) {
        console.error('Session save error:', err);
        return res.status(500).json({ message: 'Erreur de session' });
      }
      console.log('✅ Utilisateur connecté:', user.email, 'Session ID:', req.sessionID);
      return res.json({ 
        data: { 
          user: req.session.user,
          sessionId: req.sessionID // Renvoyer l'ID de session explicitement
        } 
      });
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ message: 'Erreur serveur' });
  }
});

app.get('/auth/me', (req, res) => {
  if (!req.session.user) {
    return res.status(401).json({ message: 'Non authentifié' });
  }
  return res.json({ data: { user: req.session.user } });
});

app.post('/auth/logout', (req, res) => {
  req.session.destroy(() => {
    res.json({ data: null });
  });
});

// ===== ROUTES ABONNEMENTS =====

// GET /subscriptions - Liste tous les abonnements
app.get('/subscriptions', requireAuth, async (req, res) => {
  try {
    const subs = await Subscription.find({ userId: req.session.user.id }).sort({ createdAt: -1 });
    res.json({ data: subs.map(sanitizeSub) });
  } catch (err) {
    console.error('Get subscriptions error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// POST /subscriptions - Créer un abonnement
app.post('/subscriptions', requireAuth, async (req, res) => {
  try {
    const { 
      name, 
      amount, 
      price,
      currency = 'MAD', 
      frequency = 'monthly', 
      nextPaymentDate, 
      category = 'Autre', 
      brand = 'Default',
      logoUrl = '',
    } = req.body || {};
    
    const finalPrice = price || amount;
    
    if (!name || !finalPrice) {
      return res.status(400).json({ message: 'Nom et montant requis' });
    }
    if (!frequencies.has(frequency)) {
      return res.status(400).json({ message: 'Fréquence invalide' });
    }

    const newSub = await Subscription.create({
      userId: req.session.user.id,
      name: String(name),
      price: Number(finalPrice),
      amount: Number(finalPrice),
      currency: String(currency),
      frequency,
      nextPaymentDate: nextPaymentDate || new Date(),
      startDate: new Date(),
      brand: String(brand),
      category: String(category),
      logoUrl: String(logoUrl),
      isActive: true,
    });

    res.status(201).json({ data: sanitizeSub(newSub) });
  } catch (err) {
    console.error('Create subscription error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// GET /subscriptions/:id - Récupérer un abonnement
app.get('/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const sub = await Subscription.findOne({
      _id: req.params.id,
      userId: req.session.user.id,
    });
    
    if (!sub) {
      return res.status(404).json({ message: 'Introuvable' });
    }
    
    res.json({ data: sanitizeSub(sub) });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'ID invalide' });
    }
    console.error('Get subscription error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// PUT /subscriptions/:id - Mettre à jour un abonnement
app.put('/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const updates = { ...req.body };
    
    if (updates.frequency && !frequencies.has(updates.frequency)) {
      return res.status(400).json({ message: 'Fréquence invalide' });
    }
    
    // Synchroniser price et amount
    if (updates.price) updates.amount = updates.price;
    if (updates.amount) updates.price = updates.amount;
    
    const sub = await Subscription.findOneAndUpdate(
      { _id: req.params.id, userId: req.session.user.id },
      { $set: updates },
      { new: true }
    );
    
    if (!sub) {
      return res.status(404).json({ message: 'Introuvable' });
    }
    
    res.json({ data: sanitizeSub(sub) });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'ID invalide' });
    }
    console.error('Update subscription error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// PATCH /subscriptions/:id - Mise à jour partielle
app.patch('/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const updates = { ...req.body };
    
    if (updates.frequency && !frequencies.has(updates.frequency)) {
      return res.status(400).json({ message: 'Fréquence invalide' });
    }
    
    // Synchroniser price et amount
    if (updates.price) updates.amount = updates.price;
    if (updates.amount) updates.price = updates.amount;
    
    const sub = await Subscription.findOneAndUpdate(
      { _id: req.params.id, userId: req.session.user.id },
      { $set: updates },
      { new: true }
    );
    
    if (!sub) {
      return res.status(404).json({ message: 'Introuvable' });
    }
    
    res.json({ data: sanitizeSub(sub) });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'ID invalide' });
    }
    console.error('Patch subscription error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// DELETE /subscriptions/:id - Supprimer un abonnement
app.delete('/subscriptions/:id', requireAuth, async (req, res) => {
  try {
    const result = await Subscription.deleteOne({
      _id: req.params.id,
      userId: req.session.user.id,
    });
    
    res.json({ data: result.deletedCount > 0 });
  } catch (err) {
    if (err.name === 'CastError') {
      return res.status(400).json({ message: 'ID invalide' });
    }
    console.error('Delete subscription error:', err);
    res.status(500).json({ message: 'Erreur serveur' });
  }
});

// ===== DÉMARRAGE DU SERVEUR =====
connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`\n🚀 Subz API running on http://localhost:${PORT}`);
      console.log(`📊 Stats endpoint: http://localhost:${PORT}/stats`);
      console.log(`💾 MongoDB: ${MONGO_URI}\n`);
    });
  })
  .catch((err) => {
    console.error('❌ Server startup failed:', err);
    process.exit(1);
  });

module.exports = app;
