/* ==========================================================
   SUPER CAR LUXURY  |  script.js
   1) ข้อมูลรถ          2) โหลดโมเดล 3 มิติของจริง (.glb) + ฉากโชว์รูม
   3) เครื่องมือบนหน้าเว็บ (loader, nav, hero, showcase)
   4) เครื่องคำนวณค่างวด  5) ตรวจสอบฟอร์ม + สรุปการนัดหมาย
   ========================================================== */
'use strict';

const $  = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const fmt = n => Math.round(n).toLocaleString('th-TH');
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const easeOut = t => 1 - Math.pow(1 - t, 3);
const HAS_3D = typeof THREE !== 'undefined' && !!THREE.GLTFLoader && !!THREE.DRACOLoader && !!window.FERRARI_GLB_BASE64;

/* ----------------------------------------------------------
   1) ข้อมูลรถ (ราคาและสเปกเป็นตัวอย่างสำหรับงานนำเสนอ)
   glb = ตั้งค่าโมเดล 3 มิติของแต่ละรุ่น
     key    ชื่อที่ใช้เก็บข้อมูลโมเดล (ferrari อยู่ใน ferrari-model.js, รุ่นอื่นอยู่ในโฟลเดอร์ models/)
     yaw    มุมหมุนให้หน้ารถหันไปทางแกน +X
     paint  ชื่อวัสดุสีตัวถัง (ใช้เปลี่ยนสี)   hide  ชื่อวัสดุที่ต้องซ่อน
     wheels ชื่อโหนดล้อที่ให้หมุนตอนเร่งเครื่อง (ว่างได้)
   ---------------------------------------------------------- */
const CARS = {
  ferrari: {
    brand: 'FERRARI', model: 'SF90 Stradale', tag: 'ดีไซน์สปอร์ตและสมรรถนะสูง',
    desc: 'ไฮบริดปลั๊กอินสมรรถนะสูงจากค่ายม้าลำพอง เส้นสายคมสวย พร้อมพลังที่ตอบสนองทันใจ',
    price: 22500000, power: 1000, acc: 2.5, top: 340,
    photo: 'images/ferrari.jpg',
    glb: { key: 'ferrari', file: null, label: 'Ferrari 458 Italia', yaw: -Math.PI / 2,
           paint: ['Body_Color'], glass: ['Glass_Gray'], hide: [], wheels: ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'] },
    colors: ['#d40000', '#f2f2f2', '#141414', '#e8b100', '#9aa3ad', '#1b4fa0']
  },
  lamborghini: {
    brand: 'LAMBORGHINI', model: 'Revuelto', tag: 'รูปลักษณ์โดดเด่น',
    desc: 'เส้นสายแบบลิ่ม ตัวถังเตี้ยแบน ไฟหน้าเอกลักษณ์ และเสียงเครื่องยนต์ V12 ที่ไม่เหมือนใคร',
    price: 33900000, power: 1015, acc: 2.5, top: 350,
    photo: 'images/lamborghini.jpg',
    glb: { key: 'lamborghini', file: 'models/lamborghini-model.js', label: 'Lamborghini Reventón Roadster', yaw: Math.PI / 2,
           paint: ['Material.002'], glass: [], hide: [], wheels: [] },
    colors: ['#ffcf00', '#1a8a3a', '#ff5a00', '#6b2fb3', '#f2f2f2', '#141414']
  },
  mclaren: {
    brand: 'McLAREN', model: '750S', tag: 'เทคโนโลยีและความเร็ว',
    desc: 'น้ำหนักเบา ตอบสนองไว เทคโนโลยีจากสนามแข่ง สำหรับคนที่อยากสัมผัสความเร็วทุกวัน',
    price: 24900000, power: 740, acc: 2.8, top: 332,
    photo: 'images/mclaren.jpg',
    glb: { key: 'mclaren', file: 'models/mclaren-model.js', label: 'McLaren 720S', yaw: Math.PI / 2,
           paint: ['McLaren_720STNR2_2017PaintTNR_Material1'], glass: [], hide: [], wheels: [] },
    colors: ['#ff7a00', '#1f6feb', '#cfd3d6', '#101010', '#d40000']
  },
  porsche: {
    brand: 'PORSCHE', model: '911 GT3 RS', tag: 'สมรรถนะและการใช้งาน',
    desc: 'สมรรถนะระดับแทร็กในรถที่ขับใช้งานได้จริง ปีกหลังใหญ่และตัวถังเบาเพื่อการยึดเกาะสูงสุด',
    price: 14900000, power: 520, acc: 3.2, top: 312,
    photo: 'images/porsche.jpg',
    glb: { key: 'porsche', file: 'models/porsche-model.js', label: 'Porsche 911 Carrera 4S', yaw: Math.PI / 2,
           paint: ['paint'], glass: [], hide: ['coat'], wheels: [] },
    colors: ['#aab4bf', '#7a0f1c', '#101010', '#1b4fa0', '#f2f2f2', '#e8b100']
  }
};
const CAR_IDS = Object.keys(CARS);

/* ----------------------------------------------------------
   2) โหลดโมเดล 3 มิติ
   ---------------------------------------------------------- */
const bufCache = {};
function b64ToBuffer(b64) {
  const bin = atob(b64), u8 = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
  return u8.buffer;
}

/* โหลดสคริปต์ข้อมูลโมเดล (base64) เฉพาะตอนที่ผู้ใช้กดดู 3 มิติของรุ่นนั้น */
function loadScript(src) {
  return new Promise((res, rej) => {
    const el = document.createElement('script');
    el.src = src; el.onload = res; el.onerror = () => rej(new Error('โหลด ' + src + ' ไม่สำเร็จ'));
    document.head.appendChild(el);
  });
}

async function modelBuffer(g) {
  if (!bufCache[g.key]) {
    if (g.key === 'ferrari') bufCache.ferrari = b64ToBuffer(window.FERRARI_GLB_BASE64);
    else {
      if (!(window.CAR_GLB && window.CAR_GLB[g.key])) {
        /* หาไฟล์ที่ models/ ก่อน ถ้าไม่เจอให้หาที่โฟลเดอร์เดียวกับ index.html (กรณีวางไฟล์ไว้ที่ราก) */
        try { await loadScript(g.file); }
        catch (e) { await loadScript(g.file.replace(/^models\//, '')); }
      }
      bufCache[g.key] = b64ToBuffer(window.CAR_GLB[g.key]);
    }
  }
  return bufCache[g.key].slice(0);
}

function makeLoader() {
  const loader = new THREE.GLTFLoader();
  const draco = new THREE.DRACOLoader();
  draco.setDecoderPath('https://www.gstatic.com/draco/v1/decoders/');
  loader.setDRACOLoader(draco);
  if (window.MeshoptDecoder) loader.setMeshoptDecoder(window.MeshoptDecoder);
  return loader;
}

async function loadGLTF(car) {
  const buf = await modelBuffer(car.glb);
  return new Promise((resolve, reject) => makeLoader().parse(buf, '', resolve, reject));
}

/* ปรับโมเดลให้พร้อมใช้: ทาสีตัวถัง จัดทิศหน้ารถไปแกน +X วางบนพื้น และย่อ/ขยายให้ยาว ~4.5 หน่วย */
function prepareCar(gltf, car) {
  const g = car.glb, model = gltf.scene;
  const bodyMat = new THREE.MeshPhysicalMaterial({
    color: car.colors[0], metalness: .9, roughness: .38,
    clearcoat: 1, clearcoatRoughness: .03, envMapIntensity: 1.3
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0x0a0d12, metalness: .9, roughness: .05, transparent: true, opacity: .72, envMapIntensity: 1.8
  });

  model.traverse(o => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    const isArr = Array.isArray(o.material), list = isArr ? o.material : [o.material];
    list.forEach((m, i) => {
      const set = v => { isArr ? (o.material[i] = v) : (o.material = v); };
      if (g.hide.includes(m.name)) o.visible = false;
      else if (g.paint.includes(m.name)) set(bodyMat);
      else if (g.glass.includes(m.name)) set(glassMat);
      else if (m.envMapIntensity !== undefined) m.envMapIntensity = 1.15;
    });
  });

  /* หมุนให้หน้ารถหันไปทาง +X, ย่อ/ขยายให้ยาว ~4.5 หน่วย, จัดกึ่งกลาง และวางบนพื้น */
  const holder = new THREE.Group();
  holder.add(model);
  model.rotation.y = g.yaw;
  holder.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(holder);
  const size = box.getSize(new THREE.Vector3());
  model.scale.setScalar(4.5 / Math.max(size.x, size.z));
  holder.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(holder);
  const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -box.min.y, -c.z);

  const group = new THREE.Group();
  group.add(holder);

  /* เงาสะท้อนบนพื้นมันวาว: โคลนกลับหัวไว้ใต้พื้น */
  let skinned = false;
  holder.traverse(o => { if (o.isSkinnedMesh) skinned = true; });
  const roots = [holder];
  if (!skinned) {                       // โมเดลที่มีโครงกระดูก (skin) โคลนกลับหัวไม่ได้ จึงข้ามเงาสะท้อน
    const mirror = new THREE.Group();
    const mClone = holder.clone(true);
    mirror.add(mClone); mirror.scale.y = -1;
    group.add(mirror); roots.push(mClone);
  }

  const wheels = [];
  roots.forEach(root => g.wheels.forEach(n => { const w = root.getObjectByName(n); if (w) wheels.push(w); }));

  /* เงาใต้รถ */
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(7, 3.4),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(0,0,0,.9)'], [.5, 'rgba(0,0,0,.5)'], [1, 'rgba(0,0,0,0)']]), transparent: true, depthWrite: false })
  );
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = .012;
  group.add(shadow);

  return { group, bodyMat, wheels };
}

function radialTexture(stops, size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const g = cv.getContext('2d'), r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([o, col]) => r.addColorStop(o, col));
  g.fillStyle = r; g.fillRect(0, 0, size, size);
  return new THREE.CanvasTexture(cv);
}

