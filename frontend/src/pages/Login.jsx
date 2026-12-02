import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [tab, setTab]         = useState('email');
  const [email, setEmail]     = useState('');
  const [password, setPass]   = useState('');
  const [phone, setPhone]     = useState('');
  const [otp, setOtp]         = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [error, setError]     = useState('');

  const handleEmail = async () => {
    try {
      const { data } = await api.post('/auth/login/email', { email, password });
      login(data);
      navigate(data.role === 'admin' ? '/admin' : '/dashboard');
    } catch { setError('Invalid email or password'); }
  };

  const handleOTPRequest = async () => {
    try {
      await api.post('/auth/otp/request', { phone });
      setOtpSent(true);
    } catch { setError('Failed to send OTP'); }
  };

  const handleOTPVerify = async () => {
    try {
      const { data } = await api.post('/auth/otp/verify', { phone, otp });
      login(data);
      navigate(data.role === 'admin' ? '/admin' : '/dashboard');
    } catch { setError('Invalid OTP'); }
  };

  const inp = {
    display:'block', width:'100%', marginBottom:10,
    padding:10, borderRadius:6, border:'1px solid #ddd',
    fontSize:14, boxSizing:'border-box'
  };
  const btn = (bg) => ({
    width:'100%', padding:12, background:bg,
    color:'#fff', border:'none', borderRadius:6,
    fontSize:15, cursor:'pointer'
  });

  return (
    <div style={{ minHeight:'100vh', background:'#f1f5f9',
      display:'flex', alignItems:'center',
      justifyContent:'center', fontFamily:'sans-serif' }}>
      <div style={{ background:'#fff', borderRadius:12, padding:32,
        width:400, boxShadow:'0 4px 20px rgba(0,0,0,0.1)' }}>

        <h2 style={{ textAlign:'center', marginBottom:24, color:'#1e293b' }}>
          Complaint Portal Login
        </h2>

        {/* Tabs */}
        <div style={{ display:'flex', gap:8, marginBottom:20 }}>
          {['email','otp'].map(t => (
            <button key={t} onClick={() => setTab(t)} style={{
              flex:1, padding:8, borderRadius:6,
              cursor:'pointer', fontSize:13,
              background: tab===t ? '#2563eb' : '#f1f5f9',
              color:      tab===t ? '#fff'    : '#555',
              border:     tab===t ? 'none'    : '1px solid #ddd'
            }}>
              {t === 'email' ? 'Email & Password' : 'OTP / Phone'}
            </button>
          ))}
        </div>

        {/* Email login */}
        {tab === 'email' && <>
          <input
            placeholder="Email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleEmail()}
            style={inp}
          />
          <input
            placeholder="Password"
            type="password"
            value={password}
            onChange={e => setPass(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleEmail()}
            style={inp}
          />
          <button onClick={handleEmail} style={btn('#2563eb')}>
            Login
          </button>
        </>}

        {/* OTP login */}
        {tab === 'otp' && <>
          <input
            placeholder="+91 Phone number"
            value={phone}
            onChange={e => setPhone(e.target.value)}
            style={inp}
          />
          {!otpSent
            ? <button onClick={handleOTPRequest} style={btn('#2563eb')}>
                Send OTP
              </button>
            : <>
                <input
                  placeholder="Enter 6-digit OTP"
                  value={otp}
                  onChange={e => setOtp(e.target.value)}
                  style={inp}
                />
                <button onClick={handleOTPVerify} style={btn('#16a34a')}>
                  Verify OTP
                </button>
              </>
          }
        </>}

        {error &&
          <p style={{ color:'red', marginTop:10, fontSize:13 }}>{error}</p>
        }

        <p style={{ marginTop:16, textAlign:'center', fontSize:13 }}>
          No account?{' '}
          <a href="/register" style={{ color:'#2563eb' }}>Register here</a>
        </p>
      </div>
    </div>
  );
}