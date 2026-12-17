import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createMultiplayer } from './multiplayer.js';

// ===============================
// НАСТРОЙКА СЦЕНЫ
// ===============================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);
scene.fog = new THREE.Fog(0x87ceeb, 60, 180);

const camera = new THREE.PerspectiveCamera(
    75, innerWidth / innerHeight, 0.1, 250
);

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    powerPreference: "high-performance"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

// ===============================
// ОСВЕЩЕНИЕ
// ===============================

scene.add(new THREE.HemisphereLight(0xc9edff, 0x526044, 2));

const sun = new THREE.DirectionalLight(0xffffff, 2.2);
sun.position.set(30, 60, 20);
sun.castShadow = true;
sun.shadow.mapSize.set(1024, 1024);
scene.add(sun);

// ===============================
// ТЕКСТУРЫ
// ===============================

function makeTexture(type) {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;

    const ctx = canvas.getContext('2d');

    if (type === 'road') {
        ctx.fillStyle = '#343b43';
        ctx.fillRect(0, 0, 512, 512);

        for (let i = 0; i < 18000; i++) {
            const v = Math.random() * 45;
            ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
            ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
        }

        ctx.fillStyle = '#d7bd64';
        ctx.fillRect(250, 0, 5, 512);
        ctx.fillRect(257, 0, 3, 512);
    }

    if (type === 'sidewalk') {
        ctx.fillStyle = '#92999c';
        ctx.fillRect(0, 0, 512, 512);

        for (let x = 0; x < 512; x += 64) {
            for (let y = 0; y < 512; y += 64) {
                ctx.strokeStyle = '#68767c';
                ctx.lineWidth = 3;
                ctx.strokeRect(x, y, 64, 64);
            }
        }
    }

    if (type === 'wall') {
        ctx.fillStyle = '#b7c3ca';
        ctx.fillRect(0, 0, 512, 512);

        for (let i = 0; i < 3000; i++) {
            ctx.fillStyle = `rgba(40,60,70,${Math.random() * 0.12})`;
            ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 4);
        }
    }

    if (type === 'grass') {
        ctx.fillStyle = '#487c48';
        ctx.fillRect(0, 0, 512, 512);

        for (let i = 0; i < 10000; i++) {
            ctx.fillStyle = Math.random() > 0.5 ? '#5d9650' : '#376d3b';
            ctx.fillRect(Math.random() * 512, Math.random() * 512, 3, 3);
        }
    }

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
    texture.anisotropy = renderer.capabilities.getMaxAnisotropy();

    return texture;
}

const roadTex = makeTexture('road');
const sideTex = makeTexture('sidewalk');
const wallTex = makeTexture('wall');
const grassTex = makeTexture('grass');

// ===============================
// СОЗДАНИЕ ОБЪЕКТОВ
// ===============================

function box(x, y, z, w, h, d, color, material = null) {
    const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        material || new THREE.MeshStandardMaterial({ color })
    );

    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);

    return mesh;
}

// ===============================
// ЗЕМЛЯ И ДОРОГА
// ===============================

const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    new THREE.MeshStandardMaterial({ map: grassTex })
);

ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const road = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 180),
    new THREE.MeshStandardMaterial({ map: roadTex })
);

road.rotation.x = -Math.PI / 2;
road.position.y = 0.025;
scene.add(road);

// ТРОТУАРЫ

for (const x of [-15, 15]) {
    const sidewalk = new THREE.Mesh(
        new THREE.PlaneGeometry(6, 180),
        new THREE.MeshStandardMaterial({ map: sideTex })
    );

    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(x, 0.04, 0);
    scene.add(sidewalk);
}

// РАЗМЕТКА

for (let z = -85; z < 90; z += 12) {
    box(0, 0.06, z, 0.18, 0.02, 6, 0xffffff);
}

// ===============================
// ЗДАНИЯ
// ===============================

const buildings = [];

