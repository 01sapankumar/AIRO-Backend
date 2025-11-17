const Part = require('../models/Part');
const ErrorResponse = require('../utils/errorResponse');
const asyncHandler = require('../middleware/async');

// @desc    Get all parts
// @route   GET /api/parts
// @access  Public
exports.getParts = asyncHandler(async (req, res, next) => {
  const reqQuery = { ...req.query };

  const removeFields = ['select', 'sort', 'page', 'limit'];
  removeFields.forEach(param => delete reqQuery[param]);

  let queryStr = JSON.stringify(reqQuery);
  queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

  let query = Part.find(JSON.parse(queryStr));

  if (req.query.select) {
    const fields = req.query.select.split(',').join(' ');
    query = query.select(fields);
  }

  if (req.query.sort) {
    const sortBy = req.query.sort.split(',').join(' ');
    query = query.sort(sortBy);
  } else {
    query = query.sort('-createdAt');
  }

  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 25;
  const startIndex = (page - 1) * limit;
  const endIndex = page * limit;
  const total = await Part.countDocuments();

  query = query.skip(startIndex).limit(limit);

  const parts = await query;

  const pagination = {};
  if (endIndex < total) pagination.next = { page: page + 1, limit };
  if (startIndex > 0) pagination.prev = { page: page - 1, limit };

  res.status(200).json({
    success: true,
    count: parts.length,
    pagination,
    data: parts,
  });
});

// @desc    Get single part
// @route   GET /api/parts/:id
exports.getPart = asyncHandler(async (req, res, next) => {
  const part = await Part.findById(req.params.id);
  if (!part) {
    return next(new ErrorResponse(`Part not found with id of ${req.params.id}`, 404));
  }

  res.status(200).json({
    success: true,
    data: part,
  });
});

// @desc    Create new part
// @route   POST /api/parts
exports.createPart = asyncHandler(async (req, res, next) => {
  req.body.user = req.user.id;

  const part = await Part.create(req.body);

  res.status(201).json({
    success: true,
    data: part,
  });
});

// @desc    Update part
// @route   PUT /api/parts/:id
exports.updatePart = asyncHandler(async (req, res, next) => {
  let part = await Part.findById(req.params.id);
  if (!part) {
    return next(new ErrorResponse(`Part not found with id of ${req.params.id}`, 404));
  }

  part = await Part.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.status(200).json({
    success: true,
    data: part,
  });
});

// @desc    Delete part
// @route   DELETE /api/parts/:id
exports.deletePart = asyncHandler(async (req, res, next) => {
  const part = await Part.findById(req.params.id);

  if (!part) {
    return next(new ErrorResponse(`Part not found with id of ${req.params.id}`, 404));
  }

  await part.remove();

  res.status(200).json({
    success: true,
    data: {},
  });
});
