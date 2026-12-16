/**
 * Student passwords: set by the coach, 6–20 lower-case letters or digits (6 is Supabase's minimum).
 * The same rule is copied in the students Edge Function and the student_passwords SQL check.
 */
export const PASSWORD = /^[a-z0-9]{6,20}$/;

export const isPassword = (s: string): boolean => PASSWORD.test(s);

/** What a child types (capitals from an iPad keyboard, spaces) turned into a possible password. */
export const cleanPassword = (s: string): string =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 20);
