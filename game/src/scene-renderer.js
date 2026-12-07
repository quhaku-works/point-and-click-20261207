const LIGHTHOUSE_PAINT_WIDTH = 1280;
const LIGHTHOUSE_PAINT_HEIGHT = 500;
const PAINTED_ROOM_CACHE = new Map();
const BAND_SCENE_SCALE = .72;
const BAND_HOTSPOT_X = {
  'captains-log': 29, radio: 607, 'chart-box': 1048, furnace: 590, locker: 835, lens: 613,
};
const LANTERN_HOTSPOT_X = { shutter: 24, mara: 1133 };
const HALCYON_LIGHT = [180, 198];

function paintRandom(seed) {
  let value = seed >>> 0;
  return () => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return value / 4294967296;
  };
}

function sceneBandOpen(night) {
  return Boolean(!night.verdict && (night.panel || night.choice));
}

function paintedHotspotPosition(night, hotspot) {
  const [x, y] = hotspot.at;
  const lanternX = LANTERN_HOTSPOT_X[hotspot.id] ?? x;
  if (!sceneBandOpen(night)) return [lanternX, y];
  return [BAND_HOTSPOT_X[hotspot.id] ?? lanternX, Math.round(y * BAND_SCENE_SCALE)];
}

function paintRoomBackdrop(ctx, room, seed, dawn, beam, storm, sighted, fired, furnaceOpen) {
  const random = paintRandom(seed);
  const W = LIGHTHOUSE_PAINT_WIDTH;
  const H = LIGHTHOUSE_PAINT_HEIGHT;

  function gradient(x, y, endX, endY, colors) {
    const fill = ctx.createLinearGradient(x, y, endX, endY);
    colors.forEach((color, index) => fill.addColorStop(index / (colors.length - 1), color));
    return fill;
  }

  function glow(x, y, radius, color, middle = 'transparent') {
    const fill = ctx.createRadialGradient(x, y, 1, x, y, radius);
    fill.addColorStop(0, color);
    fill.addColorStop(.48, middle);
    fill.addColorStop(1, 'transparent');
    ctx.fillStyle = fill;
    ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  function poly(points, fill, edge, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(); }
  }

  function stroke(points, color, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color;
    ctx.lineWidth = weight;
    ctx.stroke();
  }

  function box(x, y, width, height, fill, edge, weight = 1) {
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, width, height);
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.strokeRect(x, y, width, height); }
  }

  function oval(x, y, rx, ry, color, edge, weight = 1, rotation = 0) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    if (edge) { ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke(); }
  }

  function arch(x, y, width, height) {
    ctx.beginPath();
    ctx.moveTo(x, y + height);
    ctx.lineTo(x, y + width * .53);
    ctx.bezierCurveTo(x, y - width * .14, x + width, y - width * .14, x + width, y + width * .53);
    ctx.lineTo(x + width, y + height);
    ctx.closePath();
  }

  function floor(horizon, warm, cool) {
    box(0, horizon, W, H - horizon, gradient(0, horizon, 0, H, [warm, cool, '#11191b']));
    for (let x = -1300; x <= 2520; x += 128) {
      const near = 640 + (x - 640) * .53;
      stroke([near, horizon, x, H], '#101318a0', 3);
      stroke([near + 4, horizon, x + 9, H], '#cf986137');
    }
    for (const y of [horizon + 18, horizon + 45, horizon + 82, horizon + 126]) {
      stroke([0, y, W, y], '#11151bd0', 2);
      stroke([0, y + 3, W, y + 3], '#d4a76e32', 1);
    }
    for (let i = 0; i < 340; i++) {
      const x = random() * W;
      const y = horizon + random() * (H - horizon);
      stroke([x, y, x + 5 + random() * 56, y + random() * 2], i % 3 ? '#1019225e' : '#e0b47735');
    }
  }

  function masonry(top, bottom, stone, grout, pigment) {
    box(0, top, W, bottom - top, stone);
    for (let row = 0, y = top - 31; y < bottom; y += 43, row++) {
      for (let x = -110 + (row % 2) * 68; x < W; x += 147) {
        const yy = y + random() * 5;
        poly([x, yy + 5, x + 137, yy, x + 145, yy + 34, x + 4, yy + 41], pigment[random() * pigment.length | 0]);
        stroke([x, yy + 41, x + 144, yy + 35, x + 146, yy], grout, 2);
      }
    }
  }

  function stormWater() {
    const waves = paintRandom(seed + 39);
    for (let row = 0; row < 5; row++) {
      const level = 257 + row * 19;
      const height = 5 + storm * 3 + row;
      let x = -64;
      ctx.beginPath();
      ctx.moveTo(x, level);
      const crests = [];
      while (x < W) {
        const width = 43 + waves() * 94;
        const crest = level - height * (.64 + waves() * .76);
        const crestX = x + width * .71;
        ctx.quadraticCurveTo(x + width * .27, level + height * .68, x + width * .43, level);
        ctx.quadraticCurveTo(x + width * .62, crest, crestX, crest);
        ctx.quadraticCurveTo(x + width * .80, crest - height * .16, x + width, level);
        crests.push([crestX, crest]);
        x += width;
      }
      ctx.strokeStyle = ['#547180', '#7a9ca3', '#a7c5c6'][storm];
      ctx.lineWidth = 1.8 + storm * .65;
      ctx.stroke();
      ctx.lineTo(W + 64, 354);
      ctx.lineTo(-64, 354);
      ctx.closePath();
      ctx.fillStyle = gradient(0, level - height, 0, level + 21, ['#4b7382', '#183348', '#101f2d']);
      ctx.fill();
      for (const [crestX, crestY] of crests) {
        const foam = ['#71929d', '#accad0', '#e6f1e8'][storm];
        const spray = 6 + waves() * 14;
        stroke([crestX - spray, crestY + 4, crestX - 3, crestY, crestX + spray * .7, crestY + 1], foam, 1.1 + storm * .48);
        stroke([crestX - 1, crestY - 3, crestX + spray * .62, crestY - 2], foam, .75 + storm * .23);
      }
    }
  }

  function halcyonOnReef() {
    poly([49, 277, 83, 267, 99, 255, 116, 258, 134, 246, 159, 254, 171, 268, 204, 266,
      225, 251, 240, 254, 258, 245, 284, 269, 318, 277], '#0c1925', '#57717a', 2);
    poly([99, 225, 119, 225, 128, 208, 173, 210, 177, 219, 200, 221, 204, 215, 224, 220,
      226, 230, 256, 234, 241, 247, 224, 252, 130, 246, 112, 240], '#101320', '#9bb6b4', 2);
    stroke([118, 232, 162, 235, 213, 241, 246, 240], '#6b7f84', 2);
    box(145, 191, 14, 20, '#101522', '#718c93', 1);
    stroke([HALCYON_LIGHT[0], 218, ...HALCYON_LIGHT, 176, 182], '#101520', 3);
    stroke([180, 189, 203, 193, 222, 217], '#253a4a', 1.5);
    for (let x = 134; x <= 167; x += 11) box(x, 215, 5, 3, '#e8d5aa');
    if (fired) {
      const flare = ctx.createLinearGradient(73, 170, 215, 110);
      flare.addColorStop(0, '#ee483400');
      flare.addColorStop(.65, '#f45e52a0');
      flare.addColorStop(1, '#ffd0ad');
      ctx.beginPath();
      ctx.moveTo(93, 177);
      ctx.quadraticCurveTo(160, 75, 217, 119);
      ctx.strokeStyle = flare;
      ctx.lineWidth = 4;
      ctx.stroke();
      glow(217, 119, 35, '#ff6b58c7', '#fb423d59');
      oval(217, 119, 4, 3, '#fff0bb');
    }
  }

  function seaWindow() {
    box(0, 0, W, 340, dawn ? '#342a25' : '#15242c');
    const sky = dawn ? ['#573d42', '#af694d', '#f6b26d', '#f8d7a5'] : ['#0a1324', '#16283a', '#263e4d', '#546468'];
    box(0, 0, W, 260, gradient(0, 0, 0, 253, sky));
    for (let i = 0; i < 410; i++) {
      const y = random() * 242;
      const x = random() * (W + 180) - 180;
      const length = 30 + random() * 245;
      poly([x, y, x + length * .44, y - 4 - random() * 17, x + length, y + 4, x + length * .5, y + 5],
        dawn ? ['#633c4738', '#fbc18d1e', '#ffdba51c'][i % 3] : ['#07193027', '#9ab5ba25', '#41597364'][i % 3]);
    }
    if (dawn) {
      glow(235, 226, 190, '#ffce87db', '#ffab5657');
      oval(235, 223, 29, 29, '#ffe6b2');
    } else if (storm > 0) {
      glow(394, 126, 315, storm === 2 ? '#abc5efcf' : '#94abd27c', '#577ba580');
      const bolt = [429, 23, 397, 70, 416, 74, 373, 118, 390, 119, 353, 176, 368, 134, 353, 134, 387, 87, 373, 87];
      poly(bolt, storm === 2 ? '#f5f6ff' : '#d6e1f1');
    }
    poly([0, 216, 32, 222, 72, 211, 116, 229, 157, 224, 197, 235, 241, 231, 274, 240, 329, 237, 370, 246, 0, 257], dawn ? '#654c46' : '#182b3d');
    box(0, 249, W, 103, gradient(0, 244, 0, 352, dawn ? ['#805f52', '#34393b', '#1d2b30'] : ['#345061', '#162c40', '#14222c']));
    for (let i = 0; i < 300; i++) {
      const y = 250 + random() * 114;
      const x = random() * W;
      const length = 3 + random() * 83;
      stroke([x, y, x + length * .55, y - random() * 3, x + length, y],
        dawn ? ['#f4ba8570', '#ffe1a064', '#1c283cba'][i % 3] : ['#9ab3b265', '#58768577', '#081a2cbb'][i % 3], 1 + random() * 2);
    }
    if (dawn) {
      poly([164, 255, 179, 254, 191, 250, 216, 251, 207, 260, 180, 260], '#111b26');
      stroke([186, 252, 186, 238, 190, 238, 190, 248, 199, 249], '#ffe0a8', 2);
    } else {
      stormWater();
      if (sighted) halcyonOnReef();
      for (let i = 0; i < 275 + storm * 145; i++) {
        const x = random() * W;
        const y = random() * 344;
        const length = 6 + random() * (26 + storm * 9);
        stroke([x, y, x - length * .46, y + length], i % 3 ? '#b9d1d036' : '#b3daed70');
      }
    }
    poly([0, 0, 1280, 0, 1280, 42, 1119, 30, 951, 19, 793, 14, 610, 15, 409, 23, 222, 42, 0, 81], '#182329');
    stroke([0, 82, 222, 43, 409, 24, 610, 16, 793, 15, 951, 20, 1119, 31, 1280, 43], dawn ? '#c19060' : '#4e6768', 4);
    for (const [x, tilt] of [[6, 23], [266, 17], [497, 9], [783, -8], [1013, -10], [1246, -17]]) {
      poly([x - 12, 0, x + 11, 0, x + tilt + 14, 344, x + tilt - 17, 345], gradient(x - 16, 80, x + 31, 80, ['#101920', '#314148', '#0e181d']));
      stroke([x + 6, 22, x + tilt + 7, 337], dawn ? '#9e7253' : '#4d6263', 2);
      for (const y of [91, 218, 322]) oval(x + tilt * y / 344, y, 4, 4, '#263538', '#73857a');
    }
    for (const y of [296, 326, 346]) {
      stroke([0, y + 17, 199, y + 3, 528, y - 2, 910, y - 4, 1280, y + 12], '#111e26', 11);
      stroke([0, y + 12, 199, y - 2, 528, y - 7, 910, y - 9, 1280, y + 7], dawn ? '#a77951' : '#4d6567', 2);
    }
    poly([0, 111, 49, 103, 57, 315, 0, 322], '#15232a', '#667776', 2);
    for (let y = 130; y < 310; y += 19) stroke([2, y + 5, 51, y], '#5e74766b', 3);
    stroke([60, 100, 84, 106, 89, 308, 56, 315], dawn ? '#af8457' : '#697e78', 4);
    floor(347, dawn ? '#6a4d38' : '#3e4949', '#293135');
  }

  function fresnelAssembly() {
    const brass = gradient(501, 0, 774, 0, ['#3c3029', '#996039', '#f5d48d', '#b77d42', '#3b3130']);
    if (beam) {
      ctx.save();
      ctx.globalAlpha = beam;
      ctx.globalCompositeOperation = 'screen';
      poly([640, 102, 1280, 40, 1280, 316, 640, 244], gradient(650, 105, 1240, 327, dawn ? ['#faca616e', '#f8bf5c46', '#ffc56404'] : ['#faca618c', '#f8bf5c5e', '#ffc56414']));
      poly([629, 145, 1280, 100, 1280, 263, 629, 205], gradient(634, 154, 1280, 246, dawn ? ['#fff2ab87', '#ffd67b51', '#edba4f12'] : ['#fff2abb8', '#ffd67b7d', '#edba4f2e']));
      poly([640, 164, 1280, 153, 1280, 209, 640, 192], gradient(640, 164, 1280, 209, dawn ? ['#fff6c1c7', '#ffdc8959', '#ffdd6c18'] : ['#fff8d2eb', '#ffe0929c', '#ffdd6c42']));
      if (!dawn) {
        poly([642, 129, 1280, 37, 1280, 70, 643, 145],
          gradient(647, 132, 1280, 43, ['#fff2be54', '#ffd983b0', '#ffd88b57']));
        poly([644, 213, 1280, 303, 1280, 331, 644, 230],
          gradient(647, 222, 1280, 310, ['#fff2be60', '#ffc66e8a', '#ffc67543']));
      }
      poly([615, 164, 0, 189, 0, 245, 615, 185], gradient(0, 206, 615, 173, ['#eeaa3202', '#f7d48a28', '#fff2b564']));
      for (let i = 0; i < 95; i++) {
        const x = 675 + random() * 605;
        const y = 115 + random() * 141;
        stroke([x, y, x + 2 + random() * 25, y + .3], '#ffd68a53');
      }
      ctx.restore();
      glow(646, 174, 248, '#ffdc676a', '#f5a93e2c');
    }
    oval(646, 425, 177, 32, '#131b1ba8');
    poly([522, 287, 766, 287, 742, 424, 557, 426], brass, '#be945b', 2);
    poly([549, 300, 747, 300, 727, 403, 570, 411], gradient(540, 302, 750, 390, ['#3a332e', '#202b2b', '#71513a']), '#090f14', 4);
    for (let x = 568; x <= 725; x += 21) stroke([x, 313, x + (646 - x) * .16, 402], '#e5b6754e', 2);
    for (const y of [282, 417, 431]) {
      oval(646, y, y === 282 ? 147 : 115, 17, brass, '#392e26', 4);
      stroke([547, y + 2, 609, y + 10, 691, y + 9, 739, y + 2], '#f5ce845f', 2);
    }
    box(504, 233, 284, 40, brass, '#282824', 4);
    oval(646, 264, 144, 17, brass, '#292923', 3);
    box(549, 96, 195, 146, gradient(548, 0, 745, 0, ['#713d2cc9', '#e6ad5cdb', '#ffefaa', '#704638']), '#342a24', 4);
    for (const x of [553, 583, 713, 740]) {
      stroke([x, 94, x - 4, 243], '#302929', 8);
      stroke([x + 3, 94, x - 1, 243], '#e9c579', 2);
    }
    oval(646, 91, 109, 16, brass, '#553529', 3);
    poly([543, 92, 571, 62, 628, 48, 668, 50, 719, 64, 749, 90], brass, '#3b2d21', 4);
    oval(647, 57, 28, 9, '#ba985e', '#4d3a2a', 3);
    stroke([646, 48, 646, 12], '#d0a774', 7);
    const glass = beam ? ['#5e482a', '#c89048', '#fff2af', '#ac6135'] : ['#202f32', '#456368', '#94aaa0', '#503c32'];
    oval(655, 175, 87, 87, '#3e312b', '#e9b86c', 4, -.15);
    oval(651, 172, 79, 82, gradient(579, 103, 722, 249, glass), '#2d2a25', 3, -.17);
    for (let ring = 72; ring > 4; ring -= 7) {
      oval(650 + (72 - ring) * .1, 172, ring, ring * 1.09, 'transparent', beam ? '#77472c9c' : '#28363d', 2, -.2);
      oval(651 + (72 - ring) * .1, 171, ring - 2, ring * 1.09 - 2, 'transparent', beam ? '#fff1b883' : '#c6c5a276', 1, -.2);
    }
    oval(657, 171, 12, 14, beam ? '#fffbd3' : '#b5cdc7', '#fff1a6', 2);
    for (const x of [519, 551, 747, 776]) oval(x, 251, 5, 5, '#655138', '#fbd89a');
    box(564, 280, 164, 7, '#6f4a30', '#d2a566');
  }

  function lanternRoom() {
    seaWindow();
    ctx.save();
    if (dawn) ctx.transform(1.39, 0, 0, 1, -252, 0);
    fresnelAssembly();
    ctx.restore();
    poly([0, 366, 112, 363, 164, 396, 156, 466, 0, 485], '#202c2c', '#3b4b45', 3);
    stroke([0, 378, 110, 375, 151, 403, 147, 452], '#997a51', 3);
    for (let y = 393; y < 459; y += 14) stroke([0, y, 140, y - 4], '#0d1b23', 4);
    box(1172, 295, 86, 126, '#213234', '#72908b', 2);
    for (let x = 1187; x < 1260; x += 13) stroke([x, 300, x, 414], '#151e21', 3);
  }

  function woodCabinet(x, y, width, height, chart) {
    const grain = gradient(x, y, x + width, y + height, ['#765035', '#3c3028', '#765139', '#302723']);
    poly([x, y, x + width * .97, y - 13, x + width, y + 21, x + 7, y + 32], '#986845', '#322823', 3);
    poly([x + 7, y + 18, x + width, y + 10, x + width - 9, y + height, x + 11, y + height], grain, '#211d1a', 4);
    for (let i = 0; i < 50; i++) {
      const start = x + 11 + random() * (width - 27);
      const yy = y + 35 + random() * (height - 43);
      stroke([start, yy, Math.min(start + 40 + random() * 82, x + width - 13), yy - 2], i % 2 ? '#d49a6154' : '#1e171771');
    }
    for (const yy of chart ? [y + 46] : [y + 44, y + 90, y + 134]) {
      stroke([x + 11, yy, x + width - 7, yy - 5], '#211b19', 3);
      box(x + width * .48, yy - 13, 34, 10, '#9d784b', '#241e18', 2);
    }
    if (chart) {
      box(x + 25, y + 21, 10, height - 23, '#b7894c', '#473221');
      box(x + width - 39, y + 18, 11, height - 21, '#b7894c', '#473221');
      box(x + width * .48, y + 46, 33, 32, '#a77846', '#4c3124', 2);
      oval(x + width * .48 + 16, y + 62, 4, 6, '#211e1b');
    }
  }

  function watchDeskRoom() {
    masonry(0, 363, gradient(0, 0, 0, 380, ['#253335', '#2a3331', '#412e28']), '#0f1c25', ['#5263683b', '#98583d27', '#171f2347']);
    arch(36, 33, 218, 296);
    ctx.fillStyle = gradient(0, 43, 0, 330, ['#142d43', '#42747a', '#151e2b']);
    ctx.fill();
    ctx.strokeStyle = '#615a49'; ctx.lineWidth = 14; ctx.stroke();
    stroke([145, 51, 145, 330], '#213239', 8);
    stroke([45, 193, 254, 193], '#273d42', 8);
    for (let i = 0; i < 125; i++) {
      const x = 48 + random() * 189;
      const y = 100 + random() * 222;
      stroke([x, y, x - 5, y + 15], '#a8cdd04c');
    }
    box(1008, 51, 223, 183, '#77674a', '#231e1a', 5);
    box(1018, 60, 202, 160, gradient(1025, 63, 1218, 222, ['#c8a875', '#84765b']), '#6e553b', 2);
    poly([1019, 80, 1064, 60, 1086, 81, 1080, 104, 1114, 125, 1098, 152, 1063, 164, 1042, 216, 1019, 216], '#706a50', '#5d594a', 2);
    poly([1151, 100, 1178, 88, 1199, 103, 1183, 112, 1171, 133, 1148, 129], '#7d7452', '#62583f', 1);
    for (let x = 1029; x < 1212; x += 18) stroke([x, 63, x + 5, 219], '#675e4650');
    for (let y = 75; y < 219; y += 18) stroke([1020, y, 1221, y - 4], '#675e4650');
    for (let i = 0; i < 7; i++) stroke([1088 + i * 13, 178 - i * 6, 1095 + i * 13, 175 - i * 6], '#993c2e', 3);
    oval(1142, 151, 7, 7, '#b4583f', '#5c3c29');
    stroke([298, 28, 986, 29], '#1a2224', 11);
    for (let x = 325; x < 956; x += 82) {
      box(x, 37, 9, 73, '#726047', '#232322');
      box(x + 11, 46 + random() * 18, 18, 54, '#493c32', '#928064');
    }
    stroke([290, 112, 977, 112], '#10191d', 14);
    stroke([298, 104, 972, 104], '#8d6b47', 3);
    floor(357, '#625046', '#353932');
    box(88, 283, 1078, 25, gradient(0, 278, 0, 312, ['#a37049', '#473023', '#231c1c']), '#211a1a', 4);
    woodCabinet(92, 309, 190, 139, false);
    woodCabinet(794, 301, 181, 145, false);
    woodCabinet(969, 267, 210, 88, true);
    poly([94, 286, 1150, 285, 1078, 248, 152, 250], '#825238', '#9d704a', 2);
    for (let i = 0; i < 116; i++) {
      const x = 104 + random() * 977;
      const y = 253 + random() * 33;
      stroke([x, y, x + 25 + random() * 69, y], '#3528256d');
    }
    glow(340, 249, 252, '#e6a54d56', '#dc8a362b');
    poly([328, 167, 412, 281, 144, 281, 292, 167], gradient(0, 171, 0, 281, ['#ffcf665b', '#ebb45109']));
    oval(316, 268, 34, 8, '#9f7647', '#49382b', 3);
    stroke([316, 266, 314, 188, 295, 167], '#c99855', 7);
    poly([289, 119, 327, 116, 359, 169, 267, 169], gradient(267, 121, 359, 173, ['#9c623a', '#edcb75', '#63402b']), '#2b2b22', 3);
    oval(313, 168, 45, 8, '#ffe195', '#ffbd64', 2);
    poly([166, 253, 210, 224, 264, 231, 280, 225, 337, 242, 310, 276, 250, 268, 232, 277], '#442b24', '#2d201f', 3);
    poly([174, 249, 213, 220, 264, 230, 237, 266], '#e6be78', '#694d34', 2);
    poly([238, 267, 268, 230, 282, 225, 324, 239, 300, 270], '#f5d99a', '#674f35', 2);
    for (let i = 0; i < 5; i++) {
      stroke([189 + i * 3, 247 - i * 4, 232 + i * 3, 255 - i * 4], '#896b48', 1);
      stroke([251 + i * 4, 260 - i * 4, 294 + i * 4, 263 - i * 4], '#8c6847', 1);
    }
    poly([292, 226, 306, 229, 302, 240, 290, 234, 273, 235], '#302b27');
    const radioWood = gradient(465, 146, 771, 269, ['#7e563b', '#342927', '#664630', '#2a2423']);
    poly([445, 149, 483, 123, 746, 130, 781, 156, 771, 262, 452, 265], radioWood, '#291f1c', 5);
    box(463, 154, 296, 101, '#292f2d', '#af8557', 2);
    box(536, 164, 208, 47, '#14272c', '#b39766', 3);
    glow(642, 189, 166, '#72fbdf60', '#3bd7c63a');
    box(542, 169, 196, 35, gradient(544, 171, 738, 202, ['#286168', '#59a294', '#9be3bf', '#285d60']));
    for (let x = 550; x < 735; x += 6) stroke([x, 201, x, x % 3 ? 192 : 186], '#c6f7cf9f');
    stroke([650, 173, 650, 200], '#ffe9a2', 2);
    ctx.font = 'bold 15px monospace'; ctx.fillStyle = '#defbd6'; ctx.fillText('412 kHz', 592, 185);
    for (let y = 162; y < 245; y += 8) stroke([472, y, 522, y], '#aa88614e', 3);
    for (const x of [553, 601, 706, 733]) {
      oval(x, 231, 13, 13, '#151d1f', '#917352', 2);
      oval(x - 1, 230, 8, 8, '#45504c', '#a08b67');
      stroke([x, 226, x + 2, 222], '#e2c897', 2);
    }
    stroke([711, 130, 761, 64, 765, 42], '#a59276', 3);
    box(392, 301, 379, 9, '#30261f');
    stroke([828, 234, 850, 258, 889, 249, 875, 240], '#aa8c62', 4);
  }

  function pipe(points, metal = '#936b46', light = '#e0a85a') {
    ctx.lineJoin = 'round';
    stroke(points, '#1d1a1b', 27);
    stroke(points, metal, 20);
    stroke(points.map((v, i) => v - (i % 2 ? 4 : 2)), light, 3);
    ctx.lineJoin = 'miter';
  }

  function oilCellarRoom() {
    masonry(0, 389, gradient(0, 0, 0, 390, ['#333538', '#442b2a', '#592e27', '#221d1d']), '#221c21', ['#70493d73', '#6c6d5d40', '#191d2353', '#b9592f2b']);
    arch(1000, 53, 237, 345);
    ctx.fillStyle = gradient(1020, 67, 1186, 400, ['#1c2528', '#174143', '#3e4d3b', '#1a2120']);
    ctx.fill(); ctx.strokeStyle = '#4b5146'; ctx.lineWidth = 15; ctx.stroke();
    arch(1010, 65, 217, 332);
    ctx.strokeStyle = '#89937a66'; ctx.lineWidth = 2; ctx.stroke();
    for (let y = 207; y < 399; y += 27) stroke([1024, y + 13, 1219, y], '#1b292b', 3);
    floor(368, '#6b4333', '#36292b');
    pipe([45, 98, 85, 98, 84, 140, 446, 140, 444, 64, 1114, 64], '#705144', '#af8357');
    pipe([1186, 65, 1207, 65, 1207, 219, 1151, 219], '#8d764d', '#dfbe75');
    oval(1150, 219, 16, 14, '#45382b', '#b59964', 3);
    oval(1150, 218, 7, 8, '#111c22', '#807150');
    const brass = gradient(85, 0, 435, 0, ['#37282a', '#775039', '#bf8a52', '#d9aa68', '#664132', '#36272a']);
    oval(251, 367, 177, 28, '#181b1a8c');
    box(85, 190, 349, 145, brass, '#261e20', 4);
    oval(260, 192, 175, 44, brass, '#d1a166', 3);
    oval(258, 331, 173, 39, brass, '#5d4131', 2);
    box(89, 206, 341, 121, brass);
    for (const x of [113, 167, 357, 401]) {
      stroke([x, 199, x - 2, 338], '#3d2d29', 5);
      stroke([x + 3, 199, x + 1, 338], '#d2a56a80', 2);
    }
    pipe([154, 165, 154, 129, 224, 129, 224, 227, 274, 227]);
    pipe([296, 230, 333, 230, 333, 293, 454, 293, 454, 321], '#9d764b');
    oval(285, 233, 46, 44, '#361f24', '#d49160', 3);
    oval(284, 232, 39, 38, 'transparent', '#d97a50', 8);
    for (let step = 0; step < 6; step++) {
      const a = step * Math.PI / 3;
      stroke([283, 232, 284 + Math.cos(a) * 39, 232 + Math.sin(a) * 35], '#bd7950', 5);
    }
    oval(284, 231, 12, 11, '#bc8951', '#e3b377', 2);
    oval(381, 172, 36, 36, '#251f21', '#ad8561', 4);
    oval(381, 172, 29, 29, '#dcc092', '#593f32', 2);
    for (let i = 0; i < 9; i++) {
      const a = Math.PI + i * Math.PI / 8;
      stroke([381 + Math.cos(a) * 19, 172 + Math.sin(a) * 19, 381 + Math.cos(a) * 25, 172 + Math.sin(a) * 25], '#694c3e', 2);
    }
    stroke([378, 176, 397, 158], '#9e4e37', 2);
    oval(381, 172, 3, 3, '#442f25');
    poly([492, 372, 482, 210, 512, 158, 752, 157, 780, 207, 779, 379], gradient(490, 171, 773, 386, ['#4a342e', '#765345', '#392628', '#161b22']), '#201a1b', 5);
    stroke([502, 367, 496, 211, 520, 172, 742, 171, 767, 212, 770, 372], '#aa684d', 3);
    pipe([576, 155, 576, 92, 648, 92, 648, 151], '#715448', '#b98557');
    glow(629, 352, furnaceOpen ? 472 : 340, furnaceOpen ? '#fb632ea4' : '#ed7b3b77', furnaceOpen ? '#e26b433f' : '#d05d3329');
    ctx.save();
    ctx.translate(633, 406);
    ctx.scale(1, .26);
    glow(0, 0, 409, furnaceOpen ? '#ffb957a6' : '#ec954877', '#f46b2d31');
    ctx.restore();
    arch(514, 184, 241, 174);
    ctx.fillStyle = gradient(0, 188, 0, 362, ['#282027', '#57282a', '#9a3a23', '#fb7237']);
    ctx.fill(); ctx.strokeStyle = '#1b191d'; ctx.lineWidth = 15; ctx.stroke();
    arch(514, 184, 241, 174);
    ctx.save();
    ctx.clip();
    const flame = gradient(0, 223, 0, 360, ['#e83326', '#ff8734', '#ffc357', '#fff0a6']);
    for (let i = 0; i < 17; i++) {
      const x = 519 + i * 13;
      const h = (furnaceOpen ? 71 : 53) + random() * 88;
      const tip = x + 14 + random() * 19;
      ctx.beginPath();
      ctx.moveTo(x - 17, 353);
      ctx.bezierCurveTo(x - 36, 352 - h * .46, tip + 5, 356 - h * .59, tip, 352 - h);
      ctx.bezierCurveTo(tip + 29, 353 - h * .67, x - 1, 346 - h * .3, x + 42, 353);
      ctx.fillStyle = i % 3 ? flame : '#ed492d';
      ctx.fill();
      if (i % 3) poly([x - 6, 351, x + 8, 345 - h * .25, x + 18, 350 - h * .55, x + 26, 351], '#fff2a6b3');
    }
    glow(630, 347, 114, furnaceOpen ? '#fff7b2d9' : '#fff17ba0', '#fff6825e');
    ctx.restore();
    for (const x of [552, 579, 608, 637, 668, 697, 724]) {
      stroke([x, 224 + Math.abs(x - 639) * .13, x, 347], '#301d23', 8);
      stroke([x + 4, 229 + Math.abs(x - 639) * .12, x + 4, 346], '#ed8b5a72', 2);
    }
    stroke([525, 346, 744, 346], '#352024', 13);
    stroke([524, 343, 742, 343], '#b37d58', 2);
    box(823, 133, 176, 231, gradient(822, 136, 998, 361, ['#6f6854', '#565142', '#333c38', '#352b2a']), '#272524', 5);
    poly([815, 133, 840, 110, 978, 108, 999, 131], '#857461', '#33322a', 3);
    box(836, 147, 146, 199, '#543f35', '#1f2524', 3);
    box(843, 155, 133, 184, gradient(851, 156, 980, 351, ['#676354', '#494c42', '#765343', '#38342f']), '#b08b65', 1);
    for (let y = 171; y <= 202; y += 10) stroke([856, y, 964, y], '#282c29', 3);
    for (let i = 0; i < 130; i++) {
      const x = 841 + random() * 133;
      const y = 156 + random() * 183;
      stroke([x, y, x + random() * 13, y + 1], ['#b7885438', '#27282950', '#8f553d7a'][i % 3]);
    }
    box(900, 226, 42, 14, '#98673e', '#352624', 2);
    oval(923, 240, 11, 12, '#8b6649', '#4e3429', 3);
    box(915, 240, 17, 13, '#b18653', '#4c3527', 2);
  }

  if (room === 'lantern') lanternRoom();
  else if (room === 'desk') watchDeskRoom();
  else oilCellarRoom();

  const vignette = ctx.createRadialGradient(W * .5, H * .58, 176, W * .51, H * .49, W * .65);
  vignette.addColorStop(0, 'transparent');
  vignette.addColorStop(.72, dawn ? '#24192100' : '#1014201f');
  vignette.addColorStop(1, dawn ? '#231b2261' : '#070d16b8');
  box(0, 0, W, H, vignette);
  for (let i = 0; i < 9800; i++) {
    const x = random() * W;
    const y = random() * H;
    box(x, y, 1 + random() * 4, .6 + random() * 1.8, i % 2 ? '#f5dab415' : '#07141b24');
  }
}

