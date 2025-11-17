const Inquiry = require('../models/Inquiry');
const path = require('path');
const fs = require('fs');
const { identifyAircraftPart } = require('../services/aiService');
const { searchCompetitorPrices } = require('../services/priceScraperService');

// @desc    Process inquiry in the background
// @access  Private
exports.processInquiry = async (inquiry) => {
  try {
    // Mark as processing
    inquiry.processingStatus = "processing";
    inquiry.processingError = undefined;
    await inquiry.save();

    console.log(`🧠 Starting AI Identification for inquiry ${inquiry._id}`);

    // 1️⃣ Identify the part using AI
    const aiResult = await identifyAircraftPart(
      inquiry.partName,
      inquiry.partNumber,
      inquiry.images || []
    );

    console.log("AI Result:", aiResult);

    inquiry.identifiedPart = aiResult.identifiedPart || inquiry.partName;
    inquiry.identifiedPartNumber = aiResult.identifiedPartNumber || inquiry.partNumber;
    inquiry.processingStatus = "scanning_competitors";
    await inquiry.save();

    console.log(`🔍 Searching competitor prices for ${inquiry.identifiedPart}`);

    // 2️⃣ Web-search competitor prices
    const competitorPrices = await searchCompetitorPrices(
      inquiry.identifiedPart,
      inquiry.identifiedPartNumber
    );

    inquiry.competitorPrices = competitorPrices;
    inquiry.processingStatus = "completed";
    inquiry.processedAt = new Date();
    await inquiry.save();

    console.log(`✅ Inquiry ${inquiry._id} fully processed`);

  } catch (err) {
    console.error(`❌ Processing error for ${inquiry._id}:`, err);

    inquiry.processingStatus = "failed";
    inquiry.processingError = err.message;
    inquiry.failedAt = new Date();
    await inquiry.save();
  }
};


// @desc    Create a new inquiry
// @route   POST /api/inquiries
// @access  Public
exports.createInquiry = async (req, res) => {
  try {
    const { name, email, phone, partName, partNumber, message, images: imageUrls = [] } = req.body;
    
    let images = [];
    
    // Handle file uploads if any
    if (req.files && req.files.images) {
      if (Array.isArray(req.files.images)) {
        images = req.files.images.map(file => `/uploads/inquiries/${file.filename}`);
      } else {
        images = [`/uploads/inquiries/${req.files.images.filename}`];
      }
    }
    
    // Add any direct image URLs
    if (Array.isArray(imageUrls)) {
      images = [...images, ...imageUrls];
    }

    // Create the inquiry
    const inquiry = await Inquiry.create({
      name,
      email,
      phone,
      partName,
      partNumber,
      message,
      images,
      processingStatus: 'pending'
    });

    // Process the inquiry in the background
    exports.processInquiry(inquiry).catch(console.error);

    res.status(201).json({
      success: true,
      data: inquiry,
      message: 'Your inquiry has been submitted successfully! We are processing your request.'
    });
  } catch (err) {
    console.error('Error creating inquiry:', err);
    res.status(500).json({
      success: false,
      message: 'Error submitting inquiry. Please try again.'
    });
  }
};

// @desc    Get processing status of an inquiry
// @route   GET /api/inquiries/:id/status
// @access  Public
exports.getInquiryStatus = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id, 
      'processingStatus processingError competitorPrices identifiedPart identifiedPartNumber');
    
    if (!inquiry) {
      return res.status(404).json({
        success: false,
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: {
        status: inquiry.processingStatus,
        error: inquiry.processingError,
        identifiedPart: inquiry.identifiedPart,
        identifiedPartNumber: inquiry.identifiedPartNumber,
        competitorPrices: inquiry.competitorPrices,
        lastUpdated: inquiry.updatedAt
      }
    });
  } catch (err) {
    console.error('Error getting inquiry status:', err);
    res.status(500).json({
      success: false,
      message: 'Error fetching inquiry status'
    });
  }
};

