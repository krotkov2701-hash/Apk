const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
    cors: { origin: "*" }
});

const PORT = process.env.PORT || 3000;
const players = new Map();
const rooms = new Map();

app.get("/", (req, res) => {
    res.send("SEAL SHOOTER 3D SERVER ONLINE 🦭");
});

function getPlayers(room) {
    return [...players.values()].filter(p => p.room === room);
}

function leaveRoom(socket, p) {
    socket.leave(p.room);
    socket.to(p.room).emit("playerLeft", socket.id);

    if (rooms.has(p.room)) {
        const members = rooms.get(p.room);
        members.delete(socket.id);
        if (!members.size) rooms.delete(p.room);
    }
}

io.on("connection", socket => {
    socket.on("join", data => {
        const nick = String(data?.nick || "Player").trim().slice(0, 16);
        if (!nick || players.has(socket.id)) return;

        const p = {
            id: socket.id,
            nick,
            x: 0,
            y: 0,
            z: 20,
            yaw: 0,
            room: "global"
        };

        players.set(socket.id, p);
        socket.join("global");

        socket.emit("joined", {
            id: socket.id,
            room: "global",
            players: getPlayers("global")
        });

        socket.to("global").emit("playerJoined", p);
        io.to("global").emit("onlineCount", getPlayers("global").length);
    });

    socket.on("createRoom", () => {
        const p = players.get(socket.id);
        if (!p) return;

        leaveRoom(socket, p);

        let code;
        do {
            code = Math.random().toString(36).substring(2, 7).toUpperCase();
        } while (rooms.has(code));

        rooms.set(code, new Set([socket.id]));
        p.room = code;
        socket.join(code);

        socket.emit("roomCreated", {
            code,
            players: getPlayers(code)
        });
    });

    socket.on("joinRoom", rawCode => {
        const p = players.get(socket.id);
        if (!p) return;

        const code = String(rawCode || "").trim().toUpperCase();
        const room = rooms.get(code);

        if (!room) {
            socket.emit("roomError", "Комната не найдена");
            return;
        }

        if (room.size >= 10) {
            socket.emit("roomError", "Комната заполнена");
            return;
        }

        leaveRoom(socket, p);
        room.add(socket.id);
        p.room = code;
        socket.join(code);

        socket.emit("roomJoined", {
            code,
            players: getPlayers(code)
        });

        socket.to(code).emit("playerJoined", p);
    });

    socket.on("move", data => {
        const p = players.get(socket.id);
        if (!p || !data) return;

        p.x = Math.max(-18, Math.min(18, Number(data.x) || 0));
        p.y = Math.max(0, Math.min(10, Number(data.y) || 0));
        p.z = Math.max(-85, Math.min(85, Number(data.z) || 0));
        p.yaw = Number(data.yaw) || 0;

        socket.to(p.room).volatile.emit("playerMoved", {
            id: p.id,
            x: p.x,
            y: p.y,
            z: p.z,
            yaw: p.yaw
        });
    });

    socket.on("disconnect", () => {
        const p = players.get(socket.id);
        if (!p) return;

        leaveRoom(socket, p);
        players.delete(socket.id);

        io.to("global").emit("onlineCount", getPlayers("global").length);
    });
});

server.listen(PORT, "0.0.0.0", () => {
    console.log("Server started on port", PORT);
});
