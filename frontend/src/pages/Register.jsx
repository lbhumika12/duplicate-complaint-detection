import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Register() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name:'', email:'', password:'' });
  const [error, setError] = useState('');

  const handle = e => setForm({ ...form, [e.target.name]: e.target.value });

  const submit = async () => {
    try {
      const { data } = await api.post('/auth/register/email', form);
      login(data);
      navigate('/dashboard');
    } catch(e) {
      setError(e.response?.data?.detail || 'Registration failed');
    }
  };

  return (
    <div style={{ maxWidth:400, margin:'60px auto', padding:24, fontFamily:'sans-serif' }}>
      <h2>Create Account</h2>
      <input name="name" placeholder="Full Name" value={form.name} onChange={handle}
        style={{ display:'block', width:'100%', marginBottom:10, padding:10, borderRadius:6, border:'1px solid #ddd' }}/>
      <input name="email" placeholder="Email" value={form.email} onChange={handle}
        style={{ display:'block', width:'100%', marginBottom:10, padding:10, borderRadius:6, border:'1px solid #ddd' }}/>
      <input name="password" type="password" placeholder="Password" value={form.password} onChange={handle}
        style={{ display:'block', width:'100%', marginBottom:16, padding:10, borderRadius:6, border:'1px solid #ddd' }}/>
      <button onClick={submit}
        style={{ width:'100%', padding:12, background:'#2563eb', color:'#fff', border:'none', borderRadius:6, fontSize:15, cursor:'pointer' }}>
        Register
      </button>
      {error && <p style={{ color:'red', marginTop:10 }}>{error}</p>}
      <p style={{ marginTop:16 }}>Already have an account? <a href="/login">Login</a></p>
    </div>
  );
}