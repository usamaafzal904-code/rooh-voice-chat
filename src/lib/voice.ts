import { useCallback, useEffect, useRef, useState } from 'react';
import type { Socket } from 'socket.io-client';
import {
  MediaStream,
  RTCIceCandidate,
  RTCPeerConnection,
  RTCSessionDescription,
  mediaDevices,
} from 'react-native-webrtc';

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

type Peer = {
  pc: RTCPeerConnection;
  pendingCandidates: any[];
  remoteSet: boolean;
};

export type VoiceState = {
  /** True while our microphone is being captured and sent. */
  live: boolean;
  /** Number of other people we are connected to. */
  connectedPeers: number;
  error: string | null;
};

/**
 * Mesh voice for a room: every participant opens a peer connection to every other
 * participant. Only people on a mic seat capture and send audio; listeners receive.
 *
 * Whenever our own audio state changes (take a seat / leave a seat) the connections are
 * rebuilt, because adding or removing an audio track needs a fresh negotiation.
 */
export function useVoiceRoom(socket: Socket | null, roomId: string | null, mySocketId: string | null) {
  const [state, setState] = useState<VoiceState>({ live: false, connectedPeers: 0, error: null });
  const peers = useRef<Map<string, Peer>>(new Map());
  const localStream = useRef<MediaStream | null>(null);
  const liveRef = useRef(false);
  const roomRef = useRef<string | null>(roomId);
  const myIdRef = useRef<string | null>(mySocketId);
  const participantsRef = useRef<string[]>([]);
  roomRef.current = roomId;
  myIdRef.current = mySocketId;

  const closePeer = useCallback((id: string) => {
    const p = peers.current.get(id);
    if (!p) return;
    try {
      p.pc.close();
    } catch {}
    peers.current.delete(id);
    setState((s) => ({ ...s, connectedPeers: peers.current.size }));
  }, []);

  const closeAll = useCallback(() => {
    [...peers.current.keys()].forEach(closePeer);
  }, [closePeer]);

  const createPeer = useCallback(
    (remoteId: string) => {
      const existing = peers.current.get(remoteId);
      if (existing) return existing;
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const peer: Peer = { pc, pendingCandidates: [], remoteSet: false };
      peers.current.set(remoteId, peer);

      pc.onicecandidate = (e: any) => {
        if (e.candidate) {
          socket?.emit('rtc:signal', { to: remoteId, data: { type: 'candidate', candidate: e.candidate } });
        }
      };
      pc.ontrack = () => {
        // react-native-webrtc plays remote audio tracks automatically.
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
          closePeer(remoteId);
        }
      };

      if (localStream.current) {
        localStream.current.getTracks().forEach((t) => pc.addTrack(t, localStream.current!));
      }
      setState((s) => ({ ...s, connectedPeers: peers.current.size }));
      return peer;
    },
    [socket, closePeer],
  );

  // Incoming signalling
  useEffect(() => {
    if (!socket) return;
    const onSignal = async ({ from, data }: { from: string; data: any }) => {
      if (!roomRef.current) return;
      try {
        if (data.type === 'offer') {
          const peer = createPeer(from);
          await peer.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          peer.remoteSet = true;
          for (const c of peer.pendingCandidates) {
            try {
              await peer.pc.addIceCandidate(new RTCIceCandidate(c));
            } catch {}
          }
          peer.pendingCandidates = [];
          const answer = await peer.pc.createAnswer();
          await peer.pc.setLocalDescription(answer);
          socket.emit('rtc:signal', { to: from, data: { type: 'answer', sdp: answer } });
        } else if (data.type === 'answer') {
          const peer = peers.current.get(from);
          if (!peer) return;
          await peer.pc.setRemoteDescription(new RTCSessionDescription(data.sdp));
          peer.remoteSet = true;
          for (const c of peer.pendingCandidates) {
            try {
              await peer.pc.addIceCandidate(new RTCIceCandidate(c));
            } catch {}
          }
          peer.pendingCandidates = [];
        } else if (data.type === 'candidate') {
          const peer = peers.current.get(from);
          if (!peer) return;
          if (peer.remoteSet) {
            try {
              await peer.pc.addIceCandidate(new RTCIceCandidate(data.candidate));
            } catch {}
          } else {
            peer.pendingCandidates.push(data.candidate);
          }
        }
      } catch (e: any) {
        setState((s) => ({ ...s, error: e?.message || 'Voice connection error' }));
      }
    };
    socket.on('rtc:signal', onSignal);
    return () => {
      socket.off('rtc:signal', onSignal);
    };
  }, [socket, createPeer]);

  /** Connect to everyone in the room (and drop people who left). */
  const syncPeers = useCallback(
    (participantSocketIds: string[]) => {
      participantsRef.current = participantSocketIds;
      if (!socket) return;
      const me = myIdRef.current ?? socket.id ?? null;
      if (!me) return;
      const wanted = new Set(participantSocketIds.filter((id) => id !== me));
      [...peers.current.keys()].forEach((id) => {
        if (!wanted.has(id)) closePeer(id);
      });
      wanted.forEach((id) => {
        if (peers.current.has(id)) return;
        const peer = createPeer(id);
        // The peer with the larger socket id makes the offer, so only one side offers.
        if (me > id) {
          (async () => {
            try {
              const offer = await peer.pc.createOffer();
              await peer.pc.setLocalDescription(offer);
              socket.emit('rtc:signal', { to: id, data: { type: 'offer', sdp: offer } });
            } catch (e: any) {
              setState((s) => ({ ...s, error: e?.message || 'Could not start voice' }));
            }
          })();
        }
      });
    },
    [socket, createPeer, closePeer],
  );

  // Our own socket id arrives a moment after the room state; connect once it is known.
  useEffect(() => {
    if (mySocketId && participantsRef.current.length > 0) {
      syncPeers(participantsRef.current);
    }
  }, [mySocketId, syncPeers]);

  /** Rebuild every connection so the new audio state is negotiated. */
  const rebuild = useCallback(() => {
    closeAll();
    syncPeers(participantsRef.current);
  }, [closeAll, syncPeers]);

  /** Start capturing the microphone and sending it to everyone in the room. */
  const goLive = useCallback(async (): Promise<boolean> => {
    if (liveRef.current) return true;
    try {
      const stream = await mediaDevices.getUserMedia({ audio: true, video: false });
      localStream.current = stream;
      liveRef.current = true;
      setState((s) => ({ ...s, live: true, error: null }));
      rebuild();
      return true;
    } catch (e: any) {
      setState((s) => ({ ...s, error: 'Microphone permission chahiye' }));
      return false;
    }
  }, [rebuild]);

  /** Stop sending audio (stay connected as a listener). */
  const goMuted = useCallback(() => {
    if (!liveRef.current) return;
    liveRef.current = false;
    const stream = localStream.current;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    setState((s) => ({ ...s, live: false }));
    rebuild();
  }, [rebuild]);

  const setMuted = useCallback((muted: boolean) => {
    const stream = localStream.current;
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => {
      t.enabled = !muted;
    });
  }, []);

  const leave = useCallback(() => {
    liveRef.current = false;
    const stream = localStream.current;
    if (stream) stream.getTracks().forEach((t) => t.stop());
    localStream.current = null;
    closeAll();
    setState({ live: false, connectedPeers: 0, error: null });
  }, [closeAll]);

  useEffect(() => {
    return () => {
      leave();
    };
  }, [leave]);

  return { state, syncPeers, goLive, goMuted, setMuted, leave };
}
