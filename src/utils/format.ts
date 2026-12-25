import { blue, bold, dim } from '@dephub/colors';

/** Formats a duration in milliseconds as dimmed text. */
export function formatDuration(duration: number) {
  return dim(`in ${duration.toFixed(0)}ms`);
}

/** Formats the log prefix with a timestamp and uppercase label. */
export function formatPrefix(name: string): string {
  const time = new Date().toLocaleTimeString([], { hour12: false });

  return `${dim(time)} ${blue(bold(name.toUpperCase()))}`;
}
