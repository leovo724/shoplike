import { useEffect, useState } from 'react';
import {
  LiveKitRoom,
  useLocalParticipant,
  useTracks,
  VideoTrack,
} from '@livekit/components-react';
import '@livekit/components-styles';
import { Track } from 'livekit-client';

import { createStream, endStream, type CreateStreamResponse } from '../api/livestream';
import CommentFeed from '../components/CommentFeed';
import ParticipantList from '../components/ParticipantList';
import ViewerCount from '../components/ViewerCount';
import useChat from '../hooks/useChat';

// ─── Inner component (must live inside <LiveKitRoom>) ──────────────────────────

interface BroadcasterControlsProps {
  roomName: string;
}

const BroadcasterControls = ({ roomName }: BroadcasterControlsProps) => {
  const { localParticipant } = useLocalParticipant();
  const [isMuted, setIsMuted] = useState(false);
  const { messages } = useChat(localParticipant.identity || 'broadcaster');

  // Local camera preview
  const cameraTracks = useTracks([Track.Source.Camera], { onlySubscribed: false });
  const localCameraTrack = cameraTracks.find((ref) => ref.participant.isLocal);

  const toggleMute = async () => {
    await localParticipant.setMicrophoneEnabled(isMuted); // isMuted=true → re-enable
    setIsMuted((prev) => !prev);
  };

  const handleEndStream = async () => {
    await endStream(roomName);
    await localParticipant.room.disconnect();
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', height: '100vh' }}>
      {/* Left: Camera preview */}
      <div style={{ background: '#111', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {localCameraTrack ? (
          <VideoTrack
            trackRef={localCameraTrack}
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
        ) : (
          <p style={{ color: '#fff' }}>Camera starting...</p>
        )}
      </div>

      {/* Right: Controls panel */}
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          padding: '16px',
          borderLeft: '1px solid #ddd',
          overflowY: 'auto',
        }}
      >
        {/* Actions */}
        <div style={{ display: 'flex', gap: '8px' }}>
          <button onClick={() => void toggleMute()}>
            {isMuted ? 'Unmute' : 'Mute'}
          </button>
          <button
            onClick={() => void handleEndStream()}
            style={{ background: '#e53e3e', color: '#fff', border: 'none', cursor: 'pointer', padding: '6px 12px', borderRadius: '4px' }}
          >
            End Stream
          </button>
        </div>

        <ViewerCount />
        <ParticipantList roomId={roomName} />

        <div>
          <h3 style={{ margin: '0 0 8px' }}>Chat</h3>
          <CommentFeed messages={messages} />
        </div>
      </div>
    </div>
  );
};

// ─── Page component ────────────────────────────────────────────────────────────

const BroadcasterPage = () => {
  const [streamInfo, setStreamInfo] = useState<CreateStreamResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // TODO: replace 'merchant-1' with the actual authenticated merchant ID.
    createStream('merchant-1')
      .then(setStreamInfo)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : 'Unknown error'));
  }, []);

  if (error) {
    return <div style={{ padding: '24px', color: 'red' }}>Error: {error}</div>;
  }

  if (!streamInfo) {
    return <div style={{ padding: '24px' }}>Creating stream...</div>;
  }

  return (
    <LiveKitRoom
      serverUrl={streamInfo.wsUrl}
      token={streamInfo.token}
      audio
      video
    >
      <BroadcasterControls roomName={streamInfo.roomName} />
    </LiveKitRoom>
  );
};

export default BroadcasterPage;
