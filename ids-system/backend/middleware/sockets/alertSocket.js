module.exports = (io, pool, redisClient) => {
  io.on('connection', (socket) => {
    console.log('New client connected:', socket.id);

    // Join user room
    socket.on('join', (userId) => {
      socket.join(`user_${userId}`);
    });

    // Subscribe to threat alerts
    socket.on('subscribe_alerts', async () => {
      // Send recent alerts
      const recentAlerts = await pool.query(
        'SELECT * FROM threat_logs ORDER BY detected_at DESC LIMIT 10'
      );
      socket.emit('recent_alerts', recentAlerts.rows);
    });

    // Real-time threat detection simulation
    const simulateThreatDetection = async () => {
      const attacks = ['DDoS', 'Brute Force', 'Port Scan', 'SQL Injection', 'XSS', 'Botnet'];
      const severities = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];
      
      const randomAttack = attacks[Math.floor(Math.random() * attacks.length)];
      const randomSeverity = severities[Math.floor(Math.random() * severities.length)];
      const randomIP = `${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}.${Math.floor(Math.random() * 255)}`;
      
      const threat = {
        id: Date.now(),
        source_ip: randomIP,
        destination_ip: '192.168.1.1',
        attack_type: randomAttack,
        severity: randomSeverity,
        confidence: Math.random() * 0.3 + 0.7,
        detected_at: new Date().toISOString(),
        message: `${randomAttack} attack detected from ${randomIP}`
      };
      
      // Store in database
      await pool.query(
        `INSERT INTO threat_logs (source_ip, destination_ip, attack_type, severity, confidence)
         VALUES ($1, $2, $3, $4, $5)`,
        [threat.source_ip, threat.destination_ip, threat.attack_type, threat.severity, threat.confidence]
      );
      
      // Emit to all connected clients
      io.emit('new_threat', threat);
      
      // Store in Redis for caching
      await redisClient.lPush('recent_alerts', JSON.stringify(threat));
      await redisClient.lTrim('recent_alerts', 0, 99);
    };
    
    // Send threat every 30 seconds for demo
    const interval = setInterval(simulateThreatDetection, 30000);
    
    socket.on('disconnect', () => {
      console.log('Client disconnected:', socket.id);
      clearInterval(interval);
    });
  });
};