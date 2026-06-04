import type { Server } from "socket.io";

let io: Server | null = null;

export const setSocket = (server: Server) => {
  io = server;
};

export const emitRealtime = (event: string, payload: unknown) => {
  io?.emit(event, payload);
};
