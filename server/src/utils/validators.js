/**
 * Hand-rolled request validation helpers.
 *
 * Every validate* function returns an array of { field, message }
 * objects; an empty array means the payload is acceptable. Controllers
 * throw ApiError(400) with this array so the client can show messages
 * next to the offending fields.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^(\+91[\s-]?)?[6-9]\d{9}$/; // Indian mobile numbers
const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/; // "HH:mm", zero-padded

const ROLES = ['driver', 'host'];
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
const PAYMENT_METHODS = ['upi', 'cash'];

function timeToMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

/** Overlap of two half-open intervals [start,end) expressed in minutes. */
function intervalsOverlap(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function validateRegister(body) {
  const errors = [];
  const name = (body.name || '').trim();
  const email = (body.email || '').trim().toLowerCase();
  const { password, role, phone } = body;

  if (!name) errors.push({ field: 'name', message: 'Name is required' });
  else if (name.length < 2 || name.length > 60)
    errors.push({ field: 'name', message: 'Name must be 2-60 characters' });

  if (!email) errors.push({ field: 'email', message: 'Email is required' });
  else if (!EMAIL_RE.test(email))
    errors.push({ field: 'email', message: 'Please enter a valid email address' });

  if (!password) errors.push({ field: 'password', message: 'Password is required' });
  else if (password.length < 8)
    errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
  else if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password))
    errors.push({ field: 'password', message: 'Password must contain at least one letter and one number' });

  if (!role) errors.push({ field: 'role', message: 'Please choose a role' });
  else if (!ROLES.includes(role))
    errors.push({ field: 'role', message: `Role must be one of: ${ROLES.join(', ')}` });

  if (phone && !PHONE_RE.test(phone.trim()))
    errors.push({ field: 'phone', message: 'Enter a valid 10-digit Indian mobile number' });

  return { errors, value: { name, email, password, role, phone: phone ? phone.trim() : undefined } };
}

function validateLogin(body) {
  const errors = [];
  const email = (body.email || '').trim().toLowerCase();
  const { password } = body;

  if (!email) errors.push({ field: 'email', message: 'Email is required' });
  else if (!EMAIL_RE.test(email))
    errors.push({ field: 'email', message: 'Please enter a valid email address' });

  if (!password) errors.push({ field: 'password', message: 'Password is required' });

  return { errors, value: { email, password } };
}

function validateCharger(body) {
  const errors = [];
  const title = (body.title || '').trim();
  const description = (body.description || '').trim();
  const { location, address, connectorType, powerKW, pricePerKwh } = body;
  const amenities = Array.isArray(body.amenities) ? body.amenities : [];

  if (!title) errors.push({ field: 'title', message: 'Title is required' });
  else if (title.length < 5 || title.length > 80)
    errors.push({ field: 'title', message: 'Title must be 5-80 characters' });

  if (description.length > 600)
    errors.push({ field: 'description', message: 'Description must be at most 600 characters' });

  // Location: GeoJSON point stored as [lng, lat]
  const lat = Number(location?.lat);
  const lng = Number(location?.lng);
  if (!Number.isFinite(lat) || lat < -90 || lat > 90)
    errors.push({ field: 'location.lat', message: 'Pick a valid latitude (pin the location on the map)' });
  if (!Number.isFinite(lng) || lng < -180 || lng > 180)
    errors.push({ field: 'location.lng', message: 'Pick a valid longitude (pin the location on the map)' });

  if (!address?.line1?.trim()) errors.push({ field: 'address.line1', message: 'Address line is required' });
  if (!address?.city?.trim()) errors.push({ field: 'address.city', message: 'City is required' });
  if (!address?.state?.trim()) errors.push({ field: 'address.state', message: 'State is required' });
  if (!address?.pincode || !/^\d{6}$/.test(String(address.pincode)))
    errors.push({ field: 'address.pincode', message: 'Enter a valid 6-digit pincode' });

  if (!connectorType) errors.push({ field: 'connectorType', message: 'Connector type is required' });
  else if (!CONNECTOR_TYPES.includes(connectorType))
    errors.push({ field: 'connectorType', message: `Connector type must be one of: ${CONNECTOR_TYPES.join(', ')}` });

  const kw = Number(powerKW);
  if (!Number.isFinite(kw) || kw < 1 || kw > 350)
    errors.push({ field: 'powerKW', message: 'Power must be between 1 and 350 kW' });

  const price = Number(pricePerKwh);
  if (!Number.isFinite(price) || price < 1 || price > 100)
    errors.push({ field: 'pricePerKwh', message: 'Price per kWh must be between ₹1 and ₹100' });

  const invalidAmenity = amenities.find((a) => !AMENITIES.includes(a));
  if (invalidAmenity)
    errors.push({ field: 'amenities', message: `Unknown amenity: ${invalidAmenity}` });

  return {
    errors,
    value: {
      title,
      description,
      location: { lat, lng },
      address: {
        line1: address?.line1?.trim(),
        city: address?.city?.trim(),
        state: address?.state?.trim(),
        pincode: String(address?.pincode || ''),
      },
      connectorType,
      powerKW: kw,
      pricePerKwh: price,
      amenities,
    },
  };
}

