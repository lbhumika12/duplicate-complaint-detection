import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, PieChart, Pie, Cell, Legend, ResponsiveContainer
} from 'recharts';

const COLORS = ['#2563eb','#16a34a','#f59e0b','#dc2626','#8b5cf6','#06b6d4'];

export default function AnalyticsCharts({ complaints }) {
  // Category breakdown
  const categoryData = complaints.reduce((acc, c) => {
    const found = acc.find(x => x.name === c.category);
    if (found) found.count++;
    else acc.push({ name: c.category, count: 1 });
    return acc;
  }, []);

  // Status breakdown
  const statusData = complaints.reduce((acc, c) => {
    const found = acc.find(x => x.name === c.status);
    if (found) found.value++;
    else acc.push({ name: c.status?.replace('_',' '), value: 1 });
    return acc;
  }, []);

  // Severity breakdown
  const severityData = [1,2,3,4].map(s => ({
    name: `Severity ${s}`,
    count: complaints.filter(c => c.severity === s).length
  }));

  // Daily complaints (last 7 days)
  const dailyData = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    const dateStr = d.toLocaleDateString('en-US', { month:'short', day:'numeric' });
    const count = complaints.filter(c => {
      const cd = new Date(c.created_at);
      return cd.toDateString() === d.toDateString();
    }).length;
    return { date: dateStr, count };
  });

  return (
    <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr',
      gap:20, marginTop:24 }}>

      {/* Daily complaints */}
      <div style={{ background:'#fff', borderRadius:12, padding:20,
        boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>
        <h4 style={{ margin:'0 0 16px', color:'#1e293b' }}>
          Complaints — Last 7 Days
        </h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={dailyData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="date" tick={{ fontSize:11 }}/>
            <YAxis tick={{ fontSize:11 }}/>
            <Tooltip/>
            <Bar dataKey="count" fill="#2563eb" radius={[4,4,0,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Status pie */}
      <div style={{ background:'#fff', borderRadius:12, padding:20,
        boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>
        <h4 style={{ margin:'0 0 16px', color:'#1e293b' }}>Status Breakdown</h4>
        <ResponsiveContainer width="100%" height={200}>
          <PieChart>
            <Pie data={statusData} dataKey="value" nameKey="name"
              cx="50%" cy="50%" outerRadius={70} label>
              {statusData.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]}/>
              ))}
            </Pie>
            <Tooltip/>
            <Legend/>
          </PieChart>
        </ResponsiveContainer>
      </div>

      {/* Category bar */}
      <div style={{ background:'#fff', borderRadius:12, padding:20,
        boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>
        <h4 style={{ margin:'0 0 16px', color:'#1e293b' }}>By Category</h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={categoryData} layout="vertical">
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis type="number" tick={{ fontSize:11 }}/>
            <YAxis dataKey="name" type="category" tick={{ fontSize:11 }} width={80}/>
            <Tooltip/>
            <Bar dataKey="count" fill="#8b5cf6" radius={[0,4,4,0]}/>
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Severity bar */}
      <div style={{ background:'#fff', borderRadius:12, padding:20,
        boxShadow:'0 2px 8px rgba(0,0,0,0.08)' }}>
        <h4 style={{ margin:'0 0 16px', color:'#1e293b' }}>By Severity</h4>
        <ResponsiveContainer width="100%" height={200}>
          <BarChart data={severityData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9"/>
            <XAxis dataKey="name" tick={{ fontSize:11 }}/>
            <YAxis tick={{ fontSize:11 }}/>
            <Tooltip/>
            <Bar dataKey="count" radius={[4,4,0,0]}>
              {severityData.map((_, i) => (
                <Cell key={i}
                  fill={['#16a34a','#f59e0b','#f97316','#dc2626'][i]}/>
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}