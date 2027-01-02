// Calendar file with an alert 7 days before; works with Google, Apple and Outlook calendars
export function calendar(title: string, date: string) {
  const day = date.replaceAll("-", "");
  const end = new Date(date + "T00:00:00Z"); end.setUTCDate(end.getUTCDate() + 1);
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ClaimMadad//EN", "BEGIN:VEVENT", `UID:${day}-${Date.now()}@claimmadad`, `DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d{3}/g, "")}`, `DTSTART;VALUE=DATE:${day}`, `DTEND;VALUE=DATE:${end.toISOString().slice(0, 10).replaceAll("-", "")}`, `SUMMARY:${title.replace(/([,;\\])/g, "\\$1")}`, "BEGIN:VALARM", "TRIGGER:-P7D", "ACTION:DISPLAY", "DESCRIPTION:Reminder", "END:VALARM", "END:VEVENT", "END:VCALENDAR"].join("\r\n");
}
export function remind(title: string, date: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([calendar(title, date)], { type: "text/calendar" }));
  a.download = "claimmadad-reminder.ics"; a.click();
}
