import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

const STEPS = ['pending','in_review','in_progress','resolved'];
const COLORS = {
  pending:'#f59e0b', in_review:'#3b82f6',
  in_progress:'#8b5cf6', resolved:'#16a34a',
  rejected:'#ef4444', fake:'#dc2626'
};

export default function TrackComplaint() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get(`/complaints/${id}/track`).then(r => setData(r.data));
  }, [id]);

  if (!data) return (
    <div style={{ display:'flex', alignItems:'center', justifyContent:'center',
      minHeight:'100vh', fontFamily:'sans-serif' }}>Loading...</div>
  );

  const stepIdx = STEPS.indexOf(data.status);

  return (
    <div style={{ minHeight:'100vh', background:'#f8fafc', fontFamily:'sans-serif' }}>
      <div style={{ background:'#2563eb', padding:'14px 24px',
        display:'flex', alignItems:'center', gap:16 }}>
        <button onClick={() => navigate('/dashboard')}
          style={{ background:'transparent', border:'none',
            color:'#fff', fontSize:20, cursor:'pointer' }}>←</button>
        <h2 style={{ color:'#fff', margin:0 }}>Track Complaint</h2>
      </div>

      <div style={{ maxWidth:700, margin:'30px auto', padding:'0 16px' }}>
        {/* Complaint info */}
        <div style={{ background:'#fff', borderRadius:12, padding:24,
          boxShadow:'0 2px 8px rgba(0,0,0,0.08)', marginBottom:20 }}>
          <h3 style={{ margin:'0 0 8px' }}>{data.title}</h3>
          <p style={{ margin:'0 0 4px', color:'#666', fontSize:14 }}>{data.location_name}</p>
          <p style={{ margin:'0 0 12px', color:'#888', fontSize:13 }}>{data.description}</p>
          <div style={{ display:'flex', gap:10, flexWrap:'wrap' }}>
            <span style={{ background: COLORS[data.status]+'22',
              color: COLORS[data.status], padding:'4px 14px',
              borderRadius:20, fontSize:13, fontWeight:600 }}>
              {data.status.replace('_',' ').toUpperCase()}
            </span>
            <span style={{ background:'#f1f5f9', padding:'4px 14px',
              borderRadius:20, fontSize:13, color:'#555' }}>
              Severity: {data.severity}/4
            </span>
            {data.language && (
              <span style={{ background:'#eff6ff', padding:'4px 14px',
                borderRadius:20, fontSize:13, color:'#2563eb' }}>
                Language: {data.language}
              </span>
            )}
          </div>
        </div>

        {/* Progress steps */}
        <div style={{ background:'#fff', borderRadius:12, padding:28,
          boxShadow:'0 2px 8px rgba(0,0,0,0.08)', marginBottom:20 }}>
          <h4 style={{ margin:'0 0 24px' }}>Progress</h4>
          <div style={{ display:'flex', alignItems:'center', marginBottom:8 }}>
            {STEPS.map((step, i) => (
              <div key={step} style={{ display:'flex', alignItems:'center',
                flex: i < STEPS.length-1 ? 1 : 'none' }}>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
                  <div style={{
                    width:40, height:40, borderRadius:'50%',
                    background: i <= stepIdx ? COLORS[step] : '#e5e7eb',
                    display:'flex', alignItems:'center', justifyContent:'center',
                    color:'#fff', fontWeight:700, fontSize:14,
                    border: i === stepIdx ? `3px solid ${COLORS[step]}` : 'none',
                    boxSizing:'border-box'
                  }}>
                    {i < stepIdx ? '✓' : i+1}
                  </div>
                </div>
                {i < STEPS.length-1 &&
                  <div style={{ flex:1, height:4, margin:'0 4px',
                    background: i < stepIdx ? '#16a34a' : '#e5e7eb',
                    borderRadius:2 }}/>
                }
              </div>
            ))}
          </div>
          <div style={{ display:'flex', justifyContent:'space-between', marginTop:8 }}>
            {STEPS.map((s,i) => (
              <span key={s} style={{ fontSize:11, textAlign:'center',
                color: i<=stepIdx ? '#1e293b' : '#94a3b8',
                fontWeight: i===stepIdx ? 700 : 400, flex:1 }}>
                {s.replace('_',' ')}
              </span>
            ))}
          </div>
        </div>

        {/* Admin notes */}
        {data.admin_notes && (
          <div style={{ background:'#eff6ff', border:'1px solid #bfdbfe',
            borderRadius:12, padding:16, marginBottom:20 }}>
            <strong style={{ fontSize:13 }}>Admin Note:</strong>
            <p style={{ margin:'6px 0 0', fontSize:14, color:'#1e40af' }}>{data.admin_notes}</p>
          </div>
        )}

        {/* Timeline history */}
        <div style={{ background:'#fff', borderRadius:12, padding:24,
          boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>
          <h4 style={{ margin:'0 0 20px' }}>Update History</h4>
          {data.history.length === 0
            ? <p style={{ color:'#94a3b8', fontSize:14 }}>No updates yet. Check back later.</p>
            : data.history.map((h, i) => (
              <div key={i} style={{ display:'flex', gap:16, marginBottom:20 }}>
                <div style={{ display:'flex', flexDirection:'column', alignItems:'center' }}>
                  <div style={{ width:12, height:12, borderRadius:'50%',
                    background: COLORS[h.new_status] || '#94a3b8', flexShrink:0 }}/>
                  {i < data.history.length-1 &&
                    <div style={{ width:2, flex:1, background:'#e5e7eb', marginTop:4 }}/>
                  }
                </div>
                <div style={{ paddingBottom:16 }}>
                  <p style={{ margin:'0 0 2px', fontSize:12, color:'#94a3b8' }}>
                    {new Date(h.at).toLocaleString()}
                  </p>
                  <p style={{ margin:'0 0 4px', fontSize:14, fontWeight:600 }}>
                    <span style={{ color:'#94a3b8' }}>{h.old_status}</span>
                    {' → '}
                    <span style={{ color: COLORS[h.new_status] }}>
                      {h.new_status?.replace('_',' ')}
                    </span>
                  </p>
                  {h.note && (
                    <p style={{ margin:0, fontSize:13, color:'#555',
                      background:'#f8fafc', padding:'6px 10px', borderRadius:6 }}>
                      {h.note}
                    </p>
                  )}
                </div>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  );
}