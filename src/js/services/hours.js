// Opening hours: today's row and whether the library is open right now.

// JavaScript counts days from Sunday (0); the JSON lists them from Monday.
export function hoursFor(hours, jsDay) {
  return hours[(jsDay + 6) % 7];
}

export function toMinutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}

// One sentence on whether the library is open, e.g. "Open now until 18:00."
export function openingStatus(hours, now) {
  const todayHours = hoursFor(hours, now.getDay());
  const current = now.getHours() * 60 + now.getMinutes();

  if (todayHours.open) {
    if (current < toMinutes(todayHours.open)) {
      return { open: false, text: `Closed now. Opens today at ${todayHours.open}.` };
    }
    if (current < toMinutes(todayHours.close)) {
      return { open: true, text: `Open now until ${todayHours.close}.` };
    }
  }

  for (let ahead = 1; ahead <= 7; ahead += 1) {
    const next = hoursFor(hours, (now.getDay() + ahead) % 7);
    if (next.open) {
      const when = ahead === 1 ? 'tomorrow' : `on ${next.day}`;
      return { open: false, text: `Closed now. Opens ${when} at ${next.open}.` };
    }
  }
  return { open: false, text: 'Closed.' };
}
