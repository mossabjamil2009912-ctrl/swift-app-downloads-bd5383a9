// Pure functions from published ACTES CRM QuoteBuilder-CJ7GWUxo.js.
// Parameters always come from the live catalog; no UI or remote execution.
const U = {}; const Ke = {};
const et = (e,t) => Math.floor((e === "hv" ? t.vmaxHV : e ? t.vmaxThree : t.vmaxSingle)/(t.panelVoc*t.coldFactor));
function Je(e, t = Ke) {
    let n = 0,
        r = 0,
        i = 0,
        a = 0;
    // The catalog can add devices; preserve the same arithmetic for every live device.
    for (let o of Object.keys(t.devices)) {
        let s = Math.max(0, Math.floor(e.counts[o] ?? 0));
        if (!s) continue;
        let c = t.devices[o],
            l = Math.min(24, Math.max(0, e.hours?.[o] ?? c.hours));
        n += s * c.peak, i += s * c.standby, a += s * c.avg, r += s * (c.avg * l + c.standby * (24 - l))
    }
    let o = Math.max(0, e.extraKw),
        s = Math.min(24, Math.max(0, e.outageHours));
    n += o, r += o * 12;
    let c = e => Math.round(e * 10) / 10,
        l = e.goal === `full` ? r : e.goal === `partial` ? r * t.partialShare : 0,
        u = (e.goal === `full` ? a + o : i) * s,
        d = l > 0 ? u / l * 100 : 70,
        f = d >= 60 ? 70 : d >= 40 ? 50 : 30;
    return {
        peakKw: c(n),
        inverterKw: c(n * t.safety),
        dailyKwh: c(r),
        solarKwh: c(l),
        backupKwh: c(u),
        nightPct: f
    }
}

function Ye(e) {
    let {
        panels: t
    } = e, n = Math.max(1, Math.ceil(e.inverters ?? 1)), r = Math.floor(e.maxPer), i = Math.max(1, Math.ceil(e.minPer ?? 1)), a = e => ({
        per: 0,
        strings: 0,
        lengths: [],
        connections: [],
        valid: !1,
        reason: e
    });
    if (!Number.isInteger(t) || t < 1 || r < i || t < n * i) return a(`لا يوجد توزيع داخل حدود الجهد وعدد الإنفرترات`);
    if (e.equalLengths) {
        let o = e.capacities?.map(e => Math.max(0, Math.floor(e))),
            s = o?.reduce((e, t) => e + t, 0) ?? t;
        for (let a = Math.max(n, Math.ceil(t / r)); a <= Math.min(s * n, Math.floor(t / i)); a++) {
            if (t % a) continue;
            let r = t / a,
                i = Math.ceil(a / n);
            if (i > s || i * r > (e.maxPanelsPerInverter ?? t)) continue;
            let c = [];
            for (let e = 0; e < n; e++) {
                let t = Math.floor(a / n) + +(e < a % n),
                    i = o ?? Array.from({
                        length: t
                    }, () => 1);
                for (let n = 0; n < i.length && t; n++) {
                    let a = Math.min(t, i[n] ?? 0);
                    for (let t = 0; t < a; t++) c.push({
                        inverter: e + 1,
                        mppt: n + 1,
                        panels: r
                    });
                    t -= a
                }
            }
            return {
                per: r,
                strings: a,
                lengths: c.map(e => e.panels),
                connections: c,
                valid: !0,
                reason: ``
            }
        }
        return a(`لا يوجد توزيع متساوٍ داخل حدود الإنفرتر`)
    }
    if (!e.capacities) {
        let e = Math.max(n, Math.ceil(t / r)),
            o = Math.floor(t / e),
            s = t % e;
        if (o < i) return a(`جهد الاسترنق أقل من الحد الأدنى للمنظم`);
        let c = Array.from({
            length: e
        }, (e, t) => o + +(t < s));
        return {
            per: Math.max(...c),
            strings: e,
            lengths: c,
            connections: c.map((e, t) => ({
                inverter: t % n + 1,
                mppt: Math.floor(t / n) + 1,
                panels: e
            })),
            valid: !0,
            reason: ``
        }
    }
    let o = e.capacities.map(e => Math.max(0, Math.floor(e))),
        s = o.reduce((e, t) => e + t, 0),
        c = Math.min(t, Math.floor(e.maxPanelsPerInverter ?? t), s * r);
    if (!s || t > c * n) return a(`عدد المداخل أو تيار المنظمات أو قدرة دخل الألواح لا يكفي`);
    let l = new Map;
    for (let e = i; e <= c; e++)
        for (let t = Math.ceil(e / r); t <= Math.min(s, Math.floor(e / i)); t++) {
            let n = Math.floor(e / t),
                r = e % t,
                i = (e, t, r) => {
                    if (!t && !r) return [];
                    if (e >= o.length) return null;
                    let a = o[e] ?? 0,
                        s = o.slice(e + 1).reduce((e, t) => e + t, 0);
                    for (let o of [1, 0]) {
                        let c = Math.min(a, o ? t : r);
                        if (!c || t + r - c > s) continue;
                        let l = i(e + 1, t - (o ? c : 0), r - (o ? 0 : c));
                        if (l) return [...Array.from({
                            length: c
                        }, () => ({
                            mppt: e + 1,
                            panels: n + o
                        })), ...l]
                    }
                    return t + r <= s ? i(e + 1, t, r) : null
                },
                a = i(0, r, t - r);
            if (a) {
                l.set(e, a);
                break
            }
        }
    let u = new Map([
        [0, {
            count: 0,
            balance: 0,
            parts: []
        }]
    ]);
    for (let e = 0; e < n; e++) {
        let r = new Map;
        for (let [a, o] of u)
            for (let [s, u] of l) {
                let l = a + s;
                if (l > t || l + (n - e - 1) * i > t || l + (n - e - 1) * c < t) continue;
                let d = o.count + u.length,
                    f = o.balance + (s - t / n) ** 2,
                    p = r.get(l);
                (!p || d < p.count || d === p.count && f < p.balance) && r.set(l, {
                    count: d,
                    balance: f,
                    parts: [...o.parts, s]
                })
            }
        u = r
    }
    let d = u.get(t);
    if (!d) return a(`لا يوجد توزيع صالح: راجع الجهد والتيار والمداخل أو غيّر الإنفرتر`);
    let f = d.parts.flatMap((e, t) => (l.get(e) ?? []).map(e => ({
            ...e,
            inverter: t + 1
        }))),
        p = f.map(e => e.panels);
    return {
        per: Math.max(...p),
        strings: p.length,
        lengths: p,
        connections: f,
        valid: !0,
        reason: ``
    }
}

