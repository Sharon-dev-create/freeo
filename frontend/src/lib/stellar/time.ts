export function formatPublicationTime(timestamp: bigint): { relative: string; full: string } {
  const date = new Date(Number(timestamp) * 1000);
  if (Number.isNaN(date.getTime())) return { relative: "Unknown time", full: "Unknown publication time" };
  const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  const relative = seconds < 60 ? "just now" : seconds < 3600 ? `${Math.floor(seconds / 60)}m ago` : seconds < 86400 ? `${Math.floor(seconds / 3600)}h ago` : `${Math.floor(seconds / 86400)}d ago`;
  return { relative, full: date.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" }) };
}
