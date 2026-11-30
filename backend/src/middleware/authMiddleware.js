import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { getRepository } from '../models/repository.js';

function getJwtSecret() {
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    throw new Error('JWT_SECRET belum dikonfigurasi dengan benar di backend/.env');
  }
  return env.jwtSecret;
}

export function signAdminToken(user, rememberMe = false) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
    },
    getJwtSecret(),
    {
      expiresIn: rememberMe ? env.jwtRememberExpiresIn : env.jwtExpiresIn,
    }
  );
}

function extractBearerToken(req) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return null;
  return header.slice(7).trim();
}

export async function requireAuth(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Akses ditolak. Silakan masuk sebagai Admin terlebih dahulu.',
      });
    }

    const decoded = jwt.verify(token, getJwtSecret());
    const user = await getRepository().findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Sesi tidak valid atau akun tidak ditemukan.',
      });
    }

    req.user = {
      id: user.id,
      fullName: user.fullName,
      email: user.email,
      role: user.role,
      avatarUrl: user.avatarUrl,
      lastLoginAt: user.lastLoginAt,
      createdAt: user.createdAt,
    };
    next();
  } catch (err) {
    return res.status(401).json({
      success: false,
      message:
        err.name === 'TokenExpiredError'
          ? 'Sesi login telah berakhir. Silakan masuk kembali.'
          : 'Token autentikasi tidak valid.',
    });
  }
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'admin') {
    return res.status(403).json({
      success: false,
      message: 'Hak akses tidak mencukupi. Fitur ini khusus untuk Admin.',
    });
  }
  next();
}

export async function optionalAuth(req, _res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await getRepository().findUserById(decoded.sub);
    req.user = user
      ? {
          id: user.id,
          fullName: user.fullName,
          email: user.email,
          role: user.role,
        }
      : null;
  } catch {
    req.user = null;
  }
  next();
}

