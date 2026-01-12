const mongoose = require('mongoose');

const SubscriptionSchema = new mongoose.Schema({
  userId: {
    type: String,
    required: true,
    index: true,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  price: {
    type: Number,
    required: true,
    min: 0,
  },
  amount: {
    type: Number,
    min: 0,
  },
  currency: {
    type: String,
    default: 'MAD',
    enum: ['MAD', 'EUR', 'USD', 'GBP'],
  },
  category: {
    type: String,
    required: true,
    enum: ['Téléphonie', 'Streaming', 'Utilitaires', 'Divertissement', 'Productivité', 'Santé', 'Outils', 'Autre'],
    default: 'Autre',
  },
  frequency: {
    type: String,
    enum: ['weekly', 'monthly', 'quarterly', 'annual'],
    default: 'monthly',
  },
  logoUrl: {
    type: String,
    default: '',
  },
  brand: {
    type: String,
    default: 'Default',
  },
  nextPaymentDate: {
    type: Date,
  },
  startDate: {
    type: Date,
    default: Date.now,
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Virtual pour récupérer le prix (alias amount)
SubscriptionSchema.pre('save', function(next) {
  if (this.price && !this.amount) {
    this.amount = this.price;
  }
  if (this.amount && !this.price) {
    this.price = this.amount;
  }
  next();
});

// Méthode pour calculer le coût mensuel
SubscriptionSchema.methods.getMonthlyAmount = function() {
  switch (this.frequency) {
    case 'weekly':
      return this.price * 4.33;
    case 'quarterly':
      return this.price / 3;
    case 'annual':
      return this.price / 12;
    default:
      return this.price;
  }
};

// Index composé pour les requêtes fréquentes
SubscriptionSchema.index({ userId: 1, category: 1 });
SubscriptionSchema.index({ userId: 1, isActive: 1 });

module.exports = mongoose.model('Subscription', SubscriptionSchema);