function W(e, t, n = 1, r = U, i = ``, a = r.panelW, o = !1) {
    let s = r.pvLimits[i];
    if (!s) return Ye({
        panels: e,
        maxPer: et(t, r),
        inverters: n,
        equalLengths: o
    });
    let c = a === 595,
        l = c ? 51.81 : r.panelVoc,
        u = c ? 43.02 : r.panelVmp,
        d = c ? 13.83 : r.panelImp,
        f = c ? 14.56 : r.panelIsc,
        p = Math.min(et(t, {
            ...r,
            panelVoc: l
        }), Math.floor(s.vdc / (l * r.coldFactor)), Math.floor(s.max / (u * r.vmpColdFactor))),
        m = Math.ceil(s.min / (u * r.vmpHotFactor)),
        h = s.inputs.map((e, t) => Math.min(e, Math.floor((s.amps[t] ?? 0) / d), (s.isc[t] ?? 0) > 0 ? Math.floor((s.isc[t] ?? 0) / f) : e)),
        g = r.pvMax[i] ?? (i === `INV_LIPOWER_1_6K` ? 2 : i === `INV_LIPOWER_6_2K` ? 8.5 : 0),
        _ = {
            panels: e,
            maxPer: p,
            minPer: m,
            inverters: n,
            capacities: h,
            ...g > 0 ? {
                maxPanelsPerInverter: Math.floor(g * 1e3 / a + 1e-9)
            } : {}
        };
    if (t === `hv` || o) {
        let e = Ye({
            ..._,
            equalLengths: !0
        });
        if (e.valid || o) return e
    }
    return Ye(_)
}


var nt = {
        INV_DEYE_30K_3P_HV: {
            min: 160,
            max: 800
        },
        INV_DEYE_50K_3P_HV: {
            min: 160,
            max: 800
        },
        INV_DEYE_80K_3P_HV: {
            min: 160,
            max: 1e3
        },
        INV_DEYE_125K_3P_HV: {
            min: 160,
            max: 1e3
        },
        INV_SOLIS_30K_3P_HV: {
            min: 150,
            max: 800
        },
        INV_SOLIS_50K_3P_HV: {
            min: 150,
            max: 800
        },
        INV_SOLIS_80K_3P_HV: {
            min: 300,
            max: 950
        },
        INV_SOLIS_125K_3P_HV: {
            min: 300,
            max: 950
        }
    },
    rt = {
        BAT_HITHIUM_16K_HV: {
            nom: 51.2,
            max: 58.4
        },
        BAT_PYLON_M1_4_74K: {
            nom: 32,
            max: 36
        },
        BAT_PYLON_M5_15_68K: {
            nom: 64,
            max: 71
        },
        BAT_PYLON_M1D_18K: {
            nom: 57.6,
            max: 65.7
        },
        BAT_PYLON_REEFMAGIC_7_5K: {
            nom: 73.6,
            max: 82.8
        }
    };

