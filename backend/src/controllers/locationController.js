import { getRepository } from '../models/repository.js';
import { seedInitialSimulationForDevice } from '../services/simulatorService.js';

export async function listPublicLocations(_req, res, next) {
  try {
    const locations = await getRepository().listLocations({
      includeInactive: false,
      onlyWithDevice: true,
    });
    res.json({
      success: true,
      data: { locations },
    });
  } catch (err) {
    next(err);
  }
}

export async function listAllLocations(_req, res, next) {
  try {
    const locations = await getRepository().listLocations({ includeInactive: true });
    res.json({
      success: true,
      data: { locations },
    });
  } catch (err) {
    next(err);
  }
}

export async function createLocation(req, res, next) {
  try {
    const repo = getRepository();
    const created = await repo.createLocation(req.body, req.user.id);
    const io = req.app.get('io');

    if (created.deviceId && created.isActive) {
      await seedInitialSimulationForDevice(created.deviceId, io);
    }

    if (io) {
      io.emit('device:updated', { action: 'location_created', location: created });
    }

    res.status(201).json({
      success: true,
      message: `Lokasi "${created.name}" berhasil ditambahkan${
        created.deviceCode ? ` dan dihubungkan ke ${created.deviceCode}` : ''
      }.`,
      data: { location: created },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateLocation(req, res, next) {
  try {
    const { id } = req.params;
    const repo = getRepository();
    const updated = await repo.updateLocation(id, req.body, req.user.id);

    if (!updated) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan.',
      });
    }

    const io = req.app.get('io');
    if (updated.deviceId && updated.isActive) {
      await seedInitialSimulationForDevice(updated.deviceId, io);
    }

    if (io) {
      io.emit('device:updated', { action: 'location_updated', location: updated });
    }

    res.json({
      success: true,
      message: `Lokasi "${updated.name}" berhasil diperbarui. Seluruh riwayat pengukuran tetap aman.`,
      data: { location: updated },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteLocation(req, res, next) {
  try {
    const { id } = req.params;
    const result = await getRepository().deleteLocation(id, req.user.id);

    if (!result.deleted) {
      return res.status(404).json({
        success: false,
        message: 'Lokasi tidak ditemukan.',
      });
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('device:updated', { action: 'location_deleted', locationId: id });
    }

    res.json({
      success: true,
      message: 'Lokasi berhasil dihapus. Perangkat ESP32 dilepas dan riwayat pengukuran tetap tersimpan.',
    });
  } catch (err) {
    next(err);
  }
}