function createBuilding(x, z, w, h, d, color) {
    const group = new THREE.Group();

    const building = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshStandardMaterial({
            map: wallTex,
            color
        })
    );

    building.position.y = h / 2;
    building.castShadow = true;
    building.receiveShadow = true;
    group.add(building);

    const rows = Math.max(2, Math.floor(h / 3));

    for (let row = 0; row < rows; row++) {
        for (let col = 0; col < Math.max(2, Math.floor(w / 2.5)); col++) {
            const windowMesh = new THREE.Mesh(
                new THREE.BoxGeometry(1.3, 1.3, 0.06),
                new THREE.MeshStandardMaterial({
                    color: Math.random() > 0.25 ? 0x75c9e8 : 0xf7d991,
                    emissive: 0x183c4c,
                    roughness: 0.25
                })
            );

            windowMesh.position.set(
                -w / 2 + 1.5 + col * 2.5,
                2 + row * 2.7,
                d / 2 + 0.04
            );

            group.add(windowMesh);
        }
    }

    group.position.set(x, 0, z);
    scene.add(group);

    buildings.push({ x, z, w, d });
}

for (let z = -80; z <= 80; z += 25) {
    createBuilding(-25, z, 12, 12 + Math.random() * 14, 14, 0xb5c2ce);
    createBuilding(25, z, 12, 15 + Math.random() * 17, 14, 0x899cae);
}

// ===============================
// ФОНАРИ
// ===============================

function createLamp(x, z) {
    box(x, 3, z, 0.16, 6, 0.16, 0x303a43);
    box(x + 1.2, 5.8, z, 2.4, 0.13, 0.13, 0x303a43);

    const light = new THREE.PointLight(0xffe6a3, 0.4, 10);
    light.position.set(x + 1, 5.5, z);
    scene.add(light);

    box(x + 1, 5.5, z, 0.6, 0.2, 0.4, 0xffe6a3);
}

for (let z = -75; z <= 75; z += 25) {
    createLamp(-17, z);
    createLamp(17, z);
}

// ===============================
// МАШИНЫ
// ===============================

function createCar(x, z, color) {
    const car = new THREE.Group();

    const body = new THREE.Mesh(
        new THREE.BoxGeometry(2.5, 0.8, 4.5),
        new THREE.MeshStandardMaterial({
            color,
            metalness: 0.25,
            roughness: 0.4
        })
    );

    body.position.y = 0.8;
    car.add(body);

    const cabin = new THREE.Mesh(
        new THREE.BoxGeometry(2.1, 0.9, 2.2),
        new THREE.MeshStandardMaterial({
            color: 0x9bd5ed,
            metalness: 0.3,
            roughness: 0.2
        })
    );

    cabin.position.set(0, 1.55, -0.2);
    car.add(cabin);

    for (const wx of [-1.25, 1.25]) {
        for (const wz of [-1.4, 1.4]) {
            const wheel = new THREE.Mesh(
                new THREE.CylinderGeometry(0.42, 0.42, 0.25, 16),
                new THREE.MeshStandardMaterial({ color: 0x15191d })
            );

            wheel.rotation.z = Math.PI / 2;
            wheel.position.set(wx, 0.45, wz);
            car.add(wheel);
        }
    }

    car.position.set(x, 0, z);
    scene.add(car);
}

createCar(-10, -8, 0xc93232);
createCar(10, 15, 0x2879d0);
createCar(-10, 43, 0xe6e6e6);

// ===============================
// УКРЫТИЯ
// ===============================

for (let i = 0; i < 14; i++) {
    box(
        (Math.random() - 0.5) * 17,
        0.9,
        (Math.random() - 0.5) * 140,
        2.5, 1.8, 2.5,
        i % 2 ? 0x8c633e : 0x526779
    );
}

// ===============================
// ИГРОК
// ===============================

const player = new THREE.Group();
scene.add(player);
player.position.set(0, 0, 20);

// ===============================
// ОРУЖИЕ
// ===============================

const weapon = new THREE.Group();

const gunBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.22, 0.2, 0.75),
    new THREE.MeshStandardMaterial({
        color: 0x202c38,
        metalness: 0.7,
        roughness: 0.3
    })
);

weapon.add(gunBody);

const barrel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.55, 12),
    new THREE.MeshStandardMaterial({
        color: 0x667783,
        metalness: 0.8
    })
);

barrel.rotation.x = Math.PI / 2;
barrel.position.z = -0.55;
weapon.add(barrel);

weapon.position.set(0.35, -0.32, -0.65);
camera.add(weapon);
scene.add(camera);