function it(e, t) {
    let n = (t ?? []).find(e => /مدى جهد البطارية|فولتية البطاريات|battery.*voltage/i.test(e));
    if (n) {
        let e = n.match(/(\d+(?:\.\d+)?)\s*[-–—~]\s*(\d+(?:\.\d+)?)/);
        if (e) {
            let t = Number(e[1]),
                n = Number(e[2]),
                r = Math.min(t, n),
                i = Math.max(t, n);
            if (r >= 100 && i > r) return {
                min: r,
                max: i
            }
        }
    }
    return e && nt[e] ? nt[e] : null
}

function at(e, t, n = t, r = 1, i = 1 / 0) {
    if (!e || !(t > 0)) return {
        min: r,
        max: i
    };
    let a = Math.ceil(e.min / t - 1e-9),
        o = Math.floor(e.max / (n > 0 ? n : t) + 1e-9),
        s = Math.max(r, a);
    return {
        min: s,
        max: Math.max(s, Math.min(i, o))
    }
}

function ot(e, t, n) {
    let r = Math.max(t, Math.ceil(e)),
        i = Math.max(1, Math.ceil(r / n));
    return Math.floor(r / i) < t && (r = i * t), {
        bat: r,
        racks: i,
        perMin: Math.floor(r / i),
        perMax: Math.ceil(r / i)
    }
}
var st = (e, t = U, n) => {
        if (n) {
            let r = rt.BAT_HITHIUM_16K_HV,
                {
                    min: i,
                    max: a
                } = at(n, r.nom, r.max, t.hvMinBat, t.hvBatPerBcu),
                o = ot(e, i, a),
                s = o.bat % o.racks,
                c = s * +(o.perMax > t.ebcOver) + (o.racks - s) * +(o.perMin > t.ebcOver);
            return {
                bat: o.bat,
                bcu: o.racks,
                ebc: c,
                bdc: o.racks
            }
        }
        let r = Math.max(t.hvMinBat, Math.ceil(e)),
            i = Math.ceil(r / t.hvBatPerBcu),
            a = r - (i - 1) * t.hvBatPerBcu;
        return {
            bat: r,
            bcu: i,
            ebc: (i - 1) * (t.hvBatPerBcu > t.ebcOver) + +(a > t.ebcOver),
            bdc: i
        }
    },
    ct = e => Object.assign(U, $e(e)),
    lt = (e, t = U) => {
        let n = Math.max(1, Math.ceil(e / t.dcMaxLines));
        return {
            qty: n,
            lines: Math.ceil(e / n / t.dcStep) * t.dcStep
        }
    },
    G = (e, t, n = U) => e / (t ? n.acThreeDiv : n.acSingleV) * n.acSafety,
    ut = [16, 20, 25, 32, 40, 50, 63, 80, 100, 125, 160, 175, 200, 250, 300, 400, 600, 630, 800, 1e3, 1250, 1600, 2e3],
    dt = e => ut.find(t => t >= e - 1e-9) ?? Math.ceil(e);

function ft(e) {
    let t = gt(e),
        n = `${e.name} ${t.join(` `)}`,
        r = Number((e.name.match(/(\d+)\s*kw/i) ?? [])[1] ?? 0),
        i = /4P|3\s*فاز|3P|\b(?:30|50|80|125)\s*kw/i.test(n),
        a = /2P|سنجل|1\s*فاز|1P/i.test(n) && !i,
        o = t.map(e => Number((e.match(/(?:MCB|MCCB)[^0-9]*?(?:\d+P\s*)?(\d+)\s*A\b/i) ?? e.match(/(\d+)\s*A\b/i) ?? [])[1] ?? 0)).filter(e => e > 0),
        s = t.find(e => /فرعي|branch|sub/i.test(e)) ?? ``,
        c = t.find(e => /رئيسي|main/i.test(e)) ?? ``;
    return {
        kwTag: r,
        is3P: i,
        is1P: a,
        amps: o.length ? Math.min(...o) : 0,
        branchA: Number((s.match(/(\d+)\s*A\b/i) ?? [])[1] ?? 0),
        branches: Number((s.match(/عدد\s*\((\d+)\)/) ?? [])[1] ?? 0),
        mainA: Number((c.match(/(\d+)\s*A\b/i) ?? [])[1] ?? 0)
    }
}

