export const EMPLOYMENT_TYPES = [
  'Full Time',
  'Part Time',
  'Contract',
  'Temporary',
  'Internship',
  'Other',
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number];