/* แสงสะท้อนรอบฉาก (environment map) ให้ตัวถังเงาแบบรถในโชว์รูม */
function makeEnvironment(renderer) {
  const es = new THREE.Scene();
  /* ท้องฟ้าไล่สี: ใช้ MeshBasicMaterial + vertexColors (ห้ามใช้ ShaderMaterial ดิบ เพราะ PMREM ใน r128 ต้องการการเข้ารหัส RGBE) */
  const skyGeo = new THREE.SphereGeometry(50, 32, 16);
  const pos = skyGeo.attributes.position, cols = [];
  for (let i = 0; i < pos.count; i++) {
    const h = clamp(pos.getY(i) / 50 * .5 + .5, 0, 1), t = h * h * (3 - 2 * h);
    cols.push(.02 + (.2 - .02) * t, .02 + (.18 - .02) * t, .02 + (.13 - .02) * t);
  }
  skyGeo.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3));
  es.add(new THREE.Mesh(skyGeo, new THREE.MeshBasicMaterial({ side: THREE.BackSide, vertexColors: true })));
  const panel = (w, h, pos, col) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: col, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); es.add(m);
  };
  panel(40, 12, [0, 26, 0], new THREE.Color(6, 6, 6));
  panel(4, 18, [-28, 6, 12], new THREE.Color(7, 7, 7));
  panel(4, 18, [28, 6, -12], new THREE.Color(6, 6, 6));
  panel(34, 6, [0, 5, -34], new THREE.Color(6, 4.4, 1.4));
  panel(14, 4, [0, 3, 34], new THREE.Color(3, 3, 3.2));
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(es, .04).texture;
  pm.dispose();
  return tex;
}

