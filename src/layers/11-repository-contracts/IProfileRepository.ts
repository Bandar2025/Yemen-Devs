// ==============================================================================
// Yemen Developers Community — IProfileRepository (Layer 11)
// ==============================================================================

import type { ProfileUpdatePayload, UserProfile } from '../08-domain';

export interface AvatarBinaryPayload {
  readonly bytes: Uint8Array;
  readonly fileName: string;
  readonly mimeType: string;
}

export interface IProfileRepository {
  getByUsername(username: string, accessToken?: string): Promise<UserProfile | null>;
  getById(userId: string, accessToken?: string): Promise<UserProfile | null>;
  listPublicProfiles?(
    limit?: number,
    offset?: number,
    accessToken?: string,
  ): Promise<readonly UserProfile[]>;
  searchProfiles?(query: string, limit?: number, accessToken?: string): Promise<readonly UserProfile[]>;
  updateProfile(
    userId: string,
    data: ProfileUpdatePayload,
    accessToken?: string,
  ): Promise<UserProfile>;
  uploadAvatarBinary?(
    userId: string,
    payload: AvatarBinaryPayload,
    accessToken?: string,
  ): Promise<{ avatarUrl: string; signedUrl: string }>;
}
