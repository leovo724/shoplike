import { useTracks, VideoTrack } from '@livekit/components-react';
import { Track } from 'livekit-client';

// VideoDisplay renders the first available remote camera track (broadcaster's video).
const VideoDisplay = () => {
  const tracks = useTracks([Track.Source.Camera]);

  if (tracks.length === 0) {
    return (
      <div
        style={{
          width: '100%',
          aspectRatio: '16/9',
          background: '#111',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: '#fff',
        }}
      >
        Waiting for broadcaster...
      </div>
    );
  }

  return (
    <div style={{ width: '100%', aspectRatio: '16/9', background: '#000' }}>
      <VideoTrack trackRef={tracks[0]} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
    </div>
  );
};

export default VideoDisplay;
