// Approved seed hours for explicit previews only. Live public views use the published timetable.
import { defaultTimetable, DAY_NAMES, pilotClubId } from "@tti/domain";
export const websiteSessions = defaultTimetable().weekly.map(w => ({ id: w.id, clubId: pilotClubId, title: w.title, audience: w.audience, day: DAY_NAMES[w.day], time: `${w.start}–${w.end}`, venue: w.venue }));
