import { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import BroadcasterPage from './pages/BroadcasterPage';
import ViewerPage from './pages/ViewerPage';
import StreamListPage from './pages/StreamListPage';

function App() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shopId = params.get('shop_id');
    if (shopId) {
      document.cookie = `shop_id=${encodeURIComponent(shopId)}; path=/; max-age=86400`;
    }
  }, []);

  return (
    <BrowserRouter basename="/livestream">
      <Routes>
        <Route path="/broadcast" element={<BroadcasterPage />} />
        <Route path="/watch" element={<StreamListPage />} />
        <Route path="/watch/:roomId" element={<ViewerPage />} />
        <Route
          path="/"
          element={
            <div style={{
              minHeight: '100vh',
              background: '#f0f0f3',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
            }}>
              <div style={{
                background: '#ffffff',
                borderRadius: '20px',
                boxShadow: '0 4px 32px rgba(0,0,0,0.10)',
                padding: '48px 40px 40px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                width: '340px',
                gap: '16px',
              }}>
                {/* Camera icon */}
                <div style={{
                  width: '64px',
                  height: '64px',
                  borderRadius: '16px',
                  background: '#ededf8',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: '4px',
                }}>
                  <svg width="30" height="30" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M15 10.5L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 13.5V10.5z" fill="#5b5fc7"/>
                    <rect x="3" y="7" width="13" height="10" rx="2" fill="#5b5fc7"/>
                  </svg>
                </div>

                {/* Heading */}
                <h2 style={{
                  margin: 0,
                  fontSize: '22px',
                  fontWeight: '700',
                  color: '#111111',
                  textAlign: 'center',
                }}>Ready to go Live?</h2>

                {/* Subtitle */}
                <p style={{
                  margin: 0,
                  fontSize: '14px',
                  color: '#888888',
                  textAlign: 'center',
                  lineHeight: '1.6',
                }}>
                  Connect with your customers in real-time and<br />showcase your latest products.
                </p>

                {/* Button */}
                <Link to="/broadcast" style={{ width: '100%', textDecoration: 'none', marginTop: '8px' }}>
                  <button style={{
                    width: '100%',
                    padding: '14px 0',
                    background: '#111111',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '50px',
                    fontSize: '15px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    letterSpacing: '0.01em',
                  }}>
                    Start New Broadcast
                  </button>
                </Link>
              </div>
            </div>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
