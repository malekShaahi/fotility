export const registerEvents = (io) => {
  io.on("connection", (socket) => {
    console.log("web socket connected", socket.id);
  });

  io.on("disconnect", (socket) => {
    console.log("web socket disconnected", socket.id);
  });
};
