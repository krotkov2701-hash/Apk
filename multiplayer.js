import { io } from "https://cdn.socket.io/4.8.1/socket.io.esm.min.js";

export function createMultiplayer(THREE, player, nickname) {
    const SERVER_URL = "https://seal-shooter-server.onrender.com";

    const socket = io(SERVER_URL, {
        transports: ["websocket", "polling"]
    });

    const otherPlayers = new Map();
    let scene = null;

    function createAvatar(nick) {
        const group = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.BoxGeometry(1, 1.2, 0.7),
            new THREE.MeshStandardMaterial({ color: 0x9bb7c8 })
        );

        body.position.y = 1;
        group.add(body);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.45, 16, 16),
            new THREE.MeshStandardMaterial({ color: 0xe7f4ff })
        );

        head.position.y = 1.85;
        group.add(head);

        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 128;

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.font = "bold 48px Arial";
        ctx.textAlign = "center";
        ctx.fillText(nick || "Player", 256, 85);

        const texture = new THREE.CanvasTexture(canvas);

        const sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: texture,
                transparent: true
            })
        );

        sprite.position.y = 2.8;
        sprite.scale.set(2.5, 0.6, 1);

        group.add(sprite);

        return group;
    }

    function addPlayer(data) {
        if (!data || !data.id || data.id === socket.id) return;

        if (otherPlayers.has(data.id)) return;

        const avatar = createAvatar(data.nick || "Player");

        avatar.position.set(
            data.x || 0,
            data.y || 0,
            data.z || 20
        );

        avatar.rotation.y = data.yaw || 0;

        otherPlayers.set(data.id, avatar);

        if (scene) {
            scene.add(avatar);
        }
    }

    function removePlayer(id) {
        const avatar = otherPlayers.get(id);

        if (!avatar) return;

        if (scene) {
            scene.remove(avatar);
        }

        otherPlayers.delete(id);
    }

    function updatePlayer(data) {
        if (!data || !data.id) return;

        const avatar = otherPlayers.get(data.id);

        if (!avatar) return;

        avatar.position.set(
            data.x || 0,
            data.y || 0,
            data.z || 0
        );

        avatar.rotation.y = data.yaw || 0;
    }

    socket.on("connect", () => {
        console.log("🦭 Подключено к серверу!");

        socket.emit("join", {
            nick: nickname
        });
    });

    socket.on("connect_error", error => {
        console.error("Ошибка подключения:", error.message);
    });

    socket.on("joined", data => {
        console.log("Ты подключился:", data);

        if (data.players) {
            data.players.forEach(addPlayer);
        }
    });

    socket.on("playerJoined", data => {
        addPlayer(data);
    });

    socket.on("playerMoved", data => {
        updatePlayer(data);
    });

    socket.on("playerLeft", id => {
        removePlayer(id);
    });

    socket.on("onlineCount", count => {
        console.log("Игроков онлайн:", count);
    });

    socket.on("roomCreated", data => {
        console.log("Комната создана:", data.code);
        console.log("Игроки:", data.players);

        if (data.players) {
            data.players.forEach(addPlayer);
        }
    });

    socket.on("roomJoined", data => {
        console.log("Ты вошёл в комнату:", data.code);

        if (data.players) {
            data.players.forEach(addPlayer);
        }
    });

    socket.on("roomError", error => {
        console.error("Ошибка комнаты:", error);
    });

    function setScene(gameScene) {
        scene = gameScene;

        otherPlayers.forEach(avatar => {
            scene.add(avatar);
        });
    }

    function sendPosition() {
        if (!socket.connected || !player) return;

        socket.emit("move", {
            x: player.position.x,
            y: player.position.y,
            z: player.position.z,
            yaw: player.rotation.y
        });
    }

    function createRoom() {
        socket.emit("createRoom");
    }

    function joinRoom(code) {
        socket.emit("joinRoom", String(code).trim().toUpperCase());
    }

    return {
        socket,
        setScene,
        sendPosition,
        createRoom,
        joinRoom,
        otherPlayers
    };
}
