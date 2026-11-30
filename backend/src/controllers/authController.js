import bcrypt from 'bcryptjs';
import { getRepository } from '../models/repository.js';
import { signAdminToken } from '../middleware/authMiddleware.js';

function sanitizeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    username: user.username || 'admin',
    email: user.email,
    role: user.role,
    avatarUrl: user.avatarUrl || null,
    lastLoginAt: user.lastLoginAt || null,
    createdAt: user.createdAt,
  };
}

export async function loginAdmin(req, res, next) {
  try {
    const { username, email, password, rememberMe = true } = req.body;
    const identifier = (username || email || '').trim();
    const repo = getRepository();
    const user = await repo.findUserByUsernameOrEmail(identifier);

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Username atau kata sandi tidak valid.',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Username atau kata sandi tidak valid.',
      });
    }

    await repo.updateUserLastLogin(user.id);
    const updatedUser = await repo.findUserById(user.id);
    const token = signAdminToken(updatedUser, Boolean(rememberMe));

    res.json({
      success: true,
      message: 'Login berhasil. Selamat datang di Dashboard Admin WeatherSense.',
      data: {
        token,
        user: sanitizeUser(updatedUser),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getCurrentAdmin(req, res) {
  res.json({
    success: true,
    data: {
      user: sanitizeUser(req.user),
    },
  });
}

export async function updateAdminProfile(req, res, next) {
  try {
    const { fullName, email } = req.body;
    const updated = await getRepository().updateUserProfile(req.user.id, {
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
    });
    res.json({
      success: true,
      message: 'Profil Admin berhasil diperbarui.',
      data: {
        user: sanitizeUser(updated),
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateAdminPassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const repo = getRepository();
    const user = await repo.findUserById(req.user.id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'Akun Admin tidak ditemukan.' });
    }

    const valid = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!valid) {
      return res.status(400).json({
        success: false,
        message: 'Kata sandi saat ini tidak sesuai.',
      });
    }

    const hash = await bcrypt.hash(newPassword, 12);
    await repo.updateUserPassword(user.id, hash);

    res.json({
      success: true,
      message: 'Kata sandi Admin berhasil diperbarui dengan enkripsi aman.',
    });
  } catch (err) {
    next(err);
  }
}

export async function requestPasswordReset(req, res) {
  const { email } = req.body;
  // Tidak membocorkan apakah email terdaftar; memberikan panduan pemulihan resmi admin lokal
  res.json({
    success: true,
    message: `Permintaan pemulihan untuk ${email} telah dicatat. Karena WeatherSense berjalan pada server lokal tanpa SMTP eksternal, pemulihan kata sandi Admin dapat dilakukan oleh administrator server melalui konfigurasi ADMIN_INITIAL_PASSWORD pada backend/.env dan perintah "npm run db:seed".`,
  });
}