function pt(e, t, n, r = U) {
    let i = t.reduce((e, t) => e + t.qty, 0),
        a = t.map(e => ({
            kw: Number((e.key.match(/_(\d+(?:_\d+)?)K/i) ?? [])[1]?.replace(`_`, `.`) ?? 0),
            qty: e.qty
        })),
        o = a.reduce((e, t) => e + t.kw * t.qty, 0),
        s = a.reduce((e, t) => Math.max(e, t.kw), 0),
        c = i >= 2 ? `combiner_panels` : `ac_panel`,
        l = e.filter(e => e.category === c);
    if (!l.length || !(o > 0)) return {
        item: void 0,
        missing: !1,
        reqMainA: 0,
        reqBranchA: 0,
        want: c
    };
    let u = G(o * 1e3, n, r),
        d = G(s * 1e3, n, r),
        f = l.map(e => ({
            item: e,
            ...ft(e)
        }));
    if (c === `ac_panel`) {
        let e = f.filter(e => n ? !e.is1P : !e.is3P),
            t = e.length ? e : f;
        if (t.some(e => e.amps > 0)) {
            let e = t.filter(e => e.amps >= u - 1e-9);
            return e.length ? (e.sort((e, t) => Number(t.kwTag === s) - Number(e.kwTag === s) || e.amps - t.amps || Number(e.item.price ?? 0) - Number(t.item.price ?? 0)), {
                item: e[0].item,
                missing: !1,
                reqMainA: u,
                reqBranchA: d,
                want: c
            }) : {
                item: void 0,
                missing: !0,
                reqMainA: u,
                reqBranchA: d,
                want: c
            }
        }
        return t.sort((e, t) => Number(t.kwTag === s) - Number(e.kwTag === s) || Number(e.item.price ?? 0) - Number(t.item.price ?? 0)), {
            item: t[0]?.item,
            missing: !1,
            reqMainA: u,
            reqBranchA: d,
            want: c
        }
    }
    if (f.some(e => e.mainA > 0 || e.branchA > 0)) {
        let e = f.filter(e => (!e.branches || e.branches >= i) && e.mainA >= u - 1e-9 && (!e.branchA || e.branchA >= d - 1e-9));
        return e.length ? (e.sort((e, t) => Number(t.kwTag === s && t.branches === i) - Number(e.kwTag === s && e.branches === i) || Number(t.branches === i) - Number(e.branches === i) || Number(t.kwTag === s) - Number(e.kwTag === s) || e.mainA - t.mainA || Number(e.item.price ?? 0) - Number(t.item.price ?? 0)), {
            item: e[0].item,
            missing: !1,
            reqMainA: u,
            reqBranchA: d,
            want: c
        }) : {
            item: void 0,
            missing: !0,
            reqMainA: u,
            reqBranchA: d,
            want: c
        }
    }
    return f.sort((e, t) => Number(t.kwTag === s) - Number(e.kwTag === s) || Number(e.item.price ?? 0) - Number(t.item.price ?? 0)), {
        item: f[0]?.item,
        missing: !1,
        reqMainA: u,
        reqBranchA: d,
        want: c
    }
}

function mt(e, t, n = U) {
    let r = t.reduce((e, t) => e + t.qty, 0),
        i = t.map(e => ({
            kw: Number((e.key.match(/_(\d+(?:_\d+)?)K/i) ?? [])[1]?.replace(`_`, `.`) ?? 0),
            qty: e.qty
        })),
        a = i.reduce((e, t) => e + t.kw * t.qty, 0),
        o = i.reduce((e, t) => Math.max(e, t.kw), 0),
        s = a > 0 ? G(a * 1e3, !0, n) : 0,
        c = o > 0 ? G(o * 1e3, !0, n) : 0;
    if (!(a > 0)) return {
        item: void 0,
        missing: !1,
        reqMainA: s,
        reqBranchA: c
    };
    let l = e.filter(e => e.category === `grid_panels`).map(e => ({
        item: e,
        ...ft(e)
    })).filter(e => e.branches >= r && e.mainA >= s - 1e-9 && e.branchA >= c - 1e-9).sort((e, t) => e.branches - t.branches || e.mainA - t.mainA || e.branchA - t.branchA || Number(e.item.price ?? 0) - Number(t.item.price ?? 0));
    return {
        item: l[0]?.item,
        missing: !l.length,
        reqMainA: s,
        reqBranchA: c
    }
}


