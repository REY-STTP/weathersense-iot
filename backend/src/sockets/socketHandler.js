export function registerSocketHandlers(io) {
  io.on('connection', (socket) => {
    socket.emit('connection:ready', {
      message: 'Terhubung ke aliran data real-time WeatherSense.',
      connectedAt: new Date().toISOString(),
    });

    socket.on('device:subscribe', (deviceId) => {
      if (typeof deviceId === 'string' && deviceId.length > 0) {
        socket.join(`device:${deviceId}`);
      }
    });

    socket.on('disconnect', () => {
      // Klien terputus secara normal
    });
  });
}

