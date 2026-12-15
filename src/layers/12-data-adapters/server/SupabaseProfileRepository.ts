// ==============================================================================
// Yemen Developers Community — Supabase Server Profile Repository (Layer 12 Server)
// Uses user JWT client for RLS enforcement + service_role strictly for private avatar signed URLs.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ProfileUpdatePayload, UserProfile, UserRole } from '../../08-domain';
import { resolveEffectiveRole } from '../../08-domain';
import type { AvatarBinaryPayload, IProfileRepository } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';
import { isReadOnlyDatabaseError, READ_ONLY_DB_USER_MESSAGE } from './supabaseErrors';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

interface ProfileRow {
  id: string;
  username: string;
  display_name: string;
  email: string;
  avatar_url: string | null;
  bio: string | null;
  location: string | null;
  website: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  is_public: boolean;
  is_admin: boolean;
  role?: UserRole | null;
  created_at: string;
  updated_at: string;
}

const PROFILE_SELECT_COLUMNS =
  'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, role, created_at, updated_at';

const PROFILE_LEGACY_COLUMNS =
  'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at';

export class SupabaseProfileRepository implements IProfileRepository {
  private readonly url: string;
  private readonly anonKey: string;
  private readonly serviceClient: SupabaseClient;

  constructor(config: Pick<SupabaseAdapterConfig, 'url' | 'anonKey' | 'serviceRoleKey'>) {
    this.url = config.url;
    this.anonKey = config.anonKey;
    this.serviceClient = createClient(config.url, config.serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  }

  private createUserClient(accessToken?: string): SupabaseClient {
    return createClient(this.url, this.anonKey, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: accessToken
        ? { headers: { Authorization: `Bearer ${accessToken}` } }
        : undefined,
    });
  }

