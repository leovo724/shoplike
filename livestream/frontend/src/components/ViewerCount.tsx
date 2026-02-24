import { useParticipants } from '@livekit/components-react';

const ViewerCount = () => {
  const participants = useParticipants();
  // Subtract 1 to exclude the broadcaster (local participant).
  const viewerCount = Math.max(0, participants.length - 1);

  return (
    <div style={{ padding: '8px 0', fontWeight: 'bold' }}>
      Viewers: {viewerCount}
    </div>
  );
};

export default ViewerCount;