var gt = e => Array.isArray(e.specs) ? e.specs.map(String) : [];
var vt = [
        [8, 10],
        [16, 25]
    ],
    yt = [
        [20, 10],
        [30, 16],
        [50, 35],
        [80, 70],
        [125, 120]
    ];

function bt(e, t, n) {
    if (e === 8 || e === 12) return null;
    let r = (t ? n?.acTable3P ?? yt : n?.acTable1P ?? vt).find(([t]) => e <= t);
    return r ? `AC_CABLE_${t?4:3}x${r[1]}` : null
}

function xt(e, t, n, r = 4, i) {
    let a = e => t.find(t => t.key === e),
        o = e.filter(e => !/^AC_CABLE_/.test(e.key)),
        s = new Map;
    for (let e of o) {
        let t = a(e.key) ?? (n(e) ? a(n(e)) : void 0);
        if (t?.category !== `inverters`) continue;
        let o = Number((t.key.match(/_(\d+(?:_\d+)?)K/i) ?? [])[1]?.replace(`_`, `.`)),
            c = /_3P|_HV/i.test(t.key),
            l = o ? bt(o, c, i) : null;
        l && a(l) && s.set(l, (s.get(l) ?? 0) + e.qty * r)
    }
    let c = [...o];
    for (let [e, t] of s) {
        let n = a(e);
        c.push({
            ...o[0],
            key: n.key,
            name: n.name,
            unit: n.unit,
            price: Number(n.price ?? 0),
            qty: t,
            specs: gt(n),
            auto: !1
        })
    }
    return c
}

function St(e, t, n, r, i, a, o, s, c) {
    let l = e => t.find(t => t.key === e),
        u = e.map(e => l(e.key) ?? (n(e) ? l(n(e)) : void 0)),
        d = (e, t, n) => ({
            ...e,
            key: t.key,
            name: t.name,
            unit: t.unit,
            price: Number(t.price ?? 0),
            qty: n,
            specs: gt(t).length ? gt(t) : e.specs
        }),
        f = [],
        p = !1;
    return e.forEach((e, n) => {
        let m = u[n];
        if (!m || e.auto) return void f.push(e);
        if (m.category === `dc_boxes`) {
            if (p) return;
            p = !0;
            let {
                qty: t,
                lines: n
            } = lt(i, r), a = (m.key.match(/DCBOX_(\d+)_/) ?? [])[1] ?? `1500`, o = l(`DCBOX_${a}_${n}`) ?? l(`DCBOX_1500_${n}`) ?? l(`DCBOX_1000_${n}`);
            f.push(o ? d(e, o, t) : e);
            return
        }
        if (/mc4/i.test(m.key)) return void f.push({
            ...e,
            qty: i * r.mc4PerString
        });
        if (m.category === `cables`) return void f.push({
            ...e,
            qty: i * r.dcCablePerString
        });
        if (m.category === `ac_panel` || m.category === `combiner_panels`) {
            let n = pt(t, o, s, r);
            if (n.item) return void f.push(d(e, n.item, 1));
            if (n.missing && c) return;
            let i = a >= 2 ? `combiner_panels` : `ac_panel`;
            if (m.category === i) return void f.push({
                ...e,
                qty: 1
            });
            let l = (m.name.match(/(\d+)\s*kw/i) ?? [])[1],
                u = t.filter(e => e.category === i && (!l || RegExp(`${l}\\s*kw`, `i`).test(e.name))).sort((e, t) => Number(e.price ?? 0) - Number(t.price ?? 0))[0];
            f.push(u ? d(e, u, 1) : e);
            return
        }
        f.push(e)
    }), f
}

var wt = () => ({
        scope: `res`,
        type: `all`,
        match: `all`,
        inv_kw: [],
        bat_kwh: [],
        panel_keys: [],
        panels_min: null,
        panels_max: null,
        qty_mode: `fixed`,
        qty: 1,
        per: 10
    }),
    Tt = e => {
        let t = e.match(/(\d+(?:\.\d+)?)\s*كيلو/);
        return t ? Number(t[1]) : null
    },
    Et = e => Array.isArray(e.auto_rules) ? e.auto_rules.map(e => ({
        ...wt(),
        ...e
    })) : [];