/* สเตจ 3 มิติ: กล้อง แสง แท่นโชว์ พื้นสะท้อน และการหมุนด้วยเมาส์/นิ้ว */
const stages = [];
function createStage(canvas, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 100);
  const target = new THREE.Vector3(0, .6, 0);

  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(4, 7, 5); scene.add(key);
  const rim = new THREE.PointLight(0xd4af37, 2.4, 24); rim.position.set(-6, 2.5, -5); scene.add(rim);
  const rim2 = new THREE.PointLight(0xffe3a0, 1.5, 24); rim2.position.set(6, 2, -5); scene.add(rim2);
  scene.add(new THREE.AmbientLight(0xffffff, .2));

  /* พื้นโชว์รูมมันวาว (โปร่งแสงเพื่อให้เห็นเงาสะท้อนรถ) */
  const stand = new THREE.Group(); scene.add(stand);
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(5.2, 96),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgb(34,28,12)'], [.55, 'rgb(12,11,8)'], [1, 'rgb(4,4,4)']]), transparent: true, opacity: .9 })
  );
  floor.rotation.x = -Math.PI / 2; stand.add(floor);
  const ring = (r, t, col) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 180), new THREE.MeshBasicMaterial({ color: col }));
    m.rotation.x = Math.PI / 2; m.position.y = .008; stand.add(m); return m;
  };
  ring(4.4, .03, 0xd4af37); ring(3.7, .01, 0x8d6f12); ring(5.1, .008, 0x5a4810);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgba(212,175,55,.3)'], [.5, 'rgba(212,175,55,.07)'], [1, 'rgba(212,175,55,0)']]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
  );
  glow.rotation.x = -Math.PI / 2; glow.position.y = .006; stand.add(glow);

  /* ผงทองลอยรอบรถ + วงแหวนแสงขยายออกเป็นจังหวะ */
  const N = 280, sp = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { const r = 2.6 + Math.random() * 5, a = Math.random() * 6.283; sp[i * 3] = Math.cos(a) * r; sp[i * 3 + 1] = Math.random() * 5; sp[i * 3 + 2] = Math.sin(a) * r; }
  const sparkGeo = new THREE.BufferGeometry(); sparkGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  const sparks = new THREE.Points(sparkGeo, new THREE.PointsMaterial({ color: 0xf6e08a, size: .2, map: radialTexture([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,230,150,.75)'], [1, 'rgba(255,230,150,0)']], 64), transparent: true, opacity: .95, blending: THREE.AdditiveBlending, depthWrite: false }));
  scene.add(sparks);
  const pulse = ring(4.4, .05, 0xf6e08a); pulse.material.transparent = true;

  const st = {
    canvas, renderer, scene, cam, group: null, bodyMat: null, wheels: [],
    rot: -.65, vel: 0, drag: false, lastX: 0, idle: 0, enter: 1,
    visible: true, mx: 0, my: 0, px: 0, py: 0, t: 0,
    boost: 0, boostTarget: 0, onBoost: null, baseFov: 32
  };

  st.resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    st.baseZ = 9.3 * Math.max(1, 1.28 / cam.aspect) * (opt.zoom || 1);
    st.baseY = 2.1 * Math.max(1, 1.1 / cam.aspect);
    if (opt.shift && w > 760) cam.setViewOffset(w, h, -w * opt.shift, 0, w, h);
    else if (opt.shift) cam.setViewOffset(w, h, 0, -h * .2, w, h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  };

  st.setCar = obj => {
    if (st.group) { stand.remove(st.group); }
    st.group = obj.group; st.bodyMat = obj.bodyMat; st.wheels = obj.wheels;
    stand.add(st.group);
    st.enter = 0;
  };
  st.setColor = hex => { if (st.bodyMat) st.bodyMat.color.set(hex); };

  /* หมุนด้วยเมาส์ / นิ้ว */
  canvas.addEventListener('pointerdown', e => {
    st.drag = true; st.lastX = e.clientX; st.vel = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (!st.drag) return;
    const dx = e.clientX - st.lastX; st.lastX = e.clientX;
    st.rot += dx * .008; st.vel = dx * .008; st.idle = 0;
  });
  const end = () => { st.drag = false; st.idle = 0; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  st.tick = dt => {
    st.t += dt;
    if (st.enter < 1) st.enter = Math.min(1, st.enter + dt / 1.4);
    const e = easeOut(st.enter);

    st.boost += (st.boostTarget - st.boost) * Math.min(1, dt * (st.boostTarget > st.boost ? 2.2 : 1.4));
    if (Math.abs(st.boost - st.boostTarget) < .002) st.boost = st.boostTarget;
    if (st.onBoost) st.onBoost(st.boost);

    if (!st.drag) {
      st.idle += dt;
      if (Math.abs(st.vel) > .0002) { st.rot += st.vel; st.vel *= .94; }
      else if (st.idle > 1.2) st.rot += dt * (.34 + st.boost * .5);
    }
    if (st.group) {
      st.group.rotation.y = st.rot + (1 - e) * 2.4;
      st.group.scale.setScalar(.6 + .4 * e);
      st.group.position.y = (1 - e) * .8;
      const spin = (1.6 + st.boost * 60) * dt;
      st.wheels.forEach(w => { w.rotation.x -= spin; });
    }
    sparks.rotation.y += dt * (.06 + st.boost * 1.2); sparks.position.y = Math.sin(st.t * .8) * .12;
    sparks.material.size = .2 + st.boost * .22;
    const pk = (st.t % 2.6) / 2.6; pulse.scale.setScalar(1 + pk * .38); pulse.material.opacity = (1 - pk) * .75;
    st.px += (st.mx - st.px) * .05; st.py += (st.my - st.py) * .05;
    const shake = st.boost * .035;
    cam.position.set(
      st.px * 1.6 + (Math.random() - .5) * shake,
      st.baseY - st.py * .5 + Math.sin(st.t * .6) * .05 + (Math.random() - .5) * shake,
      st.baseZ - st.boost * 1.2
    );
    const fov = st.baseFov + st.boost * 9;
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.lookAt(target);
    renderer.render(scene, cam);
  };

  st.resize();
  window.addEventListener('resize', st.resize);
  new IntersectionObserver(en => { st.visible = en[0].isIntersecting; }).observe(canvas);
  stages.push(st);
  return st;
}

/* ----------------------------------------------------------
   ฉากฮีโร่: รถทั้ง 4 คันบนวงล้อโชว์รูม + วอลเปเปอร์ 3 มิติเคลื่อนไหว
   (ริบบิ้นแสงทอง ฮาโลหมุน ลำแสงสปอตไลต์ ฝุ่นทอง โบเก้ และกริดพื้นหมุน)
   ---------------------------------------------------------- */
const easeInOut = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const mod = (n, m) => ((n % m) + m) % m;

function createHeroScene(canvas, opt = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;

  const scene = new THREE.Scene();
  scene.environment = makeEnvironment(renderer);
  scene.fog = new THREE.Fog(0x101010, 20, 38);
  const cam = new THREE.PerspectiveCamera(32, 1, .1, 120);

  const R = 8.5, N = CAR_IDS.length, STEP = Math.PI * 2 / N, GOLD = 0xd4af37;
  const yaw0 = -.55 - Math.PI / 2;             // มุมหน้ารถเมื่ออยู่ตำแหน่งหน้าสุด (เฉียงเข้าหากล้อง)
  const additive = { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false };

  /* แสง (ตายตัวในโลก → รถที่หมุนมาด้านหน้าจะถูกไฟสปอตไลต์ส่อง) */
  const key = new THREE.DirectionalLight(0xffffff, 1.0); key.position.set(5, 8, R + 6); key.target.position.set(0, 0, R);
  scene.add(key, key.target);
  const rimL = new THREE.PointLight(GOLD, 2.6, 26); rimL.position.set(-7, 3, R - 6);
  const rimR = new THREE.PointLight(0xffe3a0, 1.6, 26); rimR.position.set(7, 2.5, R - 6);
  scene.add(rimL, rimR, new THREE.AmbientLight(0xffffff, .2));

  /* พื้นโชว์รูม + กริดวงกลมที่หมุนช้า ๆ */
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(R + 9, 120),
    new THREE.MeshBasicMaterial({ map: radialTexture([[0, 'rgb(30,26,13)'], [.6, 'rgb(12,11,8)'], [1, 'rgb(4,4,4)']]), transparent: true, opacity: .88 })
  );
  floor.rotation.x = -Math.PI / 2; scene.add(floor);

  const gridGroup = new THREE.Group(); scene.add(gridGroup);
  const gp = [];
  for (let r = 2; r <= R + 8; r += 1.6) for (let i = 0; i < 128; i++) {
    const a0 = i / 128 * 6.2832, a1 = (i + 1) / 128 * 6.2832;
    gp.push(Math.cos(a0) * r, 0, Math.sin(a0) * r, Math.cos(a1) * r, 0, Math.sin(a1) * r);
  }
  for (let i = 0; i < 72; i++) { const a = i / 72 * 6.2832; gp.push(Math.cos(a) * 2, 0, Math.sin(a) * 2, Math.cos(a) * (R + 8), 0, Math.sin(a) * (R + 8)); }
  const gridGeo = new THREE.BufferGeometry(); gridGeo.setAttribute('position', new THREE.Float32BufferAttribute(gp, 3));
  const grid = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: GOLD, transparent: true, opacity: .1, depthWrite: false }));
  grid.position.y = .012; gridGroup.add(grid);

  /* วงล้อโชว์รูม: 4 ช่อง ช่องละ 1 คัน พร้อมแหวนทองและแสงใต้รถ */
  const ring = new THREE.Group(); scene.add(ring);
  const glowTex = radialTexture([[0, 'rgba(212,175,55,.55)'], [.5, 'rgba(212,175,55,.1)'], [1, 'rgba(212,175,55,0)']]);
  const torus = (r, t, col, tr) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, t, 8, 128), new THREE.MeshBasicMaterial({ color: col, transparent: !!tr }));
    m.rotation.x = Math.PI / 2; m.position.y = .01; return m;
  };
  const slots = [];
  for (let k = 0; k < N; k++) {
    const a = k * STEP, slot = new THREE.Group();
    slot.position.set(Math.sin(a) * R, 0, Math.cos(a) * R);
    slot.rotation.y = yaw0 + a;
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.MeshBasicMaterial({ map: glowTex, opacity: 0, ...additive }));
    glow.rotation.x = -Math.PI / 2; glow.position.y = .008;
    const pulse = torus(3.4, .05, 0xf6e08a, true);
    slot.add(glow, torus(3.4, .035, GOLD), torus(2.9, .012, 0x8d6f12), pulse);
    ring.add(slot);
    slots.push({ slot, glow, pulse, car: null, bodyMat: null, wheels: [], enter: 0 });
  }

  /* วอลเปเปอร์: ริบบิ้นแสงทองที่ไหลวนด้านหลังฉาก */
  const back = new THREE.Group(); scene.add(back);
  const ribbons = [];
  const ribbonMat = (col, base, ph0) => new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    uniforms: { uPhase: { value: ph0 }, uCol: { value: new THREE.Color(col) }, uAmp: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform float uPhase, uAmp; uniform vec3 uCol; varying vec2 vUv; void main(){ float p = fract(vUv.x * 2.0 - uPhase); float head = smoothstep(0.0, 0.03, p) * (1.0 - smoothstep(0.03, 0.5, p)); float edge = 1.0 - abs(vUv.y - .5) * 2.0; gl_FragColor = vec4(uCol, (head * .9 + .1) * edge * uAmp); }'
  });
  for (let i = 0; i < 9; i++) {
    const rad = 14 + i * 1.7, y0 = .6 + i * .75, amp = 1.2 + (i % 3) * .6, pts = [], span = 1.9;
    for (let j = 0; j <= 80; j++) {
      const u = j / 80, ang = Math.PI + (u - .5) * 2 * span, r = rad + Math.sin(u * 9 + i) * amp * .6;
      pts.push(new THREE.Vector3(Math.sin(ang) * r, y0 + Math.sin(u * 7 + i * 1.3) * amp * .7, Math.cos(ang) * r));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, .035 + (i % 3) * .012, 5, false);
    const mat = ribbonMat(i % 3 === 0 ? 0xfff0b8 : GOLD, .08 + i * .012, i * .37);
    mat.userData = { base: .08 + i * .012, ph: i * .37 };
    back.add(new THREE.Mesh(geo, mat)); ribbons.push(mat);
  }

  /* ฮาโลทองหมุนแบบไจโรสโคป */
  const halos = new THREE.Group(); halos.position.set(0, 4, -5); scene.add(halos);
  [[7, .5], [9.5, -.4], [12, .3]].forEach(([r, tilt], i) => {
    const m = new THREE.Mesh(new THREE.TorusGeometry(r, .018, 6, 200, Math.PI * 1.4),
      new THREE.MeshBasicMaterial({ color: i ? 0xf6e08a : GOLD, opacity: .45, ...additive, fog: false }));
    m.rotation.set(tilt, i * 1.2, i * .5); m.userData = { sx: .12 + i * .05, sy: .08 - i * .03 };
    halos.add(m);
  });

  /* ลำแสงสปอตไลต์จากเพดาน */
  const cv = document.createElement('canvas'); cv.width = 8; cv.height = 256;
  const cg = cv.getContext('2d'), grd = cg.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, 'rgba(255,240,190,.9)'); grd.addColorStop(1, 'rgba(255,240,190,0)');
  cg.fillStyle = grd; cg.fillRect(0, 0, 8, 256);
  const coneTex = new THREE.CanvasTexture(cv);
  const cones = [[-5.8, -.1], [5.8, .6], [0, 1.3]].map(([x, ph]) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(.15, 3.2, 14, 32, 1, true),
      new THREE.MeshBasicMaterial({ map: coneTex, opacity: .12, side: THREE.BackSide, fog: false, ...additive }));
    m.position.set(x, 7, R - 2); m.userData.ph = ph; scene.add(m); return m;
  });

  /* ฝุ่นทอง + โบเก้ลอยช้า ๆ */
  const dust = (count, size, opacity, spread, ymax, tex) => {
    const p = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { p[i * 3] = (Math.random() - .5) * spread * 2; p[i * 3 + 1] = Math.random() * ymax; p[i * 3 + 2] = (Math.random() - .5) * spread * 1.6; }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xf6e08a, size, map: tex, opacity, fog: false, ...additive }));
    pts.position.z = R * .4; scene.add(pts); return pts;
  };
  const sparkTex = radialTexture([[0, 'rgba(255,255,255,1)'], [.35, 'rgba(255,230,150,.75)'], [1, 'rgba(255,230,150,0)']], 64);
  const bokehTex = radialTexture([[0, 'rgba(255,230,150,.35)'], [.75, 'rgba(255,230,150,.5)'], [.85, 'rgba(255,240,190,.9)'], [1, 'rgba(255,230,150,0)']], 128);
  const sparks = dust(460, .2, .95, 18, 9, sparkTex);
  const bokeh1 = dust(34, 1.3, .16, 22, 9, bokehTex);
  const bokeh2 = dust(16, 2.8, .1, 24, 10, bokehTex);

  const st = {
    canvas, renderer, scene, cam, alwaysTick: true, visible: true, t: 0,
    boost: 0, boostTarget: 0, onBoost: null, onFocus: null,
    rot: 0, target: 0, drag: false, lastX: 0, vel: 0, idle: 0,
    introOn: false, introT: 0, focus: 0, mx: 0, my: 0, px: 0, py: 0, zk: 1
  };
  const baseV = new THREE.Vector3(), introV = new THREE.Vector3(-17, 13, R + 27), lookV = new THREE.Vector3();
  const lookBase = new THREE.Vector3(0, -.15, R), lookIntro = new THREE.Vector3(0, .2, 2);

  st.resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    st.zk = Math.max(1, 1.3 / cam.aspect);
    if (opt.shift && w > 760) cam.setViewOffset(w, h, -w * opt.shift, 0, w, h);
    else if (opt.shift) cam.setViewOffset(w, h, 0, -h * .2, w, h);
    else cam.clearViewOffset();
    cam.updateProjectionMatrix();
  };

  const setTarget = t => {
    st.target = t;
    const idx = mod(Math.round(-t / STEP), N);
    if (idx !== st.focus) { st.focus = idx; if (st.onFocus) st.onFocus(idx); }
  };
  st.next = () => { setTarget(st.target - STEP); st.idle = 0; };
  st.prev = () => { setTarget(st.target + STEP); st.idle = 0; };
  st.goTo = i => { const d = mod(i - st.focus + N / 2, N) - N / 2; if (d) setTarget(st.target - d * STEP); st.idle = 0; };
  st.startIntro = () => { st.introOn = true; };
  st.setColor = (k, hex) => { if (slots[k].bodyMat) slots[k].bodyMat.color.set(hex); };
  st.addCar = (k, obj) => {
    const s = slots[k];
    s.car = obj.group; s.bodyMat = obj.bodyMat; s.wheels = obj.wheels; s.enter = 0;
    obj.group.visible = false; s.slot.add(obj.group);
  };

  canvas.addEventListener('pointerdown', e => {
    st.drag = true; st.lastX = e.clientX; st.vel = 0; st.idle = 0;
    try { canvas.setPointerCapture(e.pointerId); } catch (_) {}
  });
  canvas.addEventListener('pointermove', e => {
    if (!st.drag) return;
    const dx = e.clientX - st.lastX; st.lastX = e.clientX;
    st.rot += dx * .006; st.target = st.rot; st.vel = dx * .006;
  });
  const end = () => { if (!st.drag) return; st.drag = false; setTarget(Math.round((st.rot + st.vel * 10) / STEP) * STEP); st.idle = 0; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  st.tick = dt => {
    st.t += dt;
    if (st.introOn) st.introT = Math.min(1, st.introT + dt / 4.6);
    const e = easeInOut(st.introT);

    st.boost += (st.boostTarget - st.boost) * Math.min(1, dt * (st.boostTarget > st.boost ? 2.2 : 1.4));
    if (Math.abs(st.boost - st.boostTarget) < .002) st.boost = st.boostTarget;
    if (st.onBoost) st.onBoost(st.boost);

    /* วงล้อโชว์รูมหมุนไปยังรถคันที่เลือก (และเลื่อนไปคันถัดไปเองทุก ~7 วินาที) */
    if (!st.drag) {
      st.rot += (st.target - st.rot) * (1 - Math.exp(-dt * 3.2));
      st.idle += dt;
      if (st.introT >= 1 && st.idle > 7.5) st.next();
    }
    ring.rotation.y = st.rot + (1 - e) * (1 - e) * Math.PI * 2.4;

    const spin = (1.6 + st.boost * 60) * dt, pk = (st.t % 2.6) / 2.6;
    slots.forEach((s, k) => {
      const d = mod(st.rot + k * STEP + Math.PI, Math.PI * 2) - Math.PI;
      const w = clamp(1 - Math.abs(d) / (STEP * .75), 0, 1);
      s.glow.material.opacity = .1 + .5 * w;
      s.pulse.scale.setScalar(1 + pk * .35); s.pulse.material.opacity = (1 - pk) * .7 * w;
      if (!s.car) return;
      if (st.introOn) s.enter = Math.min(1, s.enter + dt / 1.3);
      const v = easeOut(s.enter);
      s.car.visible = v > .01;
      s.car.scale.setScalar(.6 + .4 * v);
      s.car.position.y = (1 - v) * .8;
      s.car.rotation.y = Math.sin(st.t * .45 + k) * .14 * w;
      s.wheels.forEach(wh => { wh.rotation.x -= spin; });
    });

    /* วอลเปเปอร์เคลื่อนไหว */
    const fast = 1 + st.boost * 5;
    ribbons.forEach(m => { m.userData.ph += dt * m.userData.base * fast; m.uniforms.uPhase.value = m.userData.ph; m.uniforms.uAmp.value = e * (1 + st.boost * .8); });
    back.rotation.y = Math.sin(st.t * .1) * .08;
    gridGroup.rotation.y -= dt * (.02 + st.boost * .15);
    halos.children.forEach(h => { h.rotation.x += dt * h.userData.sx * fast; h.rotation.y += dt * h.userData.sy * fast; });
    cones.forEach(c => { c.rotation.z = Math.sin(st.t * .4 + c.userData.ph) * .12; c.material.opacity = (.11 + .05 * Math.sin(st.t * .9 + c.userData.ph)) * e; });
    sparks.rotation.y += dt * (.03 + st.boost * .6); sparks.position.y = Math.sin(st.t * .5) * .15;
    sparks.material.size = .2 + st.boost * .22;
    bokeh1.rotation.y -= dt * .015; bokeh1.position.y = Math.sin(st.t * .2) * .5;
    bokeh2.rotation.y += dt * .01; bokeh2.position.y = Math.cos(st.t * .17) * .6;

    /* กล้อง: บินเข้ามาตอนเปิดหน้า แล้วลอยเบา ๆ ตามเมาส์ */
    baseV.set(0, 2.3 * st.zk, R + 10.2 * st.zk);
    cam.position.lerpVectors(introV, baseV, e);
    lookV.lerpVectors(lookIntro, lookBase, e);
    st.px += (st.mx - st.px) * .04; st.py += (st.my - st.py) * .04;
    const shake = st.boost * .035;
    cam.position.x += st.px * 1.4 + Math.sin(st.t * .23) * .25 + (Math.random() - .5) * shake;
    cam.position.y += -st.py * .45 + Math.sin(st.t * .31) * .08 + (Math.random() - .5) * shake;
    cam.position.z -= st.boost * 1.4;
    const fov = 32 + (1 - e) * 24 + st.boost * 9;
    if (Math.abs(cam.fov - fov) > .01) { cam.fov = fov; cam.updateProjectionMatrix(); }
    cam.lookAt(lookV);
    renderer.render(scene, cam);
  };

  st.resize();
  window.addEventListener('resize', st.resize);
  new IntersectionObserver(en => { st.visible = en[0].isIntersecting; }).observe(canvas);
  stages.push(st);
  return st;
}

