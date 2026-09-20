import { describe, it, expect, vi } from 'vitest';
import { SupabaseStorageProvider } from '../src/storage/supabase-storage-provider.js';
import { getStorageProvider, setCustomStorageProvider } from '../src/storage/index.js';
import { MockStorageProvider } from '../src/storage/mock-storage-provider.js';
import { loadConfig } from '../src/config/index.js';
import { UserService } from '../src/services/user-service.js';
import { newDb } from 'pg-mem';
import { Kysely, PostgresDialect } from 'kysely';
import { Database } from '../src/db/types.js';
import * as initialMigration from '../src/db/migrations/001_initial_schema.js';
import { seedInitialTaxonomyAndConfig } from '../src/db/seed.js';
import { generateUuidV7 } from '../src/db/client.js';

describe('SupabaseStorageProvider Unit Tests', () => {
  it('throws when initialized without credentials and no client provided', () => {
    expect(() => {
      new SupabaseStorageProvider({
        supabaseUrl: '',
        supabaseServiceRoleKey: '',
      });
    }).toThrow(/requires both supabaseUrl and supabaseServiceRoleKey/);
  });

  it('initializes with default bucket oncampus-media', () => {
    const mockClient = {
      storage: {
        from: vi.fn(),
      },
    } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    expect(provider.providerName).toBe('supabase');
    expect(provider.defaultBucket).toBe('oncampus-media');
  });

  it('uploads object with putObject and throws on error', async () => {
    const uploadMock = vi.fn().mockResolvedValue({ error: null });
    const fromMock = vi.fn().mockReturnValue({ upload: uploadMock });
    const mockClient = { storage: { from: fromMock } } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    const testData = Buffer.from('hello world');
    await provider.putObject({
      key: 'test/path.jpg',
      data: testData,
      contentType: 'image/jpeg',
    });

    expect(fromMock).toHaveBeenCalledWith('oncampus-media');
    expect(uploadMock).toHaveBeenCalledWith('test/path.jpg', testData, {
      contentType: 'image/jpeg',
      upsert: true,
    });

    // Error handling
    uploadMock.mockResolvedValueOnce({ error: { message: 'Bucket not found' } });
    await expect(
      provider.putObject({
        key: 'fail.jpg',
        data: testData,
      }),
    ).rejects.toThrow(/Failed to upload object to storage: Bucket not found/);
  });

  it('downloads object with getObject and returns buffer or null on missing', async () => {
    const encoded = new TextEncoder().encode('image content');
    const mockBlob = {
      type: 'image/png',
      arrayBuffer: vi.fn().mockResolvedValue(encoded.buffer),
    };

    const downloadMock = vi.fn().mockResolvedValue({ data: mockBlob, error: null });
    const fromMock = vi.fn().mockReturnValue({ download: downloadMock });
    const mockClient = { storage: { from: fromMock } } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    const result = await provider.getObject({ key: 'test/image.png' });
    expect(result).not.toBeNull();
    expect(result?.contentType).toBe('image/png');
    expect(result?.data.toString()).toBe('image content');

    // Missing returns null
    downloadMock.mockResolvedValueOnce({ data: null, error: { message: 'Object not found' } });
    const missingResult = await provider.getObject({ key: 'missing.png' });
    expect(missingResult).toBeNull();
  });

  it('deletes object with deleteObject and handles errors', async () => {
    const removeMock = vi.fn().mockResolvedValue({ error: null });
    const fromMock = vi.fn().mockReturnValue({ remove: removeMock });
    const mockClient = { storage: { from: fromMock } } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    await provider.deleteObject({ key: 'to-delete.png' });
    expect(removeMock).toHaveBeenCalledWith(['to-delete.png']);

    removeMock.mockResolvedValueOnce({ error: { message: 'Access denied' } });
    await expect(provider.deleteObject({ key: 'to-delete.png' })).rejects.toThrow(
      /Failed to delete object from storage/,
    );
  });

  it('retrieves metadata with headObject', async () => {
    const listMock = vi.fn().mockResolvedValue({
      data: [
        {
          name: 'photo.png',
          metadata: { size: 1024, mimetype: 'image/png' },
        },
      ],
      error: null,
    });
    const fromMock = vi.fn().mockReturnValue({ list: listMock });
    const mockClient = { storage: { from: fromMock } } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    const meta = await provider.headObject({ key: 'reports/123/photo.png' });
    expect(meta).toEqual({
      exists: true,
      sizeBytes: 1024,
      contentType: 'image/png',
    });
    expect(listMock).toHaveBeenCalledWith('reports/123', { search: 'photo.png' });

    // When file not found in list
    listMock.mockResolvedValueOnce({ data: [], error: null });
    const notFoundMeta = await provider.headObject({ key: 'reports/123/missing.png' });
    expect(notFoundMeta).toBeNull();
  });

  it('generates signed upload and download URLs', async () => {
    const createSignedUploadUrlMock = vi.fn().mockResolvedValue({
      data: { signedUrl: 'https://example.supabase.co/upload-signed?token=abc' },
      error: null,
    });
    const createSignedUrlMock = vi.fn().mockResolvedValue({
      data: { signedUrl: 'https://example.supabase.co/download-signed?token=xyz' },
      error: null,
    });
    const fromMock = vi.fn().mockReturnValue({
      createSignedUploadUrl: createSignedUploadUrlMock,
      createSignedUrl: createSignedUrlMock,
    });
    const mockClient = { storage: { from: fromMock } } as any;

    const provider = new SupabaseStorageProvider({
      supabaseUrl: 'https://example.supabase.co',
      supabaseServiceRoleKey: 'test-key',
      client: mockClient,
    });

    const uploadIntent = await provider.generateUploadUrl({ key: 'reports/photo.png' });
    expect(uploadIntent.uploadUrl).toBe('https://example.supabase.co/upload-signed?token=abc');
    expect(uploadIntent.bucket).toBe('oncampus-media');
    expect(uploadIntent.key).toBe('reports/photo.png');

    const downloadUrl = await provider.generateDownloadUrl({ key: 'reports/photo.png' });
    expect(downloadUrl).toBe('https://example.supabase.co/download-signed?token=xyz');
  });
});