function K(e, t, n, r) {
    let i = [],
        a = [],
        o = [],
        s = [],
        c = !1;
    for (let r of e) {
        if (r.auto) continue;
        let e = t.some(e => e.key === r.key) ? r.key : n(r),
            l = e ? t.find(t => t.key === e) : null;
        if (!l || !(r.qty > 0)) continue;
        let u = Tt(l.name);
        l.category === `batteries` && (c = !0), l.category === `inverters` && u != null && s.push({
            kw: u,
            qty: r.qty
        }), l.category === `inverters` && u != null ? i.push(u) : l.category === `batteries` && u != null ? a.push(u) : l.category === `panels` && o.push({
            key: l.key,
            qty: r.qty
        })
    }
    return {
        type: r ?? (Math.max(0, ...i) >= 30 ? `com` : `res`),
        inv: i,
        bat: a,
        inverters: s,
        hasBattery: c,
        panels: o
    }
}
var Dt = (e, t) => t.panels.filter(t => !e.panel_keys.length || e.panel_keys.includes(t.key)).reduce((e, t) => e + t.qty, 0);

function Ot(e, t) {
    let n = t.hasBattery ?? t.bat.length > 0;
    if (e.battery_presence === `present` && !n || e.battery_presence === `absent` && n) return !1;
    if (e.scope === `all`) return !0;
    if (e.scope === `res` || e.scope === `com`) return t.type === e.scope;
    if (e.type !== `all` && e.type !== t.type) return !1;
    let r = [];
    if (e.inv_kw.length && r.push(t.inv.some(t => e.inv_kw.includes(t))), e.bat_kwh.length && r.push(t.bat.some(t => e.bat_kwh.includes(t))), e.panel_keys.length || e.panels_min != null || e.panels_max != null) {
        let n = Dt(e, t);
        r.push(n > 0 && (e.panels_min == null || n >= e.panels_min) && (e.panels_max == null || n <= e.panels_max))
    }
    return r.length ? e.match === `any` ? r.some(Boolean) : r.every(Boolean) : !0
}
var kt = e => e <= 0 ? 0 : e === 1 ? 1 : e * .75,
    At = e => e <= 0 ? 0 : Math.floor(e / 2) * 1.75 + e % 2;

function jt(e, t) {
    if (e.qty_mode === `installation` || e.qty_mode === `accessories`) {
        let n = (t.inverters ?? t.inv.map(e => ({
            kw: e,
            qty: 1
        }))).filter(t => !e.inv_kw.length || e.inv_kw.includes(t.kw)).reduce((e, t) => e + t.qty, 0);
        return e.qty_mode === `accessories` ? At(n) : kt(n)
    }
    return e.qty_mode === `per_panels` ? Math.max(1, Math.ceil(Dt(e, t) / Math.max(1, e.per))) : Math.max(1, e.qty)
}

function Mt(e, t, n, r, i = new Set) {
    let a = e.filter(e => !e.auto),
        o = K(a, t, n, r),
        s = [...a];
    for (let e of t) {
        if (e.kind !== `item` || !e.active || i.has(e.key) || a.some(t => t.key === e.key)) continue;
        let t = Et(e).find(e => Ot(e, o));
        if (!t) continue;
        let n = Array.isArray(e.specs) ? e.specs.map(String) : [];
        s.push({
            key: e.key,
            name: e.name,
            unit: e.unit,
            price: Number(e.price ?? 0),
            qty: jt(t, o),
            specs: n,
            auto: !0
        })
    }
    return s
}


function Jn(e, t) {
    let n = e / (t > 0 ? t : 1),
        r = Math.max(1, Math.ceil(n / 16 - 1e-9)),
        i = Math.max(1, Math.ceil(n / 5.12 - 1e-9)),
        a = r * 16 - n,
        o = i * 5.12 - n,
        s = {
            5: i,
            16: r
        };
    return i > 5 ? {
        sizes: [16],
        def: 16,
        count: s
    } : {
        sizes: [5, 16],
        def: a <= o ? 16 : 5,
        count: s
    }
}
var Yn = [8, 12, 16, 20],
    Xn = [30, 50, 80, 125],
    Zn = e => (e.match(/^INV_([A-Z]+)_/i)?.[1] ?? ``).toUpperCase();

