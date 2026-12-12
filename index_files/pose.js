/* ============================================================
   Yoga Studio — animated figure + mudra hands (inline SVG)
   ============================================================ */
"use strict";

var RAD = Math.PI / 180;
function vec(deg) { return [Math.sin(deg * RAD), Math.cos(deg * RAD)]; }
function pt(base, deg, len) {
  var v = vec(deg);
  return [base[0] + v[0] * len, base[1] + v[1] * len];
}
function perp(base, deg, len) {
  return [base[0] + Math.cos(deg * RAD) * len, base[1] - Math.sin(deg * RAD) * len];
}
function n(x) { return Math.round(x * 10) / 10; }

/* hip point, torso angle (0 = down, 90 = right, 180 = up),
   arms: [shoulderAngle, elbowBend], legs: [hipAngle, kneeBend] */
var SHAPES = {
  mountain:   { hip: [100, 116], torso: 180, arms: [[8, 0], [-8, 0]], legs: [[3, 0], [-3, 0]] },
  tree:       { hip: [100, 116], torso: 180, arms: [[168, 8], [192, -8]], legs: [[4, 0], [-18, 105]] },
  triangle:   { hip: [100, 120], torso: 135, arms: [[112, 0], [292, 0]], legs: [[55, 0], [305, 0]] },
  warrior1:   { hip: [100, 118], torso: 178, arms: [[168, 4], [192, -4]], legs: [[52, -52], [302, 0]] },
  warrior2:   { hip: [100, 118], torso: 180, arms: [[90, 2], [270, -2]], legs: [[58, -58], [300, 0]] },
  warrior3:   { hip: [100, 120], torso: 96, arms: [[92, 0], [86, 0]], legs: [[0, 0], [292, 0]] },
  chair:      { hip: [100, 128], torso: 172, arms: [[162, 4], [198, -4]], legs: [[26, -52], [-26, 52]] },
  pyramid:    { hip: [100, 116], torso: 48, arms: [[62, 0], [70, 0]], legs: [[22, 0], [-22, 0]] },
  widefold:   { hip: [100, 118], torso: 12, arms: [[22, 0], [28, 0]], legs: [[34, 0], [-34, 0]] },
  halfmoon:   { hip: [100, 116], torso: 92, arms: [[62, 18], [252, 0]], legs: [[0, 0], [262, 0]] },
  easy:       { hip: [100, 148], torso: 180, arms: [[24, 26], [-24, -26]], legs: [[72, -112], [-72, 112]] },
  lotus:      { hip: [100, 146], torso: 180, arms: [[18, 22], [-18, -22]], legs: [[82, -138], [-82, 138]] },
  seatfold:   { hip: [94, 150], torso: 50, arms: [[66, 0], [72, 0]], legs: [[86, 0], [92, 0]] },
  butterfly:  { hip: [100, 150], torso: 180, arms: [[58, 24], [-58, -24]], legs: [[76, -58], [-76, 58]] },
  wideangle:  { hip: [100, 150], torso: 58, arms: [[74, 0], [80, 0]], legs: [[72, 4], [-72, -4]] },
  cowface:    { hip: [100, 148], torso: 180, arms: [[188, 16], [34, 96]], legs: [[64, -116], [-44, 116]] },
  headtoknee: { hip: [94, 150], torso: 56, arms: [[62, 0], [68, 0]], legs: [[86, 0], [-58, 142]] },
  boat:       { hip: [100, 142], torso: 146, arms: [[96, 2], [102, -2]], legs: [[104, 2], [110, -2]] },
  cobra:      { hip: [88, 148], torso: 40, arms: [[18, 18], [22, 22]], legs: [[266, 0], [274, 0]] },
  updog:      { hip: [88, 142], torso: 46, arms: [[8, 2], [12, 4]], legs: [[272, 0], [278, 0]] },
  camel:      { hip: [100, 142], torso: 206, arms: [[296, -6], [304, 6]], legs: [[14, 258], [-14, 282]] },
  fish:       { hip: [100, 150], torso: 208, arms: [[210, 8], [214, -8]], legs: [[96, 0], [88, 0]] },
  bridge:     { hip: [100, 126], torso: 258, arms: [[268, 10], [272, -10]], legs: [[62, -102], [68, -108]] },
  bow:        { hip: [92, 148], torso: 34, arms: [[314, 34], [326, 26]], legs: [[298, 62], [292, 70]] },
  twist:      { hip: [100, 150], torso: 174, arms: [[116, 78], [286, -74]], legs: [[70, -108], [18, 0]] },
  twist2:     { hip: [100, 150], torso: 176, arms: [[250, -18], [296, 14]], legs: [[66, -100], [72, -100]] },
  revtriangle:{ hip: [100, 118], torso: 64, arms: [[84, 0], [262, 0]], legs: [[50, 0], [310, 0]] },
  bellytwist: { hip: [100, 152], torso: 268, arms: [[278, 0], [274, 0]], legs: [[52, -112], [48, -104]] },
  crow:       { hip: [100, 128], torso: 118, arms: [[46, 14], [52, 18]], legs: [[24, -126], [-20, 126]] },
  eagle:      { hip: [100, 118], torso: 180, arms: [[56, 86], [-56, -86]], legs: [[12, -36], [-8, 48]] },
  handtoe:    { hip: [100, 116], torso: 178, arms: [[96, 6], [272, 0]], legs: [[0, 0], [82, 4]] },
  sideplank:  { hip: [100, 138], torso: 152, arms: [[26, 4], [206, 0]], legs: [[62, 0], [68, -6]] },
  child:      { hip: [104, 150], torso: 44, arms: [[76, 0], [80, 0]], legs: [[248, 0], [252, 0]] },
  corpse:     { hip: [96, 162], torso: 272, arms: [[252, 4], [248, -4]], legs: [[92, 0], [96, 0]] },
  kneeschest: { hip: [96, 156], torso: 254, arms: [[58, 82], [62, 78]], legs: [[58, -118], [50, -112]] },
  catcow:     { hip: [96, 126], torso: 100, arms: [[34, 0], [38, 0]], legs: [[24, -96], [-24, 96]] }
};