let lastTime = performance.now();
function loop(now) {
  const dt = Math.min(.05, (now - lastTime) / 1000); lastTime = now;
  stages.forEach(s => { if (s.visible && !document.hidden && (s.group || s.alwaysTick)) s.tick(dt); });
  requestAnimationFrame(loop);
}

function show3DFallback(canvas, msg) {
  const d = document.createElement('div');
  d.className = 'no3d';
  d.innerHTML = `<b>${msg || 'ไม่สามารถโหลดโมเดล 3 มิติได้'}</b><span>กรุณาเชื่อมต่ออินเทอร์เน็ตแล้วรีเฟรชหน้านี้</span>`;
  canvas.parentElement.appendChild(d);
}

/* ----------------------------------------------------------
   3) เครื่องมือบนหน้าเว็บ
   ---------------------------------------------------------- */
const toastEl = $('#toast');
let toastTimer;
function toast(msg) {
  toastEl.textContent = msg; toastEl.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2800);
}

function animateNumber(el, to, dur = 900, format = fmt) {
  const from = parseFloat(el.dataset.v || '0'); el.dataset.v = to;
  const t0 = performance.now();
  (function step(now) {
    const k = clamp((now - t0) / dur, 0, 1);
    el.textContent = format(from + (to - from) * easeOut(k));
    if (k < 1) requestAnimationFrame(step);
  })(t0);
}

