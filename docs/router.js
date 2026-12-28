'use strict';
(() => {
  const { esc, norm, route, routePieces } = HSL.core;
  const { events, hiddenEventIds, hasRegional } = HSL.catalog;
  const { aliases, trName, chinaIds, chinaRoute, resolveEvent, defaultEvent } = HSL.model;

  function replace(path, state) {
    if (route() === path) {
      history.replaceState(state, '');
      return;
    }
    try {
      history.replaceState(state, '', '#' + path);
    } catch (error) {
      // Some file viewers allow a fragment change but reject URLs in replaceState.
      if (error.name !== 'SecurityError' || location.protocol !== 'file:') throw error;
      location.replace('#' + path);
      history.replaceState(state, '');
    }
  }

  function canonical(path) {
    if (route() !== path) replace(path, null);
  }

  const chinaEvent = () => chinaIds.find(id => String(events[id].season) === routePieces()[1]) || chinaIds[0];
  const resultsEvent = () => resolveEvent(routePieces()[1]) || defaultEvent;

  function pageKey(labels) {
    const [top, slug] = routePieces();
    if ((top === 'regional' && !hasRegional) || (top === 'results' && hiddenEventIds.has(slug))) {
      canonical('events');
      return 'events';
    }
    if (top === 'team' || (top === 'teams' && slug)) {
      const id = aliases.get(norm(slug || ''));
      if (!id) { canonical('teams'); return 'teams'; }
      canonical('team/' + id);
      labels.team = esc(trName(id));
      return 'team';
    }
    if (top === 'results') {
      canonical('results/' + resultsEvent());
      return top;
    }
    if (top === 'china' && chinaIds.length) {
      canonical(chinaRoute(chinaEvent()));
      return top;
    }
    return Object.hasOwn(labels, route()) ? route() : 'home';
  }

  // Each history entry owns its filters. Never create one browser-back step per keystroke.
  function saveFilters(scope, filters) {
    const path = scope === 'results' ? 'results/' + filters.event : route();
    replace(path, { hsl: { path, ...filters } });
  }

  function readFilters() {
    const state = history.state?.hsl;
    return state?.path === route() ? state : null;
  }

  HSL.router = { pageKey, chinaEvent, resultsEvent, readFilters, saveFilters };
})();
