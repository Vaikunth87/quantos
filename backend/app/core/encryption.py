import os
import hashlib
from uuid import UUID

from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.hkdf import HKDF
from cryptography.hazmat.primitives import hashes

from app.config import get_settings

settings = get_settings()


def _derive_user_key(user_id: UUID) -> bytes:
    """Derive a per-user encryption key from the master key + user ID using HKDF."""
    master_key = settings.MASTER_ENCRYPTION_KEY.encode()
    hkdf = HKDF(
        algorithm=hashes.SHA256(),
        length=32,
        salt=None,
        info=f"algogain-user-{user_id}".encode(),
    )
    return hkdf.derive(master_key)


def encrypt_api_key(plaintext: str, user_id: UUID) -> bytes:
    """Encrypt an API key using AES-256-GCM with a per-user derived key."""
    key = _derive_user_key(user_id)
    aesgcm = AESGCM(key)
    nonce = os.urandom(12)  # 96-bit nonce for GCM
    ciphertext = aesgcm.encrypt(nonce, plaintext.encode(), None)
    # Store as nonce + ciphertext
    return nonce + ciphertext


def decrypt_api_key(encrypted: bytes, user_id: UUID) -> str:
    """Decrypt an API key using AES-256-GCM with a per-user derived key."""
    key = _derive_user_key(user_id)
    aesgcm = AESGCM(key)
    nonce = encrypted[:12]
    ciphertext = encrypted[12:]
    plaintext = aesgcm.decrypt(nonce, ciphertext, None)
    return plaintext.decode()
