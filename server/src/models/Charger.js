const mongoose = require('mongoose');

const CONNECTOR_TYPES = ['Type 2', 'Bharat AC-001', 'CCS2', 'CHAdeMO'];
const AMENITIES = [
  'Covered Parking',
  'Restroom',
  'Cafe Nearby',
  'WiFi',
  '24x7 Access',
  'Security Camera',
  'Waiting Lounge',
  'Shopping Nearby',
];

const addressSchema = new mongoose.Schema(
  {
    line1: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    state: { type: String, required: true, trim: true },
    pincode: {
      type: String,
      required: true,
      match: [/^\d{6}$/, 'Pincode must be 6 digits'],
    },
  },
  { _id: false }
);

const chargerSchema = new mongoose.Schema(
  {
    host: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      minlength: 5,
      maxlength: 80,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 600,
      default: '',
    },
    /** GeoJSON Point: [longitude, latitude]. Enables $geoNear searches. */
    location: {
      type: {
        type: String,
        enum: ['Point'],
        required: true,
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [lng, lat]
        required: true,
        validate: {
          validator: (coords) => coords.length === 2 && coords.every(Number.isFinite),
          message: 'Location must be [longitude, latitude]',
        },
      },
    },
    address: { type: addressSchema, required: true },
    connectorType: {
      type: String,
      enum: { values: CONNECTOR_TYPES, message: 'Unsupported connector type' },
      required: true,
    },
    powerKW: {
      type: Number,
      required: [true, 'Charger power (kW) is required'],
      min: [1, 'Power must be at least 1 kW'],
      max: [350, 'Power cannot exceed 350 kW'],
    },
    pricePerKwh: {
      type: Number,
      required: [true, 'Price per kWh is required'],
      min: [1, 'Price must be at least ₹1/kWh'],
      max: [100, 'Price cannot exceed ₹100/kWh'],
    },
    amenities: {
      type: [String],
      enum: { values: AMENITIES, message: 'Unknown amenity' },
      default: [],
    },
    isAvailable: {
      type: Boolean,
      default: true, // host can pause the listing without deleting it
    },
    /** Rolling rating fields, recomputed whenever a booking is reviewed. */
    ratingAvg: { type: Number, default: 0, min: 0, max: 5 },
    ratingCount: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

chargerSchema.index({ location: '2dsphere' });
chargerSchema.index({ 'address.city': 1 });
chargerSchema.index({ connectorType: 1, pricePerKwh: 1 });

module.exports = mongoose.model('Charger', chargerSchema);
module.exports.CONNECTOR_TYPES = CONNECTOR_TYPES;
module.exports.AMENITIES = AMENITIES;