// @desc    Get all inquiries (for admin) with search, filter and pagination
// @route   GET /api/inquiries
// @access  Private/Admin
exports.getInquiries = async (req, res) => {
  try {
    // Copy req.query
    const reqQuery = { ...req.query };

    // Fields to exclude from filtering
    const removeFields = ['select', 'sort', 'page', 'limit'];
    removeFields.forEach(param => delete reqQuery[param]);

    // Create query string
    let queryStr = JSON.stringify(reqQuery);
    
    // Create operators ($gt, $gte, etc)
    queryStr = queryStr.replace(/\b(gt|gte|lt|lte|in)\b/g, match => `$${match}`);

    // Finding resource
    let query = Inquiry.find(JSON.parse(queryStr));

    // Select Fields
    if (req.query.select) {
      const fields = req.query.select.split(',').join(' ');
      query = query.select(fields);
    }

    // Sort
    if (req.query.sort) {
      const sortBy = req.query.sort.split(',').join(' ');
      query = query.sort(sortBy);
    } else {
      query = query.sort('-createdAt');
    }

    // Pagination
    const page = parseInt(req.query.page, 10) || 1;
    const limit = parseInt(req.query.limit, 10) || 25;
    const startIndex = (page - 1) * limit;
    const endIndex = page * limit;
    const total = await Inquiry.countDocuments(JSON.parse(queryStr));

    query = query.skip(startIndex).limit(limit);

    // Executing query
    const inquiries = await query;

    // Pagination result
    const pagination = {};

    if (endIndex < total) {
      pagination.next = {
        page: page + 1,
        limit
      };
    }

    if (startIndex > 0) {
      pagination.prev = {
        page: page - 1,
        limit
      };
    }

    res.status(200).json({
      success: true,
      count: inquiries.length,
      pagination,
      data: inquiries
    });
  } catch (err) {
    console.error('Error getting inquiries:', err);
    res.status(500).json({
      success: false,
      message: 'Error retrieving inquiries'
    });
  }
};

// @desc    Get single inquiry by ID (for admin)
// @route   GET /api/inquiries/:id
// @access  Private/Admin
exports.getInquiry = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    
    if (!inquiry) {
      return res.status(404).json({
        success: false,
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: inquiry
    });
  } catch (err) {
    console.error('Error getting inquiry:', err);
    res.status(500).json({
      success: false,
      message: 'Error retrieving inquiry'
    });
  }
};

// @desc    Get all inquiries for a specific user (for admin)
// @route   GET /api/inquiries/user/:userId
// @access  Private/Admin
exports.getUserInquiries = async (req, res) => {
  try {
    // In a real app, you might want to verify the user exists
    const inquiries = await Inquiry.find({ email: req.params.userId })
      .sort('-createdAt');
    
    res.status(200).json({
      success: true,
      count: inquiries.length,
      data: inquiries
    });
  } catch (err) {
    console.error('Error getting user inquiries:', err);
    res.status(500).json({
      success: false,
      message: 'Error retrieving user inquiries'
    });
  }
};

// @desc    Refresh competitor prices for an inquiry
// @route   POST /api/inquiries/:id/refresh-prices
// @access  Private/Admin
exports.refreshInquiryPrices = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);
    
    if (!inquiry) {
      return res.status(404).json({
        success: false,
        message: 'Inquiry not found'
      });
    }

    // Update status to processing
    inquiry.processingStatus = 'processing';
    await inquiry.save();

    // Process in background
    exports.processInquiry(inquiry).catch(err => {
      console.error(`Error processing inquiry ${inquiry._id}:`, err);
    });

    res.status(200).json({
      success: true,
      message: 'Price refresh initiated',
      data: {
        inquiryId: inquiry._id,
        status: 'processing',
        statusCheckUrl: `/api/inquiries/${inquiry._id}/status`
      }
    });
  } catch (err) {
    console.error('Error refreshing prices:', err);
    res.status(500).json({
      success: false,
      message: 'Error refreshing prices'
    });
  }
};

// @desc    Update inquiry status (for admin)
// @route   PUT /api/inquiries/:id/status
// @access  Private/Admin
exports.updateInquiryStatus = async (req, res) => {
  try {
    const { status, adminNotes } = req.body;
    
    const inquiry = await Inquiry.findByIdAndUpdate(
      req.params.id,
      { 
        status,
        adminNotes,
        $push: {
          statusHistory: {
            status,
            notes: adminNotes,
            changedBy: req.user.id,
            changedAt: new Date()
          }
        }
      },
      { new: true, runValidators: true }
    );

    if (!inquiry) {
      return res.status(404).json({
        success: false,
        message: 'Inquiry not found'
      });
    }

    res.status(200).json({
      success: true,
      data: inquiry
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: 'Error updating inquiry status'
    });
  }
};

// @desc    Delete an inquiry (for admin)
// @route   DELETE /api/inquiries/:id
// @access  Private/Admin
exports.deleteInquiry = async (req, res) => {
  try {
    const inquiry = await Inquiry.findById(req.params.id);

    if (!inquiry) {
      return res.status(404).json({
        success: false,
        message: 'Inquiry not found'
      });
    }

    // Delete associated images if any
    if (inquiry.images && inquiry.images.length > 0) {
      inquiry.images.forEach(image => {
        const imagePath = path.join(__dirname, '..', 'public', image);
        if (fs.existsSync(imagePath)) {
          fs.unlinkSync(imagePath);
        }
      });
    }

    await inquiry.remove();

    res.status(200).json({
      success: true,
      data: {},
      message: 'Inquiry has been deleted'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      success: false,
      message: 'Error deleting inquiry'
    });
  }
};
