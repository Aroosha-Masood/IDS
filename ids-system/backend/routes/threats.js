const express = require('express');
const router = express.Router();
const { pool } = require('../server');
const auth = require('../middleware/auth');
const axios = require('axios');

// Get all threats with pagination and filters
router.get('/', auth, async (req, res) => {
  const { page = 1, limit = 10, severity, attack_type, start_date, end_date } = req.query;
  const offset = (page - 1) * limit;
  
  let query = 'SELECT * FROM threat_logs WHERE 1=1';
  let params = [];
  let paramIndex = 1;

  if (severity) {
    query += ` AND severity = $${paramIndex++}`;
    params.push(severity);
  }
  if (attack_type) {
    query += ` AND attack_type = $${paramIndex++}`;
    params.push(attack_type);
  }
  if (start_date) {
    query += ` AND detected_at >= $${paramIndex++}`;
    params.push(start_date);
  }
  if (end_date) {
    query += ` AND detected_at <= $${paramIndex++}`;
    params.push(end_date);
  }

  query += ` ORDER BY detected_at DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, offset);

  try {
    const result = await pool.query(query, params);
    const countResult = await pool.query('SELECT COUNT(*) FROM threat_logs');
    
    res.json({
      threats: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      totalPages: Math.ceil(countResult.rows[0].count / limit)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get threat statistics
router.get('/stats', auth, async (req, res) => {
  try {
    // Get total threats by type
    const typeStats = await pool.query(`
      SELECT attack_type, COUNT(*) as count 
      FROM threat_logs 
      GROUP BY attack_type
    `);

    // Get threats by severity
    const severityStats = await pool.query(`
      SELECT severity, COUNT(*) as count 
      FROM threat_logs 
      GROUP BY severity
    `);

    // Get daily threats for last 7 days
    const dailyStats = await pool.query(`
      SELECT DATE(detected_at) as date, COUNT(*) as count 
      FROM threat_logs 
      WHERE detected_at >= NOW() - INTERVAL '7 days'
      GROUP BY DATE(detected_at)
      ORDER BY date DESC
    `);

    // Get false positive rate
    const fpStats = await pool.query(`
      SELECT 
        COUNT(CASE WHEN is_false_positive = true THEN 1 END) as false_positives,
        COUNT(*) as total
      FROM threat_logs
    `);

    res.json({
      byType: typeStats.rows,
      bySeverity: severityStats.rows,
      daily: dailyStats.rows,
      falsePositiveRate: fpStats.rows[0].total > 0 
        ? (fpStats.rows[0].false_positives / fpStats.rows[0].total) * 100 
        : 0
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create threat log (from AI engine)
router.post('/', async (req, res) => {
  const { source_ip, destination_ip, attack_type, severity, confidence, features } = req.body;

  try {
    const result = await pool.query(
      `INSERT INTO threat_logs (source_ip, destination_ip, attack_type, severity, confidence, features)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [source_ip, destination_ip, attack_type, severity, confidence, JSON.stringify(features)]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Mark threat as false positive
router.patch('/:id/false-positive', auth, async (req, res) => {
  const { id } = req.params;
  
  try {
    const result = await pool.query(
      'UPDATE threat_logs SET is_false_positive = true WHERE id = $1 RETURNING *',
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Threat not found' });
    }

    res.json(result.rows[0]);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Export threats to CSV
router.get('/export', auth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT source_ip, destination_ip, attack_type, severity, confidence, detected_at FROM threat_logs ORDER BY detected_at DESC LIMIT 10000'
    );
    
    const csv = result.rows.map(row => 
      `${row.source_ip},${row.destination_ip},${row.attack_type},${row.severity},${row.confidence},${row.detected_at}`
    ).join('\n');
    
    res.header('Content-Type', 'text/csv');
    res.attachment('threats_export.csv');
    res.send(`Source IP,Destination IP,Attack Type,Severity,Confidence,Detected At\n${csv}`);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;