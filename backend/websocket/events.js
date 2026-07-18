export const registerEvents = (io) => {
  io.on("connection", (socket) => {
    // console.log("web socket connected", socket.id);

    socket.on("join-match", (matchId) => {
      // console.log(`Joined: ${matchId}`);
      socket.join(`match:${matchId}`);
    });

    socket.on("disconnect", (socket) => {
      // console.log("web socket disconnected", socket.id);
    });
  });
};