// ===============================
// ПЕРЕМЕННЫЕ
// ===============================

let yaw = 0;
let pitch = 0;

let moveX = 0;
let moveY = 0;

let health = 100;
let ammo = 30;
let reloading = false;

let verticalVelocity = 0;
let onGround = true;

let playing = false;

const keys = {};

let multiplayer = null;
let networkTimer = 0;

// ===============================
// КЛАВИАТУРА
// ===============================

addEventListener('keydown', e => {
    keys[e.code] = true;

    if (e.code === 'Space') jump();
    if (e.code === 'KeyR') reload();
});

addEventListener('keyup', e => {
    keys[e.code] = false;
});

// ===============================
// МОБИЛЬНЫЙ ДЖОЙСТИК
// ===============================

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');

let joyPointer = null;

joystick.addEventListener('pointerdown', e => {
    e.preventDefault();
    joyPointer = e.pointerId;
    joystick.setPointerCapture(e.pointerId);
    updateJoystick(e);
});

joystick.addEventListener('pointermove', e => {
    if (e.pointerId === joyPointer) updateJoystick(e);
});

function updateJoystick(e) {
    const rect = joystick.getBoundingClientRect();

    let dx = e.clientX - (rect.left + rect.width / 2);
    let dy = e.clientY - (rect.top + rect.height / 2);

    const max = 43;
    const distance = Math.hypot(dx, dy);

    if (distance > max) {
        dx = dx / distance * max;
        dy = dy / distance * max;
    }

    moveX = dx / max;
    moveY = dy / max;

    stick.style.transform = `translate(${dx}px,${dy}px)`;
}

function stopJoystick(e) {
    if (e.pointerId !== joyPointer) return;

    joyPointer = null;
    moveX = 0;
    moveY = 0;

    stick.style.transform = 'translate(0,0)';
}

joystick.addEventListener('pointerup', stopJoystick);
joystick.addEventListener('pointercancel', stopJoystick);

// ===============================
// ПОВОРОТ КАМЕРЫ
// ===============================

let lookPointer = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener('pointerdown', e => {
    if (!playing || e.pointerType === 'mouse') return;
    if (e.clientX < innerWidth * 0.38) return;

    lookPointer = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
});

renderer.domElement.addEventListener('pointermove', e => {
    if (e.pointerId !== lookPointer) return;

    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;

    yaw -= dx * 0.004;
    pitch -= dy * 0.004;

    pitch = Math.max(-1.35, Math.min(1.35, pitch));

    lastX = e.clientX;
    lastY = e.clientY;
});

renderer.domElement.addEventListener('pointerup', e => {
    if (e.pointerId === lookPointer) lookPointer = null;
});

renderer.domElement.addEventListener('pointercancel', e => {
    if (e.pointerId === lookPointer) lookPointer = null;
});

// ===============================
// ПРЫЖОК
// ===============================

function jump() {
    if (onGround && playing) {
        verticalVelocity = 6;
        onGround = false;
    }
}

document.getElementById('jump').addEventListener('pointerdown', e => {
    e.preventDefault();
    jump();
});

// ===============================
// СТРЕЛЬБА
// ===============================

function shoot() {
    if (!playing || ammo <= 0 || reloading) return;

    ammo--;
    updateHUD();

    weapon.position.z = -0.45;

    setTimeout(() => {
        weapon.position.z = -0.65;
    }, 80);

    const flash = new THREE.PointLight(0xffbb55, 3, 4);
    flash.position.set(0.35, -0.2, -1.2);
    camera.add(flash);

    setTimeout(() => camera.remove(flash), 65);
}

document.getElementById('shoot').addEventListener('pointerdown', e => {
    e.preventDefault();
    shoot();
});

// ===============================
// ПЕРЕЗАРЯДКА
// ===============================

function reload() {
    if (reloading || ammo === 30 || !playing) return;

    reloading = true;
    document.getElementById('message').textContent = 'ПЕРЕЗАРЯДКА...';

    setTimeout(() => {
        ammo = 30;
        reloading = false;
        document.getElementById('message').textContent = '';
        updateHUD();
    }, 1400);
}