  private async toDomainProfile(
    row: ProfileRow,
    includeEmail: boolean,
    accessToken?: string,
  ): Promise<UserProfile> {
    let resolvedAvatar: string | null = null;
    if (row.avatar_url) {
      const storageClient =
        includeEmail && accessToken ? this.createUserClient(accessToken) : this.serviceClient;
      const { data: signed } = await storageClient.storage
        .from('avatars')
        .createSignedUrl(row.avatar_url, 3600);
      resolvedAvatar = signed?.signedUrl ?? null;
    }

    const effectiveRole = resolveEffectiveRole(row.role, row.is_admin);
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name,
      email: includeEmail ? row.email : '',
      avatarUrl: resolvedAvatar,
      bio: row.bio,
      location: row.location,
      website: row.website,
      githubUrl: row.github_url,
      linkedinUrl: row.linkedin_url,
      isPublic: row.is_public,
      isAdmin: effectiveRole === 'admin' || row.is_admin,
      role: effectiveRole,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    };
  }

  async getByUsername(username: string, accessToken?: string): Promise<UserProfile | null> {
    const client = this.createUserClient(accessToken);
    let viewerId: string | null = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }

    let { data, error } = await client
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .ilike('username', username.trim().toLowerCase())
      .is('deleted_at', null)
      .maybeSingle();

    if (error && error.code === '42703') {
      const legacy = await client
        .from('profiles')
        .select(PROFILE_LEGACY_COLUMNS)
        .ilike('username', username.trim().toLowerCase())
        .is('deleted_at', null)
        .maybeSingle();
      data = legacy.data as typeof data;
      error = legacy.error;
    }

    if (error || !data) {
      return null;
    }

    const row = data as ProfileRow;
    const isOwner = viewerId !== null && viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : undefined);
  }

  async getById(userId: string, accessToken?: string): Promise<UserProfile | null> {
    if (!UUID_REGEX.test(userId)) {
      return null;
    }

    const client = this.createUserClient(accessToken);
    let viewerId: string | null = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }

    let { data, error } = await client
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .eq('id', userId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error && error.code === '42703') {
      const legacy = await client
        .from('profiles')
        .select(PROFILE_LEGACY_COLUMNS)
        .eq('id', userId)
        .is('deleted_at', null)
        .maybeSingle();
      data = legacy.data as typeof data;
      error = legacy.error;
    }

    if (error || !data) {
      return null;
    }

    const row = data as ProfileRow;
    const isOwner = viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : undefined);
  }

  async listPublicProfiles(
    limit = 24,
    offset = 0,
    accessToken?: string,
  ): Promise<readonly UserProfile[]> {
    const safeLimit = Math.min(Math.max(limit, 1), 50);
    const safeOffset = Math.max(offset, 0);
    const client = this.createUserClient(accessToken);

    let { data, error } = await client
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .is('deleted_at', null)
      .eq('is_public', true)
      .order('created_at', { ascending: false })
      .range(safeOffset, safeOffset + safeLimit - 1);

    if (error && error.code === '42703') {
      const legacy = await client
        .from('profiles')
        .select(PROFILE_LEGACY_COLUMNS)
        .is('deleted_at', null)
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .range(safeOffset, safeOffset + safeLimit - 1);
      data = legacy.data as typeof data;
      error = legacy.error;
    }

    if (error || !data) {
      return [];
    }

    return Promise.all((data as ProfileRow[]).map((row) => this.toDomainProfile(row, false)));
  }

  async searchProfiles(
    query: string,
    limit = 8,
    accessToken?: string,
  ): Promise<readonly UserProfile[]> {
    const safeTerm = query.trim().replace(/[,()%_*."\\]/g, ' ').trim();
    if (!safeTerm) return [];

    const safeLimit = Math.min(Math.max(limit, 1), 20);
    const client = this.createUserClient(accessToken);

    let { data, error } = await client
      .from('profiles')
      .select(PROFILE_SELECT_COLUMNS)
      .is('deleted_at', null)
      .eq('is_public', true)
      .or(`display_name.ilike.%${safeTerm}%,username.ilike.%${safeTerm}%`)
      .order('created_at', { ascending: false })
      .limit(safeLimit);

    if (error && error.code === '42703') {
      const legacy = await client
        .from('profiles')
        .select(PROFILE_LEGACY_COLUMNS)
        .is('deleted_at', null)
        .eq('is_public', true)
        .or(`display_name.ilike.%${safeTerm}%,username.ilike.%${safeTerm}%`)
        .order('created_at', { ascending: false })
        .limit(safeLimit);
      data = legacy.data as typeof data;
      error = legacy.error;
    }

    if (error || !data) {
      return [];
    }

    return Promise.all((data as ProfileRow[]).map((row) => this.toDomainProfile(row, false)));
  }

  async updateProfile(
    userId: string,
    data: ProfileUpdatePayload,
    accessToken?: string,
  ): Promise<UserProfile> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    const client = this.createUserClient(accessToken);
    const updatePayload: Record<string, unknown> = {};
    if (data.displayName !== undefined) updatePayload.display_name = data.displayName;
    if (data.bio !== undefined) updatePayload.bio = data.bio;
    if (data.location !== undefined) updatePayload.location = data.location;
    if (data.website !== undefined) updatePayload.website = data.website || null;
    if (data.githubUrl !== undefined) updatePayload.github_url = data.githubUrl || null;
    if (data.linkedinUrl !== undefined) updatePayload.linkedin_url = data.linkedinUrl || null;
    if (data.isPublic !== undefined) updatePayload.is_public = data.isPublic;

    let { data: updated, error } = await client
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .is('deleted_at', null)
      .select(PROFILE_SELECT_COLUMNS)
      .single();

    if (error && error.code === '42703') {
      const legacy = await client
        .from('profiles')
        .update(updatePayload)
        .eq('id', userId)
        .is('deleted_at', null)
        .select(PROFILE_LEGACY_COLUMNS)
        .single();
      updated = legacy.data as typeof updated;
      error = legacy.error;
    }

    if (error || !updated) {
      if (isReadOnlyDatabaseError(error)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error('تعذر تحديث الملف الشخصي');
    }

    return this.toDomainProfile(updated as ProfileRow, true, accessToken);
  }

  async uploadAvatarBinary(
    userId: string,
    payload: AvatarBinaryPayload,
    accessToken?: string,
  ): Promise<{ avatarUrl: string; signedUrl: string }> {
    if (!accessToken) {
      throw new Error('غير مصرح');
    }

    const objectPath = `${userId}/avatar.webp`;
    const userClient = this.createUserClient(accessToken);

    let storageClient = this.serviceClient;
    let { error: uploadError } = await storageClient.storage
      .from('avatars')
      .upload(objectPath, payload.bytes, {
        contentType: 'image/webp',
        upsert: true,
      });

    if (uploadError) {
      // Fallback to owner JWT storage upload when service_role is absent (avatars_owner_insert RLS)
      await userClient.storage.from('avatars').remove([objectPath]).catch(() => undefined);
      const userUpload = await userClient.storage
        .from('avatars')
        .upload(objectPath, payload.bytes, {
          contentType: 'image/webp',
          upsert: false,
        });
      uploadError = userUpload.error;
      storageClient = userClient;
    }

    if (uploadError) {
      if (isReadOnlyDatabaseError(uploadError)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error('تعذر حفظ الصورة الشخصية');
    }

    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ avatar_url: objectPath })
      .eq('id', userId);

    if (updateErr) {
      if (isReadOnlyDatabaseError(updateErr)) {
        throw new Error(READ_ONLY_DB_USER_MESSAGE);
      }
      throw new Error('تعذر ربط الصورة بالملف الشخصي');
    }

    const { data: signed } = await storageClient.storage
      .from('avatars')
      .createSignedUrl(objectPath, 3600);

    return {
      avatarUrl: objectPath,
      signedUrl: signed?.signedUrl ?? '',
    };
  }
}
