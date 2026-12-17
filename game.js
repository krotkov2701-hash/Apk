import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87ceeb);

const camera = new THREE.PerspectiveCamera(
75, innerWidth / innerHeight, 0.1, 1000
);

camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
document.body.appendChild(renderer.domElement);

const light = new THREE.HemisphereLight(0xffffff,0x445566,2);
scene.add(light);

const ground = new THREE.Mesh(
new THREE.PlaneGeometry(200,200),
new THREE.MeshStandardMaterial({color:0x43834b})
);
ground.rotation.x = -Math.PI/2;
scene.add(ground);

function createBlock(x,y,z,color,sx,sy,sz) {
const mesh = new THREE.Mesh(
new THREE.BoxGeometry(sx,sy,sz),
new THREE.MeshStandardMaterial({color})
);
mesh.position.set(x,y,z);
scene.add(mesh);
return mesh;
}

// Арена
for(let i=0;i<20;i++){
createBlock(
(Math.random()-.5)*35,
1,
(Math.random()-.5)*35,
0x777777,2,2,2
);
}

// Блочный персонаж
const player = new THREE.Group();

const body = createBlock(0,0,0,0x2879db,0.8,1,0.4);
const head = createBlock(0,0.8,0,0xffcc99,0.7,0.7,0.7);

player.add(body,head);
player.position.set(0,0.5,0);
scene.add(player);

let ammo = 30;
let health = 100;
let jumping = false;
let jumpVelocity = 0;
let moving = {x:0,z:0};
let yaw = 0;
let pitch = 0;

const hud = document.getElementById('hud');
const menu = document.getElementById('menu');

document.getElementById('play').onclick = () => {
const nick = document.getElementById('nickname').value.trim();
if(!nick) return alert('Введи ник!');
menu.style.display = 'none';
hud.style.display = 'block';
};

function updateStats(){
document.getElementById('stats').textContent =
"❤️ ${health} | 🔫 ${ammo}";
}

// Джойстик
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
let joyId = null;

joystick.addEventListener('pointerdown',e=>{
joyId=e.pointerId;
joystick.setPointerCapture(joyId);
moveJoy(e);
});

joystick.addEventListener('pointermove',e=>{
if(e.pointerId===joyId) moveJoy(e);
});

function moveJoy(e){
const r=joystick.getBoundingClientRect();
let x=e.clientX-(r.left+r.width/2);
let y=e.clientY-(r.top+r.height/2);
const len=Math.hypot(x,y);
if(len>40){x*=40/len;y*=40/len;}
stick.style.transform="translate(${x}px,${y}px)";
moving.x=x/40;
moving.z=y/40;
}

function stopJoy(){
joyId=null;
moving={x:0,z:0};
stick.style.transform='';
}

joystick.addEventListener('pointerup',stopJoy);
joystick.addEventListener('pointercancel',stopJoy);

// Поворот камеры пальцем
let lookId=null;
let lastX=0,lastY=0;

renderer.domElement.addEventListener('pointerdown',e=>{
if(e.clientX<innerWidth*.4)return;
lookId=e.pointerId;
lastX=e.clientX;
lastY=e.clientY;
});

renderer.domElement.addEventListener('pointermove',e=>{
if(e.pointerId!==lookId)return;
yaw-=(e.clientX-lastX)*0.004;
pitch-=(e.clientY-lastY)*0.004;
pitch=Math.max(-1.3,Math.min(1.3,pitch));
lastX=e.clientX;
lastY=e.clientY;
});

renderer.domElement.addEventListener('pointerup',()=>lookId=null);
renderer.domElement.addEventListener('pointercancel',()=>lookId=null);

// Стрельба
document.getElementById('shoot').onclick=()=>{
if(ammo<=0)return;
ammo--;
updateStats();

const raycaster=new THREE.Raycaster();
raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
const targets=scene.children.filter(o=>o.userData.target);
const hit=raycaster.intersectObjects(targets,true);

if(hit.length) {
    hit[0].object.material.color.set(0xff3333);
}

};

// Прыжок
document.getElementById('jump').onclick=()=>{
if(!jumping){
jumping=true;
jumpVelocity=0.16;
}
};

// Перезарядка
document.getElementById('reload').onclick=()=>{
ammo=30;
updateStats();
};

// Анимация
function animate(){
requestAnimationFrame(animate);

const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));

player.position.addScaledVector(forward,moving.z*0.09);
player.position.addScaledVector(right,moving.x*0.09);

if(jumping){
    player.position.y+=jumpVelocity;
    jumpVelocity-=0.008;
    if(player.position.y<=0.5){
        player.position.y=0.5;
        jumping=false;
    }
}

camera.position.set(
    player.position.x,
    player.position.y+0.65,
    player.position.z
);

camera.rotation.order='YXZ';
camera.rotation.set(pitch,yaw,0);

renderer.render(scene,camera);

}

animate();

addEventListener('resize',()=>{
camera.aspect=innerWidth/innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(innerWidth,innerHeight);
});
