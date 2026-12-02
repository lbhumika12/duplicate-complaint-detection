import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

const STATUS_COLORS = {
  pending:     '#f59e0b',
  in_review:   '#3b82f6',
  in_progress: '#8b5cf6',
  resolved:    '#16a34a',
  rejected:    '#ef4444',
  fake:        '#dc2626'
};

export default function UserDashboard() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [complaints, setComplaints]     = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showNotifs, setShowNotifs]     = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/complaints/my'),
      api.get('/complaints/notifications')
    ]).then(([c, n]) => {
      setComplaints(c.data);
      setNotifications(n.data);
      setLoading(false);
    }).catch(err => {
      console.error(err);
      setLoading(false);
    });
  }, []);

  const unread = notifications.filter(n => !n.is_read).length;

  return (
    <div style={{ minHeight:'100vh', background:'#f8fafc', fontFamily:'sans-serif' }}>

      {/* Navbar */}
      <div style={{ background:'#2563eb', padding:'14px 24px', display:'flex',
        justifyContent:'space-between', alignItems:'center' }}>
        <h2 style={{ color:'#fff', margin:0 }}>Complaint Portal</h2>
        <div style={{ display:'flex', alignItems:'center', gap:16 }}>
          <span style={{ color:'#fff', fontSize:14 }}>Hello, {user?.name}</span>

          {/* Notification bell */}
          <div style={{ position:'relative', cursor:'pointer' }}
            onClick={() => setShowNotifs(!showNotifs)}>
            <span style={{ color:'#fff', fontSize:20 }}>🔔</span>
            {unread > 0 &&
              <span style={{ position:'absolute', top:-6, right:-6,
                background:'#ef4444', color:'#fff', borderRadius:'50%',
                width:18, height:18, display:'flex', alignItems:'center',
                justifyContent:'center', fontSize:11, fontWeight:700 }}>
                {unread}
              </span>
            }
          </div>

          <button onClick={() => { logout(); navigate('/login'); }}
            style={{ background:'transparent', border:'1px solid #fff',
              color:'#fff', padding:'6px 14px', borderRadius:6, cursor:'pointer' }}>
            Logout
          </button>
        </div>
      </div>

      {/* Notifications dropdown */}
      {showNotifs && (
        <div style={{ position:'fixed', top:56, right:24, width:340,
          background:'#fff', borderRadius:12,
          boxShadow:'0 8px 30px rgba(0,0,0,0.15)',
          zIndex:999, maxHeight:400, overflowY:'auto' }}>
          <div style={{ padding:'14px 16px', borderBottom:'1px solid #e5e7eb',
            display:'flex', justifyContent:'space-between', alignItems:'center' }}>
            <strong style={{ fontSize:14 }}>Notifications</strong>
            <span style={{ fontSize:12, color:'#2563eb', cursor:'pointer' }}
              onClick={() => setShowNotifs(false)}>Close</span>
          </div>
          {notifications.length === 0
            ? <p style={{ padding:20, color:'#94a3b8', fontSize:13,
                textAlign:'center' }}>No notifications yet</p>
            : notifications.map(n => (
              <div key={n.id} style={{ padding:'12px 16px',
                borderBottom:'1px solid #f1f5f9',
                background: n.is_read ? '#fff' : '#eff6ff' }}>
                <p style={{ margin:0, fontSize:13, color:'#1e293b' }}>
                  {n.message}
                </p>
                <p style={{ margin:'4px 0 0', fontSize:11, color:'#94a3b8' }}>
                  {new Date(n.created_at).toLocaleString()}
                </p>
              </div>
            ))
          }
        </div>
      )}

      <div style={{ maxWidth:900, margin:'30px auto', padding:'0 16px' }}>

        {/* Header */}
        <div style={{ display:'flex', justifyContent:'space-between',
          alignItems:'center', marginBottom:24 }}>
          <h3 style={{ margin:0 }}>My Complaints ({complaints.length})</h3>
          <button onClick={() => navigate('/submit')}
            style={{ background:'#2563eb', color:'#fff', border:'none',
              padding:'10px 20px', borderRadius:8, cursor:'pointer', fontSize:14 }}>
            + Submit New Complaint
          </button>
        </div>

        {/* Unread notifications banner */}
        {notifications.filter(n => !n.is_read).map(n => (
          <div key={n.id} style={{ background:'#eff6ff',
            border:'1px solid #bfdbfe', borderRadius:8,
            padding:'10px 16px', marginBottom:10, fontSize:14,
            color:'#1e40af' }}>
            {n.message}
          </div>
        ))}

        {/* Complaints list */}
        {loading
          ? <p style={{ textAlign:'center', color:'#94a3b8' }}>Loading...</p>
          : complaints.length === 0
            ? <div style={{ textAlign:'center', padding:60, color:'#888' }}>
                <p style={{ fontSize:18, marginBottom:16 }}>No complaints yet</p>
                <button onClick={() => navigate('/submit')}
                  style={{ background:'#2563eb', color:'#fff', border:'none',
                    padding:'12px 24px', borderRadius:8, cursor:'pointer',
                    fontSize:14 }}>
                  Submit your first complaint
                </button>
              </div>
            : complaints.map(c => (
              <div key={c.id} style={{ background:'#fff', borderRadius:10,
                padding:20, marginBottom:14,
                boxShadow:'0 1px 4px rgba(0,0,0,0.08)',
                border:'1px solid #e5e7eb' }}>
                <div style={{ display:'flex', justifyContent:'space-between',
                  alignItems:'flex-start' }}>
                  <div style={{ flex:1 }}>
                    <h4 style={{ margin:'0 0 4px', fontSize:16 }}>{c.title}</h4>
                    <p style={{ margin:'0 0 4px', color:'#666', fontSize:13 }}>
                      {c.location_name?.substring(0, 60)}
                    </p>
                    <p style={{ margin:'0 0 4px', color:'#888', fontSize:12 }}>
                      Category: {c.category}
                    </p>
                    <p style={{ margin:0, fontSize:12, color:'#999' }}>
                      Submitted: {new Date(c.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div style={{ display:'flex', flexDirection:'column',
                    alignItems:'flex-end', gap:6, marginLeft:16 }}>
                    <span style={{
                      background: STATUS_COLORS[c.status] + '22',
                      color: STATUS_COLORS[c.status],
                      padding:'4px 12px', borderRadius:20,
                      fontSize:12, fontWeight:600 }}>
                      {c.status?.replace('_',' ').toUpperCase()}
                    </span>
                    <span style={{ background:'#f3f4f6', padding:'2px 10px',
                      borderRadius:12, fontSize:11, color:'#555' }}>
                      Severity: {c.severity}/4
                    </span>
                    {c.is_fake &&
                      <span style={{ background:'#fee2e2', color:'#dc2626',
                        padding:'2px 10px', borderRadius:12, fontSize:11,
                        fontWeight:600 }}>
                        Flagged as Fake
                      </span>
                    }
                  </div>
                </div>
                <button onClick={() => navigate(`/track/${c.id}`)}
                  style={{ marginTop:14, background:'transparent',
                    border:'1px solid #2563eb', color:'#2563eb',
                    padding:'7px 18px', borderRadius:6,
                    cursor:'pointer', fontSize:13 }}>
                  Track Progress →
                </button>
              </div>
            ))
        }
      </div>
    </div>
  );
}