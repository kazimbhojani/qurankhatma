import { clsx } from 'clsx';
import type { User } from 'firebase/auth';

export function cn(...values: Array<string | false | null | undefined>) {
  return clsx(values);
}

export function formatDate(date: string | null) {
  if (!date) return 'No target date';
  return new Intl.DateTimeFormat('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function toInputDate(date: string | null) {
  if (!date) return '';
  return date.slice(0, 10);
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function createPublicId(name: string) {
  return `${slugify(name) || 'khatma'}-${Math.random().toString(36).slice(2, 8)}`;
}

export function isPermanentUser(user: User | null) {
  if (!user) return false;
  return user.providerData.some((provider) => provider.providerId !== 'firebase');
}

export function initials(value: string) {
  return value
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');
}

// A claim older than this is surfaced as "stale" so organizers can release it.
export const STALE_CLAIM_DAYS = 14;

export function timeAgo(value: string | null | undefined) {
  if (!value) return '';
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.floor((Date.now() - then) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function isStaleClaim(claimedAt: string | null | undefined) {
  if (!claimedAt) return false;
  const then = new Date(claimedAt).getTime();
  if (Number.isNaN(then)) return false;
  return Date.now() - then > STALE_CLAIM_DAYS * 24 * 60 * 60 * 1000;
}