document.getElementById('reload').addEventListener('pointerdown', e => {
    e.preventDefault();
    reload();
});

function updateHUD() {
    document.getElementById('health').textContent = '♥ ' + health;
    document.getElementById('ammo').textContent = ammo + ' / 30';
}

// ===============================
// ЗАПУСК ИГРЫ
// ===============================

document.getElementById('play').onclick = () => {
    const nick = document.getElementById('nickname').value.trim();

    if (!nick) {
        alert('Введи ник!');
        return;
    }

    localStorage.setItem('sealNick', nick);

    multiplayer = createMultiplayer(THREE, player, nick);
    multiplayer.setScene(scene);

    window.sealMultiplayer = multiplayer;

    // Переносим панель комнат из меню в игровой интерфейс.
    const roomPanel = document.getElementById('roomPanel');
    const hud = document.getElementById('hud');

    if (roomPanel && hud) {
        hud.appendChild(roomPanel);
    }

    playing = true;

    document.getElementById('menu').style.display = 'none';
    hud.style.display = 'block';

    document.getElementById('message').textContent = 'ПОДКЛЮЧЕНИЕ К СЕРВЕРУ...';

    multiplayer.socket.on('connect', () => {
        document.getElementById('message').textContent = 'ОНЛАЙН 🦭';

        setTimeout(() => {
            document.getElementById('message').textContent = '';
        }, 2000);
    });

    multiplayer.socket.on('disconnect', () => {
        document.getElementById('message').textContent = 'СВЯЗЬ С СЕРВЕРОМ ПОТЕРЯНА';
    });
};

// ВОССТАНОВЛЕНИЕ НИКА

document.getElementById('nickname').value =
    localStorage.getItem('sealNick') || '';

// ===============================
// ИГРОВОЙ ЦИКЛ
// ===============================

const clock = new THREE.Clock();

function animate() {
    requestAnimationFrame(animate);

    const dt = Math.min(clock.getDelta(), 0.05);

    if (playing) {
        let forward = moveY;
        let sideways = moveX;

        if (keys.KeyW) forward -= 1;
        if (keys.KeyS) forward += 1;
        if (keys.KeyA) sideways -= 1;
        if (keys.KeyD) sideways += 1;

        const length = Math.hypot(forward, sideways);

        if (length > 1) {
            forward /= length;
            sideways /= length;
        }

        const speed = 8 * dt;

        player.position.x += (
            Math.cos(yaw) * sideways +
            Math.sin(yaw) * forward
        ) * speed;

        player.position.z += (
            -Math.sin(yaw) * sideways +
            Math.cos(yaw) * forward
        ) * speed;

        player.position.x = Math.max(-18, Math.min(18, player.position.x));
        player.position.z = Math.max(-85, Math.min(85, player.position.z));

        // Гравитация

        verticalVelocity -= 18 * dt;
        player.position.y += verticalVelocity * dt;

        if (player.position.y < 0) {
            player.position.y = 0;
            verticalVelocity = 0;
            onGround = true;
        }

        // Камера и направление персонажа

        player.rotation.y = yaw;

        camera.position.set(
            player.position.x,
            player.position.y + 1.65,
            player.position.z
        );

        camera.rotation.order = 'YXZ';
        camera.rotation.set(pitch, yaw, 0);

        // Отправка позиции другим игрокам

        networkTimer += dt;

        if (networkTimer >= 0.05 && multiplayer) {
            multiplayer.sendPosition();
            networkTimer = 0;
        }
    }

    renderer.render(scene, camera);
}

animate();

// ===============================
// ИЗМЕНЕНИЕ РАЗМЕРА
// ===============================

addEventListener('resize', () => {
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth, innerHeight);
});
// Автоматическое закрытие панели мультиплеера через 15 секунд
let multiplayerMenuTimer;

function startMultiplayerMenuTimer() {
    const panel = document.getElementById('roomPanel');
    if (!panel) return;

    clearTimeout(multiplayerMenuTimer);

    multiplayerMenuTimer = setTimeout(() => {
        panel.style.display = 'none';
    }, 15000);
}

// Запуск таймера после начала игры
document.getElementById('play')?.addEventListener('click', () => {
    setTimeout(startMultiplayerMenuTimer, 100);
});
