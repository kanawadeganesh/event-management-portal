import { CODES } from '../constants/error-codes.js';
import { DateTime, IANAZone } from 'luxon';
import { ApiError } from './api-error.js';
export const validTimezone = (zone) => IANAZone.isValidZone(zone);
/**
 * Normalize a wall time to UTC without relying on the server timezone.
 * @param {string} date Local calendar date (YYYY-MM-DD).
 * @param {string} time Local time (HH:mm).
 * @param {string} zone IANA timezone identifier.
 * @returns {Date} The unambiguous UTC publishing instant.
 * @throws {ApiError} For invalid zones, calendar values, DST gaps or DST overlaps.
 */
export function toPublishInstant(date, time, zone) {
  if (!validTimezone(zone))
    throw new ApiError(422, 'Invalid IANA timezone.', CODES.INVALID_TIMEZONE);
  const local = `${date}T${time}`;
  const value = DateTime.fromISO(local, { zone, setZone: true });
  if (!value.isValid || value.toFormat("yyyy-MM-dd'T'HH:mm") !== local)
    throw new ApiError(
      422,
      'The local date/time does not exist in this timezone.',
      CODES.INVALID_LOCAL_TIME,
    );
  if (value.getPossibleOffsets().length !== 1)
    throw new ApiError(
      422,
      'The local date/time is ambiguous due to daylight saving. Choose another time.',
      CODES.INVALID_LOCAL_TIME,
    );
  return value.toUTC().toJSDate();
}
export const localTime = (date, zone) =>
  DateTime.fromJSDate(date, { zone: 'utc' }).setZone(zone).toISO();