function scrollToId(id) { document.getElementById(id).scrollIntoView({ behavior: 'smooth' }); }

/* Loader: มาตรวัดรอบเครื่องเร่งขึ้นเมื่อโหลดคืบหน้า */
function initLoader(ready, onDone) {
  const loader = $('#loader'), fill = $('#gFill'), needle = $('#gNeedle'), num = $('#gNum'), txt = $('#loaderText'), ticks = $('#gTicks');
  const LEN = 80 * 4.712;
  fill.style.strokeDasharray = LEN; fill.style.strokeDashoffset = LEN;
  for (let i = 0; i <= 16; i++) {
    const a = (135 + 270 * i / 16) * Math.PI / 180, big = i % 2 === 0, r1 = big ? 64 : 68, r2 = 73;
    const l = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    l.setAttribute('x1', 100 + r1 * Math.cos(a)); l.setAttribute('y1', 100 + r1 * Math.sin(a));
    l.setAttribute('x2', 100 + r2 * Math.cos(a)); l.setAttribute('y2', 100 + r2 * Math.sin(a));
    if (big) l.setAttribute('class', 'big');
    ticks.appendChild(l);
  }
  let f = 0, target = .1, finished = false;
  const start = performance.now();
  const draw = () => {
    const wob = finished ? 0 : Math.sin(performance.now() / 70) * .012;
    const v = clamp(f + wob, 0, 1);
    needle.style.transform = `rotate(${-135 + 270 * v}deg)`;
    fill.style.strokeDashoffset = LEN * (1 - v);
    num.textContent = Math.round(v * 80);
    if (!finished || f < 1) requestAnimationFrame(draw);
  };
  draw();
  const iv = setInterval(() => { target = Math.min(.85, target + .05); }, 180);
  const grow = setInterval(() => { f += (target - f) * .12; }, 30);

  const timeout = new Promise(r => setTimeout(r, 9000));
  const winLoad = document.readyState === 'complete' ? Promise.resolve() : new Promise(r => addEventListener('load', r));
  Promise.race([Promise.all([ready, winLoad]), timeout]).then(() => {
    clearInterval(iv); target = 1; txt.textContent = 'พร้อมออกตัว';
    const fin = setInterval(() => {
      f += (1 - f) * .25;
      if (f > .995) {
        f = 1; finished = true; clearInterval(fin); clearInterval(grow);
        const wait = Math.max(0, 1800 - (performance.now() - start));
        setTimeout(() => { loader.classList.add('done'); onDone(); }, wait);
      }
    }, 30);
  });
}

function initNav() {
  const nav = $('#nav'), links = $('#navLinks'), burger = $('#burger'), prog = $('#progress'), bgText = $('.hero-bg-text');
  const onScroll = () => {
    const y = window.scrollY, max = document.documentElement.scrollHeight - innerHeight;
    nav.classList.toggle('scrolled', y > 40);
    prog.style.width = (y / max * 100) + '%';
    if (y < innerHeight) {
      bgText.style.transform = `translate(-50%, calc(-50% + ${y * .25}px))`;
      const hc = $('#heroCanvas'); hc.style.transform = `translateY(${y * .18}px) scale(${1 + y * .0004})`;
    }
  };
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const close = () => { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.classList.remove('lock'); };
  burger.addEventListener('click', () => {
    const open = links.classList.toggle('open');
    burger.setAttribute('aria-expanded', open); document.body.classList.toggle('lock', open);
  });
  $$('a', links).forEach(a => a.addEventListener('click', close));
}

function initReveal() {
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); }
  }), { threshold: .15 });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = (i % 4) * 90 + 'ms'; io.observe(el); });
}

