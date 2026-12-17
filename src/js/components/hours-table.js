// Opening hours table with today's row marked. Used on About and Contacts.

import { escapeHTML } from '../core/dom.js';
import { hoursFor } from '../services/hours.js';

export function hoursTableHTML(hours, now) {
  const todayName = hoursFor(hours, now.getDay()).day;
  const rows = hours.map((h) => {
    const isToday = h.day === todayName;
    const time = h.open ? `${h.open} to ${h.close}` : 'Closed';
    return `
      <tr class="hours__row${isToday ? ' hours__row--today' : ''}"${isToday ? ' aria-current="date"' : ''}>
        <th class="hours__day" scope="row">${escapeHTML(h.day)}${isToday ? ' <span class="hours__mark">(today)</span>' : ''}</th>
        <td class="hours__time">${time}</td>
      </tr>`;
  });
  return `
    <table class="hours">
      <caption class="visually-hidden">Opening hours by day of the week</caption>
      <tbody>${rows.join('')}</tbody>
    </table>`;
}
