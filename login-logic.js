// login-logic.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { initializeFirestore, persistentLocalCache, doc, setDoc, getDoc } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyAxm6fUvX0hzWwv0n-zPp-qmTXnQXm4EHg",
  authDomain: "bai-pro-auth.firebaseapp.com",
  projectId: "bai-pro-auth",
  storageBucket: "bai-pro-auth.firebasestorage.app",
  messagingSenderId: "33838011939",
  appId: "1:33838011939:web:b411acc816a46df8878396",
  measurementId: "G-06YJNB2KZX"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);

const db = initializeFirestore(app, {
    localCache: persistentLocalCache()
});

// Membuat atau mengambil ID unik untuk perangkat (browser/laptop) saat ini
function getOrCreateDeviceId() {
    let deviceId = localStorage.getItem('bai_device_id');
    if (!deviceId) {
        deviceId = 'dev_' + Math.random().toString(36).substring(2) + Date.now().toString(36);
        localStorage.setItem('bai_device_id', deviceId);
    }
    return deviceId;
}

// Fungsi Login dengan Sesi Tunggal (Single-Device) & Pengecualian Admin
window.login = async function() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const errorMsg = document.getElementById('error-msg');
    const successMsg = document.getElementById('success-msg');
    const submitBtn = document.getElementById('submit-btn');

    errorMsg.style.display = 'none';
    successMsg.style.display = 'none';
    submitBtn.textContent = "Memeriksa...";
    submitBtn.disabled = true;

    // Jika perangkat offline (tanpa sinyal)
    if (!navigator.onLine) {
        const expiryStr = localStorage.getItem('bai_pro_expiry');
        const isAdmin = email.toLowerCase() === 'adilhussein021@gmail.com';
        const savedDevice = localStorage.getItem('bai_active_device');
        const currentDevice = getOrCreateDeviceId();

        // Validasi perangkat khusus untuk user non-admin dalam mode offline
        if (!isAdmin && savedDevice && savedDevice !== currentDevice) {
            errorMsg.style.display = 'block';
            errorMsg.textContent = "Sesi offline tidak valid untuk perangkat ini. Akun ini sedang aktif di perangkat lain.";
            submitBtn.textContent = "Masuk";
            submitBtn.disabled = false;
            return;
        }
        
        if (expiryStr) {
            const expiryDate = new Date(expiryStr);
            const now = new Date();

            if (now <= expiryDate) {
                localStorage.setItem('bai_pro_auth', 'true');
                localStorage.setItem('bai_pro_user', email);
                window.location.href = 'index.html';
                return;
            } else {
                errorMsg.style.display = 'block';
                errorMsg.textContent = "Masa aktif langganan Anda telah berakhir (Offline Mode).";
                submitBtn.textContent = "Masuk";
                submitBtn.disabled = false;
                return;
            }
        } else {
            localStorage.setItem('bai_pro_auth', 'true');
            localStorage.setItem('bai_pro_user', email);
            window.location.href = 'index.html';
            return;
        }
    }

    // Jika online (ada internet), verifikasi normal ke Firebase
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const userDocRef = doc(db, "subscriptions", user.uid);
        const userDoc = await getDoc(userDocRef);

        if (userDoc.exists()) {
            const data = userDoc.data();
            const expiryDate = new Date(data.expiryDate);
            const now = new Date();

            if (now > expiryDate) {
                await signOut(auth);
                errorMsg.style.display = 'block';
                errorMsg.textContent = "Masa aktif langganan Anda telah berakhir. Silakan hubungi Admin.";
                submitBtn.textContent = "Masuk";
                submitBtn.disabled = false;
                return;
            }

            localStorage.setItem('bai_pro_expiry', data.expiryDate);
        }

        const currentDevice = getOrCreateDeviceId();
        const isAdmin = email.toLowerCase() === 'adilhussein021@gmail.com';

        // Logika Pembatasan Perangkat (Session Locking)
        if (!isAdmin) {
            // Jika BUKAN admin, perbarui deviceId di Firestore. 
            // Ini akan membuat sesi di perangkat lama otomatis tertendang/invalid.
            const sessionRef = doc(db, "active_sessions", user.uid);
            await setDoc(sessionRef, {
                deviceId: currentDevice,
                lastLogin: new Date().toISOString()
            });
            localStorage.setItem('bai_active_device', currentDevice);
        } else {
            // Jika AKUN ADMIN (adilhussein021@gmail.com), berikan akses bebas tanpa batasan device
            localStorage.removeItem('bai_active_device');
        }

        localStorage.setItem('bai_pro_auth', 'true');
        localStorage.setItem('bai_pro_user', user.email);
        window.location.href = 'index.html';

    } catch (error) {
        console.error("Login gagal:", error.message);
        errorMsg.style.display = 'block';
        errorMsg.textContent = "Email atau password salah, atau periksa koneksi Anda.";
        submitBtn.textContent = "Masuk";
        submitBtn.disabled = false;
    }
}

// Fungsi Registrasi Akun Baru
window.register = async function() {
    const email = document.getElementById('email').value.trim();
    const password = document.getElementById('password').value;
    const daysToAdd = parseInt(document.getElementById('durationSelect').value);
    const errorMsg = document.getElementById('error-msg');
    const successMsg = document.getElementById('success-msg');
    const submitBtn = document.getElementById('submit-btn');

    errorMsg.style.display = 'none';
    successMsg.style.display = 'none';

    if (!navigator.onLine) {
        errorMsg.style.display = 'block';
        errorMsg.textContent = "Pendaftaran akun baru memerlukan koneksi internet.";
        return;
    }

    if (password.length < 6) {
        errorMsg.style.display = 'block';
        errorMsg.textContent = "Password minimal harus 6 karakter.";
        return;
    }

    submitBtn.textContent = "Mendaftarkan...";
    submitBtn.disabled = true;

    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        const user = userCredential.user;

        const expiryDate = new Date();
        expiryDate.setDate(expiryDate.getDate() + daysToAdd);

        await setDoc(doc(db, "subscriptions", user.uid), {
            email: email,
            durationDays: daysToAdd,
            createdAt: new Date().toISOString(),
            expiryDate: expiryDate.toISOString()
        });

        successMsg.style.display = 'block';
        successMsg.textContent = `Registrasi berhasil! Akses berlaku selama ${daysToAdd} hari. Silakan klik 'Masuk di sini'.`;
        submitBtn.textContent = "Daftar";
        submitBtn.disabled = false;

    } catch (error) {
        console.error("Registrasi gagal:", error.message);
        errorMsg.style.display = 'block';
        errorMsg.textContent = "Gagal mendaftar: " + error.message;
        submitBtn.textContent = "Daftar";
        submitBtn.disabled = false;
    }
}