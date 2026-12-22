// The camera and the eye share the same local coordinates throughout the shot.
export const clamp = (n: number) => Math.max(0, Math.min(1, n));
export function ease(a: number, b: number, t: number) {
  const s = clamp((t - a) / (b - a));
  return s * s * (3 - 2 * s);
}
const mix = (x: number, y: number, s: number) => x + (y - x) * s;
const tau = Math.PI * 2;
const wave = (i: number) => {
  const k = Math.sin(i * 312.197 + 1.24) * 1537.56;
  return k - Math.floor(k);
};
type Color = string | CanvasGradient;
export function renderer(canvas: HTMLCanvasElement, logo: HTMLImageElement) {
  const c = canvas.getContext("2d", { alpha: false })!;
  const paths = new Map<string, Path2D>();
  function path(d: string, fill: Color, stroke?: Color, size = 1) {
    let p = paths.get(d);
    if (!p) {
      p = new Path2D(d);
      paths.set(d, p);
    }
    if (fill) {
      c.fillStyle = fill;
      c.fill(p);
    }
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = size;
      c.stroke(p);
    }
    return p;
  }
  function oval(
    x: number,
    y: number,
    w: number,
    h: number,
    color: Color,
    stroke?: Color,
    width = 1,
  ) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, tau);
    c.fillStyle = color;
    c.fill();
    if (stroke) {
      c.strokeStyle = stroke;
      c.lineWidth = width;
      c.stroke();
    }
  }
  function rect(
    x: number,
    y: number,
    w: number,
    h: number,
    color: Color,
    r = 0,
  ) {
    c.fillStyle = color;
    if (!r) c.fillRect(x, y, w, h);
    else {
      c.beginPath();
      c.roundRect(x, y, w, h, r);
      c.fill();
    }
  }
  function grad(g: CanvasGradient, stops: string[]) {
    stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
    return g;
  }
  const lin = (
    x: number,
    y: number,
    u: number,
    v: number,
    ...stops: string[]
  ) => grad(c.createLinearGradient(x, y, u, v), stops);
  const radial = (x: number, y: number, r: number, ...stops: string[]) =>
    grad(c.createRadialGradient(x, y, 0, x, y, r), stops);
  const glow = (x: number, y: number, r: number, col: string) =>
    rect(
      x - r,
      y - r,
      r * 2,
      r * 2,
      radial(x, y, r, col, col.slice(0, 7) + "00"),
    );
  function line(
    x: number,
    y: number,
    u: number,
    v: number,
    color: Color,
    size = 1,
  ) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(u, v);
    c.strokeStyle = color;
    c.lineWidth = size;
    c.stroke();
  }
  const place = (x: number, y: number, sx = 1, sy = sx, angle = 0) => {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.scale(sx, sy);
  };
  const back = () => c.restore();
  function studio(t: number) {
    rect(
      -2400,
      -1400,
      4800,
      2800,
      lin(0, -440, 0, 500, "#0f0b24", "#462374", "#211344", "#090b18"),
    );
    glow(180, -60, 510, "#ad4affb0");
    // The window behind the desk
    rect(
      -500,
      -350,
      630,
      570,
      lin(0, -360, 0, 200, "#22154b", "#493799", "#dc689f", "#322357"),
    );
    for (let i = 0; i < 105; i++)
      oval(-480 + wave(i) * 590, -330 + wave(230 + i) * 280, 1, 1, "#eddfff98");
    glow(-279, -182, 120, "#ffc5fc85");
    oval(-279, -182, 44, 44, "#ffebfa");
    for (let j = 0; j < 3; j++)
      for (let i = 0; i < 21; i++) {
        const x = -500 + i * 34 + j * 9,
          y = 10 + j * 75 - wave(i + j * 69) * 155;
        rect(x, y, 36, 310, ["#59418f", "#332963", "#1e1a43"][j]);
        if (i % 4 === 1) {
          line(x + 19, y, x + 19, y - 42, "#452c79", 2);
          oval(x + 19, y - 42, 2, 2, "#ff839e");
        }
        for (let k = 0; k < 22; k++)
          if (wave(i * 31 + k) > 0.54)
            rect(
              x + 5 + (k % 3) * 9,
              y + 9 + Math.floor(k / 3) * 13,
              4,
              7,
              k % 4 ? "#e0a1ff73" : "#ffcf96a8",
            );
      }
    for (const x of [-500, -355, -92, 120]) rect(x, -395, 14, 620, "#100e2b");
    rect(-560, -350, 710, 17, "#130b27");
    rect(-560, 70, 710, 16, "#130b27");
    rect(-540, -340, 660, 530, lin(-500, 0, -75, 0, "#0c0c24da", "#2b1b551e"));
    for (const y of [-250, 80, 208]) {
      rect(174, y, 740, 19, "#100926", 3);
      rect(183, y - 3, 670, 4, "#fb8edc");
      rect(184, y, 660, 95, lin(0, y, 0, y + 95, "#ff64d449", "#ff64d400"));
    }
    for (let i = 0; i < 13; i++) {
      const h = 35 + wave(i) * 49;
      rect(
        225 + i * 13,
        80 - h,
        11,
        h,
        ["#673975", "#212049", "#ec7996", "#3f3776"][i % 4],
        1,
      );
    }
    // neon play sign
    place(324, -113, 1, 1, -0.1);
    glow(0, 0, 135, "#ce4cff99");
    for (const [color, s] of [
      ["#c34fee6a", 19],
      ["#ef9aff", 7],
      ["#fff6fe", 2],
    ] as const)
      path(
        "M-34 -42Q-34 -52 -23 -46L48 -5Q57 0 48 6L-23 46Q-34 52 -34 39Z",
        "",
        color,
        s,
      );
    back();
    // Plants and fairy lights
    for (let i = 0; i < 12; i++) {
      place(485, 17, 1, 0.45 + wave(i), i * 0.26 - 1.4);
      path(
        "M0 0 Q-38 -65 0 -120Q34 -55 0 0",
        lin(0, -110, 0, 0, "#5ed0cc", "#233062", "#12152c"),
      );
      back();
    }
    path("M439 9H531L516 79H454Z", "#483166");
    for (let i = 0; i < 20; i++) {
      const x = -510 + 60 * i,
        y = -361 + 84 * Math.cos(i * 0.38);
      glow(x, y, 24, "#ffb77999");
      oval(x, y, 4, 5, "#ffdeb4");
    }
    for (let i = 0; i < 55; i++) {
      const x = -490 + wave(i + 150) * 1080,
        y = -370 + wave(i + 53) * 665 - t * 24;
      glow(x, y, 3 + wave(i) * 8, i % 2 ? "#f69ddd8a" : "#9eeaff71");
    }
  }
  function jacket() {
    // high backed chair
    path(
      "M-253 540L-210 -35Q-204 -135 -135 -161L135 -160Q210 -130 218 -30L274 540Z",
      "#121022",
      "#603ca4",
      6,
    );
    path("M-200 54Q-173 178 -235 309L-215 209L-220 80Z", "#6d43c7");
    path("M165 8L205 70L233 251L199 136Z", "#fb6cc3");
    path(
      "M-354 524L-304 300Q-292 248 -199 225L-54 165L69 148L252 237Q306 260 322 334L370 525Z",
      lin(
        -310,
        210,
        300,
        370,
        "#60d9f9",
        "#454689",
        "#312a69",
        "#171835",
        "#372155",
        "#ba499d",
      ),
      "#130e29",
      6,
    );
    path("M-147 233Q-42 299 0 364Q55 292 160 203L84 148L-88 147Z", "#121024");
    path(
      "M-73 103L-83 193Q-68 254 -10 272Q41 259 93 190L68 95Z",
      lin(-78, 180, 76, 224, "#dda4bc", "#bc657f", "#703459"),
    );
    path("M-72 135L-78 186L-16 226L63 192L74 126Z", "#632950");
    path(
      "M-5 325Q-57 258 -140 192L-100 138Q-221 135 -241 212Q-173 284 -79 302Z",
      lin(-216, 175, -54, 268, "#8feaff", "#5559b0", "#342971", "#17152f"),
      "#16122e",
      5,
    );
    path("M-172 161Q-113 197 -59 271L-160 209L-202 200Z", "#8588de");
    path("M-206 239L-167 287L-86 304L-138 258L-125 270Z", "#232151");
    path(
      "M3 337Q78 213 141 192L101 136Q209 122 232 215L182 261Q128 255 3 337",
      lin(56, 298, 187, 159, "#13142c", "#4a3179", "#b654af"),
      "#1b1231",
      5,
    );
    path("M40 297Q158 194 199 204L152 234L181 226Z", "#8c56bc");
    path(
      "M-310 323Q-278 260 -208 243L-246 269L-210 262Q-268 288 -310 352Z",
      "#9aedff",
    );
    path("M-259 378L-212 306L-201 396L-241 427Z", "#24254e");
    path("M208 279L280 309L242 312L311 392L285 292Z", "#78407f");
    for (const i of [-1, 1]) {
      oval(i * 86, 277, 9, 9, "#120d25", "#8183c1", 3);
      path(
        i < 0 ? "M-86 277Q-67 305 -80 387" : "M86 277Q70 314 86 403",
        "",
        "#a699db",
        5,
      );
    }
  }
  function pad(t: number) {
    const action = Math.sin(t * 94);
    place(-23, 332 + action * 5, 1, 1, -0.08 + action * 0.047);
    // fingers wrap around the front grips
    for (const side of [-1, 1]) {
      place(side * 139, 18, side, 1);
      path(
        "M-29 103 Q-59 67 -42 4L-16 -47Q9 -72 26 -36L66 12L92 114L10 138Z",
        lin(0, -60, 15, 88, "#ffd4cc", "#bd6887", "#5e355b"),
        "#241534",
        5,
      );
      path(
        "M8 108L72 59L171 153L24 213Z",
        side < 0 ? "#5e6dbc" : "#342761",
        "#1a1739",
        6,
      );
      back();
    }
    path(
      "M-136 -39Q-121 -86 -62 -53L58 -53Q123 -85 138 -29L161 66Q165 117 126 101L67 41L-68 41L-122 101Q-162 114 -160 64Z",
      lin(0, -66, 0, 88, "#8b8bd4", "#2a2554", "#120f2c"),
      "#090a23",
      6,
    );
    rect(-50, -42, 100, 40, "#17172e", 12);
    rect(-39, -37, 78, 5, "#89e9fc", 3);
    glow(0, -34, 56, "#42ceff85");
    for (const side of [-1, 1]) {
      place(side * 128, action * side * 4, side, 1);
      for (let i = 0; i < 3; i++) {
        place(0, i * 22, 1 - i * 0.08, 1, 0.32);
        rect(
          -24,
          -16,
          68,
          25,
          lin(0, -17, 0, 10, "#ffcebf", "#d88999", "#914363"),
          13,
        );
        back();
      }
      place(-12, -48 + action * side * 5, 1, 1, -0.22 + action * 0.07);
      rect(-46, -22, 64, 29, lin(0, -21, 0, 5, "#ffd7c2", "#bc6986"), 16);
      back();
      back();
    }
    back();
  }

  function ear(side: number, yaw: number) {
    place(
      side * 161 * Math.cos(yaw) - Math.sin(yaw) * 19,
      7,
      side * (1 + side * -yaw * 0.46),
      1,
      -side * 0.1,
    );
    const rim = side > 0 ? "#ff80cd" : "#80eaff";
    oval(0, 4, 42, 94, "#0c0b20", "#151328", 6);
    oval(
      11,
      3,
      38,
      85,
      lin(0, -87, 0, 75, rim, "#7c6bd2", "#281748", "#5e4185"),
    );
    oval(17, 3, 34, 75, "#12132b", rim, 2);
    oval(19, 1, 26, 55, lin(0, -60, 0, 59, "#524585", "#1b1734", "#383060"));
    oval(19, 0, 20, 44, "#18142a", rim, 3);
    path("M22 -25L8 4H18L15 24L30 -4H19Z", rim);
    line(13, -76, 11, -108, "#191831", 23);
    line(14, -78, 11, -109, rim, 4);
    back();
  }
  function hair(yaw: number) {
    place(yaw * 43, -6, 1, 1, yaw * 0.08);
    path(
      "M-144 41L-172 -66L-205 -41Q-195 -89 -165 -125L-205 -116L-169 -160L-191 -166Q-155 -196 -103 -191L-135 -222Q-86 -233 -54 -210Q-93 -253 -102 -254Q-42 -253 -7 -224Q44 -266 109 -236L76 -221Q130 -225 175 -186L145 -183Q189 -170 205 -121L169 -139Q201 -86 170 -18L156 15L140 43L128 -49Q110 -53 97 -88L103 -46Q67 -59 45 -117Q38 -69 -22 -30Q-10 -53 -14 -88Q-40 -50 -104 -49L-75 -82Q-117 -60 -131 -20Z",
      lin(
        -162,
        -125,
        166,
        -38,
        "#555397",
        "#262154",
        "#191730",
        "#19142e",
        "#532353",
      ),
      "#100c26",
      5,
    );
    path(
      "M-189 -132Q-143 -187 -59 -170L-134 -186L-98 -186L-120 -214Q-63 -205 -22 -181L-55 -218L-17 -200Q-41 -233 -77 -245Q-33 -244 16 -193Q2 -140 -94 -128L-71 -149L-164 -122L-138 -146Z",
      lin(-116, -242, -61, -128, "#98edff", "#6560b8", "#403679", "#272451"),
    );
    path(
      "M-180 -159L-156 -181L-112 -185L-138 -171L-77 -171L-116 -151L-89 -163Z",
      "#79bbec",
    );
    path(
      "M-174 -91Q-134 -134 -76 -121Q-106 -124 -128 -99L-95 -115L-147 -66L-147 -86L-168 -57Z",
      "#453e81",
    );
    path("M-110 -57Q-49 -96 -2 -170Q-23 -104 -69 -76L-50 -80Z", "#363164");
    path(
      "M-6 -211Q37 -254 100 -236L69 -216L117 -217L92 -206Q152 -208 175 -170L141 -178L107 -175Q88 -205 45 -209L69 -186Z",
      lin(60, -247, 94, -159, "#ffa5db", "#ac57a4", "#512966", "#342052"),
    );
    path(
      "M-5 -49Q35 -114 20 -175L32 -143L40 -161Q39 -90 -5 -49M68 -172Q104 -124 96 -71Q81 -96 77 -134L71 -116Z",
      "#38285d",
    );
    path(
      "M106 -161Q165 -131 157 -47L143 -78L149 -52L125 -85L126 -113Z",
      "#713572",
    );
    path(
      "M-183 -118Q-165 -135 -141 -143M-95 -221L-75 -213M-55 -233L-34 -216M-165 -88L-144 -104M-116 -100L-88 -115",
      "",
      "#7cd2fc",
      3,
    );
    path(
      "M43 -234L72 -235M112 -210Q148 -205 172 -185M155 -153Q180 -132 182 -88",
      "",
      "#ff91c1",
      4,
    );
    path(
      "M-15 -191Q-69 -272 -128 -231M-17 -222Q53 -290 111 -237M146 -170Q197 -160 200 -103M-134 -139Q-196 -117 -205 -67",
      "",
      "#352550",
      3,
    );
    back();
  }
  function iris(detail: number, t: number) {
    oval(0, 0, 24, 25, "#100b24");
    oval(
      0,
      0,
      21.7,
      23,
      lin(0, -23, 0, 23, "#1c1236", "#513691", "#8e65ec", "#73d8ff"),
    );
    if (detail > 0) {
      c.globalAlpha = detail;
      for (let i = 0; i < 228; i++) {
        const a = (i * tau) / 228,
          dx = Math.cos(a),
          dy = Math.sin(a),
          v = wave(i + 40);
        line(
          dx * (10 + 2 * v),
          dy * (10 + 2 * v),
          dx * (18 + 3.4 * v),
          dy * (19 + 3.4 * v),
          ["#d7b8ff95", "#361279aa", "#a069edce", "#2710559e", "#96f8ff95"][
            i % 5
          ],
          0.08 + v * 0.32,
        );
      }
      for (let k = 0; k < 5; k++)
        oval(0, 0, 12 + k * 2.1, 12 + k * 2.25, "#0000", "#d9eaff42", 0.12);
      c.globalAlpha = 1;
    }
    oval(0, 0, 12.4, 12.4, "#130b24", "#c084ff", 0.65);
    oval(0, 0, 11.8, 11.8, "#080817");
    glow(5, 17, 9, "#82fcffbd");
    c.globalAlpha = 1 - ease(0.39, 0.58, t);
    path("M-19 -13Q-10 -22 5 -20L-1 -6L-15 -5Z", "#d9e9ff56");
    oval(-11, -11, 5.2, 4.7, "#fff");
    oval(-4.5, -6.5, 1.4, 1.4, "#f8faff");
    oval(14, 8, 2.4, 2.4, "#e5feff");
    backAlpha();
  }
  function backAlpha() {
    c.globalAlpha = 1;
  }
  function eye(
    side: number,
    look: number,
    blink: number,
    detail: number,
    t: number,
  ) {
    place(62 * side, 0, side, 1);
    path("M-45 0Q-20 -47 32 -33L51 -10Q12 -34 -30 6Z", "#7a324b69");
    path(
      "M-41 -33Q-14 -46 41 -52L52 -44L25 -43L40 -40Q15 -42 -29 -24Z",
      "#31172f",
    );
    path("M-29 -24Q-7 -35 30 -37", "", "#b06165", 1.8);
    path("M-31 19Q4 36 36 11Q7 41 -31 19", "#b55866");
    place(0, 6, 1, 1 - 0.94 * blink);
    c.translate(0, -6);
    const lid = path(
      "M-40 9Q-15 -32 25 -21Q35 -18 45 -10Q31 21 4 22Q-24 23 -40 9Z",
      lin(3, -20, 2, 22, "#9b769c", "#fff1e7", "#ffe3da"),
    );
    c.save();
    c.clip(lid);
    place(-side * look * 15, look * 6);
    iris(detail, t);
    back();
    rect(-43, -30, 92, 32, lin(0, -24, 0, 2, "#2c133a90", "#31194200"));
    back();
    path(
      "M-41 10Q-17 -36 25 -26L54 -16L43 -15L52 -10Q46 -10 36 4L40 -9Q27 -24 5 -21Q-20 -17 -41 10Z",
      "#27112b",
    );
    path("M-38 10Q4 36 35 8Q23 26 -2 23Q-23 22 -38 10", "#582537");
    path("M-35 0Q-7 -34 33 -24", "", "#6d3548", 1.25);
    path("M-16 20Q1 26 15 20", "", "#ffdfca", 2);
    back();
    back();
  }
  function head(t: number, look: number, blink: number, detail: number) {
    const yaw = -0.54 * look,
      cs = Math.cos(yaw),
      x = Math.sin(yaw) * 100,
      y = look * 23;
    oval(0, -46, 173, 188, "#131124", "#30264c", 14);
    path(
      "M-175 -37Q-187 -218 -40 -238Q167 -264 176 -40",
      "",
      lin(-185, -185, 185, -185, "#79dfff", "#8073e3", "#fb8ece"),
      11,
    );
    ear(-1, yaw);
    place(x * 0.42, 0, 1 - 0.07 * look, 1);
    const skin = path(
      "M-148 -74 Q-159 -5 -130 78Q-123 112 -45 165Q-10 191 16 178Q111 129 131 78Q153 14 145 -69Q121 -157 0 -170Q-127 -154 -148 -74Z",
      lin(
        -147,
        17,
        135,
        85,
        "#a2f3ff",
        "#ffe1c6",
        "#ffb197",
        "#eb8988",
        "#91416c",
      ),
      "#28142e",
      5,
    );
    c.save();
    c.clip(skin);
    path(
      "M-148 -119L-133 -3L-99 -63L-107 -26L-26 -78L-35 -5L42 -88L108 -26L104 -81L127 -8L168 31L165 -171Z",
      "#64285375",
    );
    path("M142 -55Q127 40 94 93Q59 155 -14 182L158 145L173 -30Z", "#852d5d77");
    path(
      "M-144 -133L-135 29L-100 93L-116 88Q-73 150 0 183L-142 137L-172 -62Z",
      "#9af6ff99",
    );
    path("M139 -71L125 35L111 80L135 49L96 119L160 75L175 -45Z", "#ff91d5");
    back();
    back();
    place(x, y, cs, 1);
    for (const i of [-1, 1]) {
      glow(80 * i, 45, 46, "#f647677a");
      for (let k = 0; k < 5; k++)
        oval(
          (65 + wave(k) * 32) * i,
          35 + wave(k + 14) * 13,
          1.25,
          1.05,
          "#a93e52a0",
        );
      eye(i, look, blink, detail, t);
    }
    place(-look * 14, 0);
    path("M-1 8L18 61L2 70L-16 62L-5 49Z", "#c36060");
    path("M-2 8L1 55L-15 60Z", "#ffe1c6");
    path("M-13 62L-5 66M7 66L13 63", "", "#863a51", 2.1);
    back();
    place(-5 * look, 98, 1 - 0.1 * look, 1);
    path("M-38 -4Q-8 5 12 2Q28 1 36 -7Q13 11 -20 5Z", "#a04454");
    path("M-35 -3Q1 10 36 -6", "", "#682236", 3);
    path("M-14 14Q-1 18 12 13", "", "#ffe0cc", 3);
    back();
    back();
    hair(yaw);
    ear(1, yaw);
    // headset microphone
    path("M181 55Q175 120 110 121L69 119", "", "#130e2b", 10);
    path("M182 57Q177 115 115 118L72 117", "", "#7664a8", 2);
    rect(58, 107, 53, 24, "#140f25", 12);
    rect(63, 112, 37, 5, "#44325e", 3);
    rect(66, 115, 5, 9, "#78efff", 2);
  }

  function avatar(i: number) {
    const palette = [
        "#8174ff",
        "#f785ae",
        "#58d8db",
        "#ffaa69",
        "#6a98fc",
        "#ee75fa",
      ],
      accent = palette[i % 6],
      skin = ["#a55437", "#ffbf9f", "#e9976c", "#844337", "#ffd6b7"][i % 5],
      hair = [
        "#1c1531",
        "#faac64",
        "#322647",
        "#63284f",
        "#293256",
        "#132044",
        "#b561c0",
      ][i % 7];
    glow(0, 0, 76, accent + "59");
    oval(0, 0, 45, 45, "#080718", accent, 1.4);
    c.save();
    oval(0, 0, 40, 40, lin(-25, -35, 24, 43, accent, "#281c59"));
    c.clip();
    if (i % 2) rect(-25, -15, 50, 51, hair, 18);
    oval(0, 40, 32, 21, accent);
    rect(-8, 9, 16, 19, skin, 5);
    oval(0, -2, 19, 24, skin);
    oval(0, -14, 21, 13, hair);
    if (i % 3 === 0)
      for (let j = 0; j < 6; j++)
        oval(-16 + 6 * j, -18 - wave(i + j) * 6, 9, 8, hair);
    else path("M-21 4L-22 -18L15 -23Q2 -4 -15 -5L-17 9Z", hair);
    if (i % 3 === 1) rect(-23, -20, 49, 6, accent, 3);
    for (const f of [-1, 1]) {
      oval(f * 8, 1, 1.7, 2.7, "#1d1326");
      rect(f * 20 - 4, -7, 8, 18, "#15162c", 4);
      if (i % 4 === 1) oval(f * 8, 1, 7, 6, "#998eff40", "#140c24", 1.5);
    }
    path("M-4 10Q0 14 5 10", "", "#5c2432", 1.4);
    back();
  }
  const marks = [
    "M-22 19L-7 -18L5 -18L-9 19ZM-2 19L12 -14L24 19H13L10 10L7 19Z",
    "M-21 -6L-9 -6V-20H8V-6H21V9H8V21H-9V9H-21Z",
    "M-17 -21H0L15 -4L3 -4L17 20H1L-15 2H-4Z",
    "M0 -23L7 -7L24 0L7 7L0 23L-7 7L-24 0L-7 -7Z",
    "M-20 -18H22L10 -6H-20ZM-20 -1H9L-2 10H-20ZM-20 15H-4L-13 23H-20Z",
    "M-23 14L-10 -17L0 4L10 -17L23 14L8 10L0 18L-8 10Z",
  ];
  function company(i: number) {
    const color = [
      "#76e6ff",
      "#ff96bc",
      "#ffe08a",
      "#c4a2ff",
      "#8affcd",
      "#ff976e",
    ][i % 6];
    glow(0, 0, 73, color + "4a");
    rect(-37, -37, 74, 74, color, 21);
    rect(
      -35.4,
      -35.4,
      70.8,
      70.8,
      lin(-30, -35, 20, 30, "#32304c", "#131123"),
      20,
    );
    path(marks[i % 6], color);
  }
  function world(t: number, w: number, h: number) {
    const q = ease(0.59, 0.95, t),
      mobile = w / h <= 0.95,
      base = Math.min(w, h),
      cx = w * 0.5,
      cy = h * mix(0.5, mobile ? 0.38 : 0.348, q);
    rect(
      0,
      0,
      w,
      h,
      radial(
        cx,
        cy,
        Math.max(w, h) * 0.64,
        "#36236b",
        "#160e33",
        "#080817",
        "#06060d",
      ),
    );
    glow(cx, cy, base * 0.48, "#7033d078");
    // Particle paths emerge from the optical axis
    for (let i = 0; i < 230; i++) {
      const a = tau * wave(i),
        z = (wave(i + 35) + q * 0.7) % 1,
        r = (0.035 + z * z) * Math.max(w, h) * 0.64;
      const dx = Math.cos(a),
        dy = Math.sin(a),
        d = (1 - q) * r * 0.08 + 1;
      line(
        cx + r * dx,
        cy + r * dy,
        cx + (r + d) * dx,
        cy + (r + d) * dy,
        i % 3 ? "#bb96ff70" : "#89ddff93",
        0.45 + z * 1.4,
      );
    }
    place(cx, cy);
    const ax = Math.min(w * 0.355, h * 0.65),
      ay = Math.min(h * 0.228, w * 0.46);
    for (let j = 0; j < 5; j++) {
      place(0, 0, 1, 1, (j - 2) * 0.23 + 0.09 * q);
      oval(
        0,
        0,
        ax * (0.68 + j * 0.155),
        ay * (0.58 + 0.17 * j),
        "#0000",
        "#b893ff3b",
        1,
      );
      back();
    }
    const nodes = [];
    for (let i = 0; i < 16; i++) {
      const outer = i >= 8,
        a =
          (tau * (i % 8)) / 8 +
          (outer ? 0.3927 : 0) +
          (q - 1) * (outer ? -0.52 : 0.73);
      const z = 1 + (1 - q) * (outer ? 2.2 : 1.2);
      const x = Math.cos(a) * ax * (outer ? 1.24 : 0.74) * z,
        y = Math.sin(a) * ay * (outer ? 1.19 : 0.72) * z;
      const size =
        clamp(Math.min(w / 950, h / 680)) *
        (mobile ? 1.14 : 1) *
        (outer ? 0.79 : 1.04) *
        z;
      nodes.push({ x, y, size });
    }
    for (const [i, n] of nodes.entries()) {
      const other = nodes[(i + 3) % 16];
      line(n.x, n.y, other.x, other.y, "#c7abff41", 0.9);
      line(0, 0, n.x, n.y, i % 2 ? "#c586ff99" : "#75ccff88", 1.15);
      const d = (t * 3 + wave(i)) % 1;
      for (let j = 1; j <= 5; j++) {
        const f = d - j * 0.012;
        if (f > 0)
          oval(n.x * f, n.y * f, 2 - j * 0.25, 2 - j * 0.25, "#bdacff66");
      }
      glow(n.x * d, n.y * d, 11, "#b795ffa1");
      oval(n.x * d, n.y * d, 2, 2, "#e7e1ff");
    }
    for (const [i, n] of nodes.entries()) {
      place(n.x, n.y, n.size);
      if ([1, 4, 7, 8, 11, 14].includes(i))
        company([1, 4, 7, 8, 11, 14].indexOf(i));
      else avatar(i);
      back();
    }
    const r = Math.min(ax * 0.36, ay * 0.38) * (1 + 0.8 * (1 - q));
    glow(0, 0, r * 2.1, "#a477ffab");
    oval(0, 0, r, r, "#07050f", "#c592ff", 2);
    if (logo.naturalWidth) {
      c.save();
      c.clip();
      c.drawImage(logo, -r * 0.93, -r * 0.93, r * 1.86, r * 1.86);
      back();
    }
    back();
  }
  return (t: number, w: number, h: number, dpr: number, clock = 0) => {
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = "round";
    c.lineJoin = "round";
    const mobile = w / h <= 0.95,
      look = 1 - ease(0.065, 0.255, t),
      blink = Math.max(
        ease(0.108, 0.135, t) * (1 - ease(0.135, 0.17, t)),
        look * ease(1.9, 2, clock) * (1 - ease(2, 2.12, clock)),
      );
    const yaw = -0.54 * look,
      angle = look * (0.093 + 0.018 * Math.sin(clock * 3));
    const initial = mobile
      ? Math.min(w / 545, h / 1220)
      : Math.max(h / 910, Math.min(w / 1160, h / 820));
    const zoom = ease(0.19, 0.68, t);
    const scale = initial;
    const s = scale * Math.pow(Math.max(w, h) / (17 * scale), zoom);
    const center = ease(0.125, 0.399, t),
      fx = w * mix(mobile ? 0.5 : 0.715, 0.5, center),
      fy =
        h * mix(mobile ? Math.max(0.305, 0.207 + 69 / h) : 0.459, 0.5, center);
    const headY = look * (12 + 3 * Math.sin(clock * 3.8)),
      eyeX = Math.sin(yaw) * 100 + Math.cos(yaw) * (62 - look * 15),
      eyeY = look * 29;
    const xx = eyeX * Math.cos(angle) - eyeY * Math.sin(angle),
      yy = eyeY * Math.cos(angle) + eyeX * Math.sin(angle) + headY;
    const target = ease(0.17, 0.37, t),
      px = fx - xx * s * target,
      py = fy - yy * s * target;
    const irisX = px + xx * s,
      irisY = py + yy * s,
      r = s * 11.9;
    if (t < 0.67) {
      rect(0, 0, w, h, "#0c0a19");
      place(px, py, s);
      if (t < 0.45) {
        studio(t);
        jacket();
      }
      place(0, headY, 1, 1, angle);
      head(t, look, blink, ease(0.27, 0.42, t));
      back();
      if (t < 0.39) {
        pad(t + clock * 0.065);
        if (look > 0) {
          c.globalAlpha = look * (0.35 + 0.22 * Math.sin(clock * 5 + t * 50));
          glow(-160, 105, 265, "#64deff70");
          backAlpha();
        }
      }
      back();
      if (t < 0.31) {
        c.globalAlpha = 1 - ease(0.08, 0.31, t);
        if (mobile)
          rect(
            0,
            0,
            w,
            h,
            lin(0, h * 0.43, 0, h * 0.83, "#09081500", "#0b0816e6", "#090815"),
          );
        else
          rect(
            0,
            0,
            w * 0.68,
            h,
            lin(
              0,
              0,
              w * 0.68,
              0,
              "#080816",
              "#09081aee",
              "#0e0924ad",
              "#120a2200",
            ),
          );
        backAlpha();
      }
    }
    if (t > 0.28 && t < 0.55) {
      c.save();
      c.globalAlpha = Math.sin((Math.PI * (t - 0.28)) / 0.27) * 0.55;
      for (let j = 0; j < 3; j++) {
        const rr = r * (1.12 + j * 0.25);
        c.beginPath();
        const a = t * 9 + j * 2.1;
        c.arc(irisX, irisY, rr, a, a + 1.65);
        c.strokeStyle = j === 1 ? "#a79aff" : "#a6eaff";
        c.lineWidth = Math.max(1, Math.min(3, rr * 0.012));
        c.stroke();
      }
      back();
    }
    if (t > 0.415) {
      c.save();
      if (t < 0.67) {
        c.beginPath();
        c.arc(irisX, irisY, r, 0, tau);
        c.clip();
      }
      c.globalAlpha = ease(0.415, 0.56, t);
      const f = mix(
        Math.min(1, (1.88 * r) / Math.max(w, h)),
        1,
        ease(0.48, 0.68, t),
      );
      place(w / 2, h / 2, f);
      c.translate(-w / 2, -h / 2);
      world(t, w, h);
      back();
      back();
    }
  };
}
