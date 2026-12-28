'use strict';
(() => {
  // Keep the source data intact. Build all page and search indexes from the same selection.
  const { roster, media } = HSL;
  const { norm } = HSL.core;
  const participants = row => row.guest ? [] : row.teams || [row.team];
  const series = event => event.series || (event.regional ? 'rcap' : undefined);
  const visible = event => roster.visibility[series(event)] !== false;
  const isRegional = event => series(event) === 'rcap';
  const hiddenEventIds = new Set();
  const events = Object.fromEntries(Object.entries(roster.events).filter(([id, event]) => {
    if (visible(event)) return true;
    hiddenEventIds.add(id);
    if (event.legacyId) hiddenEventIds.add(event.legacyId);
    return false;
  }));
  const upcoming = roster.upcoming.filter(visible);
  const hasRegional = [...Object.values(events), ...upcoming].some(isRegional);
  const rows = roster.rows.filter(r => Object.hasOwn(events, r.event));
  const clubIds = new Set(rows.flatMap(participants));

  // An explicit club alias can also be an entry name exclusive to a hidden event.
  const hiddenNames = new Map();
  for (const row of roster.rows) {
    if (!hiddenEventIds.has(row.event)) continue;
    for (const id of participants(row)) {
      if (!hiddenNames.has(id)) hiddenNames.set(id, new Set());
      for (const name of [row.entry, row.cn]) if (name) hiddenNames.get(id).add(norm(name));
    }
  }
  const clubs = Object.fromEntries(Object.entries(roster.clubs)
    .filter(([id]) => clubIds.has(id))
    .map(([id, club]) => [id, club.aliases
      ? { ...club, aliases: club.aliases.filter(name => !hiddenNames.get(id)?.has(norm(name))) }
      : club]));

  const photos = Object.fromEntries(Object.entries(media.photos)
    .filter(([, photo]) => Object.hasOwn(events, photo.event)));
  const hasPhoto = key => Object.hasOwn(photos, key);
  // Stories inherit their cover's event. An optional sixth field identifies a different event.
  const stories = media.stories.filter(([, cover, , , , event]) =>
    hasPhoto(cover) && (!event || Object.hasOwn(events, event)));

  HSL.catalog = {
    events, upcoming, rows, clubs, participants, isRegional, hasRegional, hiddenEventIds,
    photos, stories,
    galleryKeys: media.galleryKeys.filter(hasPhoto),
    groupPhotos: media.groupPhotos.filter(hasPhoto),
    heroKeys: media.heroKeys.filter(hasPhoto),
    slideKeys: media.slideKeys.filter(hasPhoto)
  };
})();
