import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getActiveStreams, type ActiveStream } from '../api/livestream';

const StreamListPage = () => {
  const navigate = useNavigate();
  const [streams, setStreams] = useState<ActiveStream[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchStreams = () => {
    getActiveStreams()
      .then((data) => {
        setStreams(data ?? []);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  };

  useEffect(() => {
    fetchStreams();
    const id = setInterval(fetchStreams, 10000);
    return () => clearInterval(id);
  }, []);

  return (
    <div
      style={{
        minHeight: '100vh',
        background: '#f0f0f3',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        padding: '40px 24px',
      }}
    >
      <div style={{ maxWidth: '640px', margin: '0 auto' }}>
        <h1
          style={{
            fontSize: '26px',
            fontWeight: 700,
            color: '#111',
            margin: '0 0 8px',
          }}
        >
          Live Streams
        </h1>
        <p style={{ fontSize: '14px', color: '#888', margin: '0 0 32px' }}>
          Join an active broadcast below.
        </p>

        {loading ? (
          <div style={{ color: '#888', fontSize: '15px', textAlign: 'center', paddingTop: '60px' }}>
            Loading...
          </div>
        ) : streams.length === 0 ? (
          <div
            style={{
              background: '#fff',
              borderRadius: '16px',
              padding: '48px 32px',
              textAlign: 'center',
              boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
            }}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '16px',
                background: '#ededf8',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 16px',
              }}
            >
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
                <path d="M15 10.5L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 13.5V10.5z" fill="#5b5fc7"/>
                <rect x="3" y="7" width="13" height="10" rx="2" fill="#5b5fc7"/>
              </svg>
            </div>
            <p style={{ fontSize: '16px', fontWeight: 600, color: '#333', margin: '0 0 8px' }}>
              No active livestreams right now.
            </p>
            <p style={{ fontSize: '14px', color: '#888', margin: 0 }}>Check back soon.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {streams.map((stream) => (
              <div
                key={stream.roomName}
                style={{
                  background: '#fff',
                  borderRadius: '16px',
                  padding: '20px 24px',
                  boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '16px',
                }}
              >
                <div
                  style={{
                    width: '48px',
                    height: '48px',
                    borderRadius: '12px',
                    background: stream.source === 'youtube' ? '#fee2e2'
                      : stream.source === 'twitch' ? '#ededf8'
                      : stream.source === 'facebook' ? '#dbeafe'
                      : stream.source === 'other' ? '#f3f4f6'
                      : '#ededf8',
                    flexShrink: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {stream.source === 'youtube' ? (
                    <span style={{ color: '#dc2626', fontWeight: 700, fontSize: '13px' }}>YT</span>
                  ) : stream.source === 'twitch' ? (
                    <span style={{ color: '#7c3aed', fontWeight: 700, fontSize: '13px' }}>TW</span>
                  ) : stream.source === 'facebook' ? (
                    <span style={{ color: '#1d4ed8', fontWeight: 700, fontSize: '13px' }}>FB</span>
                  ) : stream.source === 'other' ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6b7280" strokeWidth="2">
                      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
                      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
                    </svg>
                  ) : (
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
                      <path d="M15 10.5L19.553 7.724A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 13.5V10.5z" fill="#5b5fc7"/>
                      <rect x="3" y="7" width="13" height="10" rx="2" fill="#5b5fc7"/>
                    </svg>
                  )}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span
                      style={{
                        background: '#e53e3e',
                        color: '#fff',
                        fontSize: '10px',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '999px',
                        letterSpacing: '0.05em',
                        flexShrink: 0,
                      }}
                    >
                      LIVE
                    </span>
                    <span
                      style={{
                        fontSize: '15px',
                        fontWeight: 600,
                        color: '#111',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {stream.title || stream.roomName}
                    </span>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', fontSize: '13px', color: '#888' }}>
                    <span>{stream.merchantId}</span>
                    <span>
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        style={{ verticalAlign: 'middle', marginRight: '3px' }}
                      >
                        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
                      {stream.viewerCount} watching
                    </span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    if (stream.source !== 'livekit' && stream.streamUrl) {
                      window.open(stream.streamUrl, '_blank');
                    } else {
                      navigate(`/watch/${stream.roomName}`);
                    }
                  }}
                  style={{
                    padding: '10px 20px',
                    background: '#111',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '50px',
                    fontSize: '14px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    flexShrink: 0,
                  }}
                >
                  Watch
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default StreamListPage;
