import path from 'path';
import { notFound } from 'next/navigation';
import { getDatabasePath } from '@/lib/server/db';
import { isUploadLocked, resolveExpectedUploadToken } from './setupHelper';
import UploadDbClient from './UploadDbClient';

export const dynamic = 'force-dynamic';

export default function UploadDbPage() {
  const dbPath = getDatabasePath();
  if (isUploadLocked(dbPath)) {
    notFound();
  }

  const tokenInfo = resolveExpectedUploadToken();
  return (
    <UploadDbClient
      configured={tokenInfo.configured}
      tokenMode={tokenInfo.mode}
      targetDbFilename={path.basename(dbPath)}
    />
  );
}
