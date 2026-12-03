// Dopame shares localStorage between all windows of an app, so two windows
// logged into different accounts would overwrite each other's token. Keep the
// live token and user in sessionStorage (per window) and only the last
// account in localStorage, behind the same keys the app already uses.
//
// Note: Dopame drops sessionStorage on reload, so a reload falls back to the
// last account in localStorage. Window identity survives navigation, which is
// what switching accounts between windows needs.
(function () {
  if (window.__havenWindowSession) return;
  window.__havenWindowSession = true;

  const SCOPED = new Set(['haven_token', 'haven_user']);
  const proto = Storage.prototype;
  const getItem = proto.getItem;
  const setItem = proto.setItem;
  const removeItem = proto.removeItem;
  const isLocal = (storage) => storage === window.localStorage;

  proto.getItem = function (key) {
    if (isLocal(this) && SCOPED.has(key)) {
      const scoped = window.sessionStorage.getItem(key);
      return scoped !== null ? scoped : getItem.call(this, key);
    }
    return getItem.call(this, key);
  };
  proto.setItem = function (key, value) {
    if (isLocal(this) && SCOPED.has(key)) {
      try { window.sessionStorage.setItem(key, String(value)); } catch { /* storage unavailable */ }
    }
    return setItem.call(this, key, value);
  };
  proto.removeItem = function (key) {
    if (isLocal(this) && SCOPED.has(key)) {
      try { window.sessionStorage.removeItem(key); } catch { /* storage unavailable */ }
    }
    return removeItem.call(this, key);
  };
})();
