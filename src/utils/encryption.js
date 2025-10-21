import { box, randomBytes } from 'tweetnacl';
import { encodeBase64, decodeBase64 } from 'tweetnacl-util';

export class VideoEncryption {
  constructor() {
    this.keyPair = null;
    this.sharedKey = null;
    this.nonce = null;
  }

  async initialize() {
    // Generate encryption keys
    this.keyPair = box.keyPair();
    this.nonce = randomBytes(box.nonceLength);
  }

  getPublicKey() {
    return this.keyPair ? encodeBase64(this.keyPair.publicKey) : null;
  }

  setRemotePublicKey(remotePublicKeyBase64) {
    const remotePublicKey = decodeBase64(remotePublicKeyBase64);
    this.sharedKey = box.before(remotePublicKey, this.keyPair.secretKey);
  }

  encryptFrame(frame) {
    if (!this.sharedKey) return frame;

    try {
      const frameData = new Uint8Array(frame.data);
      const encrypted = box.after(frameData, this.nonce, this.sharedKey);
      frame.data = encrypted.buffer;
      return frame;
    } catch (error) {
      console.error('Frame encryption failed:', error);
      return frame;
    }
  }

  decryptFrame(frame) {
    if (!this.sharedKey) return frame;

    try {
      const encryptedData = new Uint8Array(frame.data);
      const decrypted = box.open_after(encryptedData, this.nonce, this.sharedKey);
      if (decrypted) {
        frame.data = decrypted.buffer;
      }
      return frame;
    } catch (error) {
      console.error('Frame decryption failed:', error);
      return frame;
    }
  }

  // Transform stream for encryption
  createEncryptionTransform() {
    return new TransformStream({
      transform: (frame, controller) => {
        controller.enqueue(this.encryptFrame(frame));
      }
    });
  }

  // Transform stream for decryption
  createDecryptionTransform() {
    return new TransformStream({
      transform: (frame, controller) => {
        controller.enqueue(this.decryptFrame(frame));
      }
    });
  }
}

export const createSecureMediaStream = async (originalStream, encryption) => {
  if (!encryption) return originalStream;

  const tracks = originalStream.getTracks();
  const secureStream = new MediaStream();

  for (const track of tracks) {
    if (track.kind === 'video') {
      const processor = new MediaStreamTrackProcessor({ track });
      const generator = new MediaStreamTrackGenerator({ kind: 'video' });

      processor.readable
        .pipeThrough(encryption.createEncryptionTransform())
        .pipeTo(generator.writable);

      secureStream.addTrack(generator);
    } else {
      secureStream.addTrack(track);
    }
  }

  return secureStream;
};

export const processReceivedStream = async (receivedStream, encryption) => {
  if (!encryption) return receivedStream;

  const tracks = receivedStream.getTracks();
  const processedStream = new MediaStream();

  for (const track of tracks) {
    if (track.kind === 'video') {
      const processor = new MediaStreamTrackProcessor({ track });
      const generator = new MediaStreamTrackGenerator({ kind: 'video' });

      processor.readable
        .pipeThrough(encryption.createDecryptionTransform())
        .pipeTo(generator.writable);

      processedStream.addTrack(generator);
    } else {
      processedStream.addTrack(track);
    }
  }

  return processedStream;
};