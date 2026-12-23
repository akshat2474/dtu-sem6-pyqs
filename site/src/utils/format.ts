export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.round(kb)} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function buildFileUrl(relativePath: string): string {
  const encoded = relativePath
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
  return `/files/${encoded}`;
}

export function formatExamType(examType: string): string {
  if (examType === 'MidSem') return 'Mid Sem';
  if (examType === 'EndSem') return 'End Sem';
  return examType;
}

export function fileBaseName(relativePath: string): string {
  const parts = relativePath.split('/');
  return parts[parts.length - 1] || relativePath;
}
