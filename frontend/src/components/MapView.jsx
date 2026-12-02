import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';

const SEVERITY_COLORS = { 1:'#16a34a', 2:'#f59e0b', 3:'#f97316', 4:'#dc2626' };

function FitBounds({ complaints }) {
  const map = useMap();
  if (complaints.length > 0) {
    const bounds = complaints.map(c => [c.latitude, c.longitude]);
    map.fitBounds(bounds, { padding: [40, 40] });
  }
  return null;
}

export default function MapView({ complaints }) {
  return (
    <MapContainer
      center={[17.385, 78.4867]}
      zoom={11}
      style={{ height: '480px', width: '100%', borderRadius: 12 }}
    >
      <TileLayer
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        attribution="© OpenStreetMap contributors"
      />
      {complaints.length > 0 && <FitBounds complaints={complaints} />}
      {complaints.map(c => (
        <CircleMarker
          key={c.id}
          center={[c.latitude, c.longitude]}
          radius={c.fake_score >= 50 ? 14 : 10}
          fillColor={SEVERITY_COLORS[c.severity] || '#3b82f6'}
          color={c.fake_score >= 50 ? '#dc2626' : '#fff'}
          weight={c.fake_score >= 50 ? 3 : 1}
          fillOpacity={0.85}
        >
          <Popup>
            <div style={{ minWidth: 200, fontFamily: 'sans-serif' }}>
              <strong style={{ fontSize: 14 }}>{c.title}</strong>
              <hr style={{ margin: '6px 0' }}/>
              <p style={{ margin: '3px 0', fontSize: 12 }}>
                Category: {c.category}
              </p>
              <p style={{ margin: '3px 0', fontSize: 12 }}>
                Location: {c.location_name?.substring(0, 40)}
              </p>
              <p style={{ margin: '3px 0', fontSize: 12 }}>
                Severity: {c.severity}/4
              </p>
              <p style={{ margin: '3px 0', fontSize: 12 }}>
                Status:
                <strong> {c.status?.replace('_', ' ')}</strong>
              </p>
              {c.fake_score >= 50 && (
                <p style={{ margin: '6px 0 0', fontSize: 12,
                  color: '#dc2626', fontWeight: 600 }}>
                  ⚠ Suspicious — Fake Score: {c.fake_score}%
                </p>
              )}
            </div>
          </Popup>
        </CircleMarker>
      ))}
    </MapContainer>
  );
}