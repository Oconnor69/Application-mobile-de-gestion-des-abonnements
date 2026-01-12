/**
 * Script de remplissage de la base de données
 * Données réalistes pour le Maroc et international
 * 
 * Usage: node seed.js
 */

const mongoose = require('mongoose');
require('./models/Subscription');
require('./models/User');

const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/subz';

// Couleurs par catégorie pour les graphiques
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

// Données réalistes Maroc + International
const SUBSCRIPTIONS_DATA = [
  // Téléphonie
  {
    name: 'Maroc Telecom (IAM)',
    price: 350,
    currency: 'MAD',
    category: 'Téléphonie',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Logo_Maroc_Telecom.svg/200px-Logo_Maroc_Telecom.svg.png',
    brand: 'MarocTelecom',
  },
  {
    name: 'Inwi',
    price: 200,
    currency: 'MAD',
    category: 'Téléphonie',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d6/Logo_inwi.svg/200px-Logo_inwi.svg.png',
    brand: 'Inwi',
  },
  {
    name: 'Orange Maroc',
    price: 150,
    currency: 'MAD',
    category: 'Téléphonie',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c8/Orange_logo.svg/200px-Orange_logo.svg.png',
    brand: 'Orange',
  },
  
  // Streaming
  {
    name: 'Spotify Premium',
    price: 50,
    currency: 'MAD',
    category: 'Streaming',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/19/Spotify_logo_without_text.svg/200px-Spotify_logo_without_text.svg.png',
    brand: 'Spotify',
  },
  {
    name: 'Disney+',
    price: 35,
    currency: 'MAD',
    category: 'Streaming',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/3e/Disney%2B_logo.svg/200px-Disney%2B_logo.svg.png',
    brand: 'DisneyPlus',
  },
  {
    name: 'Netflix',
    price: 95,
    currency: 'MAD',
    category: 'Streaming',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/Netflix_2015_logo.svg/200px-Netflix_2015_logo.svg.png',
    brand: 'Netflix',
  },
  {
    name: 'YouTube Premium',
    price: 60,
    currency: 'MAD',
    category: 'Streaming',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/YouTube_full-color_icon_%282017%29.svg/200px-YouTube_full-color_icon_%282017%29.svg.png',
    brand: 'YouTube',
  },
  {
    name: 'Amazon Prime Video',
    price: 40,
    currency: 'MAD',
    category: 'Streaming',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/11/Amazon_Prime_Video_logo.svg/200px-Amazon_Prime_Video_logo.svg.png',
    brand: 'AmazonPrime',
  },
  
  // Utilitaires
  {
    name: 'Lydec (Eau & Électricité)',
    price: 100,
    currency: 'MAD',
    category: 'Utilitaires',
    frequency: 'monthly',
    logoUrl: '',
    brand: 'Default',
  },
  {
    name: 'Internet Fibre IAM',
    price: 250,
    currency: 'MAD',
    category: 'Utilitaires',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/8/8d/Logo_Maroc_Telecom.svg/200px-Logo_Maroc_Telecom.svg.png',
    brand: 'MarocTelecom',
  },
  
  // Outils
  {
    name: 'iCloud+ 200GB',
    price: 30,
    currency: 'MAD',
    category: 'Outils',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/1e/ICloud_logo.svg/200px-ICloud_logo.svg.png',
    brand: 'Apple',
  },
  {
    name: 'Google One 100GB',
    price: 20,
    currency: 'MAD',
    category: 'Outils',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/da/Google_Drive_logo.png/200px-Google_Drive_logo.png',
    brand: 'Google',
  },
  
  // Divertissement
  {
    name: 'Xbox Game Pass',
    price: 110,
    currency: 'MAD',
    category: 'Divertissement',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/b/bd/Xbox_Game_Pass_new_logo_-_colored_version.svg/200px-Xbox_Game_Pass_new_logo_-_colored_version.svg.png',
    brand: 'Xbox',
  },
  {
    name: 'PlayStation Plus',
    price: 90,
    currency: 'MAD',
    category: 'Divertissement',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/PlayStation_logo.svg/200px-PlayStation_logo.svg.png',
    brand: 'PlayStation',
  },
  
  // Productivité
  {
    name: 'Microsoft 365',
    price: 70,
    currency: 'MAD',
    category: 'Productivité',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Microsoft_logo.svg/200px-Microsoft_logo.svg.png',
    brand: 'Microsoft',
  },
  {
    name: 'Notion Plus',
    price: 45,
    currency: 'MAD',
    category: 'Productivité',
    frequency: 'monthly',
    logoUrl: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/e9/Notion-logo.svg/200px-Notion-logo.svg.png',
    brand: 'Notion',
  },
];

async function seed() {
  try {
    console.log('🔌 Connexion à MongoDB...');
    await mongoose.connect(MONGO_URI);
    console.log('✅ Connecté à MongoDB');

    const Subscription = mongoose.model('Subscription');
    const User = mongoose.model('User');

    // Créer un utilisateur de démo s'il n'existe pas
    const bcrypt = require('bcryptjs');
    const demoEmail = 'demo@subz.ma';
    
    let demoUser = await User.findOne({ email: demoEmail });
    if (!demoUser) {
      const passwordHash = await bcrypt.hash('demo123', 10);
      demoUser = await User.create({
        email: demoEmail,
        passwordHash,
      });
      console.log('👤 Utilisateur démo créé:', demoEmail);
    } else {
      console.log('👤 Utilisateur démo existe déjà');
    }

    // Vider les abonnements de l'utilisateur démo
    await Subscription.deleteMany({ userId: demoUser.id });
    console.log('🗑️  Abonnements précédents supprimés');

    // Insérer les nouvelles données
    const subscriptionsToInsert = SUBSCRIPTIONS_DATA.map(sub => ({
      ...sub,
      userId: demoUser.id,
      amount: sub.price,
      isActive: true,
      nextPaymentDate: getNextPaymentDate(),
      startDate: new Date(),
      createdAt: new Date(),
    }));

    await Subscription.insertMany(subscriptionsToInsert);
    console.log(`📦 ${subscriptionsToInsert.length} abonnements insérés`);

    // Afficher le résumé par catégorie
    const stats = await Subscription.aggregate([
      { $match: { userId: demoUser.id } },
      {
        $group: {
          _id: '$category',
          total: { $sum: '$price' },
          count: { $sum: 1 },
        },
      },
      { $sort: { total: -1 } },
    ]);

    console.log('\n📊 Résumé par catégorie:');
    console.log('─'.repeat(40));
    let grandTotal = 0;
    stats.forEach(stat => {
      console.log(`  ${stat._id}: ${stat.total} MAD (${stat.count} abonnements)`);
      grandTotal += stat.total;
    });
    console.log('─'.repeat(40));
    console.log(`  TOTAL: ${grandTotal} MAD/mois\n`);

    console.log('✅ Seed terminé avec succès!');
    console.log('\n📧 Connexion démo:');
    console.log('   Email: demo@subz.ma');
    console.log('   Mot de passe: demo123\n');

  } catch (error) {
    console.error('❌ Erreur lors du seed:', error);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Déconnecté de MongoDB');
    process.exit(0);
  }
}

function getNextPaymentDate() {
  const today = new Date();
  const nextMonth = new Date(today.getFullYear(), today.getMonth() + 1, Math.min(today.getDate(), 28));
  return nextMonth;
}

// Export des couleurs pour utilisation dans le serveur
module.exports = { CATEGORY_COLORS };

// Exécuter si appelé directement
if (require.main === module) {
  seed();
}
