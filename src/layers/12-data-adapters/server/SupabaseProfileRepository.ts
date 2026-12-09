// ==============================================================================
// Yemen Developers Community — Supabase Server Profile Repository (Layer 12 Server)
// Uses user JWT client for RLS enforcement + service_role strictly for private avatar signed URLs.
// ==============================================================================

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { ProfileUpdatePayload, UserProfile } from '../../08-domain';
import type { AvatarBinaryPayload, IProfileRepository } from '../../11-repository-contracts';
import type { SupabaseAdapterConfig } from './SupabaseAuthAdapter';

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
  created_at: string;
  updated_at: string;
}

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
      isAdmin: row.is_admin,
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

    const { data, error } = await client
      .from('profiles')
      .select(
        'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at',
      )
      .ilike('username', username.trim().toLowerCase())
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const row = data as ProfileRow;
    const isOwner = viewerId !== null && viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : undefined);
  }

  async getById(userId: string, accessToken?: string): Promise<UserProfile | null> {
    const client = this.createUserClient(accessToken);
    let viewerId: string | null = null;
    if (accessToken) {
      const { data: userData } = await client.auth.getUser(accessToken);
      viewerId = userData.user?.id ?? null;
    }

    const { data, error } = await client
      .from('profiles')
      .select(
        'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at',
      )
      .eq('id', userId)
      .is('deleted_at', null)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const row = data as ProfileRow;
    const isOwner = viewerId === row.id;
    return this.toDomainProfile(row, isOwner, isOwner ? accessToken : undefined);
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

    const { data, error } = await client
      .from('profiles')
      .select(
        'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at',
      )
      .is('deleted_at', null)
      .eq('is_public', true)
      .or(`display_name.ilike.%${safeTerm}%,username.ilike.%${safeTerm}%`)
      .order('created_at', { ascending: false })
      .limit(safeLimit);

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

    const { data: updated, error } = await client
      .from('profiles')
      .update(updatePayload)
      .eq('id', userId)
      .is('deleted_at', null)
      .select(
        'id, username, display_name, email, avatar_url, bio, location, website, github_url, linkedin_url, is_public, is_admin, created_at, updated_at',
      )
      .single();

    if (error || !updated) {
      throw new Error('تعذر تحديث الملف الشخصي');
    }

    return this.toDomainProfile(updated as ProfileRow, true);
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
    const { error: uploadError } = await this.serviceClient.storage
      .from('avatars')
      .upload(objectPath, payload.bytes, {
        contentType: 'image/webp',
        upsert: true,
      });

    if (uploadError) {
      throw new Error('تعذر حفظ الصورة الشخصية');
    }

    const userClient = this.createUserClient(accessToken);
    const { error: updateErr } = await userClient
      .from('profiles')
      .update({ avatar_url: objectPath })
      .eq('id', userId);

    if (updateErr) {
      throw new Error('تعذر ربط الصورة بالملف الشخصي');
    }

    const { data: signed } = await this.serviceClient.storage
      .from('avatars')
      .createSignedUrl(objectPath, 3600);

    return {
      avatarUrl: objectPath,
      signedUrl: signed?.signedUrl ?? '',
    };
  }
}
