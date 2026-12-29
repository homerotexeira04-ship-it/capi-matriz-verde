// Íconos propios, todos del mismo trazo. Reemplazan a los emojis, que cambian de dibujo según la computadora y no combinaban con las letras.
const S = d => `<svg class="sg" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
export const SG = {
  camara: S('<path d="M3 8.5a2 2 0 0 1 2-2h2.2L9 4h6l1.8 2.5H19a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="12.7" r="3.6"/>'),
  termo: S('<path d="M14.5 14V5a2.5 2.5 0 0 0-5 0v9a4.5 4.5 0 1 0 5 0z"/><path d="M12 9v8"/>'),
  video: S('<rect x="2.5" y="6.5" width="12.5" height="11" rx="2.5"/><path d="M15 11l6-3.5v9L15 13"/>'),
  casa: S('<path d="M3.5 11.5 12 4l8.5 7.5"/><path d="M6 10v9.5h12V10M10 19.5V14h4v5.5"/>'),
  guitarra: S('<path d="M13 11l7-7M18 3.5l2.5 2.5"/><path d="M13.5 14c.8 3-1.5 6.5-5 6.5S3 18 3 15.5 6.5 10 9.5 10.5z"/><circle cx="8.5" cy="15" r="1.3"/>'),
  eol: S('<path d="M12 12v9.5M12 12c-1-3-.8-6 0-9 .8 3 1 6 0 9zM12 12c-3.1.6-5.8 1.9-8 4 2.9-.7 5.8-1.8 8-4zM12 12c3.1.6 5.8 1.9 8 4-2.9-.7-5.8-1.8-8-4z"/>'),
  sol: S('<circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4"/>'),
  bat: S('<rect x="3" y="7" width="16" height="10" rx="2.5"/><path d="M21.5 10.5v3M7 10.5v3M10.5 10.5v3M14 10.5v3"/>'),
  bio: S('<path d="M5 19c0-9 5-14 15-14 0 10-5 14-11 14-2 0-4-1-4-3"/><path d="M4 21c3-6 6-9 11-11"/>'),
  gas: S('<path d="M12 2.8c.6 3.5 5.7 5.7 5.7 11a5.7 5.7 0 0 1-11.4 0c0-2.2 1-3.7 2.2-4.9.3 1.5.9 2.4 1.9 2.9-.4-3.6.2-6.6 1.6-9z"/>'),
  ic: S('<path d="M8 2.5V7M16 2.5V7M5.5 7h13v3.5a6.5 6.5 0 0 1-13 0zM12 17v4.5"/>'),
  ef: S('<path d="M9 17.5c0-2.5-3-4-3-7.7a6 6 0 0 1 12 0c0 3.7-3 5.2-3 7.7zM9.5 21h5"/>'),
  dr: S('<path d="M4 20v-4M9.3 20v-7.5M14.7 20V8.5M20 20V4"/>'),
  ev: S('<rect x="3" y="4.5" width="18" height="13" rx="2.5"/><path d="M3 11.5h18M12 4.5v7"/><circle cx="7.5" cy="18" r="1.9"/><circle cx="16.5" cy="18" r="1.9"/>'),
  h2: S('<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/><path d="M9.5 15a2.8 2.8 0 0 0 2.5 2.6"/>'),
  ext: S('<path d="M20.5 6.5a4.8 4.8 0 0 1-6.6 5.8L7 19.2a2 2 0 0 1-2.8-2.8l6.9-6.9a4.8 4.8 0 0 1 5.8-6.6L14 5.8l.6 3 3 .6z"/>'),
};