function Qn(e, t = !1) {
    let n = new Map;
    for (let t of e) {
        if (t.category !== `inverters` || t.active === !1 || (t.kind ?? `item`) !== `item` || t.price == null) continue;
        let e = Number((t.key.match(/_(\d+)K_/) ?? [])[1] ?? 0),
            r = /_HV$/i.test(t.key),
            i = r || /_3P/i.test(t.key);
        if (!(r ? Xn : Yn).includes(e)) continue;
        let a = {
                key: t.key,
                name: t.name,
                kw: e,
                hv: r,
                three: i,
                price: Number(t.price)
            },
            o = `${e}-${i}-${r}-${Zn(t.key)}`;
        (!n.has(o) || n.get(o).price > a.price) && n.set(o, a)
    }
    return [...n.values()].sort((e, t) => Number(e.hv) - Number(t.hv) || e.kw - t.kw || Number(e.three) - Number(t.three) || e.price - t.price)
}
var $n = (e, t = U) => e / t.sun,
    er = (e, t, n) => {
        let r = Math.ceil(e / (t * n) - 1e-9);
        return r > 1 && e <= (r - 1) * t + 1e-9 ? r - 1 : r
    },
    tr = (e, t = U) => $n(e, t) * 1e3 / t.panelW;

function nr(e) {
    let t = Math.max(1, Math.round(e));
    return t + 1e-9 >= e * .9 ? t : Math.ceil(e - 1e-9)
}
var rr = (e, t = U) => nr(tr(e, t)),
    ir = (e, t, n = U) => rr(e, n),
    ar = (e, t, n = U) => ir(e, t, n) * n.panelW / 1e3;

function or(e, t, n, r = U, i = e) {
    let a = t.hv ? `hv` : t.three,
        o = r.pvLimits[t.key]?.inputs.reduce((e, t) => e + t, 0) ?? Math.ceil(e / et(a, r)),
        s = r.pvMax[t.key] ?? t.kw,
        c = Math.min(Math.floor(s * 1e3 / r.panelW + 1e-9) * n, et(a, r) * o * n);
    if (t.hv) {
        let o = null;
        for (let s = Math.max(e, Math.ceil(i - 1e-9)); s <= c; s++) {
            let i = W(s, a, n, r, t.key, r.panelW, !0);
            if (i.valid && (!o || i.strings < o.strings) && (o = {
                    panels: s,
                    strings: i.strings
                }), o && o.strings === Math.max(n, Math.ceil(e / et(a, r)))) break
        }
        return o
    }
    for (let o = e; o <= c; o++) {
        let s = W(o, a, n, r, t.key);
        if (!s.valid) continue;
        let l = e - 1;
        if (l >= 1 && l + 1e-9 >= i * .9) {
            let e = W(l, a, n, r, t.key);
            if (e.valid && e.strings < s.strings) return {
                panels: l,
                strings: e.strings
            }
        }
        let u = Math.ceil(i - 1e-9);
        if (u > o && u <= c) {
            let e = W(u, a, n, r, t.key);
            if (e.valid && e.strings <= s.strings) return {
                panels: u,
                strings: e.strings
            }
        }
        return {
            panels: o,
            strings: s.strings
        }
    }
    return null
}
var sr = (e, t, n = 0, r = U) => {
        let i = rr(t, r),
            a = Math.max(1, Math.ceil(n / e.kw - 1e-9), er(ar(t, e.hv, r), r.pvMax?.[e.key] || e.kw, r.pvSafety));
        for (let n = a; n <= r.maxInverters; n++)
            if (or(i, e, n, r, tr(t, r))) return n;
        return r.maxInverters + 1
    },
    cr = (e = U) => {
        let t = Object.keys(e.pvMax).filter(e => /_3P$/.test(e)).sort((e, t) => Number(t.match(/_(\d+)K_/)?.[1]) - Number(e.match(/_(\d+)K_/)?.[1]))[0],
            n = Number(t?.match(/_(\d+)K_/)?.[1]);
        return t && n ? e.pvMax[t] * e.pvSafety / n : e.pvSafety
    },
    lr = (e, t = 0, n = U) => Math.max(t, $n(e, n) / cr(n)) > n.lvMaxKw + 1e-9;

function ur(e, t, n, r = U, i) {
    let a = i ?? lr(t, 0, r),
        o = Qn(e, !0).filter(e => e.hv === a);
    return (o.some(e => e.three === n) ? o.filter(e => e.hv || e.three === n) : o).map(e => {
        let n = sr(e, t, 0, r);
        return {
            ...e,
            units: n,
            cost: n * e.price
        }
    }).filter(e => e.units <= r.maxInverters)
}

function dr(e, t, n, r, i = U, a) {
    let o = a ?? lr(t, n, i),
        s = Qn(e, !0).filter(e => e.hv === o),
        c = s.filter(e => e.hv || e.three === r);
    return (c.length ? c : s).map(e => {
        let r = sr(e, t, n, i);
        return {
            ...e,
            units: r,
            cost: r * e.price
        }
    }).filter(e => e.units <= i.maxInverters).sort((e, t) => e.cost - t.cost || e.units - t.units)
}

