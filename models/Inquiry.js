const mongoose = require('mongoose');

const inquirySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please provide your name'],
    trim: true,
    maxlength: [50, 'Name cannot be more than 50 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide your email'],
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'Please provide a valid email'
    ]
  },
  phone: {
    type: String,
    required: [true, 'Please provide your phone number'],
    match: [/^[\d\s+\-()]+$/, 'Please provide a valid phone number']
  },
  partName: {
    type: String,
    required: [true, 'Please provide the part name'],
    trim: true,
    maxlength: [200, 'Part name cannot be more than 200 characters']
  },
  partNumber: {
    type: String,
    trim: true,
    maxlength: [50, 'Part number cannot be more than 50 characters']
  },
  message: {
    type: String,
    required: [true, 'Please provide a message'],
    trim: true,
    maxlength: [2000, 'Message cannot be more than 2000 characters']
  },
  images: [{
    type: String,
    validate: {
      validator: function(v) {
        // Basic URL validation
        try {
          new URL(v);
          return true;
        } catch (e) {
          return false;
        }
      },
      message: props => `${props.value} is not a valid URL!`
    }
  }],
  status: {
    type: String,
    enum: ['new', 'in_progress', 'quoted', 'ordered', 'shipped', 'delivered', 'cancelled'],
    default: 'new'
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  processedAt: {
    type: Date
  },
  failedAt: {
    type: Date
  },
  identifiedPart: {
    type: String,
    trim: true,
    maxlength: [200, 'Identified part name cannot be more than 200 characters']
  },
  identifiedPartNumber: {
    type: String,
    trim: true,
    maxlength: [50, 'Identified part number cannot be more than 50 characters']
  },
  competitorPrices: [{
    website: {
      type: String,
      required: true,
      trim: true
    },
    price: {
      type: Number,
      required: true,
      min: [0, 'Price cannot be negative']
    },
    currency: {
      type: String,
      default: 'USD',
      uppercase: true,
      trim: true,
      maxlength: 3
    },
    availability: {
      type: String,
      trim: true
    },
    productUrl: {
      type: String,
      trim: true
    },
    lastChecked: {
      type: Date,
      default: Date.now
    },
    _id: false
  }],
  processingStatus: {
    type: String,
    enum: [
      'pending',          // Initial state
      'processing',       // AI is processing the part identification
      'scanning_competitors', // Searching for competitor prices
      'completed',        // Successfully completed all processing
      'completed_with_errors', // Completed but with some non-critical errors
      'failed'            // Processing failed
    ],
    default: 'pending'
  },
  processingError: {
    type: String,
    trim: true
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Add index for better query performance
inquirySchema.index({ status: 1, processingStatus: 1 });
inquirySchema.index({ 'competitorPrices.lastChecked': 1 });

module.exports = mongoose.model('Inquiry', inquirySchema);
