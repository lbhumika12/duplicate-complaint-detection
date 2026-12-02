import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import MapView from '../components/MapView';
import AnalyticsCharts from '../components/AnalyticsCharts';

const STATUS_COLORS = {
  pending:'#f59e0b', in_review:'#3b82f6',
  in_progress:'#8b5cf6', resolved:'#16a34a',
  rejected:'#ef4444', fake:'#dc2626'
};
const ALL_STATUSES = ['pending','in_review','in_progress','resolved','rejected','fake'];

const LANGUAGE_NAMES = {
  en:'EN', hi:'HI', te:'TE', ta:'TA', mr:'MR',
  bn:'BN', gu:'GU', kn:'KN', ml:'ML', pa:'PA',
  so:'SO', ar:'AR', fr:'FR', de:'DE', es:'ES'
};

export default function AdminDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({});
  const [selected, setSelected] = useState(null);
  const [newStatus, setNewStatus] = useState('');
  const [note, setNote] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [updateMsg, setUpdateMsg] = useState('');
  const [activeTab, setActiveTab] = useState('complaints');

  const load = () => {
    const url = filterStatus ? `/admin/complaints?status=${filterStatus}` : '/admin/complaints';
    Promise.all([api.get(url), api.get('/admin/stats')])
      .then(([c, s]) => {
        setComplaints(c.data);
        setStats(s.data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filterStatus]);

  const updateStatus = async () => {
    if (!newStatus) return;
    try {
      await api.patch(`/admin/complaints/${selected.id}/status`, { status: newStatus, note });
      setUpdateMsg('Status updated successfully!');
      setSelected(null); setNote(''); setNewStatus('');
      load();
      setTimeout(() => setUpdateMsg(''), 3000);
    } catch(e) {
      setUpdateMsg('Update failed: ' + (e.response?.data?.detail || 'error'));
    }
  };

  const tabStyle = (t) => ({
    padding:'10px 24px', border:'none', cursor:'pointer',
    borderBottom: activeTab===t ? '3px solid #2563eb' : '3px solid transparent',
    background:'transparent', fontSize:14, fontWeight: activeTab===t ? 600 : 400,
    color: activeTab===t ? '#2563eb' : '#64748b'
  });

  return (
    <div style={{ minHeight:'100vh', background:'#f8fafc', fontFamily:'sans-serif' }}>
      <div style={{ background:'#1e293b', padding:'14px 24px',
        display:'flex', justifyContent:'space-between', alignItems:'center' }}>
        <h2 style={{ color:'#fff', margin:0 }}>Admin Dashboard</h2>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <span style={{ color:'#94a3b8', fontSize:14 }}>Admin: {user?.name}</span>
          <button onClick={() => { logout(); navigate('/login'); }}
            style={{ background:'transparent', border:'1px solid #475569',
              color:'#fff', padding:'6px 14px', borderRadius:6, cursor:'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      <div style={{ maxWidth:1200, margin:'0 auto', padding:24 }}>
        {/* Stats cards — now 8 cards */}
        <div style={{ display:'grid', gridTemplateColumns:'repeat(4,1fr)',
          gap:16, marginBottom:24 }}>
          {[
            { label:'Total',       value:stats.total,         color:'#2563eb' },
            { label:'Pending',     value:stats.pending,       color:'#f59e0b' },
            { label:'In Review',   value:stats.in_review,     color:'#3b82f6' },
            { label:'In Progress', value:stats.in_progress,   color:'#8b5cf6' },
            { label:'Resolved',    value:stats.resolved,      color:'#16a34a' },
            { label:'Rejected',    value:stats.rejected,      color:'#ef4444' },
            { label:'Fake',        value:stats.fake_detected, color:'#dc2626' },
            { label:'Suspicious',  value:stats.suspicious,    color:'#f97316' },
          ].map(s => (
            <div key={s.label} style={{ background:'#fff', borderRadius:10,
              padding:16, textAlign:'center',
              boxShadow:'0 1px 4px rgba(0,0,0,0.08)',
              borderTop:`4px solid ${s.color}` }}>
              <p style={{ margin:'0 0 4px', fontSize:26, fontWeight:700,
                color:s.color }}>{s.value ?? '...'}</p>
              <p style={{ margin:0, fontSize:12, color:'#64748b' }}>{s.label}</p>
            </div>
          ))}
        </div>

        <div style={{ display:'flex', justifyContent:'flex-end', marginBottom:16 }}>
          <button onClick={() => window.open('http://localhost:8000/admin/complaints/export')}
            style={{ background:'#16a34a', color:'#fff', border:'none',
              padding:'10px 20px', borderRadius:8, cursor:'pointer', fontSize:14 }}>
            Download CSV
          </button>
        </div>

        <div style={{ background:'#fff', borderRadius:12,
          boxShadow:'0 2px 8px rgba(0,0,0,0.08)', marginBottom:24 }}>
          <div style={{ display:'flex', borderBottom:'1px solid #e5e7eb', padding:'0 16px' }}>
            <button style={tabStyle('complaints')} onClick={() => setActiveTab('complaints')}>
              Complaints Table
            </button>
            <button style={tabStyle('map')} onClick={() => setActiveTab('map')}>
              Map View
            </button>
            <button style={tabStyle('analytics')} onClick={() => setActiveTab('analytics')}>
              Analytics
            </button>
          </div>

          <div style={{ padding:20 }}>
            {updateMsg && (
              <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0',
                borderRadius:8, padding:'10px 16px', marginBottom:16,
                color:'#15803d', fontSize:14 }}>{updateMsg}</div>
            )}

            {activeTab === 'complaints' && <>
              <div style={{ display:'flex', gap:8, marginBottom:20, flexWrap:'wrap' }}>
                <span style={{ fontSize:14, color:'#555', alignSelf:'center' }}>Filter:</span>
                {['', ...ALL_STATUSES].map(s => (
                  <button key={s} onClick={() => setFilterStatus(s)} style={{
                    padding:'6px 14px', borderRadius:20, border:'none',
                    cursor:'pointer', fontSize:13,
                    background: filterStatus===s ? '#2563eb' : '#e2e8f0',
                    color: filterStatus===s ? '#fff' : '#475569'
                  }}>
                    {s === '' ? 'All' : s.replace(/_/g,' ')}
                  </button>
                ))}
              </div>

              {loading ? <p>Loading...</p> : (
                <div style={{ overflowX:'auto' }}>
                  <table style={{ width:'100%', borderCollapse:'collapse' }}>
                    <thead>
                      <tr style={{ background:'#f8fafc' }}>
                        {['Title','Category','Location','Language',
                          'Severity','Reports','Fake Score','Status','Action'].map(h => (
                          <th key={h} style={{ padding:'12px 16px', textAlign:'left',
                            fontSize:13, color:'#64748b', fontWeight:600,
                            borderBottom:'1px solid #e5e7eb' }}>{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {complaints.map(c => (
                        <tr key={c.id} style={{ borderBottom:'1px solid #f1f5f9' }}
                          onMouseEnter={e => e.currentTarget.style.background='#f8fafc'}
                          onMouseLeave={e => e.currentTarget.style.background='#fff'}>
                          <td style={{ padding:'12px 16px', fontSize:14 }}>
                            <div style={{ fontWeight:600 }}>{c.title}</div>
                            <div style={{ fontSize:11, color:'#94a3b8', marginTop:2 }}>
                              {new Date(c.created_at).toLocaleDateString()}
                            </div>
                          </td>
                          <td style={{ padding:'12px 16px', fontSize:13, color:'#555' }}>
                            {c.category}
                          </td>
                          <td style={{ padding:'12px 16px', fontSize:12, color:'#555',
                            maxWidth:140, overflow:'hidden', textOverflow:'ellipsis',
                            whiteSpace:'nowrap' }}>
                            {c.location_name}
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{ background:'#eff6ff', color:'#2563eb',
                              padding:'2px 8px', borderRadius:10, fontSize:11, fontWeight:600 }}>
                              {LANGUAGE_NAMES[c.language?.toLowerCase()] || c.language?.toUpperCase() || 'EN'}
                            </span>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{
                              background: c.severity===4?'#fee2e2':c.severity===3?'#fef3c7':
                                c.severity===2?'#fff7ed':'#f0fdf4',
                              color: c.severity===4?'#dc2626':c.severity===3?'#d97706':
                                c.severity===2?'#ea580c':'#16a34a',
                              padding:'2px 10px', borderRadius:12, fontSize:12, fontWeight:600 }}>
                              {c.severity}/4
                            </span>
                          </td>
                          {/* Reports in cluster */}
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{
                              background: c.complaint_count > 1 ? '#eff6ff' : '#f1f5f9',
                              color: c.complaint_count > 1 ? '#2563eb' : '#94a3b8',
                              padding:'2px 10px', borderRadius:12, fontSize:12, fontWeight:600 }}>
                              {c.complaint_count} {c.complaint_count > 1 ? '👥' : ''}
                            </span>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{
                              background: c.fake_score>=50?'#fee2e2':'#f1f5f9',
                              color: c.fake_score>=50?'#dc2626':'#555',
                              padding:'2px 10px', borderRadius:12, fontSize:12, fontWeight:600 }}>
                              {c.fake_score}%
                            </span>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <span style={{
                              background: STATUS_COLORS[c.status]+'22',
                              color: STATUS_COLORS[c.status],
                              padding:'4px 10px', borderRadius:12, fontSize:12, fontWeight:600 }}>
                              {c.status?.replace(/_/g,' ')}
                            </span>
                          </td>
                          <td style={{ padding:'12px 16px' }}>
                            <button onClick={() => { setSelected(c); setNewStatus(c.status); }}
                              style={{ background:'#2563eb', color:'#fff', border:'none',
                                padding:'6px 12px', borderRadius:6, cursor:'pointer', fontSize:12 }}>
                              Update
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {complaints.length === 0 &&
                    <p style={{ textAlign:'center', padding:40, color:'#94a3b8' }}>
                      No complaints found
                    </p>
                  }
                </div>
              )}
            </>}

            {activeTab === 'map' && (
              <div>
                <div style={{ display:'flex', gap:16, marginBottom:16,
                  flexWrap:'wrap', fontSize:13 }}>
                  {[['#16a34a','Low severity'],['#f59e0b','Medium'],
                    ['#f97316','High'],['#dc2626','Critical / Suspicious']].map(([col,lbl]) => (
                    <span key={lbl} style={{ display:'flex', alignItems:'center', gap:6 }}>
                      <span style={{ width:12, height:12, borderRadius:'50%',
                        background:col, display:'inline-block' }}/> {lbl}
                    </span>
                  ))}
                </div>
                <MapView complaints={complaints.filter(c => c.latitude && c.longitude)} />
              </div>
            )}

            {activeTab === 'analytics' && (
              <AnalyticsCharts complaints={complaints} stats={stats} />
            )}
          </div>
        </div>
      </div>

      {selected && (
        <div style={{ position:'fixed', top:0, left:0, right:0, bottom:0,
          background:'rgba(0,0,0,0.5)', display:'flex', alignItems:'center',
          justifyContent:'center', zIndex:1000 }}>
          <div style={{ background:'#fff', borderRadius:12, padding:28,
            width:460, boxShadow:'0 20px 60px rgba(0,0,0,0.3)' }}>
            <h3 style={{ margin:'0 0 6px' }}>Update Status</h3>
            <p style={{ margin:'0 0 20px', color:'#666', fontSize:14 }}>{selected.title}</p>
            <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>New Status</label>
            <select value={newStatus} onChange={e => setNewStatus(e.target.value)}
              style={{ display:'block', width:'100%', padding:10, borderRadius:6,
                border:'1px solid #ddd', marginBottom:16, fontSize:14 }}>
              {ALL_STATUSES.map(s => (
                <option key={s} value={s}>{s.replace(/_/g,' ')}</option>
              ))}
            </select>
            <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>
              Note for user (optional)
            </label>
            <textarea rows={3} value={note} onChange={e => setNote(e.target.value)}
              placeholder="Add a note explaining the status change..."
              style={{ display:'block', width:'100%', padding:10, borderRadius:6,
                border:'1px solid #ddd', marginBottom:20, fontSize:14,
                resize:'vertical', boxSizing:'border-box' }}/>
            <div style={{ display:'flex', gap:10 }}>
              <button onClick={updateStatus}
                style={{ flex:1, padding:12, background:'#2563eb', color:'#fff',
                  border:'none', borderRadius:8, cursor:'pointer', fontSize:14 }}>
                Update Status
              </button>
              <button onClick={() => setSelected(null)}
                style={{ flex:1, padding:12, background:'#f1f5f9', color:'#555',
                  border:'none', borderRadius:8, cursor:'pointer', fontSize:14 }}>
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}