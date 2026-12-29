// Bahan gambar gaya lukisan: cahaya bertingkat lembut, tepi terang, angin, garis tepi.
import * as THREE from 'three';
export const U = { uWaktu: { value: 0 }, uAngin: { value: 1 }, uTembus: { value: 0 }, uPemain: { value: new THREE.Vector3() }, uTanam: { value: Array.from({ length: 5 }, () => new THREE.Vector3(0, 0, 0)) }, uPulih: { value: 0 }, uTepi: { value: new THREE.Color('#fff0c4') } };
const T = new Uint8Array(64); for (let i = 0; i < 64; i++) { const x = i / 63, s = (a, b) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); }; T[i] = 255 * (.12 + .3 * s(.36, .47) + .38 * s(.55, .66) + .2 * s(.82, .95)); }
const tangga = new THREE.DataTexture(T, 64, 1, THREE.RedFormat); tangga.magFilter = tangga.minFilter = THREE.LinearFilter; tangga.needsUpdate = true;
// Seberapa hijau lereng gersang di titik (x,z): menyebar dari tiap pohon yang ditanam.
export const GL_HIJAU = `uniform vec3 uTanam[5]; uniform float uPulih;
float hijau(vec2 p){ float g=uPulih; for(int i=0;i<5;i++){ float r=uTanam[i].z; if(r>0.01) g=max(g,1.-smoothstep(r*.55,r,distance(p,uTanam[i].xy))); } return g; }
`;
const DERAU = `float dn(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float ns(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(dn(i),dn(i+vec3(1,0,0)),f.x),mix(dn(i+vec3(0,1,0)),dn(i+vec3(1,1,0)),f.x),f.y),mix(mix(dn(i+vec3(0,0,1)),dn(i+vec3(1,0,1)),f.x),mix(dn(i+vec3(0,1,1)),dn(i+vec3(1,1,1)),f.x),f.y),f.z); }\n`;
// Tekstur permukaan yang ikut bentuk benda: rona naik turun (hT) dan lekuk cahaya. benda = kayu, batu, atau cat dipilih dari warnanya.
const TEKSTUR = {
  karang: 'vec3 p=vO; float a=ns(p*6.),b=ns(p*17.),o=smoothstep(.56,.74,ns(p*27.)); hT=a*.45+b*.35-o*.5*jd; diffuseColor.rgb*=.8+.42*hT; diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.5,.42,.55),o*.55*jd); diffuseColor.rgb+=.09*smoothstep(.6,.9,a)*vec3(1.,.95,.85);',
  batu: 'vec3 p=vO; float a=ns(p*2.6),b=ns(p*9.),c=ns(p*30.),r=1.-smoothstep(.0,.05,abs(ns(p*1.9+7.)-.5)); hT=a*.5+b*.4+c*.18*jd-r*.5; diffuseColor.rgb*=.72+.5*hT; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.52,.3),smoothstep(.62,.8,a)*smoothstep(.3,.8,vON.y)*.45);',
  benda: 'vec3 p=vO, w=diffuseColor.rgb, n=abs(vON); float mx=max(w.r,max(w.g,w.b)),mn=min(w.r,min(w.g,w.b)),jn=(mx-mn)/(mx+.001), ky=smoothstep(.25,.45,jn)*step(w.b,w.g)*step(w.g,w.r)*smoothstep(.62,.35,w.g), bt=1.-smoothstep(.12,.25,jn); vec3 q=n.y>.6?p*vec3(26.,8.,3.2):p*vec3(26.,3.2,26.); float s1=ns(q),s2=ns(q*2.3+4.),a=ns(p*7.),c=ns(p*24.); hT=mix(mix(a*.25+c*.12,a*.45+c*.35,bt),s1*.65+s2*.35,ky)*mix(.5,1.,jd); diffuseColor.rgb*=1.+(hT-mix(mix(.18,.4,bt),.5,ky))*mix(.35,.62,max(ky,bt));',
};
export function toon(o = {}) {
  const { angin = 0, tepi = .35, bulat = false, gersang = false, rumput = false, pijar = 0, tembus = false, tekstur = '', ...p } = o;
  const m = new THREE.MeshToonMaterial({ gradientMap: tangga, ...p });
  m.customProgramCacheKey = () => [angin > 0, tepi > 0, bulat, gersang, rumput, pijar, tembus, tekstur].join();
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, { uKuat: { value: angin }, uRim: { value: tepi } });
    let v = 'uniform float uWaktu,uAngin,uKuat; uniform vec3 uPemain;\n', isi = '';
    if (gersang) v += 'attribute float aGersang; varying float vG;\n' + GL_HIJAU;
    const dunia = '#ifdef USE_INSTANCING\n vec4 wp=modelMatrix*instanceMatrix*vec4(transformed,1.);\n#else\n vec4 wp=modelMatrix*vec4(transformed,1.);\n#endif\n';
    if (rumput) isi = `vec3 akar=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xyz; float hh=position.y; float g=mix(1.,hijau(akar.xz),aGersang); vG=0.; transformed*=mix(.12,1.,g);
      float gel=sin(uWaktu*1.6+akar.x*.22+akar.z*.31)+.5*sin(uWaktu*3.1+akar.x*.9); vec2 d=akar.xz-uPemain.xz; float dk=(1.-smoothstep(.2,1.15,length(d)))*step(abs(akar.y-uPemain.y),1.2);
      transformed.x+=hh*hh*(gel*.16*uAngin); transformed.xz+=normalize(d+.001)*dk*hh*.9; transformed.y*=1.-dk*.5;`;
    else if (angin) isi = dunia + `float gy=sin(uWaktu*1.3+wp.x*.35+wp.z*.27)+.5*sin(uWaktu*2.7+wp.x*1.3+wp.y); transformed.x+=gy*.05*uKuat*uAngin; transformed.y+=sin(uWaktu*2.1+wp.z*1.7+wp.x)*.025*uKuat*uAngin;`;
    if (gersang && !rumput) isi += dunia + 'vG=aGersang*(1.-hijau(wp.xz));';
    if (tekstur) { v += 'varying vec3 vO,vON;\n'; isi = 'vec3 sk=vec3(length(modelMatrix[0].xyz));\n#ifdef USE_INSTANCING\n sk*=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));\n#endif\n vO=position*sk; vON=normal;\n' + isi; }
    s.vertexShader = v + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{\n' + isi + '\n}');
    let f = s.fragmentShader; if (bulat) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal); nonPerturbedNormal=normal;');
    if (gersang) f = 'varying float vG;\n' + f.replace('#include <color_fragment>', '#include <color_fragment>\n float ab=dot(diffuseColor.rgb,vec3(.4,.5,.1)); diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.25,.13),vec3(.62,.42,.24),smoothstep(.05,.4,ab)),vG);');
    if (tekstur) f = 'varying vec3 vO,vON; float hT;\n' + DERAU + f.replace('#include <color_fragment>', '#include <color_fragment>\n hT=.4; if(vViewPosition.z<32.){ float jd=smoothstep(16.,3.,vViewPosition.z); vec3 asli=diffuseColor.rgb; ' + TEKSTUR[tekstur] + ' diffuseColor.rgb=mix(diffuseColor.rgb,asli,smoothstep(22.,32.,vViewPosition.z)); }').replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(vViewPosition.z<22.){ vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition),r1=cross(dy,normal),r2=cross(normal,dx); float dt=dot(dx,r1); vec3 gr=sign(dt)*(dFdx(hT)*r1+dFdy(hT)*r2); normal=normalize(abs(dt)*normal-.03*smoothstep(22.,5.,vViewPosition.z)*gr); }');
    if (tepi) f = 'uniform float uRim; uniform vec3 uTepi;\n' + f.replace('#include <opaque_fragment>', 'float rim=1.-saturate(dot(normalize(vViewPosition),normal)); outgoingLight+=diffuseColor.rgb*uTepi*smoothstep(.55,.85,rim)*uRim;\n#include <opaque_fragment>');
    if (pijar) f = f.replace('#include <opaque_fragment>', `outgoingLight+=diffuseColor.rgb*${pijar.toFixed(2)};\n#include <opaque_fragment>`); // menyala sendiri di laut dalam
    if (tembus) f = 'uniform float uTembus;\n' + f.replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\n { float hl=(1.-smoothstep(uTembus-2.4,uTembus-1.2,vViewPosition.z))*(1.-smoothstep(1.1,2.1,length(vViewPosition.xy))); if(uTembus>0. && hl>fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))*.96+.02) discard; }'); // benda di antara kamera dan pemain jadi tembus
    s.fragmentShader = f;
  }; return m;
}
const garisM = {};
export function garis(tebal = .012, warna = '#4a2c22') { // garis tepi tipis seperti gambar tangan
  return garisM[tebal + warna] ||= Object.assign(new THREE.MeshBasicMaterial({ color: warna, side: THREE.BackSide }), { onBeforeCompile: s => { s.uniforms.uTb = { value: tebal }; s.vertexShader = 'uniform float uTb;\n' + s.vertexShader.replace('#include <project_vertex>', 'vec3 nn=normalize(normalMatrix*normal); vec4 mvPosition=modelViewMatrix*vec4(transformed,1.); mvPosition.xyz+=nn*uTb*clamp(-mvPosition.z*.13,.5,2.2); gl_Position=projectionMatrix*mvPosition;'); }, customProgramCacheKey: () => 'garis' });
}
export function jala(geo, bahan, opt = {}) { const m = new THREE.Mesh(geo, bahan); m.castShadow = opt.bayang !== false; m.receiveShadow = !!opt.terima; if (opt.garis) { const g = new THREE.Mesh(geo, garis(opt.garis === true ? .012 : opt.garis)); g.raycast = () => { }; m.add(g); } return m; }
export const warnaTitik = toon({ vertexColors: true }), warnaBenda = toon({ vertexColors: true, tekstur: 'benda' });
