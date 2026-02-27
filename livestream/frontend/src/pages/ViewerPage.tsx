import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  LiveKitRoom,
  useDataChannel,
  useTracks,
  VideoTrack,
  AudioTrack,
  useRoomContext,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { Track, RoomEvent, DisconnectReason } from 'livekit-client';

import { joinStream, type JoinStreamResponse } from '../api/livestream';
import CommentFeed from '../components/CommentFeed';
import CommentInput from '../components/CommentInput';
import useChat from '../hooks/useChat';

// ─── Product type (mirrors BroadcasterPage) ────────────────────────────────────

interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
}

// ─── Inner component (must live inside <LiveKitRoom>) ──────────────────────────

interface ViewerControlsProps {
  username: string;
}

const ViewerControls = ({ username }: ViewerControlsProps) => {
  const room = useRoomContext();
  const navigate = useNavigate();
  const [wasKicked, setWasKicked] = useState(false);
  const [featuredProduct, setFeaturedProduct] = useState<Product | null>(null);
  const { messages, sendMessage } = useChat(username);

  useDataChannel('featured', (msg) => {
    try {
      const data = JSON.parse(new TextDecoder().decode(msg.payload)) as Product | null;
      setFeaturedProduct(data);
    } catch { /* ignore malformed messages */ }
  });

  // Broadcaster's video track
  const cameraTracks = useTracks([Track.Source.Camera]);
  const audioTracks = useTracks([Track.Source.Microphone]);

  useEffect(() => {
    const handleDisconnected = (_reason?: DisconnectReason) => {
      if (_reason === DisconnectReason.PARTICIPANT_REMOVED) {
        setWasKicked(true);
      }
    };

    room.on(RoomEvent.Disconnected, handleDisconnected);
    return () => {
      room.off(RoomEvent.Disconnected, handleDisconnected);
    };
  }, [room]);

  const handleExit = async () => {
    await room.disconnect();
    navigate('/');
  };

  if (wasKicked) {
    return (
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          height: '100vh',
          gap: '16px',
        }}
      >
        <h2>You have been removed from this stream.</h2>
        <button onClick={() => navigate('/')}>Go Home</button>
      </div>
    );
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', height: '100vh' }}>
      {/* Left: Video */}
      <div style={{ background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        {cameraTracks.length > 0 ? (
          <VideoTrack
            trackRef={cameraTracks[0]}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <p style={{ color: '#fff' }}>Waiting for broadcaster...</p>
        )}
        {/* Render audio tracks (hidden) */}
        {audioTracks.map((trackRef) => (
          <AudioTrack key={trackRef.publication.trackSid} trackRef={trackRef} />
        ))}

        {/* ── Featured product card overlay ── */}
        {featuredProduct && (
          <div
            style={{
              position: 'absolute',
              bottom: '80px',
              left: '16px',
              width: '260px',
              background: 'rgba(20,20,20,0.92)',
              borderRadius: '16px',
              padding: '12px',
              zIndex: 10,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
              <img
                src={featuredProduct.image}
                alt={featuredProduct.name}
                style={{
                  width: '60px',
                  height: '60px',
                  borderRadius: '8px',
                  objectFit: 'cover',
                  flexShrink: 0,
                }}
              />
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '2px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <span
                    style={{
                      color: '#a78bfa',
                      fontSize: '10px',
                      fontWeight: 700,
                      letterSpacing: '0.1em',
                      textTransform: 'uppercase',
                    }}
                  >
                    Featured
                  </span>
                  <button
                    onClick={() => setFeaturedProduct(null)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#999',
                      cursor: 'pointer',
                      fontSize: '16px',
                      padding: 0,
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </div>
                <span style={{ color: '#fff', fontWeight: 700, fontSize: '14px' }}>
                  {featuredProduct.name}
                </span>
                <span style={{ color: '#999', fontSize: '13px' }}>
                  ${featuredProduct.price.toFixed(2)}
                </span>
              </div>
            </div>
            <a
              href="#"
              style={{
                display: 'block',
                marginTop: '10px',
                background: '#6c63ff',
                color: '#fff',
                textAlign: 'center',
                padding: '8px',
                borderRadius: '999px',
                fontSize: '13px',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Shop Now →
            </a>
          </div>
        )}
      </div>

      {/* Right: Chat panel */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '16px',
          borderLeft: '1px solid #ddd',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <strong>Chat</strong>
          <button onClick={() => void handleExit()}>Leave</button>
        </div>

        <div style={{ flex: 1 }}>
          <CommentFeed messages={messages} />
        </div>

        <CommentInput onSend={sendMessage} />
      </div>
    </div>
  );
};

// ─── Join form shown before entering the room ──────────────────────────────────

interface JoinFormProps {
  roomId: string;
  onJoin: (info: JoinStreamResponse, username: string) => void;
}

const JoinForm = ({ roomId, onJoin }: JoinFormProps) => {
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const info = await joinStream(roomId, username.trim());
      onJoin(info, username.trim());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to join');
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        height: '100vh',
        gap: '12px',
      }}
    >
      <h2>Join Stream</h2>
      <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: '8px', width: '280px' }}>
        <input
          type="text"
          placeholder="Your username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          maxLength={50}
          style={{ padding: '8px', fontSize: '14px' }}
        />
        {error && <p style={{ color: 'red', margin: 0 }}>{error}</p>}
        <button type="submit" disabled={!username.trim() || loading}>
          {loading ? 'Joining...' : 'Join'}
        </button>
      </form>
    </div>
  );
};

// ─── Page component ────────────────────────────────────────────────────────────

const ViewerPage = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const [joinInfo, setJoinInfo] = useState<{ response: JoinStreamResponse; username: string } | null>(null);

  if (!roomId) {
    return <div style={{ padding: '24px' }}>Invalid room ID.</div>;
  }

  if (!joinInfo) {
    return (
      <JoinForm
        roomId={roomId}
        onJoin={(response, username) => setJoinInfo({ response, username })}
      />
    );
  }

  return (
    <LiveKitRoom
      serverUrl={joinInfo.response.wsUrl}
      token={joinInfo.response.token}
      // No audio/video props — viewer does not publish
    >
      <ViewerControls username={joinInfo.username} />
    </LiveKitRoom>
  );
};

export default ViewerPage;
