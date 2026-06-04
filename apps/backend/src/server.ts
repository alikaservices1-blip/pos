import http from "node:http";
import { Server } from "socket.io";
import { createApp } from "./app.js";
import { env } from "./shared/env.js";
import { logger } from "./shared/logger.js";
import { setSocket } from "./shared/socket.js";

const app = createApp();
const server = http.createServer(app);
const io = new Server(server, { cors: { origin: env.CORS_ORIGIN, credentials: true } });

setSocket(io);

io.on("connection", (socket) => {
  logger.info({ socketId: socket.id }, "client connected");
  socket.emit("activity", { message: "Realtime POS connected", at: new Date().toISOString() });
});

server.listen(env.PORT, () => {
  logger.info(`Backend running on http://localhost:${env.PORT}`);
});
