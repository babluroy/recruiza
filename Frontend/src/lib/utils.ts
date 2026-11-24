import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function extractArray<T = any>(data: any, preferredKey?: string): T[] {
  if (!data) return [];
  if (Array.isArray(data)) return data;
  if (preferredKey && Array.isArray(data[preferredKey])) return data[preferredKey];
  if (Array.isArray(data.jobPosts)) return data.jobPosts;
  if (Array.isArray(data.applications)) return data.applications;
  if (Array.isArray(data.interviews)) return data.interviews;
  if (Array.isArray(data.interviewers)) return data.interviewers;
  if (Array.isArray(data.members)) return data.members;
  if (Array.isArray(data.data)) return data.data;
  return [];
}

/**
 * Converts a UTC Date/ISO string to local 'YYYY-MM-DDTHH:mm' suitable for <input type="datetime-local">.
 * Unlike date.toISOString().slice(0, 16) which stays in UTC, this uses the browser's local timezone.
 */
export function formatToLocalDatetimeInput(dateInput: string | Date | null | undefined): string {
  if (!dateInput) return '';
  const date = typeof dateInput === 'string' ? new Date(dateInput) : dateInput;
  if (isNaN(date.getTime())) return '';

  const pad = (n: number) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());

  return `${year}-${month}-${day}T${hours}:${minutes}`;
}
