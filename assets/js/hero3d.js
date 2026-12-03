/* Mazigan Group hero: a glass skyline under a dotted globe, with gold trade routes from Lagos. three.js (bundled in assets/vendor/three), WebGLRenderer. */
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const box = document.querySelector('[data-globe]');
if (box) {
  try { start(box); } catch (e) { console.warn('3D hero unavailable, showing image instead.', e); }
}

function start(box) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  box.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.85;
  scene.fog = new THREE.Fog(0xe3eefb, 17, 34);

  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 100);
  const look = new THREE.Vector3(0.9, 4.0, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x8fb0dc, 1.6));
  const sun = new THREE.DirectionalLight(0xfff1dc, 2.6); sun.position.set(-6, 10, 8); scene.add(sun);
  const rim = new THREE.DirectionalLight(0x9cc8ff, 1.2); rim.position.set(8, 4, -6); scene.add(rim);

  /* ---------- skyline ---------- */
  const winTex = (() => {
    const c = document.createElement('canvas'); c.width = 128; c.height = 512;
    const g = c.getContext('2d');
    const gr = g.createLinearGradient(0, 0, 128, 512); gr.addColorStop(0, '#6fa3e3'); gr.addColorStop(0.5, '#2f66b5'); gr.addColorStop(1, '#1a4486');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 512);
    for (let y = 6; y < 512; y += 42) for (let x = 5; x < 128; x += 32) {
      const r = Math.random();
      g.fillStyle = r > 0.9 ? 'rgba(255,230,180,.55)' : `rgba(190,222,255,${0.12 + Math.random() * 0.22})`;
      g.fillRect(x, y, 24, 32);
    }
    g.fillStyle = 'rgba(255,255,255,.25)'; for (let x = 0; x < 128; x += 32) g.fillRect(x, 0, 2, 512);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    return t;
  })();
  const city = new THREE.Group(); scene.add(city);
  const towerMat = (w, h, tint) => {
    const map = winTex.clone(); map.repeat.set(Math.max(1, w / 0.9), h / 3.2); map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ map, color: tint, metalness: 0.8, roughness: 0.14, emissive: 0x1d3f75, emissiveMap: map, emissiveIntensity: 0.25 });
  };
  const tower = (x, z, w, d, h, tint = 0xffffff, crown = false) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), towerMat(w, h, tint));
    m.position.set(x, h / 2, z); city.add(m);
    if (crown) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0, w * 0.72, h * 0.14, 4), new THREE.MeshStandardMaterial({ color: 0x8fb8ec, metalness: 0.9, roughness: 0.15 }));
      top.rotation.y = Math.PI / 4; top.position.set(x, h + h * 0.07, z); city.add(top);
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.9, 6), new THREE.MeshStandardMaterial({ color: 0xc9d8ee, metalness: 1, roughness: 0.3 }));
      ant.position.set(x, h + h * 0.14 + 0.45, z); city.add(ant);
    }
  };
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let x = -8; x <= 8; x += 0.95) tower(x, -4.5 + rnd(), 0.8, 0.8, 1.4 + rnd() * 2.6, 0xc7dbf5);
  for (let x = -6.5; x <= 1.2; x += 1.05) tower(x, -2, 0.75, 0.75, 2.2 + rnd() * 2.4, 0xe2ecfa);
  [[-1.2, -0.5, 0.95, 0.95, 6.6, 1], [0.35, -1.0, 0.85, 0.85, 5.8, 1], [-2.7, 0, 0.8, 0.8, 4.8], [1.6, 0.2, 0.9, 0.9, 3.0],
   [-4.1, 0.5, 1, 1, 3.4], [2.9, 0.9, 0.8, 0.8, 2.5], [-5.4, 0.3, 1, 1, 2.5], [4.4, 1.2, 1.1, 0.9, 1.7], [5.6, 0.6, 0.9, 0.9, 2.1]]
    .forEach(([x, z, w, d, h, c]) => tower(x, z, w, d, h, 0xffffff, !!c));
  for (let x = -7; x <= 7; x += 1.3) tower(x, 1.7, 1.1, 0.7, 0.5 + rnd() * 0.7, 0xf2f6fc);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 7), new THREE.MeshStandardMaterial({ color: 0xa9c6ea, metalness: 0.45, roughness: 0.28 }));
  ground.rotation.x = -Math.PI / 2; ground.position.z = 4.2; scene.add(ground);
  const trees = new THREE.InstancedMesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: 0x3b7a52, roughness: 0.9 }), 70);
  const tm = new THREE.Matrix4();
  for (let i = 0; i < 70; i++) {
    const s = 0.6 + rnd() * 0.7;
    tm.compose(new THREE.Vector3(-8 + i * 0.23 + rnd() * 0.1, 0.12 * s, 2.45 + rnd() * 0.3), new THREE.Quaternion(), new THREE.Vector3(s, s * 0.9, s));
    trees.setMatrixAt(i, tm);
  }
  scene.add(trees);

  /* ---------- globe ---------- */
  const R = 2.3, DEG = Math.PI / 180;
  const ll = (lat, lon, r = R) => {
    const p = (90 - lat) * DEG, t = (lon + 180) * DEG;
    return new THREE.Vector3(-r * Math.sin(p) * Math.cos(t), r * Math.cos(p), r * Math.sin(p) * Math.sin(t));
  };
  const globe = new THREE.Group(); globe.position.set(3.6, 5.0, -0.6); scene.add(globe);
  const tilt = new THREE.Group(); tilt.rotation.z = 0.18; globe.add(tilt);
  const spin = new THREE.Group(); tilt.add(spin);
  const BASE = -(Math.PI / 2 + 15 * DEG); spin.rotation.y = BASE;

  spin.add(new THREE.Mesh(new THREE.SphereGeometry(R, 72, 72),
    new THREE.MeshPhysicalMaterial({ color: 0x0b3f94, metalness: 0.05, roughness: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 0.6 })));

  // land as dots (coarse continent outlines, lon/lat)
  const LAND = [
    [[-17,21],[-16,28],[-10,30],[-6,36],[10,37],[11,33],[20,32],[25,32],[32,31],[34,28],[38,22],[43,12],[51,12],[51,10],[44,0],[40,-10],[40,-16],[35,-24],[32,-29],[27,-34],[20,-35],[18,-32],[15,-27],[12,-18],[13,-12],[9,-1],[9,4],[5,6],[-4,5],[-8,4],[-13,8],[-17,14]],
    [[44,-13],[50,-15],[47,-25],[43,-22]],
    [[-10,36],[-9,43],[-2,44],[-5,48],[2,51],[8,54],[10,57],[5,62],[14,67],[25,71],[30,70],[30,60],[40,55],[45,45],[40,42],[28,41],[26,38],[22,37],[18,40],[12,44],[9,44],[3,43],[-1,37]],
    [[-6,50],[2,51],[1,53],[-2,56],[-3,58.5],[-6,58],[-5,55],[-3,54],[-5,52]],
    [[26,40],[36,36],[35,32],[43,13],[53,17],[58,24],[57,26],[62,25],[67,24],[73,20],[77,8],[80,13],[87,22],[92,21],[98,16],[100,7],[104,1],[106,10],[109,12],[108,21],[117,23],[122,30],[121,39],[126,40],[129,35],[131,43],[142,47],[141,53],[135,55],[141,59],[155,59],[163,62],[180,66],[180,70],[140,72],[110,77],[100,78],[80,73],[68,69],[60,69],[45,68],[40,65],[30,60],[30,45],[40,42]],
    [[130,31],[132,34],[140,36],[142,40],[141,45],[145,44],[141,38],[139,34]],
    [[95,5],[105,-6],[115,-8],[120,-9],[141,-9],[141,-2],[131,-1],[120,1],[117,7],[109,2],[100,3]],
    [[114,-22],[114,-34],[118,-35],[124,-33],[131,-31],[138,-35],[141,-38],[147,-39],[150,-37],[153,-29],[153,-25],[146,-19],[143,-11],[141,-13],[136,-12],[130,-12],[126,-14],[122,-17]],
    [[-168,66],[-162,70],[-140,70],[-125,70],[-100,69],[-85,70],[-80,63],[-94,60],[-92,57],[-82,55],[-79,52],[-64,60],[-56,52],[-66,45],[-70,42],[-76,38],[-76,35],[-81,31],[-80,25],[-83,29],[-90,30],[-97,27],[-97,22],[-92,18],[-88,21],[-87,16],[-83,10],[-78,8],[-80,8],[-86,12],[-92,15],[-105,20],[-110,24],[-115,30],[-118,34],[-124,40],[-124,48],[-130,55],[-140,60],[-152,58],[-165,55],[-160,60],[-165,62]],
    [[-73,78],[-60,82],[-30,83],[-20,75],[-22,70],[-42,60],[-50,64],[-55,70],[-68,76]],
    [[-80,8],[-77,1],[-81,-5],[-76,-14],[-71,-18],[-70,-25],[-72,-35],[-74,-42],[-75,-50],[-69,-55],[-65,-55],[-68,-50],[-65,-42],[-62,-39],[-57,-36],[-53,-34],[-48,-26],[-41,-22],[-39,-14],[-35,-8],[-35,-5],[-44,-2],[-50,0],[-52,4],[-60,8],[-65,10],[-72,12],[-76,9]]
  ];
  const inPoly = (x, y, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };
  const N = 30000, pts = [];
  for (let i = 0; i < N; i++) {
    const lat = Math.asin(1 - 2 * (i + 0.5) / N) / DEG, lon = ((i * 137.50776) % 360) - 180;
    if (LAND.some(p => inPoly(lon, lat, p))) { const v = ll(lat, lon, R * 1.004); pts.push(v.x, v.y, v.z); }
  }
  const dot = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
    const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const landGeo = new THREE.BufferGeometry(); landGeo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
  spin.add(new THREE.Points(landGeo, new THREE.PointsMaterial({ size: 0.1, map: dot, color: 0xd2f5e4, transparent: true, depthWrite: false, toneMapped: false })));

  // graticule
  const gl = [];
  for (let lat = -60; lat <= 60; lat += 30) for (let lon = -180; lon < 180; lon += 4) { gl.push(ll(lat, lon, R * 1.002), ll(lat, lon + 4, R * 1.002)); }
  for (let lon = -180; lon < 180; lon += 30) for (let lat = -88; lat < 88; lat += 4) { gl.push(ll(lat, lon, R * 1.002), ll(lat + 4, lon, R * 1.002)); }
  spin.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(gl), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1 })));

  // atmosphere
  globe.add(new THREE.Mesh(new THREE.SphereGeometry(R * 1.1, 64, 64), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false,
    uniforms: { c: { value: new THREE.Color(0x3f8cff) } },
    vertexShader: 'varying vec3 vN;void main(){vN=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader: 'uniform vec3 c;varying vec3 vN;void main(){float i=smoothstep(0.0,0.55,-vN.z);gl_FragColor=vec4(c,i*i*0.55);}'
  })));

  // glow sprite
  const glowTex = (() => {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d');
    const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,236,180,1)'); gr.addColorStop(0.25, 'rgba(255,196,84,.7)'); gr.addColorStop(1, 'rgba(255,170,40,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const glow = s => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, depthWrite: false, transparent: true, toneMapped: false })); sp.scale.setScalar(s); return sp; };
  const GOLD = 0xf2b544;

  // routes from Lagos
  const LAGOS = [6.5, 3.4];
  const CITIES = [[51.5, -0.1], [40.7, -74], [25.2, 55.3], [39.9, 116.4], [-26.2, 28], [-23.5, -46.6], [1.35, 103.8], [48.9, 2.35], [9.06, 7.5], [30.0, 31.2]];
  const a0 = ll(...LAGOS);
  const routes = CITIES.map(([la, lo], i) => {
    const b = ll(la, lo), mid = a0.clone().add(b).multiplyScalar(0.5);
    mid.normalize().multiplyScalar(R + a0.distanceTo(b) * 0.38 + 0.05);
    const curve = new THREE.QuadraticBezierCurve3(a0, mid, b);
    spin.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 64, 0.008, 6), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.75, toneMapped: false })));
    const end = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffe2a0, toneMapped: false })); end.position.copy(b); spin.add(end);
    const p = glow(0.22); spin.add(p);
    return { curve, p, off: i / CITIES.length, speed: 0.12 + (i % 3) * 0.03 };
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.06, 16, 16), new THREE.MeshBasicMaterial({ color: 0xffd36b, toneMapped: false }));
  beacon.position.copy(a0); spin.add(beacon);
  const bglow = glow(0.55); bglow.position.copy(a0); spin.add(bglow);
  const pulse = new THREE.Mesh(new THREE.RingGeometry(0.07, 0.09, 40), new THREE.MeshBasicMaterial({ color: 0xffd36b, transparent: true, side: THREE.DoubleSide, toneMapped: false, depthWrite: false }));
  pulse.position.copy(a0.clone().multiplyScalar(1.003)); pulse.lookAt(a0.clone().multiplyScalar(2)); spin.add(pulse);

  // gold orbit rings
  const rings = new THREE.Group(); rings.rotation.set(Math.PI / 2 - 0.32, 0.25, -0.1); globe.add(rings);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.42, 0.014, 8, 256), new THREE.MeshBasicMaterial({ color: GOLD, toneMapped: false }));
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(R * 1.3, 0.006, 6, 256), new THREE.MeshBasicMaterial({ color: GOLD, transparent: true, opacity: 0.55, toneMapped: false }));
  ring2.rotation.y = 0.12; rings.add(ring1, ring2);
  const spark = glow(0.6); ring1.add(spark);
  const spark2 = glow(0.35); ring2.add(spark2);

  /* ---------- sizing, pointer, loop ---------- */
  const ptr = { x: 0, y: 0, tx: 0, ty: 0 };
  const hero = box.closest('.hero') || box;
  hero.addEventListener('pointermove', e => {
    const r = hero.getBoundingClientRect();
    ptr.tx = ((e.clientX - r.left) / r.width) * 2 - 1; ptr.ty = ((e.clientY - r.top) / r.height) * 2 - 1;
  });
  hero.addEventListener('pointerleave', () => { ptr.tx = ptr.ty = 0; });

  let camZ = 18.5;
  const size = () => {
    const w = box.clientWidth, h = box.clientHeight; if (!w || !h) return;
    renderer.setSize(w, h, false); camera.aspect = w / h;
    camZ = 18.5 * Math.max(1, 1.18 / camera.aspect);
    camera.updateProjectionMatrix();
    if (reduce) frame(0);
  };

  const t0 = performance.now();
  function frame(now) {
    const t = reduce ? 0 : (now - t0) / 1000;
    spin.rotation.y = BASE + Math.sin(t * 0.08) * 0.55;
    routes.forEach(r => r.p.position.copy(r.curve.getPoint((t * r.speed + r.off) % 1)));
    const k = (t * 0.6) % 1; pulse.scale.setScalar(1 + k * 3); pulse.material.opacity = 1 - k;
    const a = t * 0.5; spark.position.set(Math.cos(a) * R * 1.42, Math.sin(a) * R * 1.42, 0);
    const a2 = -t * 0.35 + 2; spark2.position.set(Math.cos(a2) * R * 1.3, Math.sin(a2) * R * 1.3, 0);
    ptr.x += (ptr.tx - ptr.x) * 0.05; ptr.y += (ptr.ty - ptr.y) * 0.05;
    camera.position.set(ptr.x * 0.8, 3.2 - ptr.y * 0.4, camZ);
    camera.lookAt(look);
    renderer.render(scene, camera);
  }

  new ResizeObserver(size).observe(box);
  size();
  frame(performance.now());
  box.classList.add('ready');
  if (!reduce) {
    let running = false;
    const run = on => { if (on !== running) { running = on; renderer.setAnimationLoop(on ? frame : null); } };
    new IntersectionObserver(([e]) => run(e.isIntersecting && !document.hidden)).observe(box);
    document.addEventListener('visibilitychange', () => run(!document.hidden && box.getBoundingClientRect().bottom > 0));
    run(true);
  }
}
