// Brücke Oberfläche ↔ Hauptprozess (contextIsolation + sandbox): nur diese Funktionen sind im Spiel sichtbar.
// Gegenstück: src/engine/saveStore.ts (DesktopApi) und desktop/main.cjs (ipcMain.handle).
const { contextBridge, ipcRenderer } = require('electron');

const call = (ch) => (...args) => ipcRenderer.invoke(ch, ...args);

contextBridge.exposeInMainWorld('clubChroniclesDesktop', {
  /** { version, platform, savesDir } */
  info: call('fm:info'),
  saves: {
    list: call('fm:saves:list'),
    read: call('fm:saves:read'),
    write: call('fm:saves:write'),
    remove: call('fm:saves:remove'),
    openFolder: call('fm:saves:openFolder'),
  },
  setFullscreen: call('fm:fullscreen'),
  /** Läuft gerade ein Spiel? (Rückfrage beim Schließen des Fensters) */
  setInGame: call('fm:inGame'),
  quit: call('fm:quit'),
  /** Steam (desktop/steam.cjs): ohne App-ID/Steam-Client meldet status() available: false. */
  steam: {
    status: call('fm:steam:status'),
    unlock: call('fm:steam:unlock'),
    publish: call('fm:steam:publish'),
    subscribed: call('fm:steam:subscribed'),
    openItem: call('fm:steam:openItem'),
  },
});
