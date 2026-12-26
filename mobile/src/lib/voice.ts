import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  mediaDevices,
  type MediaStream,
} from 'react-native-webrtc';
import type { Socket } from 'socket.io-client';

export type VoiceMode = 'idle' | 'room' | 'call';

export interface VoiceEvents {
  onPeers?: (userIds: number[]) => void;
  onRemoteStream?: (userId: number, stream: MediaStream) => void;
  onError?: (message: string) => void;
  onCallEnded?: (reason: string) => void;
}

const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

/**
 * VoiceEngine (React Native) — WebRTC full-mesh audio for rooms and 1-on-1 calls.
 * Mirrors the web engine; the server only relays signaling.
 */
export class VoiceEngine {
  private socket: Socket;
  private events: VoiceEvents;
  private peers = new Map<number, RTCPeerConnection>();
  private localStream: MediaStream | null = null;
  private mode: VoiceMode = 'idle';
  private roomId: number | null = null;
  private callPeerId: number | null = null;
  private callId: string | null = null;
  private muted = false;
  private bound = false;

  constructor(socket: Socket, events: VoiceEvents = {}) {
    this.socket = socket;
    this.events = events;
    this.bind();
  }

  setEvents(events: VoiceEvents) {
    this.events = { ...this.events, ...events };
  }

  getMode() {
    return this.mode;
  }
  isMuted() {
    return this.muted;
  }

  private bind() {
    if (this.bound) return;
    this.bound = true;

    this.socket.on('rtc:offer', async ({ fromUserId, sdp }) => {
      try {
        const pc = this.ensurePeer(Number(fromUserId));
        await pc.setRemoteDescription(new RTCSessionDescription(sdp));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        this.socket.emit('rtc:answer', { toUserId: Number(fromUserId), sdp: pc.localDescription });
      } catch (e) {
        this.events.onError?.('Could not answer the call: ' + (e as Error).message);
      }
    });

    this.socket.on('rtc:answer', async ({ fromUserId, sdp }) => {
      const pc = this.peers.get(Number(fromUserId));
      if (!pc) return;
      try {
        if (pc.signalingState !== 'stable') await pc.setRemoteDescription(new RTCSessionDescription(sdp));
      } catch (e) {
        this.events.onError?.('Connection error: ' + (e as Error).message);
      }
    });

    this.socket.on('rtc:ice', async ({ fromUserId, candidate }) => {
      const pc = this.peers.get(Number(fromUserId));
      if (!pc || !candidate) return;
      try {
        await pc.addIceCandidate(new RTCIceCandidate(candidate));
      } catch {
        /* ignore */
      }
    });

    this.socket.on('room:peer-left', ({ userId }) => this.removePeer(Number(userId)));
    this.socket.on('call:ended', () => this.events.onCallEnded?.('ended'));
    this.socket.on('call:rejected', ({ reason }) => this.events.onCallEnded?.(reason || 'declined'));
  }

  private async ensureLocalStream(): Promise<MediaStream> {
    if (this.localStream) return this.localStream;
    const stream = await mediaDevices.getUserMedia({
      audio: true,
      video: false,
    });
    this.localStream = stream as unknown as MediaStream;
    return this.localStream;
  }

  private ensurePeer(userId: number): RTCPeerConnection {
    const existing = this.peers.get(userId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.peers.set(userId, pc);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) pc.addTrack(track, this.localStream);
    }

    // @ts-expect-error react-native-webrtc event shape
    pc.onicecandidate = (ev: { candidate?: unknown }) => {
      if (ev.candidate) this.socket.emit('rtc:ice', { toUserId: userId, candidate: ev.candidate });
    };

    // @ts-expect-error react-native-webrtc event shape
    pc.ontrack = (ev: { streams?: MediaStream[] }) => {
      const stream = ev.streams?.[0];
      if (stream) this.events.onRemoteStream?.(userId, stream);
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') this.removePeer(userId);
    };

    return pc;
  }

  private removePeer(userId: number) {
    const pc = this.peers.get(userId);
    if (pc) {
      pc.close();
      this.peers.delete(userId);
    }
  }

  private async createOfferTo(userId: number) {
    const pc = this.ensurePeer(userId);
    const offer = await pc.createOffer({ offerToReceiveAudio: true });
    await pc.setLocalDescription(offer);
    this.socket.emit('rtc:offer', { toUserId: userId, sdp: pc.localDescription });
  }

  async joinRoom(roomId: number): Promise<number[]> {
    await this.ensureLocalStream();
    this.mode = 'room';
    this.roomId = roomId;

    const result = await new Promise<{ ok?: boolean; peers?: number[]; error?: string }>((resolve) => {
      this.socket.emit('room:join', { roomId }, (res: any) => resolve(res || {}));
    });
    if (result.error) throw new Error(result.error);

    const peers = (result.peers || []).map(Number);
    for (const peerId of peers) await this.createOfferTo(peerId);
    this.events.onPeers?.([...this.peers.keys()]);
    return peers;
  }

  async onPeerJoined(userId: number) {
    if (this.mode !== 'room') return;
    this.ensurePeer(userId);
    this.events.onPeers?.([...this.peers.keys()]);
  }

  leaveRoom() {
    if (this.roomId) this.socket.emit('room:leave', { roomId: this.roomId });
    for (const id of [...this.peers.keys()]) this.removePeer(id);
    this.stopLocal();
    this.mode = 'idle';
    this.roomId = null;
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    this.localStream?.getAudioTracks().forEach((t) => (t.enabled = !muted));
    if (this.mode === 'room' && this.roomId) this.socket.emit('room:mute', { roomId: this.roomId, muted });
  }

  async startCall(peerId: number, callId: string) {
    await this.ensureLocalStream();
    this.mode = 'call';
    this.callPeerId = peerId;
    this.callId = callId;
  }

  async beginCallMedia() {
    if (this.mode !== 'call' || !this.callPeerId) return;
    await this.createOfferTo(this.callPeerId);
  }

  async acceptCall(peerId: number, callId: string) {
    await this.ensureLocalStream();
    this.mode = 'call';
    this.callPeerId = peerId;
    this.callId = callId;
  }

  endCall() {
    if (this.callPeerId) {
      this.socket.emit('call:end', { callId: this.callId, toUserId: this.callPeerId, durationSeconds: 0 });
      this.removePeer(this.callPeerId);
    }
    this.stopLocal();
    this.mode = 'idle';
    this.callPeerId = null;
    this.callId = null;
  }

  private stopLocal() {
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;
    this.muted = false;
  }

  destroy() {
    this.leaveRoom();
    this.socket.off('rtc:offer');
    this.socket.off('rtc:answer');
    this.socket.off('rtc:ice');
    this.socket.off('room:peer-left');
    this.socket.off('call:ended');
    this.socket.off('call:rejected');
    this.bound = false;
  }
}