function fr(e, t, n = U) {
    let r = or(rr(e, n), t, t.units, n, tr(e, n));
    if (!r) throw Error(`لا يوجد توزيع ألواح صالح لهذا الإنفرتر ضمن حدود الدخل الكهربائي`);
    return r
}

function pr(e, t, n, r = U, i) {
    let a = Math.max(1, Math.ceil(e * t / 100 / (r.dod * r.batKwh) - 1e-9));
    if (!n) return a;
    if (!i) return Math.max(r.hvMinBat, a);
    let o = rt.BAT_HITHIUM_16K_HV,
        {
            min: s,
            max: c
        } = at(i, o.nom, o.max, r.hvMinBat, r.hvBatPerBcu);
    return ot(a, s, c).bat
}

export { Je as medicalLoad, W as pvDistribution, dr as commercialOptions, fr as panelSelection, pt as acProtection, mt as gridProtection, st as hvBatteryCount, it as batteryVoltageRange, at as batteryRange, ot as rackDistribution, rt as batteryVoltages, bt as acCableKey, Mt as applyAutoRules };

const zr = e => Math.ceil(e - 1e-9);
function Br(e, t, n = U) {
    let r = Math.round(e / t);
    return r >= 1 && Math.abs(e - r * t) <= n.cabTol + 1e-9 ? r : 0
}
var Vr = (e, t, n, r) => {
        let i = Br(t, n, r);
        return i ? [
            [e, i]
        ] : null
    },
    Hr = (e, t, n = U) => !e.startsWith(`cab`) || Ur(e, t, n) !== null;

function Ur(e, t, n = U, r) {
    if (e === `h112s` || !(t > 0)) return null;
    if (e === `cab112`) return Vr(`CAB_HITHIUM_112`, t, n.cabKwh, n);
    if (e === `cab261`) return Vr(`CAB_PYLON_261`, t, 261, n);
    if (e === `cab313`) return Vr(`CAB_PYLON_313`, t, 313, n);
    if (e === `m1d` || e === `reef`) {
        let [i, a, o, s, c] = e === `m1d` ? [`BAT_PYLON_M1D_18K`, `CTRL_M1D`, n.m1dKwh, n.m1dMinBat, n.m1dMaxBat] : [`BAT_PYLON_REEFMAGIC_7_5K`, `CTRL_REEFMAGIC`, n.reefKwh, n.reefMinBat, n.reefMaxBat], l = rt[i], u = r ? at(r, l.nom, l.max, s, c) : {
            min: s,
            max: c
        }, d = ot(zr(t / o), u.min, u.max), f = d.bat, p = d.racks;
        if (e === `reef`) return [
            [i, f],
            [a, p]
        ];
        let m = d.perMax;
        return [
            [i, f],
            [a, p],
            [m <= n.m5RackSmall ? `RACK_M1D_11` : m <= n.m5RackMedium ? `RACK_M1D_16` : `RACK_M1D_20`, p],
            [`KIT_M1D`, p]
        ]
    }
    let i = rt.BAT_PYLON_M1_4_74K,
        a = r ? at(r, i.nom, i.max, n.m1MinBat, n.m1MaxBat) : {
            min: n.m1MinBat,
            max: n.m1MaxBat
        },
        o = ot(zr(t / n.m1Kwh), a.min, a.max);
    if (e === `m1` || e === `pylon` && o.bat <= a.max) {
        let e = o.racks,
            t = o.perMax;
        return [
            [`BAT_PYLON_M1_4_74K`, o.bat],
            [t <= n.m1RackSmall ? `RACK_M1C_13` : `RACK_M1C_23`, e],
            [`CTRL_M1C`, e],
            [`KIT_M1C`, e]
        ]
    }
    let s = rt.BAT_PYLON_M5_15_68K,
        c = r ? at(r, s.nom, s.max, n.m5MinBat, n.m5MaxBat) : {
            min: n.m5MinBat,
            max: n.m5MaxBat
        },
        l = ot(zr(t / n.m5Kwh), c.min, c.max),
        u = l.racks,
        d = l.perMax;
    return [
        [`BAT_PYLON_M5_15_68K`, l.bat],
        [d <= n.m5RackSmall ? `RACK_M5_11` : d <= n.m5RackMedium ? `RACK_M5_16` : `RACK_M5_20`, u],
        [`CTRL_M5`, u],
        [`KIT_M5`, u]
    ]
}

export { Ur as alternativeBatteryBom };
