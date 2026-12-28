/* Live weather for the Neon appearance: the house picture in "Live energy flow" and
   "Daily overview" follows weather, time of day, season and holidays.
   Contributed by Gartenhuhn (https://github.com/Gartenhuhn), written with AI assistance.

   Off by default. The user switches it on per device with the button in the picture.
   While it is off, no photo is loaded and nothing is drawn. While it is on, drawing
   pauses in hidden tabs, outside the visible area and with reduced motion.

   Recolours the existing tomorrow-*-v1.webp photos on a canvas. Reads the weather entity
   and the location from Home Assistant in the browser and sends nothing anywhere. */
(() => {
    const BW = 1672,
        BH = 941,
        TAU = 6.2832;
    // Offset of each photo against the noon photo, in photo pixels
    const PHOTO_OFFSET = { dawn: [2, -3], morning: [1, 0], noon: [0, 0], afternoon: [-1, 1], evening: [1, -3], night: [2, -3] };
    const DARKNESS = { dawn: 0.45, morning: 0, noon: 0, afternoon: 0, evening: 0.8, night: 1 };
    const SNOW_TONE = {
        dawn: [0.96, 0.98, 1.1],
        morning: [1, 1, 1.03],
        noon: [1, 1, 1.02],
        afternoon: [1.07, 1, 0.87],
        evening: [0.9, 0.96, 1.12],
        night: [0.8, 0.95, 1.24],
    };
    const CONDITIONS = {
        "clear-night": {},
        sunny: {},
        partlycloudy: { w: 0.4 },
        cloudy: { w: 0.95, overcast: 0.7 },
        fog: { w: 0.8, overcast: 0.8, foggy: 1 },
        rainy: { w: 0.95, overcast: 0.8, rain: 120 },
        pouring: { w: 1, overcast: 1, rain: 260 },
        snowy: { w: 0.9, overcast: 0.65, snow: 260 },
        "snowy-rainy": { w: 0.95, overcast: 0.8, snow: 120, rain: 70 },
        hail: { w: 1, overcast: 0.9, hailstones: 70, rain: 40 },
        lightning: { w: 1, overcast: 1, flash: 1 },
        "lightning-rainy": { w: 1, overcast: 1, flash: 1, rain: 180 },
        windy: { w: 0.4, gusts: 1 },
        "windy-variant": { w: 0.85, overcast: 0.5, gusts: 1 },
    };
    const randomBetween = (a, b) => a + Math.random() * (b - a);
    const smoothstep = (a, b, v) => {
        v = (v - a) / (b - a);
        v = v < 0 ? 0 : v > 1 ? 1 : v;
        return v * v * (3 - 2 * v);
    };
    const createCanvas = (doc, w, h) => {
        const c = doc.createElement("canvas");
        c.width = w;
        c.height = h;
        return c;
    };

    /* ---------- Calendar and sun ---------- */
    const easterSunday = (j) => {
        // Butcher
        const a = j % 19,
            b = (j / 100) | 0,
            c = j % 100,
            d = b >> 2,
            e = b % 4,
            f = ((b + 8) / 25) | 0,
            g = ((b - f + 1) / 3) | 0,
            h = (19 * a + b - d - g + 15) % 30,
            i = c >> 2,
            k = c % 4,
            l = (32 + 2 * e + 2 * i - h - k) % 7,
            m = ((a + 11 * h + 22 * l) / 451) | 0,
            n = h + l - 7 * m + 114;
        return new Date(j, ((n / 31) | 0) - 1, (n % 31) + 1);
    };
    const holiday = (d) => {
        const m = d.getMonth() + 1,
            t = d.getDate(),
            x = m * 100 + t,
            j = d.getFullYear();
        if (x === 1231 || x === 101) return "new-year";
        if (x === 1205 || x === 1206) return "st-nicholas";
        if (x >= 1224 || x <= 106) return x >= 1224 && x <= 1226 ? "christmas" : "lights"; // presents from 24 to 26 December only
        const fourthAdvent = new Date(j, 11, 24 - new Date(j, 11, 24).getDay()),
            firstAdvent = new Date(j, 11, fourthAdvent.getDate() - 21);
        if (d >= firstAdvent && x < 1224) return "advent";
        if (x >= 1029 && x <= 1031) return "halloween";
        const daysFromEaster = Math.round((new Date(j, m - 1, t) - easterSunday(j)) / 864e5);
        return daysFromEaster >= -3 && daysFromEaster <= 1 ? "easter" : "";
    };
    const season = (d) => {
        const m = d.getMonth(),
            t = (d.getDate() - 1) / 31;
        if (m < 2 || m === 11) return ["winter", 1];
        if (m < 5) return ["spring", m === 2 ? 0.35 + 0.4 * t : 1];
        if (m < 8) return ["summer", 1];
        return ["autumn", m === 8 ? 0.15 + 0.55 * t : m === 9 ? 0.7 + 0.3 * t : 1];
    };
    const sunPosition = (d, lat, lon) => {
        const r = Math.PI / 180,
            n = d / 864e5 - 10957.5,
            g = (357.528 + 0.9856003 * n) * r,
            l = (280.46 + 0.9856474 * n + 1.915 * Math.sin(g) + 0.02 * Math.sin(2 * g)) * r;
        const declination = Math.asin(Math.sin(23.439 * r) * Math.sin(l)),
            ra = Math.atan2(Math.cos(23.439 * r) * Math.sin(l), Math.cos(l));
        let h = ((18.697374558 + 24.06570982441908 * n) * 15 + lon) * r - ra;
        h = Math.atan2(Math.sin(h), Math.cos(h));
        return {
            elevation: Math.asin(Math.sin(lat * r) * Math.sin(declination) + Math.cos(lat * r) * Math.cos(declination) * Math.cos(h)) / r,
            rising: h < 0,
        };
    };
    const dayPhase = (d, lat, lon) => {
        const { elevation: h, rising } = sunPosition(d, lat, lon);
        return h < -6 ? "night" : h < 1 ? (rising ? "dawn" : "evening") : !rising && h < 14 ? "afternoon" : h < 32 ? "morning" : "noon";
    };
    const moonPhase = (d) => ((((d / 864e5 - 10962.76) / 29.530588) % 1) + 1) % 1; // 0 new moon, .5 full moon

    /* ---------- Areas in the photo, measured in the noon photo ---------- */
    const HOUSE = [
        [400, 500],
        [622, 246],
        [1185, 336],
        [1408, 505],
        [1380, 508],
        [1380, 698],
        [860, 716],
        [446, 702],
        [446, 508],
    ];
    const CAR = [
        [185, 712],
        [187, 660],
        [235, 630],
        [290, 608],
        [395, 606],
        [445, 632],
        [472, 655],
        [468, 700],
        [445, 732],
        [320, 736],
    ];
    const ROOF = [
        [626, 248],
        [1185, 335],
        [1404, 494],
        [1365, 497],
        [862, 458],
    ];
    const PANELS = [
        [728, 272],
        [1128, 326],
        [1268, 442],
        [1225, 446],
        [875, 408],
    ];
    const SKYLIGHT = [
        [1200, 380],
        [1240, 382],
        [1284, 428],
        [1242, 428],
    ];
    const LAWN_FRONT = [
        [0, 845],
        [240, 850],
        [500, 848],
        [700, 872],
        [1010, 928],
        [1120, 941],
        [0, 941],
    ];
    const LAWN_BACK = [
        [905, 778],
        [1090, 742],
        [1380, 712],
        [1672, 700],
        [1672, 880],
        [1500, 852],
        [1290, 822],
        [1100, 790],
    ];
    const BEDS = [
        [
            [0, 700],
            [0, 640],
            [130, 640],
            [195, 750],
            [100, 762],
            [0, 768],
        ],
        [
            [235, 858],
            [260, 790],
            [330, 760],
            [480, 775],
            [510, 845],
            [380, 866],
        ],
        [
            [612, 835],
            [660, 765],
            [860, 745],
            [1000, 745],
            [1110, 730],
            [1190, 755],
            [1290, 850],
            [1420, 860],
            [1540, 915],
            [1290, 935],
            [1090, 890],
            [880, 868],
        ],
        [
            [1290, 820],
            [1330, 770],
            [1450, 740],
            [1490, 715],
            [1600, 700],
            [1610, 815],
            [1540, 845],
        ],
        [
            [0, 941],
            [0, 805],
            [70, 810],
            [140, 880],
            [120, 941],
        ],
        [
            [700, 748],
            [770, 700],
            [860, 670],
            [1000, 645],
            [1140, 690],
            [1300, 655],
            [1300, 720],
            [1040, 738],
        ],
        [
            [1380, 710],
            [1370, 620],
            [1672, 560],
            [1672, 752],
            [1560, 748],
            [1500, 712],
        ],
    ];

    const noise = (w, h, cells, seed) => {
        // smooth noise, seamless horizontally
        const n = cells,
            m = Math.max(2, Math.round((cells * h) / w)) + 2,
            g = new Float32Array(n * m);
        let s = seed;
        for (let i = 0; i < g.length; i++) g[i] = (s = (s * 16807) % 2147483647) / 2147483647;
        const o = new Float32Array(w * h);
        for (let y = 0, i = 0; y < h; y++) {
            const v = (y / w) * n,
                b = v | 0,
                q = v - b,
                fy = q * q * (3 - 2 * q);
            for (let x = 0; x < w; x++, i++) {
                const u = (x / w) * n,
                    a = u | 0,
                    p = u - a,
                    fx = p * p * (3 - 2 * p),
                    a1 = (a + 1) % n;
                o[i] =
                    (g[b * n + a] * (1 - fx) + g[b * n + a1] * fx) * (1 - fy) +
                    (g[(b + 1) * n + a] * (1 - fx) + g[(b + 1) * n + a1] * fx) * fy;
            }
        }
        return o;
    };

    const readPixels = (doc, im, w, h) => {
        const c = createCanvas(doc, w, h),
            k = c.getContext("2d", { willReadFrequently: true });
        k.imageSmoothingQuality = "high";
        k.drawImage(im, 0, 0, w, h);
        return k.getImageData(0, 0, w, h);
    };

    const buildMasks = (doc, noonImage, w, h) => {
        const f = w / BW,
            d = readPixels(doc, noonImage, w, h).data,
            z = createCanvas(doc, w, h).getContext("2d", { willReadFrequently: true });
        const poly = (polygons, blurRadius) => {
            z.clearRect(0, 0, w, h);
            z.fillStyle = "#000";
            z.filter = blurRadius ? `blur(${blurRadius * f}px)` : "none";
            for (const p of polygons) {
                z.beginPath();
                p.forEach(([a, b], i) => z[i ? "lineTo" : "moveTo"](a * f, b * f));
                z.fill();
            }
            const q = z.getImageData(0, 0, w, h).data,
                o = new Uint8Array(w * h);
            for (let i = 0; i < o.length; i++) o[i] = q[i * 4 + 3];
            return o;
        };
        const house = poly([HOUSE]),
            car = poly([CAR]),
            roof = poly([ROOF]),
            uncovered = poly([PANELS, SKYLIGHT], 3),
            lawn = poly([LAWN_FRONT, LAWN_BACK], 2),
            bed = poly(BEDS);
        const green = new Uint8Array(w * h),
            sky = new Uint8Array(w * h),
            bright = new Uint8Array(w * h),
            kind = new Uint8Array(w * h); // kind: 1 tree, 2 bed, 3 lawn, 4 path, 5 roof
        for (let y = 0, i = 0; y < h; y++) {
            const Y = y / f;
            for (let x = 0; x < w; x++, i++) {
                const X = x / f,
                    r = d[i * 4],
                    g = d[i * 4 + 1],
                    b = d[i * 4 + 2],
                    su = r + g + b + 24,
                    inFront = Y > 655 && X > 700 && X < 1300;
                bright[i] = (r * 3 + g * 6 + b) / 10;
                if (car[i]) continue;
                const onHouse = house[i] && !inFront;
                if (!onHouse && Y < 640) {
                    sky[i] = 255 * smoothstep(18, 60, b - r) * smoothstep(70, 130, b);
                }
                if (roof[i] && uncovered[i] < 250) {
                    kind[i] = 5;
                    green[i] = uncovered[i];
                    continue;
                }
                if (onHouse) continue;
                green[i] = 255 * smoothstep(0.04, 0.15, (2 * g - r - b) / su) * (1 - sky[i] / 255);
                if (bed[i]) {
                    if (!house[i] || green[i] > 60) kind[i] = 2;
                } else if (Y > 700 && lawn[i] > 90) kind[i] = 3;
                else if (Y > 706) kind[i] = 4;
                else if (Y > 400 && sky[i] < 200 && !house[i]) kind[i] = 1;
            }
        }
        // The sky mask keeps clouds and stars behind the house and between the branches
        const hk = createCanvas(doc, w, h),
            hx = hk.getContext("2d"),
            hd = hx.createImageData(w, h);
        for (let i = 0; i < sky.length; i++) hd.data[i * 4 + 3] = sky[i];
        hx.putImageData(hd, 0, 0);
        const coarse = noise(w, h, 26, 77),
            fine = noise(w, h, 210, 991);
        return { w, h, f, green, bright, kind, coarse, fine, sky, skyMask: hk, small: readPixels(doc, noonImage, w >> 4, h >> 4), d };
    };

    /* Recolours the photo for season, snow and overcast light */
    const FOLIAGE = [
        [214, 92, 28],
        [232, 158, 38],
        [178, 52, 30],
        [206, 124, 34],
        [150, 108, 44],
    ];
    const recolorPhoto = (doc, im, M, z) => {
        const { w, h, f } = M,
            frame = readPixels(doc, im, w, h),
            p = frame.data,
            n = M.d,
            [ox, oy] = PHOTO_OFFSET[z.phase].map((v) => Math.round(v * f));
        const kl = readPixels(doc, im, w >> 4, h >> 4),
            kw = w >> 4,
            kh = h >> 4,
            light = new Float32Array(kw * kh * 3),
            darkness = DARKNESS[z.phase];
        for (let i = 0; i < kw * kh; i++)
            for (let c = 0; c < 3; c++) light[i * 3 + c] = Math.min(1.12, (kl.data[i * 4 + c] + 3) / (M.small.data[i * 4 + c] + 6));
        // Smooth the lighting so that old outlines do not show through the snow
        for (let k = 0; k < 3; k++)
            for (let y = 0; y < kh; y++)
                for (let x = 0; x < kw; x++)
                    for (let c = 0; c < 3; c++) {
                        const i = (y * kw + x) * 3 + c,
                            a = x ? light[i - 3] : light[i],
                            b = x < kw - 1 ? light[i + 3] : light[i],
                            o = y ? light[i - kw * 3] : light[i],
                            u = y < kh - 1 ? light[i + kw * 3] : light[i];
                        light[i] = (light[i] * 2 + a + b + o + u) / 6;
                    }
        const tr = z.overcast,
            sn = z.snow,
            fr = z.frost,
            js = z.strength,
            L = [0, 0, 0],
            jz = z.seasonName;
        for (let y = 0, i = 0; y < h; y++) {
            const my = Math.min(h - 1, Math.max(0, y - oy)),
                gy = Math.min(kh - 1.001, Math.max(0, y / 16 - 0.5)),
                g0 = gy | 0,
                qy = gy - g0,
                Y = y / f;
            for (let x = 0; x < w; x++, i++) {
                const m = my * w + Math.min(w - 1, Math.max(0, x - ox)),
                    a = M.kind[m],
                    q = i * 4,
                    v = M.green[m] / 255,
                    lu = M.bright[m] / 255;
                let r = p[q],
                    g = p[q + 1],
                    b = p[q + 2];
                if (v > 0.02 && a && a !== 5) {
                    const nr = n[m * 4] + 6,
                        ng = n[m * 4 + 1] + 6,
                        nb = n[m * 4 + 2] + 6;
                    let tR = nr,
                        tG = ng,
                        tB = nb,
                        k = 0;
                    const gr = M.coarse[m],
                        fe = M.fine[m];
                    if (jz === "autumn") {
                        if (a === 3) {
                            const bl = fe > 0.8 ? 1 : 0;
                            k = bl ? 0.9 * js : 0.42 * js;
                            const c = bl ? FOLIAGE[((gr * 97) | 0) % 4] : [176, 158, 62];
                            tR = c[0] * lu * 1.9;
                            tG = c[1] * lu * 1.9;
                            tB = c[2] * lu * 1.9;
                        } else {
                            const c = FOLIAGE[Math.min(4, (gr * 5.4) | 0)],
                                c2 = FOLIAGE[Math.min(4, ((gr * 5.4) | 0) + 1)],
                                e = (gr * 5.4) % 1;
                            k = js * (a === 1 ? smoothstep(0.3, 0.62, gr) * 0.86 : 0.4 + 0.4 * smoothstep(0.2, 0.6, gr));
                            tR = (c[0] * (1 - e) + c2[0] * e) * lu * 2;
                            tG = (c[1] * (1 - e) + c2[1] * e) * lu * 2;
                            tB = (c[2] * (1 - e) + c2[2] * e) * lu * 2;
                        }
                    } else if (jz === "winter") {
                        const c = a === 3 ? [150, 146, 92] : a === 2 ? [128, 106, 78] : [82, 100, 82];
                        k = (a === 1 ? 0.55 : 0.74) * js;
                        tR = c[0] * lu * 1.75;
                        tG = c[1] * lu * 1.75;
                        tB = c[2] * lu * 1.75;
                    } else if (jz === "spring") {
                        k = 0.55 * js;
                        tR = nr * 0.98;
                        tG = ng * 1.16;
                        tB = nb * 0.92;
                        if (a !== 3 && js > 0.7 && fe > 0.66 && gr > 0.42 && lu > 0.3) {
                            const w2 = gr > 0.55;
                            k = 0.92;
                            tR = 250 * (0.45 + lu);
                            tG = (w2 ? 178 : 238) * (0.45 + lu);
                            tB = (w2 ? 205 : 232) * (0.45 + lu);
                        }
                        if (a === 3 && js > 0.7 && fe > 0.86) {
                            k = 0.85;
                            tR = 252 * (0.5 + lu * 0.8);
                            tG = (gr > 0.5 ? 214 : 246) * (0.5 + lu * 0.8);
                            tB = (gr > 0.5 ? 70 : 240) * (0.5 + lu * 0.8);
                        }
                    }
                    k *= v;
                    r *= 1 + (Math.min(4, tR / nr) - 1) * k;
                    g *= 1 + (Math.min(4, tG / ng) - 1) * k;
                    b *= 1 + (Math.min(4, tB / nb) - 1) * k;
                }
                const sch = Math.max(sn, fr * 0.3);
                if (a && sch > 0.01) {
                    let k;
                    const fe = M.fine[m],
                        gr = M.coarse[m];
                    if (a === 5) k = (0.95 - 0.25 * (1 - smoothstep(0.08, 0.3, lu))) * (1 - v);
                    else if (a === 4) k = (0.62 + 0.3 * gr) * smoothstep(0.12, 0.4, lu + 0.05);
                    else if (a === 3) k = 0.95;
                    else if (a === 2) k = v > 0.15 || lu > 0.3 ? smoothstep(0.13, 0.36, lu + (fe - 0.5) * 0.12) * 0.96 : 0.62 + 0.3 * gr;
                    else k = smoothstep(0.13, 0.42, lu + (fe - 0.5) * 0.14) * 0.9;
                    k *= sch >= 0.5 ? 0.6 + 0.4 * sch : sch * 1.6 * (0.5 + fe);
                    k = Math.min(1, k);
                    const gx = Math.min(kw - 1.001, Math.max(0, x / 16 - 0.5)),
                        x0 = gx | 0,
                        qx = gx - x0,
                        j = (g0 * kw + x0) * 3;
                    for (let c = 0; c < 3; c++)
                        L[c] =
                            (light[j + c] * (1 - qx) + light[j + 3 + c] * qx) * (1 - qy) +
                            (light[j + kw * 3 + c] * (1 - qx) + light[j + kw * 3 + 3 + c] * qx) * qy;
                    const mi = (L[0] + L[1] + L[2]) / 3,
                        e = (a === 3 ? 0.94 + lu * 0.2 : a === 5 ? 0.84 + lu * 0.6 : 0.78 + Math.min(0.34, lu * 0.42)) * (0.95 + 0.08 * gr);
                    // Some sky light at night, otherwise snow turns black
                    const am = darkness * 0.12,
                        lo = darkness > 0.3 ? 0.4 : 0.08,
                        tn = SNOW_TONE[z.phase],
                        mm = mi * (1 - lo);
                    r += ((mm * tn[0] + L[0] * lo + am * 0.8) * 238 * e - r) * k;
                    g += ((mm * tn[1] + L[1] * lo + am) * 243 * e - g) * k;
                    b += ((mm * tn[2] + L[2] * lo + am * 1.25) * 252 * e - b) * k;
                }
                if (tr) {
                    // overcast light: less colour, softer highlights
                    const l = 0.3 * r + 0.59 * g + 0.11 * b,
                        s = tr * 0.38,
                        hi = 1 - tr * (0.2 + 0.14 * smoothstep(90, 230, l)) * (1 - darkness * 0.6) * (1 - 0.75 * sn);
                    r = (r + (l * 0.97 - r) * s) * hi;
                    g = (g + (l - g) * s) * hi;
                    b = (b + (l * 1.05 - b) * s) * hi;
                }
                p[q] = r;
                p[q + 1] = g;
                p[q + 2] = b;
            }
        }
        const c = createCanvas(doc, w, h);
        c.getContext("2d").putImageData(frame, 0, 0);
        return c;
    };

    /* Cloud layer made of several noise octaves, seamless horizontally */
    const cloudLayer = (doc, amount, seed, bright, shade, foggy) => {
        const w = 768,
            h = 256,
            o = [
                [4, 0.5],
                [8, 0.26],
                [16, 0.13],
                [32, 0.07],
                [64, 0.04],
            ].map(([n, g], i) => [noise(w, h, n, seed + i * 131), g]);
        const c = createCanvas(doc, w, h),
            k = c.getContext("2d"),
            d = k.createImageData(w, h),
            D = new Float32Array(w * h);
        for (let i = 0; i < D.length; i++) {
            let v = 0;
            for (const [a, g] of o) v += a[i] * g;
            D[i] = v;
        }
        const s = 0.7 - amount * 0.42;
        for (let y = 0, i = 0; y < h; y++)
            for (let x = 0; x < w; x++, i++) {
                const v = D[i],
                    a = smoothstep(s, s + 0.17, v),
                    bottom = D[Math.max(0, y - 9) * w + x],
                    li = Math.max(0, Math.min(1, 0.62 + (v - bottom) * 3.6 - (v - s) * 0.75)),
                    q = i * 4;
                for (let j = 0; j < 3; j++) d.data[q + j] = shade[j] + (bright[j] - shade[j]) * li;
                d.data[q + 3] = 245 * a * (foggy ? Math.sin((y / h) * 3.14159) : 1 - smoothstep(h * 0.62, h * 0.97, y));
            }
        k.putImageData(d, 0, 0);
        return c;
    };

    /* ---------- Scene ---------- */
    // loadImage(phase) resolves to a photo, getViewport() returns the photo-to-canvas mapping { w, h, s, ox, oy }
    const createScene = (cv, loadImage, getViewport) => {
        const doc = cv.ownerDocument;
        let x = cv.getContext("2d");
        const hv = createCanvas(doc, 8, 8),
            hx = hv.getContext("2d");
        let Z = null,
            M = null,
            photo = null,
            key = "",
            wkey = "",
            W = 0,
            H = 0,
            A = { s: 1, ox: 0, oy: 0 },
            T = null,
            D1 = null,
            D2 = null,
            DN = null,
            dk = null,
            hs = 9,
            flash = 0,
            nextFlash = 0,
            bolt = null,
            run = 0,
            rockets = [],
            overcastSky = null;
        const px = (v) => v * A.s + A.ox,
            py = (v) => v * A.s + A.oy;

        const createParticles = () => {
            const l = CONDITIONS[Z.condition] || {},
                d = Math.max(0.45, W / 1000),
                amount = (n, b) => Array.from({ length: Math.round((n || 0) * d) }, b);
            T = {
                l,
                slant: 0.08 + Z.wind * 0.7,
                rain: amount(l.rain, () => ({
                    x: randomBetween(-0.3, 1.1),
                    y: randomBetween(-1, 1),
                    t: randomBetween(0.6, 1),
                    z: randomBetween(0.68, 0.99),
                })),
                snow: amount(l.snow, () => ({ x: Math.random(), y: Math.random(), t: randomBetween(0.35, 1), p: randomBetween(0, TAU) })),
                hailstones: amount(l.hailstones, () => ({
                    x: Math.random(),
                    y: randomBetween(-1, 0.8),
                    t: randomBetween(0.7, 1),
                    z: randomBetween(0.7, 0.98),
                    h: 0,
                })),
                gusts: l.gusts
                    ? amount(9, () => ({
                          x: randomBetween(-0.6, 1),
                          y: randomBetween(0.1, 0.9),
                          l: randomBetween(0.12, 0.26),
                          v: randomBetween(0.28, 0.5),
                      }))
                    : [],
                leaves:
                    Z.seasonName === "autumn" && Z.strength > 0.4
                        ? amount(7 + Z.wind * 30, () => ({
                              x: Math.random(),
                              y: randomBetween(0.3, 1),
                              t: randomBetween(0.5, 1),
                              p: randomBetween(0, TAU),
                              c: FOLIAGE[(Math.random() * 4) | 0],
                          }))
                        : [],
                stars: Array.from({ length: 90 }, () => ({
                    x: randomBetween(0, BW),
                    y: randomBetween(0, 460),
                    r: randomBetween(0.5, 1.35),
                    p: randomBetween(0, TAU),
                })),
            };
            const n = DARKNESS[Z.phase],
                mix = (a, b) => a.map((v, i) => v + (b[i] - v) * n),
                golden = Z.phase === "afternoon" || Z.phase === "dawn" || Z.phase === "evening",
                tr = l.overcast || 0;
            const bright = mix(
                    tr ? [206, 211, 218] : golden ? [255, 238, 214] : [255, 255, 255],
                    Z.phase === "evening" ? [112, 104, 122] : [66, 76, 98],
                ),
                shade = mix(tr ? [112, 121, 134] : golden ? [176, 160, 166] : [176, 192, 212], [20, 26, 40]);
            const wk = Math.max(
                l.w ? 0.25 : 0,
                Math.min(1, l.w && !tr ? Math.max(0.3, Math.min(0.65, Z.clouds)) : l.w || (Z.clouds > 0.12 ? Z.clouds * 0.45 : 0)),
            );
            D1 = wk ? cloudLayer(doc, wk, 41, bright, shade) : null;
            D2 = wk ? cloudLayer(doc, Math.min(1, wk * 0.92), 907, bright, shade) : null;
            overcastSky = tr;
            DN = l.foggy
                ? cloudLayer(doc, 0.8, 333, n > 0.6 ? [104, 116, 138] : [228, 232, 236], n > 0.6 ? [74, 84, 104] : [202, 208, 215], 1)
                : null;
            nextFlash = flash = 0;
            rockets = [];
        };

        const moon = (a, b, r, p) => {
            hx.save();
            const g = hx.createRadialGradient(a, b, r * 0.8, a, b, r * 4.5);
            g.addColorStop(0, "rgba(200,216,255,.28)");
            g.addColorStop(1, "rgba(200,216,255,0)");
            hx.fillStyle = g;
            hx.fillRect(a - r * 5, b - r * 5, r * 10, r * 10);
            hx.fillStyle = "rgba(170,184,214,.14)";
            hx.beginPath();
            hx.arc(a, b, r, 0, TAU);
            hx.fill();
            const zu = p < 0.5,
                k = Math.cos(p * TAU); // k: 1 new moon, -1 full moon
            hx.fillStyle = "#eef1f7";
            hx.beginPath();
            hx.arc(a, b, r, -Math.PI / 2, Math.PI / 2, !zu);
            hx.ellipse(a, b, Math.abs(k) * r, r, 0, Math.PI / 2, -Math.PI / 2, zu ? k > 0 : k < 0);
            hx.fill();
            hx.restore();
        };

        const drawSky = (dt, t) => {
            const n = DARKNESS[Z.phase],
                l = T.l;
            hx.clearRect(0, 0, W, H);
            if (overcastSky) {
                const g = hx.createLinearGradient(0, py(0), 0, py(520)),
                    f =
                        Z.phase === "evening"
                            ? ["58,64,80", "104,100,108"]
                            : n > 0.9
                              ? ["18,23,34", "34,41,56"]
                              : n
                                ? ["92,100,114", "150,148,150"]
                                : ["122,133,147", "186,193,200"];
                g.addColorStop(0, `rgba(${f[0]},${0.6 + 0.4 * overcastSky})`);
                g.addColorStop(1, `rgba(${f[1]},${0.6 + 0.4 * overcastSky})`);
                hx.fillStyle = g;
                hx.fillRect(0, 0, W, H);
            }
            if (n > 0.6 && !overcastSky) {
                hx.fillStyle = "#eaf2ff";
                for (const q of T.stars) {
                    hx.globalAlpha = (n > 0.9 ? 0.8 : 0.35) * (0.6 + 0.4 * Math.sin(t * 1.3 + q.p));
                    hx.beginPath();
                    hx.arc(px(q.x), py(q.y), q.r, 0, TAU);
                    hx.fill();
                }
                hx.globalAlpha = 1;
            }
            if (n > 0.9 && !overcastSky && Z.moon > 0.04 && Z.moon < 0.96)
                moon(px(1330), Math.max(py(110), H * 0.12), Math.max(9, 26 * A.s), Z.moon);
            if (n < 0.3) {
                const so = Z.sun ? Z.sun : [px(1330), Math.max(py(95), H * 0.1)],
                    k = overcastSky ? 0.16 : l.w ? 0.85 : 1,
                    r = W * 0.24,
                    g = hx.createRadialGradient(so[0], so[1], 0, so[0], so[1], r),
                    c = Z.phase === "afternoon" ? "255,222,160" : "255,244,214";
                for (const [o, d] of [
                    [0, 1],
                    [0.07, 0.96],
                    [0.12, 0.55],
                    [0.3, 0.24],
                    [1, 0],
                ])
                    g.addColorStop(o, `rgba(${o < 0.1 ? "255,253,242" : c},${d * k})`);
                hx.fillStyle = g;
                hx.fillRect(so[0] - r, so[1] - r, 2 * r, 2 * r);
            }
            if (D1)
                for (const [d, v, br, a, o, ho] of [
                    [D2, 0.0016, 1.25, 0.75, 0, 0.7],
                    [D1, 0.003, 1.9, 0.95, 0.3, 0.66],
                ]) {
                    const b = BW * br * A.s,
                        hh = 941 * ho * A.s,
                        of = ((t * v * (1 + Z.wind * 5) + o) % 1) * b;
                    hx.globalAlpha = a;
                    for (let i = -1; i < 2; i++) {
                        const l0 = Math.round(px(0) + of + i * b),
                            l1 = Math.round(px(0) + of + (i + 1) * b);
                        if (l0 < W && l1 > 0) hx.drawImage(d, l0, py(-10), l1 - l0, hh);
                    }
                    hx.globalAlpha = 1;
                }
            if (bolt && flash > 0.25) {
                hx.strokeStyle = `rgba(235,242,255,${Math.min(1, flash * 1.3)})`;
                hx.lineWidth = Math.max(1.5, W / 520);
                hx.shadowColor = "#a9c6ff";
                hx.shadowBlur = 12;
                hx.beginPath();
                bolt.forEach(([a, b], i) => hx[i ? "lineTo" : "moveTo"](a, b));
                hx.stroke();
                hx.shadowBlur = 0;
            }
            if (Z.decor === "new-year" && n > 0.6) fireworks(dt);
            hx.globalCompositeOperation = "destination-in";
            const [a, b] = PHOTO_OFFSET[Z.phase];
            hx.drawImage(M.skyMask, px(a), py(b), BW * A.s, BH * A.s);
            hx.globalCompositeOperation = "source-over";
        };

        const fireworks = (dt) => {
            if (rockets.length < 3 && Math.random() < dt * 1.3) {
                const c = ["255,196,84", "255,92,190", "41,216,255", "125,255,170", "255,240,210"][(Math.random() * 5) | 0];
                rockets.push({
                    x: randomBetween(0.05, 0.95) * W,
                    y: randomBetween(0.08, 0.32) * H,
                    r: randomBetween(0.06, 0.12) * W,
                    a: 0,
                    c,
                    n: Math.round(randomBetween(18, 30)),
                    d: randomBetween(0, 1),
                });
            }
            rockets = rockets.filter((r) => (r.a += dt / 2.4) < 1);
            for (const r of rockets) {
                const e = 1 - (1 - r.a) ** 3;
                hx.lineCap = "round";
                hx.lineWidth = Math.max(1, W / 800);
                for (let i = 0; i < r.n; i++) {
                    const w = ((i + r.d) / r.n) * TAU,
                        k = 0.7 + (0.3 * ((i * 7) % 5)) / 4,
                        f = r.a * r.a * r.r * 0.35;
                    hx.strokeStyle = `rgba(${r.c},${(1 - r.a) * 0.85})`;
                    hx.beginPath();
                    hx.moveTo(r.x + Math.cos(w) * r.r * e * k * 0.72, r.y + Math.sin(w) * r.r * e * k * 0.72 + f * 0.7);
                    hx.lineTo(r.x + Math.cos(w) * r.r * e * k, r.y + Math.sin(w) * r.r * e * k + f);
                    hx.stroke();
                }
            }
        };

        /* ---------- Holiday decoration, in photo coordinates ---------- */
        const glow = (a, b, r, c, k) => {
            const R = r * (3 + 2 * k),
                g = x.createRadialGradient(a, b, 0, a, b, R);
            g.addColorStop(0, `rgba(${c},${0.55 + 0.4 * k})`);
            g.addColorStop(0.22, `rgba(${c},${0.35 * k + 0.1})`);
            g.addColorStop(1, `rgba(${c},0)`);
            x.fillStyle = g;
            x.fillRect(a - R, b - R, 2 * R, 2 * R);
            x.fillStyle = "#fff6dc";
            x.beginPath();
            x.arc(a, b, r * 0.55, 0, TAU);
            x.fill();
        };
        const lightChain = (pk, spacing, t, k, colors) => {
            let i = 0;
            for (let j = 0; j < pk.length - 1; j++) {
                const [a, b] = pk[j],
                    [c, d] = pk[j + 1],
                    n = Math.round(Math.hypot(c - a, d - b) / spacing);
                for (let m = 0; m < n; m++, i++) {
                    const q = m / n,
                        u = 0.78 + 0.22 * Math.sin(t * 0.8 + i * 1.7);
                    glow(a + (c - a) * q, b + (d - b) * q + 3 * Math.sin(m * 1.3), 4.2, colors[i % colors.length], k * u);
                }
            }
        };
        const oval = (a, b, r, s, c, w = 0) => {
            x.fillStyle = c;
            x.beginPath();
            x.ellipse(a, b, r, s, w, 0, TAU);
            x.fill();
        };
        const parcel = (a, b, w, h, c, d) => {
            x.fillStyle = c;
            x.fillRect(a, b - h, w, h);
            x.fillStyle = "rgba(0,0,0,.18)";
            x.fillRect(a + w * 0.72, b - h, w * 0.28, h);
            x.fillStyle = d;
            x.fillRect(a + w * 0.42, b - h, w * 0.16, h);
            oval(a + w * 0.36, b - h - 3, w * 0.15, 4, d, 0.5);
            oval(a + w * 0.64, b - h - 3, w * 0.15, 4, d, -0.5);
        };
        const shadow = (a, b, r) => oval(a, b, r, r * 0.22, "rgba(0,0,0,.32)");
        const wreath = (a, b, r) => {
            x.lineWidth = r * 0.42;
            x.strokeStyle = "#1f4a2b";
            x.beginPath();
            x.arc(a, b, r, 0, TAU);
            x.stroke();
            x.lineWidth = r * 0.14;
            x.strokeStyle = "#3b7a45";
            x.setLineDash([3, 4]);
            x.beginPath();
            x.arc(a, b, r * 1.08, 0, TAU);
            x.stroke();
            x.setLineDash([]);
            for (let i = 0; i < 7; i++) oval(a + Math.cos(i * 0.9) * r, b + Math.sin(i * 0.9) * r, r * 0.11, r * 0.11, "#d23b3b");
            oval(a - r * 0.28, b + r, r * 0.3, r * 0.17, "#c62828", -0.5);
            oval(a + r * 0.28, b + r, r * 0.3, r * 0.17, "#c62828", 0.5);
        };
        const tree = (a, top, bottom, br, t, k) => {
            let i = 0;
            for (let y = top + 14; y < bottom; y += 17) {
                const w = ((y - top) / (bottom - top)) * br,
                    n = Math.max(1, Math.round(w / 11));
                for (let m = 0; m <= n; m++, i++)
                    glow(
                        a - w + (2 * w * m) / n + (((i * 37) % 9) - 4),
                        y + (((i * 53) % 11) - 5) + 7 * Math.abs(m / n - 0.5),
                        3.4,
                        "255,206,120",
                        k * (0.72 + 0.28 * Math.sin(t + i * 2.1)),
                    );
            }
            glow(a, top - 2, 7, "255,226,130", Math.max(0.6, k));
        };
        const egg = (a, b, r, c, d) => {
            shadow(a, b + r * 1.05, r);
            x.save();
            x.translate(a, b);
            x.rotate((((a * 7) % 10) - 5) / 14);
            x.beginPath();
            x.ellipse(0, 0, r * 0.78, r, 0, 0, TAU);
            x.clip();
            x.fillStyle = c;
            x.fillRect(-r, -r, 2 * r, 2 * r);
            x.strokeStyle = d;
            x.lineWidth = r * 0.2;
            for (const y of [-0.35, 0.2]) {
                x.beginPath();
                for (let i = -4; i <= 4; i++) x[i > -4 ? "lineTo" : "moveTo"]((i * r) / 4, y * r + (i % 2 ? r * 0.1 : -r * 0.1));
                x.stroke();
            }
            const g = x.createRadialGradient(-r * 0.3, -r * 0.4, 0, 0, 0, r * 1.2);
            g.addColorStop(0, "rgba(255,255,255,.55)");
            g.addColorStop(0.5, "rgba(255,255,255,0)");
            g.addColorStop(1, "rgba(0,0,0,.35)");
            x.fillStyle = g;
            x.fillRect(-r, -r, 2 * r, 2 * r);
            x.restore();
        };
        const rabbit = (a, b, s) => {
            shadow(a, b, 26 * s);
            const c = "#8a6a4c",
                h = "#a98664";
            oval(a, b - 17 * s, 20 * s, 18 * s, c);
            oval(a + 15 * s, b - 38 * s, 11 * s, 10 * s, h);
            oval(a + 9 * s, b - 58 * s, 4 * s, 14 * s, c, -0.2);
            oval(a + 17 * s, b - 59 * s, 4 * s, 14 * s, h, 0.1);
            oval(a - 19 * s, b - 12 * s, 6 * s, 6 * s, "#efe6da");
            oval(a + 19 * s, b - 40 * s, 1.7 * s, 1.7 * s, "#17110c");
            oval(a + 8 * s, b - 4 * s, 12 * s, 5 * s, h);
        };
        const pumpkin = (a, b, r) => {
            shadow(a, b, r * 1.2);
            for (const [o, c] of [
                [-0.62, "#b9540f"],
                [0.62, "#b9540f"],
                [-0.32, "#d96a14"],
                [0.32, "#d96a14"],
                [0, "#ea7d1e"],
            ])
                oval(a + o * r, b - r * 0.78, r * 0.46, r * 0.8, c);
            x.fillStyle = "#4d6b2a";
            x.fillRect(a - r * 0.09, b - r * 1.85, r * 0.2, r * 0.35);
        };
        const pumpkinFace = (a, b, r, k, t) => {
            const f = k > 0.3 ? `rgba(255,${(200 + 25 * Math.sin(t * 5 + a)) | 0},90,1)` : "#3a1a06";
            if (k > 0.3) glow(a, b - r * 0.75, r * 0.42, "255,160,50", k * 0.8);
            x.fillStyle = f;
            x.beginPath();
            for (const s of [-1, 1]) {
                x.moveTo(a + s * r * 0.2, b - r * 0.9);
                x.lineTo(a + s * r * 0.52, b - r * 0.9);
                x.lineTo(a + s * r * 0.36, b - r * 1.2);
            }
            x.moveTo(a - r * 0.55, b - r * 0.62);
            x.lineTo(a - r * 0.25, b - r * 0.5);
            x.lineTo(a - r * 0.1, b - r * 0.62);
            x.lineTo(a + r * 0.1, b - r * 0.5);
            x.lineTo(a + r * 0.28, b - r * 0.62);
            x.lineTo(a + r * 0.55, b - r * 0.62);
            x.quadraticCurveTo(a, b - r * 0.02, a - r * 0.55, b - r * 0.62);
            x.fill();
        };
        const boot = (a, b, s) => {
            shadow(a + 6 * s, b, 26 * s);
            x.fillStyle = "#b71c1c";
            x.beginPath();
            x.moveTo(a - 12 * s, b - 48 * s);
            x.lineTo(a + 11 * s, b - 48 * s);
            x.lineTo(a + 11 * s, b - 20 * s);
            x.quadraticCurveTo(a + 33 * s, b - 18 * s, a + 32 * s, b - 3 * s);
            x.lineTo(a + 32 * s, b);
            x.lineTo(a - 13 * s, b);
            x.fill();
            x.fillStyle = "rgba(255,255,255,.16)";
            x.fillRect(a - 9 * s, b - 42 * s, 5 * s, 34 * s);
            x.fillStyle = "#3a0d0d";
            x.fillRect(a - 13 * s, b - 4 * s, 45 * s, 4 * s);
            oval(a - 7 * s, b - 58 * s, 7 * s, 8 * s, "#c98a3c");
            oval(a + 5 * s, b - 60 * s, 7 * s, 7 * s, "#c62828");
            x.strokeStyle = "#f7f2ea";
            x.lineWidth = 4 * s;
            x.beginPath();
            x.moveTo(a + 11 * s, b - 52 * s);
            x.lineTo(a + 13 * s, b - 72 * s);
            x.arc(a + 19 * s, b - 72 * s, 6 * s, Math.PI, 0);
            x.stroke();
            x.fillStyle = "#f4f1ec";
            x.beginPath();
            x.roundRect ? x.roundRect(a - 16 * s, b - 56 * s, 31 * s, 12 * s, 6 * s) : x.rect(a - 16 * s, b - 56 * s, 31 * s, 12 * s);
            x.fill();
        };
        const usePhotoCoordinates = (k) => {
            const [ox, oy] = PHOTO_OFFSET[Z.phase];
            k.setTransform(A.s, 0, 0, A.s, A.ox + ox * A.s, A.oy + oy * A.s);
        };
        const hasLights = (d) => d === "advent" || d === "christmas" || d === "st-nicholas" || d === "new-year" || d === "lights";
        // Objects that do not move are drawn once and matched to the daylight
        const drawStaticDecor = () => {
            const d = Z.decor;
            dk = null;
            if (!d) return;
            const n = DARKNESS[Z.phase];
            dk = createCanvas(doc, W, H);
            const previousContext = x;
            x = dk.getContext("2d");
            usePhotoCoordinates(x);
            if (hasLights(d)) wreath(677, 560, 19);
            if (d === "christmas") {
                parcel(560, 700, 34, 27, "#1f7a4a", "#f3d27a");
                parcel(601, 702, 26, 19, "#b3261e", "#f5efe2");
                parcel(536, 703, 22, 17, "#27508f", "#e8edf6");
            }
            if (d === "st-nicholas") {
                boot(576, 703, 0.95);
                boot(622, 705, 0.78);
            }
            if (d === "easter") {
                rabbit(585, 903, 0.95);
                for (const e of [
                    [528, 902, 12, "#ff8fb8", "#fff3b0"],
                    [648, 908, 12, "#6ec6ff", "#ffffff"],
                    [300, 893, 14, "#ffd54f", "#ff7043"],
                    [340, 901, 13, "#81d68b", "#ffffff"],
                    [266, 905, 13, "#b79cf0", "#ffe082"],
                    [1236, 772, 9, "#4dd0c4", "#fffde7"],
                    [1262, 776, 8, "#ff8a65", "#fff8e1"],
                ])
                    egg(...e);
            }
            if (d === "halloween") for (const k of PUMPKINS) pumpkin(...k);
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.globalCompositeOperation = "source-atop";
            x.fillStyle = `rgba(6,12,28,${0.6 * n + 0.15 * (T.l.overcast || 0) * (1 - n)})`;
            x.fillRect(0, 0, W, H);
            x = previousContext;
        };
        const PUMPKINS = [
            [560, 702, 22],
            [608, 704, 15],
            [395, 878, 24],
        ];
        const decor = (t) => {
            const d = Z.decor;
            if (!d) return;
            if (dk) x.drawImage(dk, 0, 0);
            const n = DARKNESS[Z.phase],
                k = Math.max(n, 0.22 + 0.35 * (T.l.overcast || 0));
            x.save();
            usePhotoCoordinates(x);
            if (hasLights(d)) {
                lightChain(
                    [
                        [408, 492],
                        [622, 250],
                        [852, 462],
                    ],
                    21,
                    t,
                    k,
                    ["255,196,104"],
                );
                lightChain(
                    [
                        [866, 470],
                        [1400, 502],
                    ],
                    23,
                    t,
                    k,
                    ["255,196,104"],
                );
                if (d === "christmas" || d === "new-year" || d === "lights") tree(1522, 582, 676, 27, t, k);
            }
            if (d === "halloween") for (const q of PUMPKINS) pumpkinFace(...q, n, t);
            x.restore();
        };

        const draw = (dt, t) => {
            const { l, slant } = T;
            x.setTransform(1, 0, 0, 1, 0, 0);
            x.drawImage(photo, px(0), py(0), BW * A.s, BH * A.s);
            hs += dt;
            if (hs > (Z.decor === "new-year" ? 0.06 : 0.15) || flash > 0) {
                drawSky(hs > 5 ? 0 : hs, t);
                hs = 0;
            }
            x.drawImage(hv, 0, 0);
            decor(t);
            const n = DARKNESS[Z.phase] > 0.6;
            if (l.foggy) {
                for (let i = 0; i < 3; i++) {
                    const b = BW * (1.5 + i * 0.4) * A.s,
                        of = ((((t * 0.004 * (i % 2 ? -1 : 1) + i * 0.37) % 1) + 1) % 1) * b;
                    x.globalAlpha = n ? 0.3 : 0.55;
                    for (let j = -1; j < 2; j++) x.drawImage(DN, px(0) + of + j * b, py(330 + i * 110), b + 1, 420 * A.s);
                }
                x.globalAlpha = 1;
                const g = x.createLinearGradient(0, py(250), 0, py(941));
                g.addColorStop(0, n ? "rgba(96,108,130,.42)" : "rgba(214,220,226,.5)");
                g.addColorStop(1, n ? "rgba(70,80,100,.12)" : "rgba(214,220,226,.12)");
                x.fillStyle = g;
                x.fillRect(0, 0, W, H);
            }
            if (T.rain.length) {
                x.strokeStyle = n ? "rgba(176,204,240,.42)" : "rgba(232,241,250,.6)";
                x.lineWidth = Math.max(0.9, W / 900);
                x.beginPath();
                for (const r of T.rain) {
                    const v = 1.5 * r.t * dt;
                    r.y += v;
                    r.x += (v * slant * H) / W;
                    if (r.y > r.z) {
                        if (r.z > 0.74) {
                            const a = r.x * W,
                                b = r.z * H;
                            x.moveTo(a + 3.5, b);
                            x.ellipse(a, b, 3.5, 1.3, 0, 0, TAU);
                        }
                        r.y = randomBetween(-0.3, 0);
                        r.x = randomBetween(-slant * 0.6, 1);
                    }
                    const q = 0.045 * r.t * H;
                    x.moveTo(r.x * W, r.y * H);
                    x.lineTo(r.x * W - q * slant, r.y * H - q);
                }
                x.stroke();
            }
            if (T.snow.length) {
                x.fillStyle = n ? "rgba(232,240,255,.8)" : "rgba(255,255,255,.95)";
                x.beginPath();
                for (const f of T.snow) {
                    f.y += 0.085 * f.t * dt;
                    f.x += (Math.sin(t * 0.9 + f.p) * 0.012 + Z.wind * 0.12) * f.t * dt;
                    if (f.y > 1.02) {
                        f.y = -0.02;
                        f.x = Math.random();
                    }
                    if (f.x > 1.02) f.x = -0.02;
                    const r = Math.max(0.7, 2.5 * f.t * Math.max(0.6, W / 1000));
                    x.moveTo(f.x * W + r, f.y * H);
                    x.arc(f.x * W, f.y * H, r, 0, TAU);
                }
                x.fill();
            }
            if (T.hailstones.length) {
                x.fillStyle = "rgba(236,244,255,.92)";
                x.beginPath();
                for (const h of T.hailstones) {
                    if (h.h) {
                        h.h -= dt * 3;
                        if (h.h <= 0) {
                            h.h = 0;
                            h.y = randomBetween(-0.4, 0);
                            h.x = Math.random();
                        }
                    } else {
                        h.y += 1.7 * h.t * dt;
                        if (h.y > h.z) {
                            h.y = h.z;
                            h.h = 1;
                        }
                    }
                    const b = h.h ? Math.sin(h.h * 3.14) * H * 0.03 : 0,
                        r = Math.max(1.1, (2.1 * h.t * W) / 1000);
                    x.moveTo(h.x * W + r, h.y * H - b);
                    x.arc(h.x * W, h.y * H - b, r, 0, TAU);
                }
                x.fill();
            }
            for (const b of T.leaves) {
                b.y += 0.06 * b.t * dt;
                b.x += (Math.sin(t * 1.4 + b.p) * 0.03 + 0.01 + Z.wind * 0.3) * dt;
                if (b.y > 1.02) {
                    b.y = randomBetween(0.25, 0.5);
                    b.x = Math.random();
                }
                if (b.x > 1.02) b.x = -0.02;
                const g = 1 - DARKNESS[Z.phase] * 0.75;
                x.save();
                x.translate(b.x * W, b.y * H);
                x.rotate(t * b.t + b.p);
                x.fillStyle = `rgb(${b.c.map((v) => (v * g) | 0)})`;
                x.beginPath();
                x.ellipse(
                    0,
                    0,
                    Math.max(1.8, (4.6 * b.t * W) / 1000),
                    Math.max(0.8, (2.4 * b.t * Math.abs(Math.sin(t * 2 + b.p)) * W) / 1000),
                    0,
                    0,
                    TAU,
                );
                x.fill();
                x.restore();
            }
            for (const b of T.gusts) {
                b.x += b.v * dt;
                if (b.x > 1.05) {
                    b.x = -b.l - randomBetween(0, 0.5);
                    b.y = randomBetween(0.08, 0.9);
                }
                const a = b.x * W,
                    e = (b.x + b.l) * W,
                    y = b.y * H,
                    w = Math.sin(t * 2 + b.y * 9) * H * 0.012,
                    g = x.createLinearGradient(a, 0, e, 0);
                g.addColorStop(0, "rgba(225,236,250,0)");
                g.addColorStop(0.7, "rgba(225,236,250,.4)");
                g.addColorStop(1, "rgba(225,236,250,0)");
                x.strokeStyle = g;
                x.lineWidth = Math.max(1, W / 700);
                x.beginPath();
                x.moveTo(a, y);
                x.bezierCurveTo(a + (e - a) * 0.35, y - w, a + (e - a) * 0.7, y + w, e, y - w * 0.4);
                x.stroke();
            }
            if (l.flash) {
                if (!nextFlash) nextFlash = t + randomBetween(2, 6);
                if (t > nextFlash) {
                    flash = 1;
                    nextFlash = t + randomBetween(8, 18);
                    let a = randomBetween(0.1, 0.9) * W,
                        b = 0;
                    bolt = [[a, b]];
                    while (b < H * 0.45) {
                        a += randomBetween(-0.028, 0.028) * W;
                        b += randomBetween(0.035, 0.07) * H;
                        bolt.push([a, b]);
                    }
                }
                if (flash > 0) {
                    x.fillStyle = `rgba(205,220,255,${0.2 * flash})`;
                    x.fillRect(0, 0, W, H);
                    flash = Math.max(0, flash - dt * 1.7);
                }
            }
        };

        return {
            // state: phase, season, strength, snow, frost, condition, clouds, wind, moon, decor
            update: async (z) => {
                const nr = ++run,
                    a = getViewport();
                if (!a || a.w < 40) return false;
                const f = a.w * (doc.defaultView.devicePixelRatio || 1) > 900 ? 1 : 0.5,
                    noonPhoto = await loadImage("noon"),
                    raw = await loadImage(z.phase);
                if (nr !== run) return false;
                const w = Math.round(BW * f),
                    h = Math.round(BH * f),
                    tr = (CONDITIONS[z.condition] || {}).overcast || 0,
                    k = [w, z.phase, z.seasonName, z.strength.toFixed(1), z.snow.toFixed(1), z.frost.toFixed(1), tr].join();
                if (!M || M.w !== w) M = buildMasks(doc, noonPhoto, w, h);
                if (k !== key) {
                    photo = recolorPhoto(doc, raw, M, { ...z, overcast: tr });
                    key = k;
                }
                Z = z;
                Z.sun = a.sun || null;
                A = a;
                if (cv.width !== a.w || cv.height !== a.h) {
                    cv.width = hv.width = W = a.w;
                    cv.height = hv.height = H = a.h;
                    wkey = "";
                }
                const wk = [z.phase, z.condition, z.wind.toFixed(1), z.clouds.toFixed(1), z.seasonName, z.strength.toFixed(1)].join();
                if (wk !== wkey) {
                    wkey = wk;
                    createParticles();
                }
                drawStaticDecor();
                hs = 9;
                draw(0, Z.t0 || 1);
                return true;
            },
            frame: (dt, t) => {
                if (photo && T) draw(dt, t);
            },
            frameDelay: () =>
                T &&
                (T.rain.length ||
                    T.snow.length ||
                    T.hailstones.length ||
                    T.gusts.length ||
                    T.leaves.length ||
                    T.l.flash ||
                    (Z.decor === "new-year" && DARKNESS[Z.phase] > 0.6))
                    ? 40
                    : 120,
        };
    };

    /* ---------- Connection to the dashboard ---------- */
    const ENABLED_KEY = "sfml-stats-neon-live-weather";
    const SNOW_KEY = "sfml-stats-neon-snow";
    const PHOTO_PATH = "/api/sfml_stats/static/modern/assets/tomorrow-";
    const CHECK_INTERVAL_MS = 1500;
    const MAX_ERRORS = 5;
    const STAGES = [
        { selector: ".page-home .live-flow-stage", type: "flow" },
        { selector: ".orbit-stage > .orbit-landscape", type: "day" },
    ];
    // Weather badge of the STATS home page
    const BADGE_CONDITIONS = {
        "🌙": "clear-night",
        "☁": "cloudy",
        "🌫": "fog",
        "🧊": "hail",
        "⚡": "lightning",
        "⛈": "lightning-rainy",
        "⛅": "partlycloudy",
        "🌧": "pouring",
        "🌦": "rainy",
        "❄": "snowy",
        "🌨": "snowy-rainy",
        "☀": "sunny",
        "💨": "windy",
        "🌬": "windy-variant",
    };
    const CLOUDS_ONLY = ["cloudy", "partlycloudy", "sunny"];
    const TEXT = {
        de: { label: "Live-Wetter", on: "Live-Wetter einschalten", off: "Live-Wetter ausschalten" },
        en: { label: "Live weather", on: "Turn on live weather", off: "Turn off live weather" },
        pl: { label: "Pogoda na żywo", on: "Włącz pogodę na żywo", off: "Wyłącz pogodę na żywo" },
    };
    const text = TEXT[window.SFMLI18n?.current] || TEXT.en;
    const isEnabled = () => localStorage.getItem(ENABLED_KEY) === "on";

    function homeAssistant() {
        try {
            return window.parent.document.querySelector("home-assistant")?.hass || null;
        } catch (_error) {
            return null;
        }
    }

    // Fallen snow stays as long as it is cold, also after the snowfall has ended.
    function snowCover(condition, temperature) {
        let saved = { time: Date.now(), cover: 0 };
        try {
            saved = JSON.parse(localStorage.getItem(SNOW_KEY)) || saved;
        } catch (_error) {
            /* start without snow */
        }
        const hours = Math.min(48, (Date.now() - saved.time) / 36e5);
        let cover = saved.cover;
        if (condition === "snowy" && temperature < 2) cover = Math.max(0.6, Math.min(1, cover + hours * 0.25));
        else if (temperature > 1) cover = Math.max(0, cover - hours * 0.06 * temperature);
        else if (condition === "snowy-rainy") cover = Math.max(0.3, cover);
        localStorage.setItem(SNOW_KEY, JSON.stringify({ time: Date.now(), cover }));
        return Math.round(cover * 5) / 5;
    }

    function currentState() {
        const hass = homeAssistant();
        const states = hass?.states || {};
        const ids = Object.keys(states).filter((id) => id.startsWith("weather.") && CONDITIONS[states[id].state]);
        const entity = states[ids.find((id) => id.includes("weather_fusion")) || ids[0]];
        const attributes = entity?.attributes || {};
        const badge = document.querySelector(".page-home .clouds-badge .badge-icon");
        const shown = badge && BADGE_CONDITIONS[badge.textContent.replace(/\uFE0F/g, "").trim()];
        const now = new Date();
        const phase = dayPhase(now, hass?.config?.latitude ?? 51, hass?.config?.longitude ?? 10);
        const temperature = Number(attributes.temperature ?? 10);
        const [name, strength] = season(now);
        const windSpeed = (Number(attributes.wind_speed) || 0) * (attributes.wind_speed_unit === "m/s" ? 3.6 : 1);
        let condition = shown && !CLOUDS_ONLY.includes(shown) ? shown : entity?.state || shown || "sunny";
        if (condition === "clear-night" && phase !== "night") condition = "sunny";
        return {
            phase,
            condition,
            strength,
            seasonName: name,
            snow: snowCover(condition, temperature),
            frost: temperature <= 0 && phase !== "noon" ? 1 : 0,
            clouds: Number(attributes.cloud_coverage ?? 40) / 100,
            wind: Math.min(1, windSpeed / 60),
            moon: moonPhase(now),
            decor: holiday(now),
        };
    }

    function createStage(host, type) {
        const container = type === "flow" ? host : host.parentElement;
        const canvas = document.createElement("canvas");
        canvas.className = "neon-landscape";
        canvas.setAttribute("aria-hidden", "true");
        host.prepend(canvas);

        const photos = {};
        const loadImage = (phase) => {
            photos[phase] ||= new Promise((resolve, reject) => {
                const image = new Image();
                image.onload = () => resolve(image);
                image.onerror = () => {
                    delete photos[phase];
                    reject(new Error(`photo ${phase} not available`));
                };
                image.src = `${PHOTO_PATH}${phase}-v1.webp`;
            });
            return photos[phase];
        };

        // Maps photo coordinates to the canvas, matching the original picture of the page.
        const getViewport = () => {
            const box = host.getBoundingClientRect();
            if (box.width < 40) return null;
            const scale = Math.min(window.devicePixelRatio || 1, 1.5, 1600 / box.width);
            let view = [0, 0, BW, BH];
            let target = box;
            let sun = null;
            if (type === "flow") {
                const svg = host.querySelector(".live-flow-scene");
                if (!svg) return null;
                view = (svg.getAttribute("viewBox") || view.join(" ")).split(" ").map(Number);
                target = svg.getBoundingClientRect();
            } else {
                const marker = container.querySelector(".orbit-day-sun")?.getBoundingClientRect();
                if (marker?.width)
                    sun = [(marker.left + marker.width / 2 - box.left) * scale, (marker.top + marker.height / 2 - box.top) * scale];
            }
            const [left, top, width, height] = view;
            const s = Math.max(target.width / width, target.height / height) * scale;
            return {
                w: Math.round(box.width * scale),
                h: Math.round(box.height * scale),
                s,
                ox: (target.left - box.left + target.width / 2) * scale - (left + width / 2) * s,
                oy: (target.top - box.top) * scale + (target.height * scale - height * s) * (type === "flow" ? 0.5 : 0.55) - top * s,
                sun,
            };
        };

        const scene = createScene(canvas, loadImage, getViewport);
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let drawnKey = "";
        let ready = false;
        let visible = true;
        let running = false;
        let lastFrame = 0;
        let errors = 0;

        const mayAnimate = () => host.isConnected && ready && isEnabled() && visible && !document.hidden && !reducedMotion.matches;
        const animate = (time) => {
            if (!mayAnimate()) {
                running = false;
                return;
            }
            requestAnimationFrame(animate);
            if (time - lastFrame < scene.frameDelay()) return;
            const elapsed = Math.min(0.15, (time - lastFrame) / 1000);
            lastFrame = time;
            scene.frame(elapsed, time / 1000);
        };

        const button = document.createElement("button");
        button.type = "button";
        button.className = "neon-landscape-toggle";
        button.append(document.createElement("i"), text.label);
        button.addEventListener("click", () => {
            localStorage.setItem(ENABLED_KEY, isEnabled() ? "off" : "on");
            errors = 0;
            refresh();
        });
        container.querySelector(":scope > .neon-landscape-toggle")?.remove();
        container.append(button);

        async function refresh() {
            const enabled = isEnabled();
            button.title = enabled ? text.off : text.on;
            if (button.getAttribute("aria-pressed") !== String(enabled)) button.setAttribute("aria-pressed", String(enabled));
            if (!enabled || errors >= MAX_ERRORS) {
                host.classList.remove("neon-landscape-on");
                drawnKey = "";
                ready = false;
                return;
            }
            const viewport = getViewport();
            if (!viewport) return;
            const state = currentState();
            const key = JSON.stringify([
                { ...state, clouds: state.clouds.toFixed(1), wind: state.wind.toFixed(1), moon: state.moon.toFixed(2) },
                viewport.w,
                viewport.h,
                viewport.s.toFixed(3),
                viewport.sun?.map((value) => Math.floor(value / 6)),
            ]);
            if (key !== drawnKey) {
                drawnKey = key;
                try {
                    if (await scene.update({ ...state, t0: performance.now() / 1000 })) {
                        if (!isEnabled()) return;
                        ready = true;
                        host.classList.add("neon-landscape-on");
                    } else {
                        drawnKey = "";
                    }
                } catch (error) {
                    errors += 1;
                    drawnKey = "";
                    host.classList.remove("neon-landscape-on");
                    console.warn("[SFML] Neon live weather failed", error);
                    return;
                }
            }
            if (!running && mayAnimate()) {
                running = true;
                lastFrame = performance.now();
                requestAnimationFrame(animate);
            }
        }

        const observer = new IntersectionObserver((entries) => {
            if (!host.isConnected) {
                observer.disconnect();
                return;
            }
            visible = entries[entries.length - 1].isIntersecting;
            if (visible) refresh();
        });
        observer.observe(host);
        return refresh;
    }

    const stages = new WeakMap();
    let started = false;

    function check() {
        if (document.hidden) return;
        for (const { selector, type } of STAGES) {
            const host = document.querySelector(selector);
            if (!host) continue;
            if (!stages.has(host)) stages.set(host, createStage(host, type));
            stages.get(host)();
        }
    }

    // Called by neon.js, so this file stays idle in every other appearance.
    function start() {
        if (started) return;
        started = true;
        check();
        setInterval(check, CHECK_INTERVAL_MS);
    }

    window.SfmlNeonLandscape = { start };
})();
