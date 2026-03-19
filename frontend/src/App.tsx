import { useState, useEffect } from 'react';
import { Shield, Activity, Target, Zap, AlertTriangle, Crosshair, Radar } from 'lucide-react';

interface ThreatRecord {
  id: string;
  url: string;
  domain: string;
  source: string;
  timestamp: string;
  status: 'poisoned' | 'takedown_queued' | 'pending';
}

function App() {
  const [threats, setThreats] = useState<ThreatRecord[]>([]);
  const [stats, setStats] = useState({ total: 0, pending: 0, poisoned: 0, takedown: 0 });
  const [isScanning, setIsScanning] = useState(false);
  const [filterSource, setFilterSource] = useState<string>('All');

  const API_BASE_URL = 'https://cyberaegis-backend.n33d2know.workers.dev';

  const fetchLiveData = async () => {
    try {
      const threatRes = await fetch(`${API_BASE_URL}/api/threats`);
      if (threatRes.ok) {
        const data = await threatRes.json();
        if (data.success && data.threats) setThreats(data.threats);
      }
      
      const statRes = await fetch(`${API_BASE_URL}/api/stats`);
      if (statRes.ok) {
        const data = await statRes.json();
        if (data.success && data.stats) {
          let tCount = 0, pCount = 0, poisonCount = 0, tdCount = 0;
          data.stats.forEach((item: any) => {
            tCount += item.count;
            if(item.status === 'pending') pCount = item.count;
            if(item.status === 'poisoned') poisonCount = item.count;
            if(item.status === 'takedown_queued') tdCount = item.count;
          });
          setStats({ total: tCount, pending: pCount, poisoned: poisonCount, takedown: tdCount });
        }
      }
    } catch (error) {
      console.error('Connection error', error);
    }
  };

  useEffect(() => {
    fetchLiveData();
    const poller = setInterval(fetchLiveData, 10000);
    return () => clearInterval(poller);
  }, []);

  const handleOsintScan = async () => {
    setIsScanning(true);
    try {
      await fetch(`${API_BASE_URL}/api/run-osint`, { method: 'POST' });
      fetchLiveData(); // Refresh list immediately after fetching
    } catch (e) {
      console.error(e);
    }
    setIsScanning(false);
  };

  const executeAction = async (id: string, url: string, domain: string, action: 'poison' | 'takedown') => {
    try {
      await fetch(`${API_BASE_URL}/api/execute`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, url, domain, action })
      });
      fetchLiveData(); // Refresh to hide the button
    } catch (e) { console.error(e); }
  };

  const filteredThreats = threats.filter(t => {
    if (filterSource === 'All') return true;
    if (filterSource === 'Telegram' && t.source.includes('Telegram')) return true;
    if (filterSource === 'OSINT' && (t.source.includes('OSINT') || t.source.includes('Apify'))) return true;
    if (filterSource === 'Ads' && t.source.includes('Ads')) return true;
    if (filterSource === 'Dorks' && t.source.includes('Dork')) return true;
    if (filterSource === 'CT Logs' && t.source.includes('Certificate')) return true;
    return false;
  });

  return (
    <div className="app-container">
      {/* Header */}
      <header className="header glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0 }}>
        <div className="logo-container">
          <div className="logo-icon"><Shield color="white" size={24} /></div>
          <div className="logo-text text-gradient">CyberAegis</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--text-muted)' }}>
          <Activity size={18} />
          <span>System Status: <span style={{ color: '#00ff88' }}>Live Intelligence Active</span></span>
        </div>
      </header>

      <main className="dashboard-grid">
        {/* OSINT Scanner Control */}
        <div className="glass-panel" style={{ gridColumn: 'span 12', padding: '2rem', display: 'flex', gap: '2rem', alignItems: 'center', flexWrap: 'wrap', border: '1px solid rgba(0, 210, 255, 0.3)' }}>
          <Radar color="var(--accent-blue)" size={48} />
          <div style={{ flex: '1 1 300px' }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontFamily: 'Outfit', color: 'var(--accent-blue)' }}>Global Intelligence Auto-Scanner</h3>
            <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '0.95rem', marginTop: '6px' }}>
              Klik tombol di samping untuk melepaskan jaring Scraper ke database keamanan global. Agen OSINT akan mencari URL *phishing* atau *scam* sesungguhnya dan menariknya ke sistem secara *real-time*.
            </p>
          </div>
          <button 
              onClick={handleOsintScan}
              disabled={isScanning}
              style={{ 
                background: isScanning ? '#333' : 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))', 
                color: isScanning ? '#888' : '#fff', 
                padding: '16px 32px', 
                borderRadius: '12px', 
                border: 'none', 
                fontWeight: 'bold', 
                fontSize: '1.1rem', 
                cursor: isScanning ? 'wait' : 'pointer', 
                transition: 'all 0.3s', 
                boxShadow: isScanning ? 'none' : '0 8px 24px rgba(0, 210, 255, 0.4)' 
              }}>
              {isScanning ? '📡 MENGHUBUNGI SATELIT OSINT...' : '🚀 JALANKAN AUTO-SCANNER'}
          </button>
        </div>

        {/* Metrics Row */}
        <div className="metrics-row" style={{ gridColumn: 'span 12', display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><Target size={16} style={{marginRight: '8px', display: 'inline'}}/> Threats Detected</span>
            <span className="metric-value text-gradient">{stats.total}</span>
          </div>
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><AlertTriangle size={16} style={{marginRight: '8px', display: 'inline'}}/> Pending Review</span>
            <span className="metric-value">{stats.pending}</span>
          </div>
          <div className="metric-card glass-panel" style={{ borderColor: 'rgba(58, 123, 213, 0.3)' }}>
            <span className="metric-title flex items-center"><Crosshair size={16} style={{marginRight: '8px', display: 'inline'}}/> Poisoned (Defense)</span>
            <span className="metric-value text-gradient" style={{ backgroundImage: 'linear-gradient(135deg, #f12711, #f5af19)' }}>{stats.poisoned}</span>
          </div>
          <div className="metric-card glass-panel">
            <span className="metric-title flex items-center"><Zap size={16} style={{marginRight: '8px', display: 'inline'}}/> Automated Takedown</span>
            <span className="metric-value" style={{ color: 'var(--alert-red)' }}>{stats.takedown}</span>
          </div>
        </div>

        {/* Global Map Area */}
        <div className="main-chart glass-panel" style={{ gridColumn: 'span 7' }}>
          <h2 style={{ marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '1rem', textTransform: 'uppercase', letterSpacing: '2px' }}>Threat Vector Radar</h2>
          <div className="radar-bg"><div className="radar-sweep"></div></div>
        </div>

        {/* Live Attack Feed */}
        <div className="live-feed glass-panel" style={{ gridColumn: 'span 5' }}>
          <div className="feed-title">
            <div className="live-indicator"></div>
            <h3>Real-Time Control Panel</h3>
          </div>

          {/* Source Filters Widget */}
          <div style={{ display: 'flex', gap: '8px', padding: '0 1rem 1rem 1rem', overflowX: 'auto', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
            {['All', 'Telegram', 'OSINT', 'Ads', 'Dorks', 'CT Logs'].map(src => (
              <button
                key={src}
                onClick={() => setFilterSource(src)}
                style={{
                  background: filterSource === src ? 'rgba(0, 210, 255, 0.2)' : 'transparent',
                  color: filterSource === src ? 'var(--accent-blue)' : 'var(--text-muted)',
                  border: `1px solid ${filterSource === src ? 'var(--accent-blue)' : 'rgba(255,255,255,0.1)'}`,
                  padding: '4px 12px',
                  borderRadius: '16px',
                  fontSize: '0.8rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.2s'
                }}
              >
                {src}
              </button>
            ))}
          </div>

          <div className="feed-list">
            {filteredThreats.length === 0 ? (
              <div style={{ color: 'var(--text-muted)', textAlign: 'center', marginTop: '2rem' }}>Tidak ada data infiltrasi untuk kategori: {filterSource}</div>
            ) : (
              filteredThreats.map((threat) => (
                <div key={threat.id} className={`feed-item ${threat.status === 'takedown_queued' ? 'critical' : ''}`}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px' }}>
                    <span style={{ fontWeight: 600, color: 'var(--text-main)', wordBreak: 'break-all' }}>{threat.url}</span>
                    <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', marginLeft: '8px' }}>
                      {new Date(threat.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                  
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '8px' }}>
                    <span style={{ color: 'var(--accent-blue)' }}>{threat.source}</span>
                    <span style={{ 
                      padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase', fontSize: '0.7rem', fontWeight: 'bold',
                      background: threat.status === 'poisoned' ? 'rgba(245, 175, 25, 0.2)' : threat.status === 'takedown_queued' ? 'rgba(255, 51, 102, 0.2)' : 'rgba(0, 210, 255, 0.2)',
                      color: threat.status === 'poisoned' ? '#f5af19' : threat.status === 'takedown_queued' ? 'var(--alert-red)' : 'var(--accent-blue)'
                    }}>
                      {threat.status}
                    </span>
                  </div>

                  {/* Manual Controls */}
                  {threat.status === 'pending' && (
                    <div style={{ display: 'flex', gap: '8px', paddingTop: '8px', borderTop: '1px solid rgba(255,255,255,0.05)' }}>
                      <button 
                        onClick={() => executeAction(threat.id, threat.url, threat.domain, 'poison')} 
                        style={{ flex: 1, fontSize: '0.8rem', padding: '6px', borderRadius: '4px', border: '1px solid rgba(245, 175, 25, 0.5)', background: 'rgba(245, 175, 25, 0.1)', color: '#f5af19', cursor: 'pointer', transition: 'background 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.background = 'rgba(245, 175, 25, 0.3)'}
                        onMouseOut={(e) => e.currentTarget.style.background = 'rgba(245, 175, 25, 0.1)'}
                      >
                        🔥 Poison DB
                      </button>
                      <button 
                        onClick={() => executeAction(threat.id, threat.url, threat.domain, 'takedown')} 
                        style={{ flex: 1, fontSize: '0.8rem', padding: '6px', borderRadius: '4px', border: '1px solid rgba(255, 51, 102, 0.5)', background: 'rgba(255, 51, 102, 0.1)', color: 'var(--alert-red)', cursor: 'pointer', transition: 'background 0.2s' }}
                        onMouseOver={(e) => e.currentTarget.style.background = 'rgba(255, 51, 102, 0.3)'}
                        onMouseOut={(e) => e.currentTarget.style.background = 'rgba(255, 51, 102, 0.1)'}
                      >
                        ⚡ Takedown
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default App;
