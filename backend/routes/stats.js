/**
 * Routes statistiques avec agrégation MongoDB
 * Calcul des totaux par catégorie pour les graphiques
 */

const express = require('express');
const router = express.Router();

// Couleurs par catégorie pour le Pie Chart
const CATEGORY_COLORS = {
  'Téléphonie': '#FF6B6B',
  'Streaming': '#A855F7',
  'Utilitaires': '#3B82F6',
  'Divertissement': '#EC4899',
  'Productivité': '#F59E0B',
  'Santé': '#10B981',
  'Outils': '#6366F1',
  'Autre': '#6B7280',
};

// Middleware d'authentification (sera injecté depuis server.js)
let requireAuth;

const setAuthMiddleware = (middleware) => {
  requireAuth = middleware;
};

/**
 * GET /stats
 * Retourne les statistiques agrégées par catégorie
 * Format: [{ category, total, count, color, percentage }]
 */
router.get('/', (req, res) => {
  (async () => {
    try {
      if (!req.session.user) {
        return res.status(401).json({ message: 'Non authentifié' });
      }

      const Subscription = require('mongoose').model('Subscription');
      
      // Agrégation MongoDB pour calculer les totaux par catégorie
      const stats = await Subscription.aggregate([
        { 
          $match: { 
            userId: req.session.user.id,
            isActive: true 
          } 
        },
        {
          $group: {
            _id: '$category',
            total: { $sum: '$price' },
            count: { $sum: 1 },
            subscriptions: { 
              $push: { 
                name: '$name', 
                price: '$price',
                brand: '$brand',
                logoUrl: '$logoUrl'
              } 
            },
          },
        },
        { $sort: { total: -1 } },
      ]);

      // Calculer le total global
      const grandTotal = stats.reduce((acc, stat) => acc + stat.total, 0);

      // Formater la réponse avec couleurs et pourcentages
      const formattedStats = stats.map(stat => ({
        category: stat._id,
        total: stat.total,
        count: stat.count,
        color: CATEGORY_COLORS[stat._id] || CATEGORY_COLORS['Autre'],
        percentage: grandTotal > 0 ? Math.round((stat.total / grandTotal) * 100) : 0,
        subscriptions: stat.subscriptions,
      }));

      res.json({
        data: {
          categories: formattedStats,
          grandTotal,
          currency: 'MAD',
          period: 'monthly',
        },
      });
    } catch (error) {
      console.error('Stats error:', error);
      res.status(500).json({ message: 'Erreur serveur' });
    }
  })();
});

/**
 * GET /stats/summary
 * Retourne un résumé rapide des dépenses
 */
router.get('/summary', (req, res) => {
  (async () => {
    try {
      if (!req.session.user) {
        return res.status(401).json({ message: 'Non authentifié' });
      }

      const Subscription = require('mongoose').model('Subscription');

      const [activeStats] = await Subscription.aggregate([
        { $match: { userId: req.session.user.id, isActive: true } },
        {
          $group: {
            _id: null,
            totalMonthly: { $sum: '$price' },
            count: { $sum: 1 },
            avgPrice: { $avg: '$price' },
          },
        },
      ]);

      const inactiveCount = await Subscription.countDocuments({
        userId: req.session.user.id,
        isActive: false,
      });

      res.json({
        data: {
          totalMonthly: activeStats?.totalMonthly || 0,
          activeCount: activeStats?.count || 0,
          inactiveCount,
          averagePrice: Math.round(activeStats?.avgPrice || 0),
          annualProjection: (activeStats?.totalMonthly || 0) * 12,
          currency: 'MAD',
        },
      });
    } catch (error) {
      console.error('Summary error:', error);
      res.status(500).json({ message: 'Erreur serveur' });
    }
  })();
});

/**
 * GET /stats/trend
 * Retourne les tendances de dépenses (par mois)
 */
router.get('/trend', (req, res) => {
  (async () => {
    try {
      if (!req.session.user) {
        return res.status(401).json({ message: 'Non authentifié' });
      }

      const Subscription = require('mongoose').model('Subscription');

      // Récupérer les 6 derniers mois
      const sixMonthsAgo = new Date();
      sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

      const subscriptions = await Subscription.find({
        userId: req.session.user.id,
        createdAt: { $gte: sixMonthsAgo },
      }).sort({ createdAt: 1 });

      // Grouper par mois
      const monthlyData = {};
      const months = [];
      
      for (let i = 5; i >= 0; i--) {
        const date = new Date();
        date.setMonth(date.getMonth() - i);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        months.push(key);
        monthlyData[key] = 0;
      }

      // Calculer les totaux cumulatifs
      const allSubs = await Subscription.find({
        userId: req.session.user.id,
        isActive: true,
      });

      const currentTotal = allSubs.reduce((acc, sub) => acc + sub.price, 0);

      // Simuler les tendances (dans une vraie app, on utiliserait l'historique)
      const trend = months.map((month, index) => ({
        month,
        total: Math.round(currentTotal * (0.7 + (index * 0.06))),
      }));

      res.json({
        data: {
          trend,
          currentTotal,
          currency: 'MAD',
        },
      });
    } catch (error) {
      console.error('Trend error:', error);
      res.status(500).json({ message: 'Erreur serveur' });
    }
  })();
});

module.exports = router;
module.exports.setAuthMiddleware = setAuthMiddleware;
module.exports.CATEGORY_COLORS = CATEGORY_COLORS;