function paintKeeper(ctx, x, baseline, scale, stride, rim, furnaceLight) {
  ctx.save();
  ctx.translate(x, baseline);
  ctx.scale(scale, scale);
  const colors = {
    coat: ctx.createLinearGradient(-45, -146, 53, -85),
    hat: ctx.createLinearGradient(-31, -211, 46, -166),
  };
  colors.coat.addColorStop(0, '#5e6b64'); colors.coat.addColorStop(.40, '#16232a'); colors.coat.addColorStop(1, '#070c12');
  colors.hat.addColorStop(0, '#f9d785'); colors.hat.addColorStop(.5, '#c98a41'); colors.hat.addColorStop(1, '#764230');

  function shape(points, color, edge, weight = 2) {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke();
  }
  function seam(points, color, weight = 2) {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color; ctx.lineWidth = weight; ctx.stroke();
  }

  ctx.beginPath(); ctx.ellipse(0, -1, 57, 10, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#10181caa'; ctx.fill();
  shape([-38, -71, -8, -68, -7 + stride, -22, -6 + stride, -10, -25 + stride, -6, -42 + stride, -9, -31 + stride, -23], '#252d31', '#141c23');
  shape([1, -69, 35, -68, 23 - stride, -24, 36 - stride, -13, 36 - stride, -6, 8 - stride, -6, 4 - stride, -22], '#252b2c', '#151b1f');
  shape([-34 + stride, -24, -15 + stride, -24, -14 + stride, -11, -26 + stride, -4, -48 + stride, -4, -45 + stride, -12], '#111920', '#070e14');
  shape([6 - stride, -24, 23 - stride, -25, 30 - stride, -15, 43 - stride, -12, 43 - stride, -5, 11 - stride, -5], '#111920', '#070e14');
  seam([-44 + stride, -6, -25 + stride, -7], '#6b6956', 1);
  seam([13 - stride, -6, 40 - stride, -7], '#6b6956', 1);
  shape([-16, -157, -49, -144, -60, -124, -57, -80, -46, -42, 7, -43, 42, -51, 48, -91, 51, -126, 33, -147, 19, -158], colors.coat, '#060b10', 4.5);
  shape([-15, -150, -35, -139, -37, -109, -23, -111, -8, -137], '#3d4c4e', '#58625a');
  shape([15, -153, 35, -143, 26, -113, 11, -127, -2, -119], '#687870', '#273538');
  shape([-43, -140, -57, -127, -61, -98, -55, -82, -44, -77, -35, -85, -41, -113], '#283639', '#4c564f');
  shape([34, -141, 49, -127, 52, -108, 59, -84, 45, -75, 34, -89, 30, -113], '#202d31', '#4e5350');
  shape([44, -81, 56, -83, 60, -74, 55, -66, 49, -65, 43, -74], '#9f7359', '#2f2623');
  shape([-53, -83, -41, -87, -35, -76, -41, -70, -49, -70], '#9e715a', '#3b2d28');
  seam([-37, -120, -43, -90, -39, -55, -23, -48], '#657064');
  seam([9, -126, 14, -101, 12, -68, 18, -48], '#8b806439');
  seam([19, -92, 34, -96, 38, -84, 23, -77], '#66706a');
  seam([-22, -88, -9, -87, -12, -73, -26, -74], '#6b7163');
  seam([-18, -155, -49, -144, -59, -124, -57, -82, -46, -45], rim, 4);
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = i % 2 ? '#ad8a5c' : '#747358'; ctx.fillRect(6, -111 + i * 14, 3, 4);
  }
  shape([-23, -184, 21, -184, 34, -172, 29, -166, 35, -161, 26, -159, 23, -145, 9, -143, 1, -137, -18, -147, -22, -163], '#b38166', '#45342e');
  shape([-23, -170, -14, -174, -9, -160, 5, -155, 27, -157, 27, -146, 15, -137, -5, -138, -17, -147], '#978e7a', '#665f57');
  seam([-14, -155, -6, -145, 10, -141, 20, -146], '#dfc9a6');
  seam([17, -169, 25, -170], '#332e29');
  ctx.fillStyle = '#26292a'; ctx.fillRect(23, -168, 3, 2);
  shape([-53, -170, -48, -177, -31, -182, -25, -204, -14, -216, 10, -218, 28, -208, 36, -183, 57, -178, 60, -172, 41, -166, 12, -168, -21, -166, -45, -161], colors.hat, '#2d2525', 3);
  seam([-50, -173, -28, -177, -5, -180, 21, -181, 43, -177, 56, -173], '#ffeaad', 3.5);
  seam([-29, -182, -23, -198, -14, -209, 6, -211, 17, -205], '#ffdd90', 2);
  seam([2, -212, 9, -201, 9, -188], '#9b5b36', 2);
  if (furnaceLight) {
    seam([36, -183, 57, -178, 60, -172], rim, 3.5);
    seam([21, -181, 34, -172, 29, -166, 35, -161, 26, -159], rim, 2);
    seam([33, -147, 51, -126, 48, -91, 42, -51, 31, -49], rim, 4);
  }
  ctx.restore();
}

