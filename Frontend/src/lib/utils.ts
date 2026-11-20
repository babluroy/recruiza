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