function initCursorGlow() {
  const g = $('#cursorGlow'); let x = 0, y = 0, tx = 0, ty = 0;
  addEventListener('pointermove', e => { tx = e.clientX; ty = e.clientY; g.classList.add('on'); });
  (function f() { x += (tx - x) * .12; y += (ty - y) * .12; g.style.transform = `translate(${x}px,${y}px)`; requestAnimationFrame(f); })();
}

function initTilt() {
  $$('.tilt').forEach(card => {
    const base = getComputedStyle(card).transition;
    card.addEventListener('pointerenter', () => { card.style.transition = 'transform .12s ease-out, opacity .9s, border-color .4s, box-shadow .4s'; });
    card.addEventListener('pointermove', e => {
      const r = card.getBoundingClientRect(), px = (e.clientX - r.left) / r.width, py = (e.clientY - r.top) / r.height;
      card.style.transform = `perspective(900px) rotateY(${(px - .5) * 12}deg) rotateX(${(.5 - py) * 12}deg) translateZ(6px)`;
      card.style.setProperty('--mx', px * 100 + '%'); card.style.setProperty('--my', py * 100 + '%');
    });
    card.addEventListener('pointerleave', () => { card.style.transition = 'transform .7s cubic-bezier(.2,.8,.2,1), opacity .9s, border-color .4s, box-shadow .4s'; card.style.transform = ''; });
  });
}

function initParticles() {
  const c = $('#heroParticles'), g = c.getContext('2d'); let W, H; const dots = [];
  const size = () => { W = c.width = c.offsetWidth; H = c.height = c.offsetHeight; };
  size(); addEventListener('resize', size);
  for (let i = 0; i < 80; i++) dots.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.8 + .4, v: Math.random() * .0006 + .0002, a: Math.random() * 6 });
  (function f() {
    g.clearRect(0, 0, W, H);
    dots.forEach(d => {
      d.y -= d.v * (1 + (window.__boost || 0) * 22); d.a += .01; if (d.y < -.02) { d.y = 1.02; d.x = Math.random(); }
      g.globalAlpha = .25 + Math.sin(d.a) * .25;
      g.fillStyle = '#f6e08a'; g.shadowColor = '#d4af37'; g.shadowBlur = 8;
      g.beginPath(); g.arc(d.x * W, d.y * H, d.r, 0, 6.283); g.fill();
    });
    requestAnimationFrame(f);
  })();
}

function runCounters() {
  $$('[data-count]').forEach(el => {
    const to = +el.dataset.count, t0 = performance.now();
    (function s(now) { const k = clamp((now - t0) / 1400, 0, 1); el.textContent = Math.round(to * easeOut(k)); if (k < 1) requestAnimationFrame(s); })(t0);
  });
}

function swatchButtons(host, colors, onPick, active) {
  host.innerHTML = '';
  const act = colors.includes(active) ? active : colors[0];
  colors.forEach(c => {
    const b = document.createElement('button');
    b.className = 'swatch' + (c === act ? ' on' : ''); b.style.background = c; b.setAttribute('aria-label', 'สี ' + c);
    b.addEventListener('click', () => { $$('.swatch', host).forEach(x => x.classList.remove('on')); b.classList.add('on'); onPick(c); });
    host.appendChild(b);
  });
}

/* Hero: รถ 4 คันบนวงล้อโชว์รูม + สลับคัน + เปลี่ยนสี + กดค้างเพื่อเร่งเครื่อง */
let heroScene = null;
function initHero() {
  const canvas = $('#heroCanvas'), hero = $('#home');
  if (!HAS_3D) { show3DFallback(canvas); return Promise.resolve(); }

  const scene = heroScene = createHeroScene(canvas, { shift: .2 });
  const dots = $('#heroDots'), label = $('.hero-label'), picked = {};
  CAR_IDS.forEach((id, i) => {
    const b = document.createElement('button'); b.setAttribute('aria-label', CARS[id].brand);
    b.addEventListener('click', () => scene.goTo(i)); dots.appendChild(b);
  });

  function applyFocus(i) {
    const d = CARS[CAR_IDS[i]];
    $('#heroBrand').textContent = d.brand; $('#heroModel').textContent = d.model;
    label.classList.remove('swap'); void label.offsetWidth; label.classList.add('swap');
    $$('button', dots).forEach((b, k) => b.classList.toggle('on', k === i));
    swatchButtons($('#heroSwatches'), d.colors, c => { picked[i] = c; scene.setColor(i, c); }, picked[i]);
    setNote();
  }
  let loaded = 0;
  function setNote() {
    const d = CARS[CAR_IDS[scene.focus]];
    $('#hudNote').textContent = loaded < CAR_IDS.length
      ? `กำลังโหลดโมเดลรถ (${loaded}/${CAR_IDS.length})…`
      : `โมเดล 3 มิติ ${d.glb.label} · ลากเพื่อหมุนวงล้อโชว์รูม`;
  }
  scene.onFocus = applyFocus;
  applyFocus(0);
  $('#heroPrev').addEventListener('click', () => scene.prev());
  $('#heroNext').addEventListener('click', () => scene.next());

  /* มาตรวัด + ปุ่มเร่งเครื่อง */
  const speedNum = $('#speedNum'), speedBar = $('#speedBar');
  scene.onBoost = b => {
    window.__boost = b;
    hero.style.setProperty('--boost', b.toFixed(3));
    speedNum.textContent = Math.round(b * CARS[CAR_IDS[scene.focus]].top);
    speedBar.style.width = (b * 100) + '%';
  };
  const rev = $('#revBtn');
  const on = () => {
    if (scene.boostTarget === 0) { const f = $('#flash'); f.classList.remove('go'); void f.offsetWidth; f.classList.add('go'); }
    scene.boostTarget = 1; rev.classList.add('on');
  };
  const off = () => { scene.boostTarget = 0; rev.classList.remove('on'); };
  rev.addEventListener('pointerdown', e => { e.preventDefault(); on(); });
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(t => rev.addEventListener(t, off));
  const typing = () => /INPUT|TEXTAREA|SELECT|BUTTON/.test(document.activeElement.tagName);
  addEventListener('keydown', e => {
    if (scrollY > innerHeight * .6 || typing()) return;
    if (e.code === 'Space' && !e.repeat) { e.preventDefault(); on(); }
    if (e.code === 'ArrowRight') scene.next();
    if (e.code === 'ArrowLeft') scene.prev();
  });
  addEventListener('keyup', e => { if (e.code === 'Space') off(); });
  hero.addEventListener('pointermove', e => {
    scene.mx = (e.clientX / innerWidth - .5) * 2; scene.my = (e.clientY / innerHeight - .5) * 2;
  });

  /* โหลด Ferrari ก่อน (ฝังไว้แล้ว) แล้วค่อยโหลดคันอื่นเงียบ ๆ ด้านหลัง */
  const addCar = async i => {
    const d = CARS[CAR_IDS[i]];
    scene.addCar(i, prepareCar(await loadGLTF(d), d));
    loaded++; setNote();
  };
  const first = addCar(0).then(() => canvas.classList.add('ready'));
  first.then(async () => {
    for (let i = 1; i < CAR_IDS.length; i++) {
      try { await addCar(i); } catch (err) { console.error('โหลดโมเดลไม่สำเร็จ', CAR_IDS[i], err); loaded++; setNote(); }
      await new Promise(r => setTimeout(r, 350));
    }
  });
  return first.catch(err => console.error('โหลดโมเดลไม่สำเร็จ', err));
}

