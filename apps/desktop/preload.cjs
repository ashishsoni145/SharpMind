'use strict';

const { contextBridge, ipcRenderer } = require('electron');

const authStorage = Object.freeze({
  getItem: (key) => ipcRenderer.invoke('sharp:auth-storage:get', key),
  setItem: (key, value) => ipcRenderer.invoke('sharp:auth-storage:set', key, value),
  removeItem: (key) => ipcRenderer.invoke('sharp:auth-storage:remove', key),
});

const focus = Object.freeze({
  setStrictMode: (enabled) => ipcRenderer.invoke('sharp:focus:set-strict', Boolean(enabled)),
  setFullscreenFocus: (enabled) => ipcRenderer.invoke('sharp:focus:set-fullscreen', Boolean(enabled)),
  notify: (title, body) => ipcRenderer.invoke('sharp:focus:notify', String(title || ''), String(body || '')),
  getStatus: () => ipcRenderer.invoke('sharp:focus:get-status'),
  startShield: (config) => ipcRenderer.invoke('sharp:focus:start-shield', config),
  updateShield: (config) => ipcRenderer.invoke('sharp:focus:update-shield', config),
  stopShield: () => ipcRenderer.invoke('sharp:focus:stop-shield'),
  onDistraction: (listener) => {
    if (typeof listener !== 'function') return () => {};
    const wrapped = (_event, payload) => listener(payload);
    ipcRenderer.on('sharp:focus:distraction', wrapped);
    return () => ipcRenderer.removeListener('sharp:focus:distraction', wrapped);
  },
});

contextBridge.exposeInMainWorld('sharpMindDesktop', Object.freeze({
  authStorage,
  focus,
  authRedirectUrl: (kind) => {
    if (kind === 'signup') return 'sharpmind://app/auth/callback/?next=%2Fapp%2F';
    if (kind === 'password-reset') return 'sharpmind://app/reset-password/';
    throw new Error('Unsupported authentication redirect');
  },
}));
