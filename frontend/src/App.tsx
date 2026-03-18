import { useState, useEffect } from 'react';
import { Shield, Activity, Target, Zap, AlertTriangle, Crosshair } from 'lucide-react';

interface ThreatRecord {
  id: string;
  url: string;
  source: string;
  timestamp: string;
  status: 'poisoned' | 'takedown_queued' | 'pending';
}

function App() {
  const [threats, setThreats] = useState<ThreatRecord[]>([]);

  // Simulation of Live Feed for demonstration of aesthetics
  useEffect(() => {
    const mockFeed = [
      { id: '1', url: 'http://vip-judi-gacor.com', source: 'Stealth Scanner', status: 'poisoned', timestamp: 'Just now' },
      { id: '2', url: 'https://login-bca-secure.net', source: 'AlienVault OTX', status: 'takedown_queued', timestamp: '2 mins ago' },
      { id: '3', url: 'http://poker-asia-win.biz', source: 'Stealth Scanner', status: 'pending', timestamp: '5 mins ago' },
    ];
    setThreats(mockFeed as ThreatRecord[]);
  }, []);

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0 }}>
        <div className="logo-container">
          <div className="logo-icon">
            <Shield color="white" size={24} />
          </div>
          <div className="logo-text text-gradient">CyberAegis</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
          <Activity size={18} />
          <span>System Status: <span style={{ color: '#00ff88' }}>Optimal</span></span>
        </div>
      </header>

      {/* Main Grid */}
      <main className="dashboard-grid">
        {/* Top Metrics Row */}
        <div className="metrics-row">
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><Target size={16} style={{marginRight: '8px', display: 'inline'}}/> Total Threats Detected</span>
            <span className="metric-value text-gradient">2,481</span>
          </div>
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><Zap size={16} style={{marginRight: '8px', display: 'inline'}}/> Active Database D1</span>
            <span className="metric-value">1.2ms <span style={{fontSize: '1rem', color:'var(--text-muted)'}}>ping</span></span>
          </div>
          <div className="metric-card glass-panel" style={{ borderColor: 'rgba(58, 123, 213, 0.3)' }}>
            <span className="metric-title flex items-center"><Crosshair size={16} style={{marginRight: '8px', display: 'inline'}}/> Targets Poisoned (Active Defense)</span>
            <span className="metric-value text-gradient" style={{ backgroundImage: 'linear-gradient(135deg, #f12711, #f5af19)' }}>
              156
            </span>
          </div>
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><AlertTriangle size={16} style={{marginRight: '8px', display: 'inline'}}/> Takedown Requests</span>
            <span className="metric-value" style={{ color: 'var(--alert-red)' }}>48</span>
          </div>
        </div>

        {/* Radar/Global Map Visualization Area */}
        <div className="main-chart glass-panel">
          <h2 style={{ marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '2px' }}>
            Live Threat Vector Analysis
          </h2>
          {/* Faux Radar Animation */}
          <div className="radar-bg">
            <div className="radar-sweep"></div>
          </div>
          <div style={{ position: 'absolute', bottom: '2rem', left: '2rem', zIndex: 10 }}>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Vectorize KNN Search Active</p>
            <p style={{ color: 'var(--accent-blue)', fontWeight: 'bold' }}>Scanning 50,000+ signatures</p>
          </div>
        </div>

        {/* Live Attack Feed */}
        <div className="live-feed glass-panel">
          <div className="feed-title">
            <div className="live-indicator"></div>
            <h3>Real-Time Ingestion Feed</h3>
          </div>
          <div className="feed-list">
            {threats.map((threat) => (
              <div key={threat.id} className={`feed-item ${threat.status === 'takedown_queued' ? 'critical' : ''}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                  <span style={{ fontWeight: 600, color: 'var(--text-main)', wordBreak: 'break-all' }}>{threat.url}</span>
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: '8px' }}>{threat.timestamp}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
                  <span style={{ color: 'var(--accent-blue)' }}>{threat.source}</span>
                  <span style={{ 
                    padding: '2px 8px', 
                    borderRadius: '4px', 
                    background: threat.status === 'poisoned' ? 'rgba(245, 175, 25, 0.2)' : 
                                threat.status === 'takedown_queued' ? 'rgba(255, 51, 102, 0.2)' : 'rgba(0, 210, 255, 0.2)',
                    color: threat.status === 'poisoned' ? '#f5af19' : 
                           threat.status === 'takedown_queued' ? 'var(--alert-red)' : 'var(--accent-blue)',
                    textTransform: 'uppercase',
                    fontSize: '0.7rem',
                    fontWeight: 'bold'
                  }}>
                    {threat.status.replace('_', ' ')}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
