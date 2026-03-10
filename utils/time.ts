import { formatInTimeZone } from 'date-fns-tz';

export const formatDisplayTime = (utcDate: string, timezone: string) => {
  return formatInTimeZone(new Date(utcDate), timezone, 'HH:mm (zzz)');
};