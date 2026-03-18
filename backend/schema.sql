-- schema.sql

DROP TABLE IF EXISTS threat_logs;
DROP TABLE IF EXISTS blacklists;
DROP TABLE IF EXISTS abuse_reports_history;

CREATE TABLE threat_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    url TEXT NOT NULL,
    domain TEXT NOT NULL,
    ip_address TEXT,
    source TEXT NOT NULL,
    confidence_score REAL DEFAULT 0,
    similarity_score REAL DEFAULT 0,
    status TEXT DEFAULT 'pending', -- pending, poisoned, takedown
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE blacklists (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    indicator TEXT NOT NULL UNIQUE, -- domain or ip
    indicator_type TEXT NOT NULL, -- 'domain', 'ip'
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE abuse_reports_history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    target_url TEXT NOT NULL,
    registrar_email TEXT NOT NULL,
    report_content TEXT NOT NULL,
    sent_status TEXT DEFAULT 'pending',
    sent_at DATETIME
);