/* Showcase: แท็บแบรนด์ + ภาพถ่าย / โมเดล 3 มิติ + สเปก */
let showStage = null, currentCar = 'ferrari', mode = 'photo';
const prepared = {};          // เก็บโมเดลที่โหลดแล้วของแต่ละรุ่น ไม่ต้องโหลดซ้ำ
function initShowcase() {
  const wrap = $('#stageWrap'), canvas = $('#showCanvas'), photo = $('#carPhoto'), sw = $('#swatches');
  const btn3d = $('#btn3d'), caption = $('#stageCaption');
  let token = 0;               // กันกรณีกดเปลี่ยนรุ่นรัว ๆ ระหว่างกำลังโหลด

  function setCaption() {
    const d = CARS[currentCar];
    caption.innerHTML = mode === '3d'
      ? `<b>${d.brand}</b>โมเดล 3 มิติ ${d.glb.label} · ลากเพื่อหมุนรอบคัน`
      : `<b>${d.brand}</b>${d.model} ในโชว์รูม`;
  }

  /* แสดงโมเดล 3 มิติของรุ่นที่เลือก (โหลดครั้งแรกอาจใช้เวลาสักครู่) */
  async function show3D(id) {
    const d = CARS[id], my = ++token;
    if (!showStage) showStage = createStage(canvas, { zoom: .74 });
    if (!prepared[id]) {
      btn3d.textContent = 'กำลังโหลด…';
      try { prepared[id] = prepareCar(await loadGLTF(d), d); }
      catch (err) { console.error(err); toast('โหลดโมเดล 3 มิติไม่สำเร็จ'); btn3d.textContent = 'โมเดล 3 มิติ'; return false; }
      btn3d.textContent = 'โมเดล 3 มิติ';
    }
    if (my !== token) return false;
    showStage.setCar(prepared[id]);
    swatchButtons(sw, d.colors, c => showStage.setColor(c));
    showStage.setColor(d.colors[0]);
    sw.hidden = false;
    return true;
  }

  async function setMode(m) {
    if (m === '3d') {
      if (!HAS_3D || !CARS[currentCar].glb) return;
      if (!(await show3D(currentCar))) return;
    } else {
      token++; sw.hidden = true;
    }
    mode = m;
    wrap.classList.toggle('mode-3d', m === '3d');
    $$('.mode-switch button').forEach(b => b.classList.toggle('on', b.dataset.mode === m));
    setCaption();
  }
  $$('.mode-switch button').forEach(b => b.addEventListener('click', () => setMode(b.dataset.mode)));

  async function select(id) {
    currentCar = id; const d = CARS[id];
    $$('.tab').forEach(t => { const on = t.dataset.car === id; t.classList.toggle('active', on); t.setAttribute('aria-selected', on); });
    $('#infoBrand').textContent = d.brand; $('#infoModel').textContent = d.model;
    $('#infoTag').textContent = d.tag; $('#infoDesc').textContent = d.desc;
    $('#specPower').textContent = fmt(d.power) + ' แรงม้า';
    $('#specAcc').textContent = d.acc.toFixed(1) + ' วินาที';
    $('#specTop').textContent = d.top + ' กม./ชม.';
    $('#infoPrice').textContent = fmt(d.price) + ' บาท';
    $('#barPower').style.width = (d.power / 1100 * 100) + '%';
    $('#barAcc').style.width = (clamp((4.2 - d.acc) / 2, .1, 1) * 100) + '%';
    $('#barTop').style.width = (d.top / 360 * 100) + '%';

    wrap.classList.remove('sweep'); void wrap.offsetWidth; wrap.classList.add('sweep');
    photo.classList.add('swap');
    setTimeout(() => { photo.src = d.photo; photo.onload = () => photo.classList.remove('swap'); }, 220);

    btn3d.disabled = !(HAS_3D && d.glb);
    if (mode === '3d') { await show3D(id); }   // กำลังดู 3 มิติอยู่ → สลับโมเดลตามแท็บ
    setCaption();
  }
  $$('.tab').forEach(t => t.addEventListener('click', () => select(t.dataset.car)));
  select('ferrari');

  $('#btnCalc').addEventListener('click', () => { $('#calcCar').value = currentCar; $('#calcCar').dispatchEvent(new Event('change')); scrollToId('finance'); });
  $('#btnBook').addEventListener('click', () => { $('#fCar').value = currentCar; scrollToId('contact'); toast('เลือกรุ่น ' + CARS[currentCar].brand + ' ให้แล้ว'); });
}

/* ----------------------------------------------------------
   4) เครื่องคำนวณค่างวด (ดอกเบี้ยคงที่ Flat Rate)
      ยอดจัด = ราคา − เงินดาวน์
      ดอกเบี้ยรวม = ยอดจัด × อัตรา% × (จำนวนเดือน ÷ 12)
      ค่างวด = (ยอดจัด + ดอกเบี้ยรวม) ÷ จำนวนเดือน
   ---------------------------------------------------------- */
function initCalculator() {
  const sel = $('#calcCar'), price = $('#calcPrice'), down = $('#calcDown'), months = $('#calcMonths'), rate = $('#calcRate');
  CAR_IDS.forEach(id => sel.insertAdjacentHTML('beforeend', `<option value="${id}">${CARS[id].brand} ${CARS[id].model}</option>`));

  function calc() {
    const P = Math.max(0, +price.value || 0), pct = +down.value, n = +months.value, r = Math.max(0, +rate.value || 0);
    const d = P * pct / 100, fin = P - d, interest = fin * r / 100 * (n / 12), total = fin + interest, monthly = total / n;
    down.style.setProperty('--fill', (pct / 70 * 100) + '%');
    $('#downLabel').textContent = pct + '%'; $('#downBaht').textContent = fmt(d);
    animateNumber($('#resMonthly'), monthly, 700);
    $('#resDown').textContent = fmt(d) + ' บาท'; $('#resFinance').textContent = fmt(fin) + ' บาท';
    $('#resInterest').textContent = fmt(interest) + ' บาท'; $('#resTotal').textContent = fmt(d + total) + ' บาท';
  }
  sel.addEventListener('change', () => { if (sel.value) price.value = CARS[sel.value].price; calc(); });
  [price, down, months, rate].forEach(el => el.addEventListener('input', calc));
  $('#btnCalcBook').addEventListener('click', () => { if (sel.value) $('#fCar').value = sel.value; scrollToId('contact'); });
  calc();
}

/* ----------------------------------------------------------
   5) ฟอร์มนัดหมาย: ตรวจสอบข้อมูล → สรุป → ยืนยัน
   ---------------------------------------------------------- */
