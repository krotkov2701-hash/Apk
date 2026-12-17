import { io } from "https://cdn.socket.io/4.8.1/socket.io.esm.min.js";

export function createMultiplayer(THREE, player, nickname) {

    const SERVER_URL = "https://seal-shooter-server.onrender.com";

    const socket = io(SERVER_URL, {
        transports: ["websocket", "polling"]
    });

    const otherPlayers = new Map();

    let scene = null;

    // ===============================
    // СОЗДАНИЕ ПЕРСОНАЖА
    // ===============================

    function createAvatar(nick) {

        const group = new THREE.Group();

        const body = new THREE.Mesh(
            new THREE.SphereGeometry(0.65, 20, 16),
            new THREE.MeshStandardMaterial({
                color: 0x9bb7c8,
                roughness: 0.8
            })
        );

        body.scale.set(1, 0.85, 1.25);
        body.position.y = 0.8;
        group.add(body);

        const belly = new THREE.Mesh(
            new THREE.SphereGeometry(0.48, 16, 12),
            new THREE.MeshStandardMaterial({
                color: 0xeaf4f8
            })
        );

        belly.scale.set(0.9, 0.8, 0.5);
        belly.position.set(0, 0.78, -0.25);
        group.add(belly);

        const head = new THREE.Mesh(
            new THREE.SphereGeometry(0.43, 20, 16),
            new THREE.MeshStandardMaterial({
                color: 0xd5e1e9
            })
        );

        head.position.set(0, 1.65, 0.35);
        group.add(head);

        // ГЛАЗА

        for (const x of [-0.16, 0.16]) {

            const eye = new THREE.Mesh(
                new THREE.SphereGeometry(0.055, 10, 10),
                new THREE.MeshBasicMaterial({
                    color: 0x101820
                })
            );

            eye.position.set(x, 1.7, 0.73);
            group.add(eye);
        }

        // НОС

        const nose = new THREE.Mesh(
            new THREE.SphereGeometry(0.09, 12, 12),
            new THREE.MeshStandardMaterial({
                color: 0x20252b
            })
        );

        nose.position.set(0, 1.55, 0.77);
        group.add(nose);

        // ИМЯ ИГРОКА

        const canvas = document.createElement("canvas");
        canvas.width = 512;
        canvas.height = 128;

        const ctx = canvas.getContext("2d");

        ctx.clearRect(0, 0, 512, 128);
        ctx.font = "bold 48px Arial";
        ctx.textAlign = "center";
        ctx.lineWidth = 7;
        ctx.strokeStyle = "#102b40";
        ctx.strokeText(nick || "Player", 256, 80);
        ctx.fillStyle = "#ffffff";
        ctx.fillText(nick || "Player", 256, 80);

        const texture = new THREE.CanvasTexture(canvas);

        const nameSprite = new THREE.Sprite(
            new THREE.SpriteMaterial({
                map: texture,
                transparent: true,
                depthTest: false
            })
        );

        nameSprite.position.y = 2.45;
        nameSprite.scale.set(2.5, 0.62, 1);

        group.add(nameSprite);

        return group;
    }

    // ===============================
    // УДАЛЕНИЕ ВСЕХ ЧУЖИХ ИГРОКОВ
    // ===============================

    function clearPlayers() {

        otherPlayers.forEach(avatar => {

            if (scene) {
                scene.remove(avatar);
            }

        });

        otherPlayers.clear();
    }

    // ===============================
    // ДОБАВЛЕНИЕ ИГРОКА
    // ===============================

    function addPlayer(data) {

        if (!data || !data.id) return;
        if (data.id === socket.id) return;

        if (otherPlayers.has(data.id)) return;

        const avatar = createAvatar(data.nick || "Player");

        avatar.position.set(
            Number(data.x) || 0,
            Number(data.y) || 0,
            Number(data.z) || 0
        );

        avatar.rotation.y = Number(data.yaw) || 0;

        otherPlayers.set(data.id, avatar);

        if (scene) {
            scene.add(avatar);
        }
    }

    // ===============================
    // УДАЛЕНИЕ ИГРОКА
    // ===============================

    function removePlayer(id) {

        const avatar = otherPlayers.get(id);

        if (!avatar) return;

        if (scene) {
            scene.remove(avatar);
        }

        otherPlayers.delete(id);
    }

    // ===============================
    // ОБНОВЛЕНИЕ ПОЗИЦИИ
    // ===============================

    function updatePlayer(data) {

        if (!data || !data.id) return;

        const avatar = otherPlayers.get(data.id);

        if (!avatar) return;

        avatar.position.set(
            Number(data.x) || 0,
            Number(data.y) || 0,
            Number(data.z) || 0
        );

        avatar.rotation.y = Number(data.yaw) || 0;
    }

    // ===============================
    // ПОДКЛЮЧЕНИЕ
    // ===============================

    socket.on("connect", () => {

        console.log("🦭 Подключено к серверу!");

        socket.emit("join", {
            nick: nickname
        });

    });

    socket.on("connect_error", error => {

        console.error("Ошибка подключения:", error.message);

    });

    socket.on("disconnect", () => {

        console.log("Соединение потеряно");

        clearPlayers();

    });

    // ===============================
    // ВХОД В ГЛОБАЛЬНУЮ КОМНАТУ
    // ===============================

    socket.on("joined", data => {

        console.log("Ты подключился:", data);

        clearPlayers();

        if (data.players) {
            data.players.forEach(addPlayer);
        }

    });

    // ===============================
    // НОВЫЙ ИГРОК
    // ===============================

    socket.on("playerJoined", data => {

        console.log("Новый игрок:", data.nick);

        addPlayer(data);

    });

    // ===============================
    // ДВИЖЕНИЕ
    // ===============================

    socket.on("playerMoved", data => {

        updatePlayer(data);

    });

    // ===============================
    // ВЫХОД ИГРОКА
    // ===============================

    socket.on("playerLeft", id => {

        console.log("Игрок вышел:", id);

        removePlayer(id);

    });

    // ===============================
    // ОНЛАЙН
    // ===============================

    socket.on("onlineCount", count => {

        console.log("Игроков онлайн:", count);

    });

    // ===============================
    // СОЗДАНИЕ КОМНАТЫ
    // ===============================

    socket.on("roomCreated", data => {

        console.log("Комната создана:", data.code);

        clearPlayers();

        if (data.players) {
            data.players.forEach(addPlayer);
        }

        window.dispatchEvent(
            new CustomEvent("sealRoomCreated", {
                detail: {
                    code: data.code
                }
            })
        );

    });

    // ===============================
    // ВХОД В КОМНАТУ
    // ===============================

    socket.on("roomJoined", data => {

        console.log("Ты вошёл в комнату:", data.code);

        clearPlayers();

        if (data.players) {
            data.players.forEach(addPlayer);
        }

        window.dispatchEvent(
            new CustomEvent("sealRoomJoined", {
                detail: {
                    code: data.code
                }
            })
        );

    });

    // ===============================
    // ОШИБКИ КОМНАТ
    // ===============================

    socket.on("roomError", error => {

        console.error("Ошибка комнаты:", error);

        window.dispatchEvent(
            new CustomEvent("sealRoomError", {
                detail: {
                    message: typeof error === "string"
                        ? error
                        : "Ошибка комнаты"
                }
            })
        );

    });

    // ===============================
    // ПОДКЛЮЧЕНИЕ СЦЕНЫ
    // ===============================

    function setScene(gameScene) {

        scene = gameScene;

        otherPlayers.forEach(avatar => {
            scene.add(avatar);
        });

    }

    // ===============================
    // ОТПРАВКА ПОЗИЦИИ
    // ===============================

    function sendPosition() {

        if (!socket.connected || !player) return;

        socket.emit("move", {

            x: player.position.x,
            y: player.position.y,
            z: player.position.z,

            yaw: player.rotation.y

        });

    }

    // ===============================
    // СОЗДАНИЕ КОМНАТЫ
    // ===============================

    function createRoom() {

        if (!socket.connected) {
            console.error("Нет подключения к серверу");
            return;
        }

        socket.emit("createRoom");

    }

    // ===============================
    // ПОДКЛЮЧЕНИЕ ПО КОДУ
    // ===============================

    function joinRoom(code) {

        if (!socket.connected) {
            console.error("Нет подключения к серверу");
            return;
        }

        socket.emit(
            "joinRoom",
            String(code).trim().toUpperCase()
        );

    }

    // ===============================
    // ВОЗВРАЩАЕМ ФУНКЦИИ
    // ===============================

    return {

        socket,
        setScene,
        sendPosition,
        createRoom,
        joinRoom,
        otherPlayers

    };

}