describe('Storage Provider Factory (getStorageProvider)', () => {
  it('returns MockStorageProvider by default for local/test env', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      STORAGE_PROVIDER_TYPE: 'mock',
    });

    const provider = getStorageProvider(config);
    expect(provider).toBeInstanceOf(MockStorageProvider);
  });

  it('throws if STORAGE_PROVIDER_TYPE is supabase but credentials missing', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      STORAGE_PROVIDER_TYPE: 'supabase',
      SUPABASE_URL: '',
      SUPABASE_SERVICE_ROLE_KEY: '',
    });

    expect(() => getStorageProvider(config)).toThrow(
      /SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured/,
    );
  });

  it('returns SupabaseStorageProvider when configured', () => {
    const config = loadConfig({
      NODE_ENV: 'test',
      STORAGE_PROVIDER_TYPE: 'supabase',
      SUPABASE_URL: 'https://project.supabase.co',
      SUPABASE_SERVICE_ROLE_KEY: 'secret-role-key',
      SUPABASE_STORAGE_BUCKET: 'custom-media-bucket',
    });

    const provider = getStorageProvider(config);
    expect(provider).toBeInstanceOf(SupabaseStorageProvider);
    expect(provider.defaultBucket).toBe('custom-media-bucket');
  });

  it('customStorageProvider overrides factory', () => {
    const custom = new MockStorageProvider();
    setCustomStorageProvider(custom);

    const provider = getStorageProvider();
    expect(provider).toBe(custom);

    setCustomStorageProvider(null);
  });
});

describe('UserService Account Removal Media Storage Cleanup', () => {
  it('cleans up media binaries from storage when student account is removed', async () => {
    const mem = newDb();
    const adapter = mem.adapters.createPg();
    const testDb = new Kysely<Database>({
      dialect: new PostgresDialect({ pool: new adapter.Pool() }),
    });

    await initialMigration.up(testDb);
    await seedInitialTaxonomyAndConfig(testDb);

    const mockStorage = new MockStorageProvider();
    const deleteSpy = vi.spyOn(mockStorage, 'deleteObject');

    const userService = new UserService(testDb, mockStorage);

    // Create admin user
    const adminId = generateUuidV7();
    await testDb
      .insertInto('users')
      .values({
        id: adminId,
        email: 'admin@amrita.edu',
        role: 'ADMIN',
        full_name: 'Campus Admin',
        is_active: true,
      })
      .execute();

    // Create student user
    const studentId = generateUuidV7();
    await testDb
      .insertInto('users')
      .values({
        id: studentId,
        email: 'student@amrita.edu',
        role: 'STUDENT',
        full_name: 'Test Student',
        is_active: true,
      })
      .execute();

    // Create student profile
    await testDb
      .insertInto('student_profiles')
      .values({
        user_id: studentId,
        student_id_number: 'AMR-1234',
      })
      .execute();

    // Query seeded category, priority, and room
    const category = await testDb.selectFrom('issue_categories').select(['id', 'name']).executeTakeFirst();
    const priority = await testDb.selectFrom('issue_priorities').select(['id', 'name']).executeTakeFirst();
    const room = await testDb.selectFrom('rooms_areas').select(['id', 'name']).executeTakeFirst();

    // Create report authored by student
    const reportId = generateUuidV7();
    await testDb
      .insertInto('reports')
      .values({
        id: reportId,
        tracking_number: 'TRK-2026-TEST',
        reporter_id: studentId,
        category_id: category!.id,
        category_snapshot: category!.name,
        priority_id: priority!.id,
        priority_snapshot: priority!.name,
        room_area_id: room!.id,
        location_snapshot: 'Test Area',
        title: 'Broken Light',
        description: 'Dark pathway near library',
        current_status: 'SUBMITTED',
      })
      .execute();

    // Put object in mock storage
    await mockStorage.putObject({
      bucket: 'oncampus-media',
      key: `reports/${reportId}/evidence.jpg`,
      data: Buffer.from('fake image'),
    });

    // Record in report_media
    await testDb
      .insertInto('report_media')
      .values({
        id: generateUuidV7(),
        report_id: reportId,
        uploader_id: studentId,
        storage_bucket: 'oncampus-media',
        storage_key: `reports/${reportId}/evidence.jpg`,
        original_file_name: 'evidence.jpg',
        mime_type: 'image/jpeg',
        file_size_bytes: 10,
      })
      .execute();

    // Remove student account
    const result = await userService.adminDeleteStudentAccount(adminId, studentId);
    expect(result.success).toBe(true);

    // Verify storage delete was called for the media item
    expect(deleteSpy).toHaveBeenCalledWith({
      bucket: 'oncampus-media',
      key: `reports/${reportId}/evidence.jpg`,
    });

    // Verify user is gone from DB
    const userInDb = await testDb
      .selectFrom('users')
      .where('id', '=', studentId)
      .selectAll()
      .executeTakeFirst();
    expect(userInDb).toBeUndefined();
  });
});