function paintApprentice(ctx, x, baseline, scale, rim) {
  ctx.save();
  ctx.translate(x, baseline);
  ctx.scale(scale, scale);
  function cloak(points, color, edge, weight = 2) {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = edge; ctx.lineWidth = weight; ctx.stroke();
  }
  const wool = ctx.createLinearGradient(-51, -120, 58, -85);
  wool.addColorStop(0, '#426a70'); wool.addColorStop(.36, '#6b9495'); wool.addColorStop(1, '#25404b');
  const hood = ctx.createLinearGradient(-35, -175, 37, -127);
  hood.addColorStop(0, '#6e9b95'); hood.addColorStop(.46, '#3a6a70'); hood.addColorStop(1, '#1d343c');
  ctx.beginPath(); ctx.ellipse(2, 0, 52, 8, 0, 0, Math.PI * 2); ctx.fillStyle = '#0f1920bc'; ctx.fill();
  cloak([-23, -29, 21, -28, 30, -8, 33, -4, 9, -4, 2, -17, -10, -5, -30, -5], '#17232a', '#0c171e');
  cloak([-18, -147, -42, -131, -53, -107, -54, -62, -65, -19, -41, -17, -16, -21, 20, -16, 57, -22, 42, -65, 39, -116, 23, -143], wool, '#09131a', 4.5);
  cloak([-40, -125, -48, -100, -49, -62, -61, -22, -38, -26, -23, -66, -23, -106], '#29454a', '#4c6563');
  cloak([13, -118, 34, -124, 43, -84, 43, -63, 53, -24, 30, -22, 20, -69], '#233a42', '#52706c');
  cloak([-14, -137, 29, -137, 33, -111, 10, -90, -26, -112], '#273b40', '#678781');
  cloak([-29, -133, -39, -151, -34, -175, -22, -191, 3, -200, 26, -189, 37, -170, 37, -145, 23, -130, 3, -127], hood, '#142731', 4);
  cloak([-29, -140, -33, -162, -22, -179, -9, -182, 9, -174, 13, -151, 2, -133, -13, -129], '#172b32', '#78968b');
  cloak([-23, -165, -17, -174, -3, -172, 2, -154, -4, -144, -16, -139, -22, -147, -29, -149, -24, -154], '#a37466', '#493833');
  cloak([-22, -172, -7, -175, 2, -158, -1, -142, 8, -129, 15, -151, 7, -177, -10, -185], '#252c33', '#4d5550');
  ctx.beginPath(); ctx.moveTo(-27, -164); ctx.quadraticCurveTo(4, -197, 24, -158);
  ctx.strokeStyle = '#c7a66a'; ctx.lineWidth = 4; ctx.stroke();
  ctx.beginPath(); ctx.ellipse(19, -153, 13, 15, .2, 0, Math.PI * 2);
  ctx.fillStyle = '#735b41'; ctx.fill(); ctx.strokeStyle = '#e2bd7f'; ctx.lineWidth = 2; ctx.stroke();
  const light = ctx.createRadialGradient(19, -154, 1, 19, -154, 31);
  light.addColorStop(0, '#cefff3c9'); light.addColorStop(.27, '#5dfee096'); light.addColorStop(1, '#69edee00');
  ctx.fillStyle = light; ctx.fillRect(-12, -185, 62, 62);
  ctx.beginPath(); ctx.ellipse(19, -154, 6, 8, .2, 0, Math.PI * 2); ctx.fillStyle = '#b6ffee'; ctx.fill();
  ctx.beginPath(); ctx.moveTo(15, -140); ctx.quadraticCurveTo(15, -131, -9, -140); ctx.strokeStyle = '#b2a478'; ctx.lineWidth = 2; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-39, -144); ctx.lineTo(-39, -158); ctx.lineTo(-23, -187); ctx.lineTo(3, -198);
  ctx.strokeStyle = rim; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-19, -145); ctx.lineTo(-42, -131); ctx.lineTo(-53, -107); ctx.lineTo(-54, -62); ctx.lineTo(-64, -22);
  ctx.strokeStyle = rim; ctx.lineWidth = 3.5; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(22, -132); ctx.lineTo(27, -116); ctx.lineTo(13, -103); ctx.lineTo(13, -76); ctx.lineTo(27, -41);
  ctx.strokeStyle = '#bad0a962'; ctx.lineWidth = 2; ctx.stroke();
  cloak([-14, -96, 0, -101, 9, -91, 0, -82, -13, -86], '#a88558', '#4a422f');
  ctx.restore();
}

