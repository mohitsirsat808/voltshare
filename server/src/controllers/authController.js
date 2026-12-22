const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const signToken = require('../utils/generateToken');
const { validateRegister, validateLogin } = require('../utils/validators');

/** POST /api/auth/register */
exports.register = asyncHandler(async (req, res) => {
  const { errors, value } = validateRegister(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  const user = await User.create(value); // duplicate email surfaces as 409 via error handler
  const token = signToken(user);

  res.status(201).json({
    success: true,
    message: 'Account created successfully',
    data: { user: user.toPublicJSON(), token },
  });
});

/** POST /api/auth/login */
exports.login = asyncHandler(async (req, res) => {
  const { errors, value } = validateLogin(req.body);
  if (errors.length > 0) throw ApiError.badRequest('Please fix the highlighted fields', errors);

  // password has select:false, so it must be explicitly included
  const user = await User.findOne({ email: value.email }).select('+password');
  if (!user || !(await user.comparePassword(value.password))) {
    throw ApiError.unauthorized('Incorrect email or password');
  }

  const token = signToken(user);
  res.json({
    success: true,
    message: 'Logged in successfully',
    data: { user: user.toPublicJSON(), token },
  });
});

/** GET /api/auth/me (protected) */
exports.me = asyncHandler(async (req, res) => {
  res.json({ success: true, data: { user: req.user.toPublicJSON() } });
});
