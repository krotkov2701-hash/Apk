import { io } from "https://cdn.socket.io/4.8.1/socket.io.esm.min.js";

export function createMultiplayer(THREE, player, nickname) {
    const SERVER_URL = "https://seal-shooter-server.onrender.com";

    const socket = io(SERVER_URL, {
        transports: ["websocket", "polling"]
    });

    const otherPlayers = new Map();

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

        const label = document.createElement("div");
        label.textContent = nick;
        label.style.cssText = `
            color:white;
            background:#003b70;
            padding:4px 8px;
            border-radius:8px;
            font-size:13px;
            white-space:nowrap;
        `;

        const canvas = document.createElement("canvas");
        canvas.width = 256;
        canvas.height = 64;

        const ctx = canvas.getContext("2d");
        ctx.fillStyle = "white";
        ctx.font = "bold 28px Arial";
        ctx.textAlign = "center";
        ctx.fillText(nick, 128, 42);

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

    socket.on("connect", () => {
        console.log("🦭 Подключено к серверу!");
        socket.emit("join", { nickname });
    });

    socket.on("joined", (data) => {
        console.log("Ты подключился:", data);
    });

    socket.on("playerJoined", (data) => {
        if (data.id === socket.id) return;

        if (!otherPlayers.has(data.id)) {
            const avatar = createAvatar(data.nickname || "Тюлень");
            otherPlayers.set(data.id, avatar);
            sceneAdd(avatar);
        }
    });

    socket.on("playerMoved", (data) => {
        const avatar = otherPlayers.get(data.id);
        if (!avatar) return;

        avatar.position.set(data.x, data.y, data.z);
        avatar.rotation.y = data.yaw || 0;
    });

    socket.on("playerLeft", (data) => {
        const avatar = otherPlayers.get(data.id);
        if (!avatar) return;

        sceneRemove(avatar);
        otherPlayers.delete(data.id);
    });

    let scene = null;

    function sceneAdd(object) {
        if (scene) scene.add(object);
    }

    function sceneRemove(object) {
        if (scene) scene.remove(object);
    }

    function setScene(gameScene) {
        scene = gameScene;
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

    function createRoom(code) {
        socket.emit("createRoom", { code });
    }

    function joinRoom(code) {
        socket.emit("joinRoom", { code });
    }

    socket.on("roomJoined", (data) => {
        console.log("Комната:", data);
    });

    socket.on("roomError", (data) => {
        console.error("Ошибка комнаты:", data);
    });

    return {
        socket,
        setScene,
        sendPosition,
        createRoom,
        joinRoom,
        otherPlayers
    };
}
