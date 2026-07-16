-- Create database
CREATE DATABASE ids_db;

-- Connect to database
\c ids_db;

-- Users table
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    password TEXT NOT NULL,
    role VARCHAR(20) DEFAULT 'user',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT true
);

-- Threat logs table
CREATE TABLE threat_logs (
    id SERIAL PRIMARY KEY,
    source_ip VARCHAR(50),
    destination_ip VARCHAR(50),
    attack_type VARCHAR(100),
    severity VARCHAR(20),
    confidence FLOAT,
    features JSONB,
    is_false_positive BOOLEAN DEFAULT false,
    detected_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    resolved_at TIMESTAMP,
    resolved_by INTEGER,
    notes TEXT
);

-- Create indexes
CREATE INDEX idx_threat_logs_detected_at ON threat_logs(detected_at);
CREATE INDEX idx_threat_logs_attack_type ON threat_logs(attack_type);
CREATE INDEX idx_threat_logs_severity ON threat_logs(severity);
CREATE INDEX idx_users_email ON users(email);

-- Insert sample admin user (password: admin123)
INSERT INTO users (username, email, password, role) 
VALUES ('admin', 'admin@ids-system.com', '$2a$10$rQZLvGq9KJZqR6PpKjYWUOqKxVvXyZzZwW2w2w2w2w2w2w2w2w2', 'admin');

-- Insert sample threats
INSERT INTO threat_logs (source_ip, destination_ip, attack_type, severity, confidence) VALUES
('192.168.1.100', '10.0.0.1', 'DDoS', 'HIGH', 0.95),
('192.168.1.101', '10.0.0.2', 'Brute Force', 'MEDIUM', 0.87),
('192.168.1.102', '10.0.0.3', 'Port Scan', 'LOW', 0.76),
('192.168.1.103', '10.0.0.4', 'SQL Injection', 'CRITICAL', 0.98),
('192.168.1.104', '10.0.0.5', 'XSS', 'MEDIUM', 0.82);

-- Create view for dashboard stats
CREATE VIEW dashboard_stats AS
SELECT 
    COUNT(*) as total_threats,
    COUNT(CASE WHEN severity = 'CRITICAL' THEN 1 END) as critical_threats,
    COUNT(CASE WHEN severity = 'HIGH' THEN 1 END) as high_threats,
    COUNT(CASE WHEN severity = 'MEDIUM' THEN 1 END) as medium_threats,
    COUNT(CASE WHEN severity = 'LOW' THEN 1 END) as low_threats,
    AVG(confidence) as avg_confidence,
    COUNT(CASE WHEN is_false_positive = true THEN 1 END) as false_positives
FROM threat_logs
WHERE detected_at >= NOW() - INTERVAL '24 hours';