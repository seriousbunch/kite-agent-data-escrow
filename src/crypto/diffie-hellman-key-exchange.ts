import crypto from 'crypto';

export class EscrowKeyNegotiator {
  private static readonly CURVE = 'prime256v1';
  private static readonly HEX_PATTERN = /^[0-9a-fA-F]+$/;
  private static readonly P256_PUBLIC_KEY_BYTES = 65;

  public static generateKeyPair(): { publicKeyHex: string; privateKeyHex: string } {
    const ecdh = crypto.createECDH(EscrowKeyNegotiator.CURVE);
    ecdh.generateKeys();
    return {
      publicKeyHex: ecdh.getPublicKey('hex'),
      privateKeyHex: ecdh.getPrivateKey('hex'),
    };
  }

  public static deriveSharedSecret(privateKeyHex: string, peerPublicKeyHex: string): Buffer {
    if (typeof privateKeyHex !== 'string' || privateKeyHex.length === 0) {
      throw new Error('Private key must be a non-empty hex string');
    }
    if (typeof peerPublicKeyHex !== 'string' || peerPublicKeyHex.length === 0) {
      throw new Error('Peer public key must be a non-empty hex string');
    }
    if (privateKeyHex.length % 2 !== 0 || !EscrowKeyNegotiator.HEX_PATTERN.test(privateKeyHex)) {
      throw new Error('Private key must be a valid hex string');
    }
    if (peerPublicKeyHex.length % 2 !== 0 || !EscrowKeyNegotiator.HEX_PATTERN.test(peerPublicKeyHex)) {
      throw new Error('Peer public key must be a valid hex string');
    }

    const peerPublicKey = Buffer.from(peerPublicKeyHex, 'hex');
    if (peerPublicKey.length !== EscrowKeyNegotiator.P256_PUBLIC_KEY_BYTES) {
      throw new Error(
        `Peer public key must be ${EscrowKeyNegotiator.P256_PUBLIC_KEY_BYTES} bytes for ${EscrowKeyNegotiator.CURVE}`
      );
    }

    const ecdh = crypto.createECDH(EscrowKeyNegotiator.CURVE);
    ecdh.setPrivateKey(Buffer.from(privateKeyHex, 'hex'));
    try {
      return ecdh.computeSecret(peerPublicKey);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw new Error(`Failed to derive shared secret: ${reason}`);
    }
  }
}