/**
 * Validates a booking request body.
 * Returns the parsed booking fields plus any errors.
 */
function validateBooking(body) {
  const errors = [];
  const { chargerId, date, startTime, endTime, paymentMethod } = body;
  const energyKwh = Number(body.energyKwh);
  const notes = (body.notes || '').trim();

  if (!chargerId || !/^[0-9a-fA-F]{24}$/.test(chargerId))
    errors.push({ field: 'chargerId', message: 'A valid charger id is required' });

  if (!date || !DATE_RE.test(date)) {
    errors.push({ field: 'date', message: 'Date must be in YYYY-MM-DD format' });
  } else {
    const today = new Date();
    const todayStr = today.toISOString().slice(0, 10);
    const maxStr = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    if (date < todayStr) errors.push({ field: 'date', message: 'Date cannot be in the past' });
    else if (date > maxStr) errors.push({ field: 'date', message: 'Bookings open at most 30 days ahead' });
  }

  if (!startTime || !TIME_RE.test(startTime))
    errors.push({ field: 'startTime', message: 'Start time must be HH:mm (24-hour)' });
  if (!endTime || !TIME_RE.test(endTime))
    errors.push({ field: 'endTime', message: 'End time must be HH:mm (24-hour)' });

  if (TIME_RE.test(startTime) && TIME_RE.test(endTime)) {
    if (timeToMinutes(endTime) <= timeToMinutes(startTime))
      errors.push({ field: 'endTime', message: 'End time must be after start time (overnight sessions are not supported yet)' });
    else if (timeToMinutes(endTime) - timeToMinutes(startTime) > 8 * 60)
      errors.push({ field: 'endTime', message: 'A session can last at most 8 hours' });
  }

  if (!Number.isFinite(energyKwh) || energyKwh < 1 || energyKwh > 200)
    errors.push({ field: 'energyKwh', message: 'Energy needed must be between 1 and 200 kWh' });

  if (!paymentMethod) errors.push({ field: 'paymentMethod', message: 'Choose a payment method' });
  else if (!PAYMENT_METHODS.includes(paymentMethod))
    errors.push({ field: 'paymentMethod', message: `Payment method must be one of: ${PAYMENT_METHODS.join(', ')}` });

  if (notes.length > 300) errors.push({ field: 'notes', message: 'Notes must be at most 300 characters' });

  return { errors, value: { chargerId, date, startTime, endTime, energyKwh, paymentMethod, notes } };
}

function validateReview(body) {
  const errors = [];
  const rating = Number(body.rating);
  const review = (body.review || '').trim();

  if (!Number.isInteger(rating) || rating < 1 || rating > 5)
    errors.push({ field: 'rating', message: 'Rating must be a whole number from 1 to 5' });
  if (review.length > 500)
    errors.push({ field: 'review', message: 'Review must be at most 500 characters' });

  return { errors, value: { rating, review } };
}

module.exports = {
  ROLES,
  CONNECTOR_TYPES,
  AMENITIES,
  PAYMENT_METHODS,
  timeToMinutes,
  intervalsOverlap,
  validateRegister,
  validateLogin,
  validateCharger,
  validateBooking,
  validateReview,
};