function paintEvidenceIcon(canvas, id) {
  const ctx = canvas.getContext('2d');
  const item = INVENTORY_ITEMS[id];
  const fill = ctx.createLinearGradient(4, 4, 52, 51);
  fill.addColorStop(0, '#fff0c6'); fill.addColorStop(.34, item.color); fill.addColorStop(1, '#764b3a');
  function shape(points, color = fill, edge = '#251c1b') {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.strokeStyle = edge; ctx.lineWidth = 1.5; ctx.stroke();
  }
  function mark(points, color) {
    ctx.beginPath(); ctx.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
    ctx.strokeStyle = color; ctx.lineWidth = 1.8; ctx.stroke();
  }
  ctx.clearRect(0, 0, 60, 60);
  ctx.beginPath(); ctx.ellipse(29, 52, 22, 4, 0, 0, 7); ctx.fillStyle = '#060c0eaa'; ctx.fill();
  switch (id) {
    case 'oilcan':
      mark([19, 27, 13, 21, 7, 25, 6, 34, 12, 40], '#e8b970');
      shape([15, 30, 28, 21, 33, 12, 38, 14, 33, 22, 43, 29, 43, 45, 36, 51, 14, 49, 10, 42]);
      shape([34, 25, 48, 14, 51, 5, 54, 6, 54, 16, 43, 32]);
      mark([13, 40, 21, 36, 37, 36], '#ffdfa0');
      break;
    case 'torn-log':
      shape([10, 9, 41, 5, 49, 16, 43, 20, 47, 25, 39, 30, 43, 35, 45, 49, 15, 54]);
      shape([36, 7, 40, 22, 49, 16], '#f3d799', '#9d704c');
      for (let y = 20; y < 47; y += 6) mark([17, y, 36, y - 3], '#8a604b');
      mark([17, 43, 23, 39, 28, 42, 34, 36], '#99503a');
      break;
    case 'wrench':
      shape([5, 42, 31, 22, 32, 13, 37, 6, 48, 4, 41, 14, 45, 20, 56, 18, 52, 29, 44, 32, 37, 29, 16, 51, 9, 53, 4, 49]);
      mark([10, 44, 34, 25], '#ffe0a3');
      break;
    case 'flare':
      shape([10, 42, 39, 15, 48, 24, 21, 53], '#ab3f36', '#e2885c');
      shape([35, 17, 41, 11, 52, 21, 46, 28], '#ed7956', '#843e36');
      shape([9, 40, 15, 38, 26, 50, 21, 54], '#edbf81');
      mark([32, 24, 39, 32], '#ffbb7b');
      mark([47, 8, 49, 3], '#ffda85'); mark([53, 12, 59, 9], '#ffda85');
      break;
    case 'prism':
      shape([8, 44, 26, 13, 39, 9, 53, 40, 47, 47, 21, 53]);
      shape([26, 13, 39, 9, 53, 40, 39, 37], '#8a9b86', '#473a2c');
      shape([12, 41, 26, 15, 39, 37], '#a7d2b8', '#fff1ad');
      mark([9, 45, 22, 51, 47, 45], '#ffd17a');
      mark([20, 37, 27, 23, 33, 35], '#e3ffe7');
      break;
    case 'wax-letter':
      shape([6, 16, 48, 8, 55, 39, 13, 50]);
      mark([7, 17, 33, 29, 49, 9], '#805846');
      mark([15, 46, 26, 32], '#b68662'); mark([52, 37, 39, 30], '#9f6a4f');
      ctx.beginPath(); ctx.arc(33, 29, 9, 0, 7); ctx.fillStyle = '#a8473f'; ctx.fill();
      ctx.strokeStyle = '#de8d6a'; ctx.lineWidth = 2; ctx.stroke();
      mark([29, 31, 32, 25, 36, 31], '#e18e61');
      break;
  }
}

