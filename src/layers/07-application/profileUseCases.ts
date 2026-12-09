// ==============================================================================
// Yemen Developers Community — Profile Use Cases (Layer 07 Application)
// Handles profile lookups, updates, offline bio draft persistence, and avatar validation.
// ==============================================================================

import type { BioDraft, ProfileUpdatePayload, UserProfile } from '../08-domain';
import {
  detectImageMimeFromMagicBytes,
  profileUpdateSchema,
  validateAvatarFileMeta,
} from '../10-validation';
import type {
  AvatarBinaryPayload,
  IAuditLoggerContract,
  IBioDraftStorageContract,
  IProfileRepository,
} from '../11-repository-contracts';

export interface ProfileUseCasesDeps {
  readonly profileRepository: IProfileRepository;
  readonly bioDraftStorage: IBioDraftStorageContract;
  readonly auditLogger?: IAuditLoggerContract;
}

export class ProfileUseCases {
  private readonly profiles: IProfileRepository;
  private readonly bioDrafts: IBioDraftStorageContract;
  private readonly auditLogger?: IAuditLoggerContract;

  constructor(deps: ProfileUseCasesDeps) {
    this.profiles = deps.profileRepository;
    this.bioDrafts = deps.bioDraftStorage;
    this.auditLogger = deps.auditLogger;
  }

  async getPublicProfile(username: string, accessToken?: string): Promise<UserProfile | null> {
    const cleaned = username.trim().toLowerCase();
    if (!cleaned) return null;
    return this.profiles.getByUsername(cleaned, accessToken);
  }

  async getProfileById(userId: string, accessToken?: string): Promise<UserProfile | null> {
    if (!userId) return null;
    return this.profiles.getById(userId, accessToken);
  }

  async searchProfiles(
    query: string,
    limit = 6,
    accessToken?: string,
  ): Promise<readonly UserProfile[]> {
    const cleaned = query.trim();
    if (!cleaned || !this.profiles.searchProfiles) return [];
    return this.profiles.searchProfiles(cleaned, limit, accessToken);
  }

  async listPublicProfiles(
    limit = 24,
    offset = 0,
    accessToken?: string,
  ): Promise<readonly UserProfile[]> {
    if (!this.profiles.listPublicProfiles) return [];
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const safeOffset = Math.max(offset, 0);
    return this.profiles.listPublicProfiles(safeLimit, safeOffset, accessToken);
  }

  async updateProfile(
    userId: string,
    payload: ProfileUpdatePayload,
    accessToken?: string,
  ): Promise<UserProfile> {
    const parsed = profileUpdateSchema.safeParse(payload);
    if (!parsed.success) {
      throw new Error(parsed.error.issues[0]?.message ?? 'بيانات الملف الشخصي غير صالحة');
    }

    const updated = await this.profiles.updateProfile(userId, parsed.data, accessToken);
    this.bioDrafts.clearBioDraft();

    await this.auditLogger?.recordEvent({
      actorId: userId,
      action: 'profile.update',
      targetType: 'profile',
      targetId: userId,
    });

    return updated;
  }

  async uploadAvatar(
    userId: string,
    payload: AvatarBinaryPayload,
    accessToken?: string,
  ): Promise<{ avatarUrl: string; signedUrl: string }> {
    if (!this.profiles.uploadAvatarBinary) {
      throw new Error('رفع الصورة الشخصية غير متاح حالياً');
    }

    const detectedMime = detectImageMimeFromMagicBytes(payload.bytes);
    if (!detectedMime) {
      throw new Error('صيغة الصورة غير صالحة. يرجى استخدام صورة JPEG أو PNG أو WebP حقيقية.');
    }

    const metaCheck = validateAvatarFileMeta(payload.bytes.byteLength, detectedMime);
    if (!metaCheck.ok) {
      throw new Error(metaCheck.error ?? 'حجم أو نوع الصورة غير مسموح');
    }

    const result = await this.profiles.uploadAvatarBinary(
      userId,
      { ...payload, mimeType: detectedMime },
      accessToken,
    );

    await this.auditLogger?.recordEvent({
      actorId: userId,
      action: 'profile.avatar_upload',
      targetType: 'profile',
      targetId: userId,
    });

    return result;
  }

  loadOfflineBioDraft(): BioDraft | null {
    return this.bioDrafts.loadBioDraft();
  }

  saveOfflineBioDraft(bio: string): void {
    this.bioDrafts.saveBioDraft(bio);
  }

  clearOfflineBioDraft(): void {
    this.bioDrafts.clearBioDraft();
  }
}
