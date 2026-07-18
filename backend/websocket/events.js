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

    socket.on("join-home-live", () => {
      socket.join("home-live");
      // console.log(`${socket.id} joined home live`);
    });

    socket.on("leave-home-live", () => {
      socket.leave("home-live");
      // console.log(`${socket.id} left home-live`);
    });
  });
};
