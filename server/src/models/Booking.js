const mongoose = require('mongoose');
const { timeToMinutes } = require('../utils/validators');

const BOOKING_STATUSES = ['pending', 'confirmed', 'rejected', 'cancelled', 'completed'];
const PAYMENT_METHODS = ['upi', 'cash'];
const PAYMENT_STATUSES = ['pending', 'paid'];

const bookingSchema = new mongoose.Schema(
  {
    charger: { type: mongoose.Schema.Types.ObjectId, ref: 'Charger', required: true, index: true },
    driver: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Denormalised for fast host-side queries (host never changes afterwards)
    host: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },

    /** Session date "YYYY-MM-DD" (local-to-user); sessions cannot cross midnight in this MVP. */
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD'],
    },
    startTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'Start time must be HH:mm'],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^([01]\d|2[0-3]):([0-5]\d)$/, 'End time must be HH:mm'],
    },
    durationHours: { type: Number, required: true, min: 0.25 },

    energyKwh: { type: Number, required: true, min: 1, max: 200 },
    estimatedCost: { type: Number, required: true, min: 0 }, // energyKwh * charger price, set on creation

    status: {
      type: String,
      enum: { values: BOOKING_STATUSES, message: 'Unsupported booking status' },
      default: 'pending',
      index: true,
    },
    paymentMethod: {
      type: String,
      enum: { values: PAYMENT_METHODS, message: 'Payment method must be upi or cash' },
      required: true,
    },
    paymentStatus: {
      type: String,
      enum: PAYMENT_STATUSES,
      default: 'pending',
    },
    notes: { type: String, trim: true, maxlength: 300, default: '' },
    cancelReason: { type: String, trim: true, maxlength: 300 },

    /** Driver's review of the charger, submitted after completion. */
    rating: { type: Number, min: 1, max: 5 },
    review: { type: String, trim: true, maxlength: 500 },
  },
  { timestamps: true }
);

/* Indexes backing the two hottest queries:
   1. conflict check  -> charger + date + active statuses
   2. host dashboard  -> host + status + createdAt */
bookingSchema.index({ charger: 1, date: 1, status: 1 });
bookingSchema.index({ host: 1, status: 1, createdAt: -1 });
bookingSchema.index({ driver: 1, status: 1, createdAt: -1 });

/** Time overlap of a candidate session against already booked ones. */
bookingSchema.statics.overlapsAny = function overlapsAny(booking, docs) {
  const start = timeToMinutes(booking.startTime);
  const end = timeToMinutes(booking.endTime);
  return docs.find((doc) => {
    const existing = { start: timeToMinutes(doc.startTime), end: timeToMinutes(doc.endTime) };
    return start < existing.end && existing.start < end;
  });
};

/**
 * Allowed status transitions: { action: { from: [...], by: roles } }.
 * The controller additionally verifies the actor owns the booking on
 * the relevant side (host = charger owner, driver = requester).
 */
bookingSchema.statics.TRANSITIONS = {
  confirm: { from: ['pending'], to: 'confirmed' },
  reject: { from: ['pending'], to: 'rejected' },
  cancel: { from: ['pending', 'confirmed'], to: 'cancelled' },
  complete: { from: ['confirmed'], to: 'completed' },
};

/** Public shape for lists / details. */
bookingSchema.methods.toJSON = function toJSON() {
  const charger = this.charger && this.charger.title ? this.charger : undefined;
  const driver = this.driver && this.driver.name ? this.driver : undefined;
  return {
    id: this._id,
    charger: charger
      ? { id: this.charger._id, title: this.charger.title, address: this.charger.address, connectorType: this.charger.connectorType, pricePerKwh: this.charger.pricePerKwh }
      : this.charger,
    driver: driver ? { id: this.driver._id, name: this.driver.name, phone: this.driver.phone } : this.driver,
    date: this.date,
    startTime: this.startTime,
    endTime: this.endTime,
    durationHours: this.durationHours,
    energyKwh: this.energyKwh,
    estimatedCost: this.estimatedCost,
    status: this.status,
    paymentMethod: this.paymentMethod,
    paymentStatus: this.paymentStatus,
    notes: this.notes,
    cancelReason: this.cancelReason || null,
    rating: this.rating || null,
    review: this.review || null,
    createdAt: this.createdAt,
  };
};

module.exports = mongoose.model('Booking', bookingSchema);
module.exports.BOOKING_STATUSES = BOOKING_STATUSES;
module.exports.PAYMENT_METHODS = PAYMENT_METHODS;
