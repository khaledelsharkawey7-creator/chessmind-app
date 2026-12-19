import { OpeningCourse } from './types';
import { CLOSED_SICILIAN_COURSE } from './closedSicilian';

export * from './types';
export { CLOSED_SICILIAN_COURSE };

/**
 * Scalable registry of all available Openings Trainer courses.
 * Adding a new opening requires ONLY adding a new data file and appending it here.
 */
export const OPENING_COURSES: readonly OpeningCourse[] = [
  CLOSED_SICILIAN_COURSE,
];

export function getOpeningCourseById(id: string): OpeningCourse | null {
  return OPENING_COURSES.find((course) => course.id === id) ?? null;
}
