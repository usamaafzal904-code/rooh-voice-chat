import { createAgoraRtcEngine, ChannelProfileType, ClientRoleType } from 'react-native-agora';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { firebaseAuth } from '@/lib/firebase';

const AGORA_APP_ID = process.env.EXPO_PUBLIC_AGORA_APP_ID ?? '';
const functions = getFunctions(undefined, 'asia-south1');

type TokenResponse = { token: string; uid: number; appId: string; expiresIn: number };
let engine: ReturnType<typeof createAgoraRtcEngine> | null = null;
let activeChannel: string | null = null;

async function requestRtcToken(channelName: string): Promise<TokenResponse> {
  if (!firebaseAuth.currentUser) throw new Error('Please sign in before joining a voice room.');
  const callable = httpsCallable<{ channelName: string }, TokenResponse>(functions, 'createAgoraRtcToken');
  const result = await callable({ channelName });
  return result.data;
}

export async function joinAgoraVoiceRoom(channelName: string): Promise<void> {
  if (!AGORA_APP_ID) throw new Error('Agora App ID is not configured in the Android build.');
  if (!/^[a-zA-Z0-9_-]{1,64}$/.test(channelName)) throw new Error('Invalid voice room channel.');
  if (activeChannel === channelName) return;
  if (activeChannel) await leaveAgoraVoiceRoom();

  const credentials = await requestRtcToken(channelName);
  if (credentials.appId !== AGORA_APP_ID) throw new Error('Agora App ID does not match the token server.');
  const rtc = createAgoraRtcEngine();
  rtc.initialize({ appId: AGORA_APP_ID, channelProfile: ChannelProfileType.ChannelProfileLiveBroadcasting });
  rtc.enableAudio();
  rtc.setClientRole(ClientRoleType.ClientRoleBroadcaster);
  await rtc.joinChannel(credentials.token, channelName, credentials.uid, {
    channelProfile: ChannelProfileType.ChannelProfileLiveBroadcasting,
    clientRoleType: ClientRoleType.ClientRoleBroadcaster,
    publishMicrophoneTrack: true,
    autoSubscribeAudio: true,
    publishCameraTrack: false,
    autoSubscribeVideo: false,
  });
  engine = rtc;
  activeChannel = channelName;
}

export async function setAgoraMicrophoneMuted(muted: boolean): Promise<void> {
  if (!engine || !activeChannel) throw new Error('Join the voice room first.');
  engine.muteLocalAudioStream(muted);
}

export async function leaveAgoraVoiceRoom(): Promise<void> {
  if (!engine) return;
  const current = engine;
  engine = null;
  activeChannel = null;
  await current.leaveChannel();
  current.release();
}

export function getActiveAgoraChannel(): string | null {
  return activeChannel;
}
