'use strict';
// Minimal, explicit bridge between the StudyOS UI and the desktop shell.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('studyosNative', Object.freeze({
  platform: 'desktop',
  loadData: () => ipcRenderer.invoke('studyos:load'),
  saveData: serialized => ipcRenderer.invoke('studyos:save', serialized),
  openDataFolder: () => ipcRenderer.invoke('studyos:open-data-folder'),
  getInfo: () => ipcRenderer.invoke('studyos:info')
}));
