import { Capacitor, registerPlugin } from '@capacitor/core';

export interface SafPickFolderResult {
  uri: string;
  displayName: string;
  subfolderName: string;
  createdSubfolder: boolean;
  hasRead: boolean;
  hasWrite: boolean;
}

export interface SafCheckPermissionResult {
  valid: boolean;
  hasRead: boolean;
  hasWrite: boolean;
  displayName?: string;
  error?: string;
}

export interface SafWriteFileResult {
  uri: string;
  bytesWritten: number;
  path: string;
}

export interface SafReadFileResult {
  exists: boolean;
  sizeBytes?: number;
  textContent?: string;
  dataBase64?: string;
  usedRootFallback?: boolean;
}

export interface SafListFilesResult {
  files: Array<{
    name: string;
    mimeType: string;
    isDirectory: boolean;
    sizeBytes: number;
  }>;
}

interface BackupFolderPluginInterface {
  pickFolder(options?: {
    subfolderName?: string;
    createSubfolder?: boolean;
  }): Promise<SafPickFolderResult>;
  checkFolderPermission(options: {
    uri: string;
  }): Promise<SafCheckPermissionResult>;
  writeFile(options: {
    treeUri: string;
    relativePath: string;
    subfolderName?: string;
    mimeType?: string;
    textContent?: string;
    dataBase64?: string;
  }): Promise<SafWriteFileResult>;
  readFile(options: {
    treeUri: string;
    relativePath: string;
    subfolderName?: string;
    asBase64?: boolean;
    checkRootFallback?: boolean;
  }): Promise<SafReadFileResult>;
  listFiles(options: {
    treeUri: string;
    relativePath?: string;
    subfolderName?: string;
  }): Promise<SafListFilesResult>;
  releaseFolderPermission(options: { uri: string }): Promise<{ ok: boolean }>;
}

const BackupFolder = registerPlugin<BackupFolderPluginInterface>('BackupFolder');

export function isAndroidSafAvailable(): boolean {
  return Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android';
}

export async function pickSafBackupFolder(options?: {
  subfolderName?: string;
  createSubfolder?: boolean;
}): Promise<SafPickFolderResult> {
  if (!isAndroidSafAvailable()) {
    throw new Error(
      'সিস্টেম ফোল্ডার পিকার (SAF) শুধু Android অ্যাপে চলে।'
    );
  }
  return BackupFolder.pickFolder({
    subfolderName: options?.subfolderName ?? 'GolperBoi',
    createSubfolder: options?.createSubfolder ?? true,
  });
}

export async function checkSafFolderPermission(
  uri: string
): Promise<SafCheckPermissionResult> {
  if (!isAndroidSafAvailable()) {
    return {
      valid: false,
      hasRead: false,
      hasWrite: false,
      error: 'ফোল্ডার অটো ব্যাকআপ শুধু Android অ্যাপে চলে।',
    };
  }
  return BackupFolder.checkFolderPermission({ uri });
}

export async function writeSafBackupFile(options: {
  treeUri: string;
  relativePath: string;
  subfolderName?: string;
  mimeType?: string;
  textContent?: string;
  dataBase64?: string;
}): Promise<SafWriteFileResult> {
  return BackupFolder.writeFile({
    ...options,
    subfolderName: options.subfolderName ?? 'GolperBoi',
  });
}

export async function readSafBackupFile(options: {
  treeUri: string;
  relativePath: string;
  subfolderName?: string;
  asBase64?: boolean;
  checkRootFallback?: boolean;
}): Promise<SafReadFileResult> {
  return BackupFolder.readFile({
    ...options,
    subfolderName: options.subfolderName ?? 'GolperBoi',
  });
}

export async function listSafBackupFiles(options: {
  treeUri: string;
  relativePath?: string;
  subfolderName?: string;
}): Promise<SafListFilesResult> {
  return BackupFolder.listFiles({
    ...options,
    subfolderName: options.subfolderName ?? 'GolperBoi',
  });
}

export async function releaseSafFolderPermission(uri: string): Promise<void> {
  if (!isAndroidSafAvailable() || !uri) return;
  await BackupFolder.releaseFolderPermission({ uri }).catch(() => undefined);
}