function initForm() {
  const form = $('#bookForm'), fCar = $('#fCar'), fPhone = $('#fPhone'), fDate = $('#fDate');
  CAR_IDS.forEach(id => fCar.insertAdjacentHTML('beforeend', `<option value="${id}">${CARS[id].brand} ${CARS[id].model}</option>`));
  fCar.insertAdjacentHTML('beforeend', '<option value="any">ยังไม่แน่ใจ ขอคำแนะนำ</option>');

  const today = new Date(); today.setMinutes(today.getMinutes() - today.getTimezoneOffset());
  fDate.min = today.toISOString().slice(0, 10);

  /* จัดรูปแบบเบอร์โทรขณะพิมพ์: 08x-xxx-xxxx */
  fPhone.addEventListener('input', () => {
    const d = fPhone.value.replace(/\D/g, '').slice(0, 10);
    fPhone.value = d.length > 6 ? `${d.slice(0, 3)}-${d.slice(3, 6)}-${d.slice(6)}` : d.length > 3 ? `${d.slice(0, 3)}-${d.slice(3)}` : d;
  });

  const setErr = (id, msg) => {
    const el = $(`.err[data-for="${id}"]`), field = $('#' + id).closest('.field');
    el.textContent = msg; el.classList.toggle('show', !!msg);
    if (field) field.classList.toggle('invalid', !!msg);
    return !msg;
  };

  function validate() {
    let ok = true;
    const name = $('#fName').value.trim();
    ok &= setErr('fName', name.length < 2 ? 'กรุณากรอกชื่อ-นามสกุล' : '');
    const phone = fPhone.value.replace(/\D/g, '');
    ok &= setErr('fPhone', !phone ? 'กรุณากรอกเบอร์โทรศัพท์' : !/^0\d{8,9}$/.test(phone) ? 'เบอร์โทรต้องขึ้นต้นด้วย 0 และมี 9–10 หลัก' : '');
    ok &= setErr('fCar', fCar.value ? '' : 'กรุณาเลือกรุ่นรถที่สนใจ');
    ok &= setErr('fDate', !fDate.value ? 'กรุณาเลือกวันที่เข้าชม' : fDate.value < fDate.min ? 'วันที่ต้องไม่เป็นวันในอดีต' : '');
    ok &= setErr('fTime', $('#fTime').value ? '' : 'กรุณาเลือกช่วงเวลา');
    const cons = $('#fConsent'), ce = $('.err[data-for="fConsent"]');
    ce.textContent = cons.checked ? '' : 'กรุณากดยินยอมเพื่อให้ทีมงานติดต่อกลับ'; ce.classList.toggle('show', !cons.checked);
    return !!ok && cons.checked;
  }

  ['fName', 'fPhone', 'fCar', 'fDate', 'fTime'].forEach(id => $('#' + id).addEventListener('input', () => setErr(id, '')));
  $('#fConsent').addEventListener('change', e => { if (e.target.checked) $('.err[data-for="fConsent"]').classList.remove('show'); });

  const modal = $('#modal'), review = $('#modalReview'), done = $('#modalDone');
  const open = () => { review.hidden = false; done.hidden = true; modal.hidden = false; document.body.classList.add('lock'); $('#btnConfirm').focus(); };
  const close = () => { modal.hidden = true; document.body.classList.remove('lock'); };
  $$('[data-close]', modal).forEach(b => b.addEventListener('click', close));
  addEventListener('keydown', e => { if (e.key === 'Escape' && !modal.hidden) close(); });

  form.addEventListener('submit', e => {
    e.preventDefault();
    if (!validate()) { const first = $('.field.invalid input, .field.invalid select', form); if (first) first.focus(); return; }
    const carVal = fCar.value, carText = carVal === 'any' ? 'ยังไม่แน่ใจ ขอคำแนะนำ' : `${CARS[carVal].brand} ${CARS[carVal].model}`;
    const dateTxt = new Date(fDate.value + 'T00:00').toLocaleDateString('th-TH', { dateStyle: 'long' });
    const rows = [['ชื่อ', $('#fName').value.trim()], ['เบอร์โทร', fPhone.value], ['รุ่นรถ', carText], ['วันที่เข้าชม', dateTxt], ['ช่วงเวลา', $('#fTime').value]];
    if ($('#fMsg').value.trim()) rows.push(['ข้อความ', $('#fMsg').value.trim()]);
    const sum = $('#summary'); sum.innerHTML = '';
    rows.forEach(([k, v]) => { const d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd'); dt.textContent = k; dd.textContent = v; d.append(dt, dd); sum.appendChild(d); });
    open();
  });

  $('#btnConfirm').addEventListener('click', e => {
    const btn = e.currentTarget; btn.classList.add('loading');
    /* ===== จุดเชื่อมต่อระบบหลังบ้าน =====
       เว็บไซต์นี้ยังไม่มีเซิร์ฟเวอร์ ตรงนี้จำลองการส่งข้อมูล
       ถ้าต้องการรับข้อมูลจริง ให้ใช้ fetch() ส่งไปยัง API หรือบริการรับฟอร์ม เช่น Formspree / Google Apps Script
       ตัวอย่าง: fetch('URL_ของคุณ', { method:'POST', body:new FormData(form) }) */
    setTimeout(() => {
      btn.classList.remove('loading');
      $('#refCode').textContent = 'SCL-' + Math.random().toString(36).slice(2, 8).toUpperCase();
      review.hidden = true; done.hidden = false;
      form.reset();
      confetti();
    }, 1200);
  });
}

/* ----------------------------------------------------------
   เอฟเฟกต์พิเศษ: ตัวอักษรกระโดด เคอร์เซอร์ทอง ปุ่มแม่เหล็ก ริปเปิล
   marquee เร็วตามการเลื่อน และคอนเฟตตีทองเมื่อส่งฟอร์มสำเร็จ
   ---------------------------------------------------------- */
function confetti() {
  const c = document.createElement('canvas'); c.className = 'fx-canvas'; c.width = innerWidth; c.height = innerHeight;
  document.body.appendChild(c);
  const g = c.getContext('2d'), cols = ['#D4AF37', '#f6e08a', '#fff6c9', '#8d6f12', '#ffffff'];
  const ps = Array.from({ length: 200 }, () => ({
    x: innerWidth / 2, y: innerHeight * .6, vx: (Math.random() - .5) * 20, vy: -Math.random() * 19 - 6,
    s: Math.random() * 9 + 4, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0]
  }));
  let t = 0;
  (function f() {
    g.clearRect(0, 0, c.width, c.height);
    ps.forEach(p => {
      p.vy += .4; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr;
      g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); g.restore();
    });
    if (++t < 180) requestAnimationFrame(f); else c.remove();
  })();
}

function initFX() {
  /* แยกตัวอักษร SUPER CAR ให้กระโดดเข้าทีละตัว */
  const l1 = $('.h1-line');
  if (l1) {
    const txt = l1.textContent; l1.textContent = '';
    [...txt].forEach((ch, i) => {
      const s = document.createElement('span'); s.className = 'ch'; s.style.setProperty('--i', i);
      s.textContent = ch === ' ' ? '\u00A0' : ch; l1.appendChild(s);
    });
  }
  setTimeout(() => $('#home').classList.add('go'), 14000);   // กันกรณีโหลดช้า

  if (matchMedia('(hover: hover)').matches) {
    const dot = $('#cDot'), ring = $('#cRing'); let x = 0, y = 0, rx = 0, ry = 0;
    addEventListener('pointermove', e => { x = e.clientX; y = e.clientY; dot.style.opacity = ring.style.opacity = 1; });
    (function f() {
      rx += (x - rx) * .16; ry += (y - ry) * .16;
      dot.style.transform = `translate(${x}px,${y}px)`; ring.style.transform = `translate(${rx}px,${ry}px)`;
      requestAnimationFrame(f);
    })();
    document.addEventListener('pointerover', e => ring.classList.toggle('big', !!e.target.closest('a,button,select,input,textarea,label,canvas')));
    $$('.btn,.nav-cta,.rev-btn').forEach(b => {
      b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.translate = `${(e.clientX - r.left - r.width / 2) * .18}px ${(e.clientY - r.top - r.height / 2) * .28}px`; });
      b.addEventListener('pointerleave', () => { b.style.translate = ''; });
    });
  }

  document.addEventListener('pointerdown', e => {
    const b = e.target.closest('.btn'); if (!b) return;
    const r = b.getBoundingClientRect(), s = document.createElement('span');
    s.className = 'ripple'; s.style.left = (e.clientX - r.left) + 'px'; s.style.top = (e.clientY - r.top) + 'px';
    b.appendChild(s); setTimeout(() => s.remove(), 700);
  });

  /* marquee วิ่งเร็วขึ้นตามความเร็วในการเลื่อนหน้า */
  const tracks = $$('.marquee-track'); let last = scrollY, vel = 0;
  (function f() {
    const d = scrollY - last; last = scrollY; vel += (Math.abs(d) - vel) * .1;
    const rate = 1 + Math.min(vel * .6, 9);
    tracks.forEach(t => { const a = t.getAnimations()[0]; if (a) a.playbackRate = rate; });
    requestAnimationFrame(f);
  })();
}

/* ---------- เริ่มทำงาน ---------- */
document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initReveal();
  initCursorGlow();
  initTilt();
  initParticles();
  const heroReady = initHero();
  initShowcase();
  initCalculator();
  initForm();
  initFX();
  if (HAS_3D) requestAnimationFrame(loop);
  initLoader(heroReady, () => { runCounters(); $('#home').classList.add('go'); if (heroScene) heroScene.startIntro(); });
});