function joint(base, deg, bend, l1, l2) {
  var mid = pt(base, deg, l1);
  var end = pt(mid, deg + bend, l2);
  return { mid: mid, end: end };
}

function figSVG(shapeKey, anim, opts) {
  opts = opts || {};
  var s = SHAPES[shapeKey] || SHAPES.mountain;
  var hip = s.hip;
  var torso = s.torso;
  var top = pt(hip, torso, 40);
  var head = pt(top, torso, 15);
  var r = opts.small ? 9.5 : 10.5;

  function limb(deg, bend, l1, l2, base) {
    var j = joint(base, deg, bend, l1, l2);
    return { d: "M" + n(base[0]) + " " + n(base[1]) + " L" + n(j.mid[0]) + " " + n(j.mid[1]) + " L" + n(j.end[0]) + " " + n(j.end[1]), end: j.end };
  }

  function arm(side) {
    var a = s.arms[side] || [10, 0];
    var sh = perp(top, torso, side === 0 ? -6 : 6);
    sh = [sh[0], sh[1]];
    return limb(a[0], a[1], 21, 19, sh);
  }
  function leg(side) {
    var a = s.legs[side] || [0, 0];
    var hj = perp(hip, torso, side === 0 ? -5 : 5);
    return limb(a[0], a[1], 31, 29, hj);
  }

  var backArm = arm(0), backLeg = leg(0);
  var frontArm = arm(1), frontLeg = leg(1);

  return '<svg class="fig ' + (opts.cls || "") + '" viewBox="0 0 200 200" role="img" aria-label="Animated yoga figure">' +
    '<line class="fig-mat" x1="34" y1="184" x2="166" y2="184"/>' +
    '<g class="fig-body anim-' + (anim || "calm") + '" style="transform-origin:100px 184px">' +
      '<circle class="fig-halo" cx="100" cy="100" r="66"/>' +
      '<path class="limb back" d="' + backArm.d + '"/><circle class="joint back" cx="' + n(backArm.end[0]) + '" cy="' + n(backArm.end[1]) + '" r="3.1"/>' +
      '<path class="limb back" d="' + backLeg.d + '"/><circle class="joint back" cx="' + n(backLeg.end[0]) + '" cy="' + n(backLeg.end[1]) + '" r="3.4"/>' +
      '<path class="torso" d="M' + n(hip[0]) + ' ' + n(hip[1]) + ' L' + n(top[0]) + ' ' + n(top[1]) + '"/>' +
      '<circle class="head" cx="' + n(head[0]) + '" cy="' + n(head[1]) + '" r="' + r + '"/>' +
      '<path class="limb" d="' + frontArm.d + '"/><circle class="joint" cx="' + n(frontArm.end[0]) + '" cy="' + n(frontArm.end[1]) + '" r="3.1"/>' +
      '<path class="limb" d="' + frontLeg.d + '"/><circle class="joint" cx="' + n(frontLeg.end[0]) + '" cy="' + n(frontLeg.end[1]) + '" r="3.4"/>' +
    '</g>' +
  '</svg>';
}

