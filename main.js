const { app, BrowserWindow, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

// mainWindow.webContents.openDevTools();

  // Mulai dari halaman login, bukan index.html
  mainWindow.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  // Periksa pembaruan otomatis dari GitHub Releases saat aplikasi dibuka
  autoUpdater.checkForUpdatesAndNotify();
});

// Keluar dari aplikasi ketika semua jendela ditutup (kecuali di macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

// Event ketika pembaruan ditemukan
autoUpdater.on('update-available', () => {
  console.log('Pembaruan baru tersedia, mengunduh di latar belakang...');
});

// Event ketika pembaruan selesai diunduh dan siap diinstal
autoUpdater.on('update-downloaded', () => {
  autoUpdater.quitAndInstall();
});