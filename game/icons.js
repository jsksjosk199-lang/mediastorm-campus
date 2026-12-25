const icons = {
  car: '<path d="M3 10.5 5.2 5.9Q5.6 5 7 5h10q1.4 0 1.8.9l2.2 4.6M2 8.2l1.3.6m18.7-.6-1.3.6M3 10.5Q2 11 2 13v4h20v-4q0-2-1-2.5ZM4 17v2h3v-2m10 0v2h3v-2M5 13l3 .6m11-.6-3 .6m-5 1h2"/>',
  link: '<path d="M9 7 11.8 4.2a5.65 5.65 0 0 1 8 8L17 15M7 9l-2.8 2.8a5.65 5.65 0 0 0 8 8L15 17M8.7 15.3l6.6-6.6"/>',
  logo:
    '<g fill="currentColor" stroke="none">' +
    Array.from(
      { length: 6 },
      (_, i) => '<path transform="rotate(' + i * 60 + ' 12 12)" d="M6.8 1.85h10.4l3 5.25H9.83Z"/>',
    ).join('') +
    '</g>',
  pin: '<path d="M19.5 10c0 5.2-7.5 12-7.5 12S4.5 15.2 4.5 10a7.5 7.5 0 1 1 15 0Z"/><circle cx="12" cy="10" r="2.8"/>',
  map: '<path d="m2.5 5 6.4-2.5 6.3 2.5 6.3-2.5V19l-6.3 2.5L8.9 19l-6.4 2.5ZM9 3v16m6.2-14v16"/>',
  compass: '<circle cx="12" cy="12" r="9.5"/><path d="m16.8 7.2-2.9 6.7-6.7 2.9 2.9-6.7Z"/>',
  sun: '<circle cx="12" cy="12" r="4.4"/><path d="M12 1v2.2M12 21v2M1 12h2m18 0h2M4 4l1.55 1.55M18.45 18.45 20 20M4 20l1.55-1.55M18.45 5.55 20 4"/>',
  sunset:
    '<path d="M1.5 17h21M5 21h14M6 17a6 6 0 0 1 12 0M12 8V2M9 5l3 3 3-3M3 9l1.8 1.8M21 9l-1.8 1.8M1.5 14H3m18 0h1.5"/>',
  moon: '<path d="M21.5 14.6A10 10 0 1 1 9.4 2.5 9.5 9.5 0 0 0 21.5 14.6Z"/><path d="M17 2v6m-3-3h6"/>',
  clap: '<path d="m2 7 18.5-4.6 1 4L3 11ZM3 11h18v9.5H3zM6 6l3 3m3-4.5 3 3m-8 7h8"/>',
  film: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M6.5 4v16m11-16v16M2 9h4m-4 6h4m12-6h4m-4 6h4M7 12h10"/>',
  camera:
    '<path d="M3.8 6.5H7l1.8-3h6.4l1.8 3h3.2c1 0 1.8.8 1.8 1.8v10.4c0 1-.8 1.8-1.8 1.8H3.8c-1 0-1.8-.8-1.8-1.8V8.3c0-1 .8-1.8 1.8-1.8Z"/><circle cx="12" cy="13" r="4.1"/>',
  drone:
    '<circle cx="5.6" cy="5.6" r="3.35"/><circle cx="18.4" cy="5.6" r="3.35"/><circle cx="5.6" cy="18.4" r="3.35"/><circle cx="18.4" cy="18.4" r="3.35"/><path d="m5.6 5.6 12.8 12.8m-12.8 0L18.4 5.6"/><rect x="10" y="9" width="4" height="6" rx="1" fill="currentColor"/>',
  megaphone: '<path d="m3 10 15-6v14L3 14Zm3 5 2 6h4l-1.5-5M21 9v4"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  notebook: '<path d="M6 3h14v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM4 17h16M8 3v14M11 7h6M11 10h4"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M8.8 9a3.2 3.2 0 1 1 4.8 2.8c-1 .7-1.6.9-1.6 2.2m0 3h.01"/>',
  full: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
  view: '<path d="M2 12s3.7-7 10-7 10 7 10 7-3.7 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  album:
    '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="m3 16 5-4 4.5 4 4.1-5 4.4 4"/><circle cx="8.7" cy="8.2" r="1.5"/>',
  role: '<circle cx="9.5" cy="7" r="4"/><path d="M2.5 21v-2a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v2m0-18a4 4 0 0 1 .3 8m2 3a6 6 0 0 1 3 5v2"/>',
  check: '<path d="m4 12 5.2 5.2L20 6.4"/>',
  x: '<path d="m5 5 14 14M19 5 5 19"/>',
  right: '<path d="m9 5 7 7-7 7"/>',
  forward: '<path d="M3 12h17m-7-7 7 7-7 7"/>',
  back: '<path d="M21 12H4m7-7-7 7 7 7"/>',
  up: '<path d="M12 22V3m-7 7 7-7 7 7"/>',
  down: '<path d="M12 2v19m-7-7 7 7 7-7"/>',
  play: '<path d="M6.5 3.5v17l14-8.5Z" fill="currentColor"/>',
  volume: '<path d="M4 9h3l5-4v14l-5-4H4zM15 9a4 4 0 0 1 0 6m3-9a8 8 0 0 1 0 12"/>',
  mute: '<path d="M4 9h3l5-4v14l-5-4H4zM16 10l5 5m0-5-5 5"/>',
  pause: '<path d="M7.5 5v14m9-14v14" stroke-width="5"/>',
  talk: '<path d="M4 4h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4v-4H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"/><path d="M7 11h.1M12 11h.1M17 11h.1" stroke-width="2.5"/>',
  coffee:
    '<path d="M4 8h13v7a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5Zm13 1h2a3 3 0 0 1 0 6h-2M6 2v2m4-2v2m4-2v2M3 22h16"/>',
  paw: '<path d="M12 11c-2.5 0-6 4.2-6 6.9C6 21 9 20 12 20s6 1 6-2.1c0-2.7-3.5-6.9-6-6.9Z"/><circle cx="4" cy="10" r="1.7"/><circle cx="20" cy="10" r="1.7"/><circle cx="9" cy="5" r="1.8"/><circle cx="15" cy="5" r="1.8"/>',
  game: '<path d="M6 5h12c2.5 0 4.7 11.6 3.7 13.5-1.4 2.3-4.1-.9-6.2-3.5h-7c-2.1 2.6-4.8 5.8-6.2 3.5C1.3 16.6 3.5 5 6 5Z"/><path d="M8 8v5m-2.5-2.5h5M16 11h.1m1.9-2h.1"/>',
  spark: '<path d="m11 3 2.5 6.4L20 12l-6.5 2.6L11 21l-2.5-6.4L2 12l6.5-2.6Zm8-2v5m-2.5-2.5h5"/>',
  download: '<path d="M12 2v13m-5-5 5 5 5-5M4 15v6h16v-6"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 2v7M5 10h14"/>',
  walk: '<circle cx="14" cy="4" r="2"/><path d="m5 12 2-3 5-2 4 4 4 1M12 8l-2 6 4 2 2 6m-6-8-2 5-4 2"/>',
  star: '<path d="m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8-6.2-3.2L5.8 21 7 14.2 2 9.3l6.9-1Z"/>',
  focus: '<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/><circle cx="12" cy="12" r="3.5"/>',
  home: '<path d="m2 11 10-9 10 9m-17-2v12h14V9M10 21v-7h4v7"/>',
  swap: '<path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/>',
  heart: '<path d="M12 21S2 15 2 8a5.4 5.4 0 0 1 10-2.5A5.4 5.4 0 0 1 22 8c0 7-10 13-10 13Z"/>',
  clock: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6v6l4 2"/>',
  plus: '<path d="M12 4v16M4 12h16"/>',
  minus: '<path d="M4 12h16"/>',
  refresh: '<path d="M20.3 9A8.8 8.8 0 1 0 20 16M20.6 3.5V10H14"/>',
  target:
    '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
}
export function icon(id, size = 22) {
  return (
    '<svg width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (icons[id] || icons.spark) +
    '</svg>'
  )
}
