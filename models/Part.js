const mongoose = require('mongoose');

const partSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Please enter part name'],
    trim: true
  },
  partNumber: {
    type: String,
    required: [true, 'Please enter part number'],
    unique: true
  },
  description: {
    type: String,
    required: [true, 'Please enter part description']
  },
  aircraftModel: {
    type: String,
    required: [true, 'Please specify aircraft model'],
    default: 'Airbus A350-900 XWB'
  },
  condition: {
    type: String,
    enum: ['New', 'Overhauled', 'Repairable', 'As-Is'],
    required: true
  },
  price: {
    type: Number,
    required: [true, 'Please enter price']
  },
  quantity: {
    type: Number,
    required: true,
    default: 1
  },
  images: [
    {
      public_id: {
        type: String,
        required: true
      },
      url: {
        type: String,
        required: true
      }
    }
  ],
  specifications: {
    type: Map,
    of: String
  },
  isAvailable: {
    type: Boolean,
    default: true
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Part', partSchema);
