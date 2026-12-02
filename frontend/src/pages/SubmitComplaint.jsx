import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const CATEGORIES = ['Road','Water','Electricity','Sanitation','Noise','Other'];

export default function SubmitComplaint() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    title:'', description:'', category:'Road',
    location_name:'', latitude:'', longitude:''
  });
  const [locationSearch, setLocationSearch] = useState('');
  const [locationResults, setLocationResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const searchLocation = async () => {
    if (!locationSearch) return;
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?q=${locationSearch}&format=json&limit=5`,
        { headers: { 'User-Agent': 'ComplaintApp' }}
      );
      const data = await res.json();
      setLocationResults(data);
    } catch { setError('Location search failed'); }
  };

  const selectLocation = (loc) => {
    setForm({
      ...form,
      location_name: loc.display_name,
      latitude: parseFloat(loc.lat),
      longitude: parseFloat(loc.lon)
    });
    setLocationResults([]);
    setLocationSearch(loc.display_name.split(',')[0]);
  };

  const submit = async () => {
    if (!form.title || !form.description || !form.latitude) {
      setError('Please fill all fields and select a location'); return;
    }
    setLoading(true);
    try {
      const { data } = await api.post('/complaints/', form);
      setLoading(false);
      setSuccess('Complaint submitted successfully!');
      setTimeout(() => navigate('/dashboard'), 2000);
      return;
    } catch(e) {
      setError(e.response?.data?.detail || 'Submission failed');
    }
    setLoading(false);
  };

  const inp = { display:'block', width:'100%', marginBottom:12,
    padding:10, borderRadius:6, border:'1px solid #ddd', fontSize:14,
    boxSizing:'border-box' };

  return (
    <div style={{ minHeight:'100vh', background:'#f8fafc', fontFamily:'sans-serif' }}>
      <div style={{ background:'#2563eb', padding:'14px 24px',
        display:'flex', alignItems:'center', gap:16 }}>
        <button onClick={() => navigate('/dashboard')}
          style={{ background:'transparent', border:'none',
            color:'#fff', fontSize:20, cursor:'pointer' }}>←</button>
        <h2 style={{ color:'#fff', margin:0 }}>Submit Complaint</h2>
      </div>

      <div style={{ maxWidth:600, margin:'30px auto', padding:'0 16px' }}>
        <div style={{ background:'#fff', borderRadius:12, padding:28,
          boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>

          <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>Title</label>
          <input name="title" placeholder="Brief title of the complaint"
            value={form.title} onChange={handle} style={inp}/>

          <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>Category</label>
          <select name="category" value={form.category} onChange={handle} style={inp}>
            {CATEGORIES.map(c => <option key={c}>{c}</option>)}
          </select>

          <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>
            Description (any language — Telugu, Hindi, English)
          </label>
          <textarea name="description" rows={4}
            placeholder="Describe the problem in detail..."
            value={form.description} onChange={handle}
            style={{ ...inp, resize:'vertical' }}/>

          <label style={{ fontSize:13, color:'#555', fontWeight:600 }}>Search Location</label>
          <div style={{ display:'flex', gap:8, marginBottom:8 }}>
            <input placeholder="Search area, landmark..."
              value={locationSearch}
              onChange={e => setLocationSearch(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && searchLocation()}
              style={{ ...inp, marginBottom:0, flex:1 }}/>
            <button onClick={searchLocation}
              style={{ padding:'10px 16px', background:'#2563eb', color:'#fff',
                border:'none', borderRadius:6, cursor:'pointer', whiteSpace:'nowrap' }}>
              Search
            </button>
          </div>

          {/* Location results dropdown */}
          {locationResults.length > 0 &&
            <div style={{ border:'1px solid #ddd', borderRadius:8,
              marginBottom:12, overflow:'hidden' }}>
              {locationResults.map((loc, i) => (
                <div key={i} onClick={() => selectLocation(loc)}
                  style={{ padding:'10px 14px', cursor:'pointer', fontSize:13,
                    borderBottom: i < locationResults.length-1 ? '1px solid #f1f5f9' : 'none',
                    background:'#fff' }}
                  onMouseEnter={e => e.target.style.background='#f1f5f9'}
                  onMouseLeave={e => e.target.style.background='#fff'}>
                  {loc.display_name}
                </div>
              ))}
            </div>
          }

          {/* Selected location display */}
          {form.latitude && (
            <div style={{ background:'#f0fdf4', border:'1px solid #bbf7d0',
              borderRadius:8, padding:'10px 14px', marginBottom:12, fontSize:13 }}>
              Selected: {form.location_name.substring(0, 60)}...
              <br/>
              <span style={{ color:'#888' }}>
                Lat: {form.latitude}, Lon: {form.longitude}
              </span>
            </div>
          )}

          {error && <p style={{ color:'red', fontSize:13 }}>{error}</p>}
          {success && <p style={{ color:'green', fontSize:13 }}>{success}</p>}

          <button onClick={submit} disabled={loading}
            style={{ width:'100%', padding:14, background: loading ? '#94a3b8' : '#2563eb',
              color:'#fff', border:'none', borderRadius:8,
              fontSize:15, cursor: loading ? 'not-allowed' : 'pointer', marginTop:8 }}>
            {loading ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </div>
    </div>
  );
}