/* ------------------------------------------------------------
   Mudra hands
   ------------------------------------------------------------ */
var FINGER_CURL = {
  open: [0, 0, 0, 0],
  chin: [-52, 0, 0, 0],
  ring: [0, 0, -54, 0],
  middle: [0, -54, 0, 0],
  pinky: [0, 0, 0, -56],
  indexcurl: [-108, 0, 0, 0]
};

function handSVG(hand, opts) {
  opts = opts || {};
  var curls = FINGER_CURL[hand.style] || FINGER_CURL.open;
  var xs = [84, 96, 108, 120];
  var lengths = [36, 41, 37, 29];
  var fingers = xs.map(function (x, i) {
    var rot = curls[i] * (i === 0 ? 1 : 1);
    return '<rect class="finger" x="' + (x - 4.6) + '" y="' + (100 - lengths[i]) + '" width="9.2" height="' + lengths[i] + '" rx="4.6" transform="rotate(' + rot + ' ' + x + ' 100)"/>';
  }).join("");
  var thumb = '<rect class="finger thumb" x="66" y="112" width="9.6" height="30" rx="4.8" transform="rotate(' + (hand.style === "open" ? -38 : -10) + ' 71 112)"/>';
  var touch = hand.style !== "open" && hand.style !== "indexcurl"
    ? '<circle class="touch" cx="64" cy="81" r="3.1"/>'
    : "";

  return '<svg class="hand" viewBox="0 0 200 200" role="img" aria-label="Animated mudra hand">' +
    '<circle class="hand-glow" cx="100" cy="112" r="58" style="color:' + (hand.glow || "#2f6f5e") + '"/>' +
    '<g class="hand-body anim-' + (opts.anim || "pulse") + '" style="transform-origin:100px 170px">' +
      '<rect class="wrist" x="86" y="140" width="28" height="30" rx="13"/>' +
      '<rect class="palm" x="76" y="96" width="48" height="56" rx="20"/>' +
      fingers + thumb + touch +
      '<path class="palm-line" d="M86 128 Q100 136 114 128"/>' +
    '</g>' +
  '</svg>';
}

function mudraArt(p, opts) {
  var hand = p.hand || { style: "open", hands: 1 };
  if (hand.together || hand.lotus) {
    return '<div class="hands-pair ' + (hand.lotus ? "lotus" : "anjali") + '">' +
      '<div class="hand-wrap left">' + handSVG(hand, opts) + '</div>' +
      '<div class="hand-wrap right">' + handSVG(hand, opts) + '</div>' +
    '</div>';
  }
  if (hand.hands === 2) {
    return '<div class="hands-pair two">' +
      '<div class="hand-wrap left">' + handSVG(hand, opts) + '</div>' +
      '<div class="hand-wrap right">' + handSVG(hand, opts) + '</div>' +
    '</div>';
  }
  return '<div class="hands-pair one">' + handSVG(hand, opts) + '</div>';
}

function poseArt(p, opts) {
  if (p.type === "mudra") return mudraArt(p, opts);
  return figSVG(p.shape, p.anim, opts);
}

function coachDot(id) {
  var c = COACHES[id];
  if (!c) return "";
  return '<span class="coach-dot" style="--ch:' + c.hue + '" title="' + esc(c.name) + '">' + esc(c.name[0]) + '</span>';
}