function paintDistressLight(ctx, time) {
  const [x, y] = HALCYON_LIGHT;
  const pulse = .33 + .67 * (.5 + .5 * Math.cos(time * Math.PI / 470)) ** 3;
  ctx.save();
  ctx.globalAlpha = pulse;
  const halo = ctx.createRadialGradient(x, y, 1, x, y, 31);
  halo.addColorStop(0, '#ff7a69ed');
  halo.addColorStop(.28, '#fb473e9c');
  halo.addColorStop(1, '#ff372000');
  ctx.fillStyle = halo;
  ctx.fillRect(x - 31, y - 31, 62, 62);
  ctx.fillStyle = '#ffe1bd';
  ctx.fillRect(x - 2, y - 2, 5, 4);
  ctx.restore();
}

function paintEmbers(ctx, seed, time, furnaceOpen) {
  const random = paintRandom(seed + 71);
  const count = furnaceOpen ? 58 : 32;
  for (let i = 0; i < count; i++) {
    const rise = (random() * 208 + time * (.022 + random() * .041)) % 208;
    const x = 637 + (random() - .50) * (149 + rise * .73) + rise * .14;
    const y = 350 - rise;
    const size = 1.1 + random() * 3;
    ctx.globalAlpha = Math.min(1, (208 - rise) / 65);
    ctx.strokeStyle = i % 4 ? '#ff9d4f' : '#ffe6a8';
    ctx.lineWidth = size * .71;
    ctx.beginPath();
    ctx.moveTo(x - size, y + size * 2.5);
    ctx.lineTo(x, y);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function renderPaintedScene(canvas, night, frame) {
  const ctx = canvas.getContext('2d');
  const dawn = Boolean(night.verdict);
  const room = LIGHTHOUSE_ROOMS[night.room];
  const beam = night.room !== 'lantern' || beamIsDark(night) ? 0 : night.fixedPrism ? 1 : .68;
  const lanternNight = night.room === 'lantern' && !dawn;
  const storm = lanternNight ? (night.turns >= 9 ? 2 : Number(night.turns >= 4)) : 0;
  const sighted = lanternNight && night.clues.has('sos');
  const fired = lanternNight && night.firedFlare;
  const furnaceOpen = night.room === 'cellar' && Boolean(night.choice);
  const band = sceneBandOpen(night);
  const sceneScale = band ? BAND_SCENE_SCALE : 1;
  const time = frame.motion && !frame.capture ? frame.time : 0;
  const key = `${night.room}:${frame.seed}:${dawn}:${beam}:${storm}:${sighted}:${fired}:${furnaceOpen}`;
  if (!PAINTED_ROOM_CACHE.has(key)) {
    const backdrop = document.createElement('canvas');
    backdrop.width = LIGHTHOUSE_PAINT_WIDTH;
    backdrop.height = LIGHTHOUSE_PAINT_HEIGHT;
    paintRoomBackdrop(backdrop.getContext('2d'), night.room, frame.seed, dawn, beam, storm, sighted, fired, furnaceOpen);
    PAINTED_ROOM_CACHE.set(key, backdrop);
  }
  const backdrop = PAINTED_ROOM_CACHE.get(key);
  const sceneHeight = LIGHTHOUSE_PAINT_HEIGHT * sceneScale;
  ctx.drawImage(backdrop, 0, 0, LIGHTHOUSE_PAINT_WIDTH, sceneHeight);
  if (band) {
    ctx.drawImage(backdrop, 0, LIGHTHOUSE_PAINT_HEIGHT - 1, LIGHTHOUSE_PAINT_WIDTH, 1,
      0, sceneHeight, LIGHTHOUSE_PAINT_WIDTH, LIGHTHOUSE_PAINT_HEIGHT - sceneHeight);
  }
  if (dawn) ctx.drawImage(backdrop, 0, 0, 702, LIGHTHOUSE_PAINT_HEIGHT);

  ctx.save();
  ctx.scale(1, sceneScale);
  if (lanternNight) {
    const random = paintRandom(frame.seed + 15);
    ctx.strokeStyle = '#b5cdd24c';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let i = 0; i < 47 + storm * 32; i++) {
      const x = random() * 1280;
      const y = (random() * 345 + time * .21) % 345;
      const length = 8 + random() * 16;
      ctx.moveTo(x, y); ctx.lineTo(x - length * .46, y + length);
    }
    ctx.stroke();
    if (sighted) paintDistressLight(ctx, time);
  }
  if (night.room === 'cellar') paintEmbers(ctx, frame.seed, time, furnaceOpen);
  ctx.restore();

  const cellar = night.room === 'cellar';
  const rim = cellar ? (furnaceOpen ? '#ffcb89' : '#efa066') : dawn ? '#f2c882' : night.room === 'desk' ? '#c4f2e8' : '#ffe49e';
  const maraX = dawn ? 576 : room.mara;
  const keeperX = dawn ? 206 : band ? Math.min(frame.keeperX, maraX - 128) : frame.keeperX;
  paintApprentice(ctx, maraX, 434 * sceneScale, dawn || band ? .88 : 1.05, rim);
  paintKeeper(ctx, keeperX, (band ? 446 : 466) * sceneScale, dawn ? .96 : band ? .91 : 1.07, frame.stride, rim, cellar);

  if (dawn) return;
  room.hotspots.forEach((hotspot, index) => {
    const [x, pinY] = hotspot.pin;
    const y = pinY * sceneScale;
    const [labelX, labelY] = paintedHotspotPosition(night, hotspot);
    const active = frame.hover === index;
    ctx.strokeStyle = room.accent;
    ctx.lineWidth = active ? 2 : 1;
    ctx.globalAlpha = active ? .94 : .57;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (labelX < x ? -21 : 21), labelY - 12);
    ctx.lineTo(labelX + (labelX < x ? 69 : 16), labelY);
    ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, active ? 7 : 5, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  });
}
