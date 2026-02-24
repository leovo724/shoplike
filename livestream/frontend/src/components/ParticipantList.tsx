import { useParticipants, useLocalParticipant } from '@livekit/components-react';
import { kickParticipant, blockParticipant } from '../api/livestream';

interface ParticipantListProps {
  roomId: string;
}

const ParticipantList = ({ roomId }: ParticipantListProps) => {
  const participants = useParticipants();
  const { localParticipant } = useLocalParticipant();

  const remoteParticipants = participants.filter(
    (p) => p.identity !== localParticipant.identity
  );

  const handleKick = async (identity: string) => {
    try {
      await kickParticipant(roomId, identity);
    } catch (err) {
      console.error('Kick failed:', err);
    }
  };

  const handleBlock = async (identity: string) => {
    try {
      await blockParticipant(roomId, identity);
    } catch (err) {
      console.error('Block failed:', err);
    }
  };

  if (remoteParticipants.length === 0) {
    return (
      <div>
        <h3 style={{ margin: '8px 0' }}>Participants (0)</h3>
        <p style={{ color: '#888', fontSize: '14px' }}>No viewers yet</p>
      </div>
    );
  }

  return (
    <div>
      <h3 style={{ margin: '8px 0' }}>Participants ({remoteParticipants.length})</h3>
      <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
        {remoteParticipants.map((p) => (
          <li
            key={p.identity}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              marginBottom: '4px',
              fontSize: '14px',
            }}
          >
            <span style={{ flex: 1 }}>{p.identity}</span>
            <button onClick={() => void handleKick(p.identity)}>Kick</button>
            <button
              onClick={() => void handleBlock(p.identity)}
              style={{ color: 'red' }}
            >
              Block
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ParticipantList;
