import { useEffect, useState } from 'react';
import { Avatar } from './Avatar';

export interface CallState {
  callId: string;
  peer: { id: number; displayName: string; avatarColor: string; username: string };
  direction: 'incoming' | 'outgoing';
  status: 'ringing' | 'connected';
}

interface Props {
  call: CallState;
  onAccept: () => void;
  onReject: () => void;
  onHangUp: () => void;
}

export function CallOverlay({ call, onAccept, onReject, onHangUp }: Props) {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (call.status !== 'connected') {
      setSeconds(0);
      return;
    }
    const t = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(t);
  }, [call.status]);

  const mm = String(Math.floor(seconds / 60)).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');

  return (
    <div className="call-overlay">
      <div className="call-card">
        <div className="call-avatar-ring">
          <Avatar name={call.peer.displayName} color={call.peer.avatarColor} size="xl" />
        </div>
        <div className="call-name">{call.peer.displayName}</div>
        <div className="call-status">
          {call.status === 'connected'
            ? `Connected · ${mm}:${ss}`
            : call.direction === 'incoming'
              ? 'Incoming voice call…'
              : 'Ringing…'}
        </div>

        <div className="call-actions">
          {call.direction === 'incoming' && call.status === 'ringing' ? (
            <>
              <button className="control-btn danger" onClick={onReject} aria-label="Decline">
                ✕
              </button>
              <button className="control-btn active" onClick={onAccept} aria-label="Accept">
                📞
              </button>
            </>
          ) : (
            <button className="control-btn danger" onClick={onHangUp} aria-label="Hang up">
              ✕
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
