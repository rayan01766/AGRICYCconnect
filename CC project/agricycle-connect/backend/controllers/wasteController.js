const { pool } = require('../config/db');

// @desc    Get all waste listings (companies view approved)
// @route   GET /api/waste
// @access  Public/Company
const getWasteListings = async (req, res) => {
    // Optional: filter by status if not admin, or just return approved by default for public feed
    // For simplicity, let's return all 'approved' listings for general feed
    // If param ?all=true and admin, return all

    try {
        let query = 'SELECT w.*, u.name as farmer_name FROM waste_listings w JOIN users u ON w.farmer_id = u.id WHERE w.status = \'approved\'';

        // Basic filtering can be added here

        const result = await pool.query(query);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get single waste listing
// @route   GET /api/waste/:id
// @access  Private
const getWasteListingById = async (req, res) => {
    try {
        const query = 'SELECT w.*, u.name as farmer_name, u.email as farmer_email, u.phone as farmer_phone FROM waste_listings w JOIN users u ON w.farmer_id = u.id WHERE w.id = $1';
        const result = await pool.query(query, [req.params.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Create waste listing
// @route   POST /api/waste
// @access  Private (Farmer)
const createWasteListing = async (req, res) => {
    const { type, quantity, price, location } = req.body;
    const image_url = req.file ? `/uploads/${req.file.filename}` : null;

    if (!type || !quantity || !price || !location) {
        return res.status(400).json({ message: 'Please add all fields' });
    }

    try {
        const query = 'INSERT INTO waste_listings (farmer_id, type, quantity, price, location, image_url) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *';
        const result = await pool.query(query, [req.user.id, type, quantity, price, location, image_url]);

        res.status(201).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Get my listings
// @route   GET /api/waste/my
// @access  Private (Farmer)
const getMyListings = async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM waste_listings WHERE farmer_id = $1 ORDER BY created_at DESC', [req.user.id]);
        res.status(200).json(result.rows);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Update status
// @route   PATCH /api/waste/:id/status
// @access  Private (Admin)
const updateListingStatus = async (req, res) => {
    const { status } = req.body;

    if (!['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({ message: 'Invalid status' });
    }

    try {
        const result = await pool.query('UPDATE waste_listings SET status = $1 WHERE id = $2 RETURNING *', [status, req.params.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        res.status(200).json(result.rows[0]);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

// @desc    Delete listing
// @route   DELETE /api/waste/:id
// @access  Private (Farmer/Admin)
const deleteListing = async (req, res) => {
    try {
        // Check ownership or admin
        const check = await pool.query('SELECT farmer_id FROM waste_listings WHERE id = $1', [req.params.id]);
        if (check.rows.length === 0) {
            return res.status(404).json({ message: 'Listing not found' });
        }

        if (req.user.role !== 'admin' && check.rows[0].farmer_id !== req.user.id) {
            return res.status(403).json({ message: 'Not authorized' });
        }

        await pool.query('DELETE FROM waste_listings WHERE id = $1', [req.params.id]);
        res.status(200).json({ message: 'Listing deleted' });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server error' });
    }
};

module.exports = {
    getWasteListings,
    getWasteListingById,
    createWasteListing,
    getMyListings,
    updateListingStatus,
    deleteListing
};
