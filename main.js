const { app, BrowserWindow, dialog } = require('electron');
const path = require('path');
const { autoUpdater } = require('electron-updater');

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1280,
        height: 720,
        minWidth: 1024,
        minHeight: 600,
        title: "BAI VIDEO TAGGING PRO",
        webPreferences: {
            nodeIntegration: true,
            contextIsolation: false,
            webSecurity: false
        }
    });

    mainWindow.loadFile(path.join(__dirname, 'index.html'));

    mainWindow.on('closed', function () {
        mainWindow = null;
    });
}

// Inisialisasi Aplikasi
app.whenReady().then(() => {
    createWindow();

    // Otomatis mengecek pembaruan di GitHub saat aplikasi dibuka
    autoUpdater.checkForUpdatesAndNotify();
});

// Listener ketika file update selesai diunduh secara otomatis di background
autoUpdater.on('update-downloaded', (info) => {
    dialog.showMessageBox({
        type: 'info',
        title: 'Pembaruan Siap Dipasang',
        message: `Versi terbaru (${info.version}) berhasil diunduh. Aplikasi akan memuat ulang untuk menerapkan pembaruan.`,
        buttons: ['Pasang Sekarang']
    }).then(() => {
        autoUpdater.quitAndInstall();
    });
});

app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') app.quit();
});

app.on('activate', function () {
    if (mainWindow === null) createWindow();
});