import type { Socket } from 'socket.io-client';

export type VoiceMode = 'idle' | 'room' | 'call';

export interface VoiceEvents {
  onPeers?: (userIds: number[]) => void;
  onSpeaking?: (userId: number, speaking: boolean) => void;
  onRemoteStream?: (userId: number, stream: MediaStream) => void;
  onError?: (message: string) => void;
  onCallEnded?: (reason: string) => void;
}

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:global.stun.twilio.com:3478' },
];

/**
 * VoiceEngine — WebRTC full-mesh audio for rooms and 1-on-1 calls.
 * The server only relays signaling; audio flows peer-to-peer.
 */
export class VoiceEngine {
  private socket: Socket;
  private events: VoiceEvents;
  private peers = new Map<number, RTCPeerConnection>();
  private audioEls = new Map<number, HTMLAudioElement>();
  private localStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private audioCtx: AudioContext | null = null;
  private speakTimer: number | null = null;
  private speaking = false;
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
        /* candidate may arrive before remote description — safe to ignore */
      }
    });

    this.socket.on('room:peer-left', ({ userId }) => this.removePeer(Number(userId)));
    this.socket.on('call:ended', () => this.events.onCallEnded?.('ended'));
    this.socket.on('call:rejected', ({ reason }) => this.events.onCallEnded?.(reason || 'declined'));
  }

  private async ensureLocalStream(): Promise<MediaStream> {
    if (this.localStream) return this.localStream;
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error('Microphone is not available in this browser');
    }
    this.localStream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      video: false,
    });
    this.startSpeakingDetection();
    return this.localStream;
  }

  private startSpeakingDetection() {
    if (!this.localStream || this.audioCtx) return;
    try {
      const ctx = new AudioContext();
      const source = ctx.createMediaStreamSource(this.localStream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 512;
      source.connect(analyser);
      this.audioCtx = ctx;
      this.analyser = analyser;
      const data = new Uint8Array(analyser.frequencyBinCount);
      this.speakTimer = window.setInterval(() => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(data);
        let sum = 0;
        for (let i = 0; i < data.length; i++) sum += data[i];
        const level = sum / data.length;
        const nowSpeaking = !this.muted && level > 12;
        if (nowSpeaking !== this.speaking) {
          this.speaking = nowSpeaking;
          if (this.mode === 'room' && this.roomId) {
            this.socket.emit('room:speaking', { roomId: this.roomId, speaking: nowSpeaking });
          }
        }
      }, 250);
    } catch {
      /* speaking detection is optional */
    }
  }

  private ensurePeer(userId: number): RTCPeerConnection {
    const existing = this.peers.get(userId);
    if (existing) return existing;

    const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.peers.set(userId, pc);

    if (this.localStream) {
      for (const track of this.localStream.getTracks()) pc.addTrack(track, this.localStream);
    }

    pc.onicecandidate = (ev) => {
      if (ev.candidate) this.socket.emit('rtc:ice', { toUserId: userId, candidate: ev.candidate });
    };

    pc.ontrack = (ev) => {
      const [stream] = ev.streams;
      if (!stream) return;
      this.events.onRemoteStream?.(userId, stream);
      let el = this.audioEls.get(userId);
      if (!el) {
        el = new Audio();
        el.autoplay = true;
        this.audioEls.set(userId, el);
      }
      el.srcObject = stream;
      el.play().catch(() => {
        /* autoplay may need a user gesture; the join click provides it */
      });
    };

    pc.onconnectionstatechange = () => {
      if (pc.connectionState === 'failed' || pc.connectionState === 'closed') {
        this.removePeer(userId);
      }
    };

    return pc;
  }

  private removePeer(userId: number) {
    const pc = this.peers.get(userId);
    if (pc) {
      pc.onicecandidate = null;
      pc.ontrack = null;
      pc.close();
      this.peers.delete(userId);
    }
    const el = this.audioEls.get(userId);
    if (el) {
      el.srcObject = null;
      this.audioEls.delete(userId);
    }
  }

  private async createOfferTo(userId: number) {
    const pc = this.ensurePeer(userId);
    const offer = await pc.createOffer({ offerToReceiveAudio: true });
    await pc.setLocalDescription(offer);
    this.socket.emit('rtc:offer', { toUserId: userId, sdp: pc.localDescription });
  }

  /** Join a voice room and connect to everyone already inside. */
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

  /** Called when a new peer joins the room we are in — they will send us an offer. */
  async onPeerJoined(userId: number) {
    if (this.mode !== 'room') return;
    // Ensure we have a peer connection ready with our local tracks.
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

  /** Start a 1-on-1 call as the caller. */
  async startCall(peerId: number, callId: string) {
    await this.ensureLocalStream();
    this.mode = 'call';
    this.callPeerId = peerId;
    this.callId = callId;
  }

  /** Called once the callee accepts — now create the offer. */
  async beginCallMedia() {
    if (this.mode !== 'call' || !this.callPeerId) return;
    await this.createOfferTo(this.callPeerId);
  }

  /** Callee side: accept an incoming call and prepare to answer. */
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
    if (this.speakTimer) window.clearInterval(this.speakTimer);
    this.speakTimer = null;
    this.analyser = null;
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.localStream?.getTracks().forEach((t) => t.stop());
    this.localStream = null;
    this.speaking = false;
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
