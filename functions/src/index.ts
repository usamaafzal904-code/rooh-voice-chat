import { createHash } from 'node:crypto';
import { initializeApp } from 'firebase-admin/app';
import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { defineSecret, defineString } from 'firebase-functions/params';
import { RtcRole, RtcTokenBuilder } from 'agora-token';

initializeApp();

const agoraAppId = defineString('AGORA_APP_ID');
const agoraAppCertificate = defineSecret('AGORA_APP_CERTIFICATE');

function numericUid(firebaseUid: string): number {
  const value = createHash('sha256').update(firebaseUid).digest().readUInt32BE(0);
  return value === 0 ? 1 : value;
}

export const createAgoraRtcToken = onCall(
  { region: 'asia-south1', secrets: [agoraAppCertificate], maxInstances: 30 },
  async (request) => {
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'Sign in before requesting a voice token.');
    }
    const channelName = request.data?.channelName;
    if (typeof channelName !== 'string' || !/^[a-zA-Z0-9_-]{1,64}$/.test(channelName)) {
      throw new HttpsError('invalid-argument', 'A valid room channel name is required.');
    }

    const appId = agoraAppId.value();
    const certificate = agoraAppCertificate.value();
    if (!appId || !certificate) {
      throw new HttpsError('failed-precondition', 'Agora server credentials are not configured.');
    }

    const uid = numericUid(request.auth.uid);
    const tokenTtlSeconds = 60 * 60;
    const token = RtcTokenBuilder.buildTokenWithUid(
      appId,
      certificate,
      channelName,
      uid,
      RtcRole.PUBLISHER,
      tokenTtlSeconds,
      tokenTtlSeconds,
    );

    return { token, uid, appId, expiresIn: tokenTtlSeconds };
  },
);
