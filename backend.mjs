var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __commonJS = (cb, mod) => function __require() {
  try {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  } catch (e) {
    throw mod = 0, e;
  }
};
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// pp43-worker.js
var require_pp43_worker = __commonJS({
  "pp43-worker.js"(exports, module) {
    if (typeof importScripts === "function") importScripts("/pp52-props.js");
    function hold(p) {
      let q = 1 - p;
      return p ** 4 * (1 + 4 * q + 10 * q * q) + 20 * p ** 3 * q ** 3 * p * p / (p * p + q * q);
    }
    function tb(a, b, s, target) {
      const memo = /* @__PURE__ */ new Map();
      function f(x, y, k) {
        if (Math.max(x, y) >= target && Math.abs(x - y) >= 2) return +(x > y);
        if (x === y && x >= target - 1) {
          return a * (1 - b) / (a * (1 - b) + (1 - a) * b);
        }
        const key = [x, y, k % 4].join();
        if (memo.has(key)) return memo.get(key);
        let p = (s + Math.floor((k + 1) / 2)) % 2 === 0 ? a : 1 - b;
        let v = p * f(x + 1, y, k + 1) + (1 - p) * f(x, y + 1, k + 1);
        memo.set(key, v);
        return v;
      }
      return f(0, 0, 0);
    }
    function distribution2(a, b, best, target = 7, finalTarget = 10) {
      if (![a, b].every((x) => Number.isFinite(x) && x > 0 && x < 1) || ![3, 5].includes(best) || ![7, 10].includes(target) || ![7, 10].includes(finalTarget)) throw Error("Unsupported format or statistics");
      const h = [hold(a), hold(b)], cache7 = /* @__PURE__ */ new Map();
      function set(s, t) {
        let key = s + ":" + t;
        if (cache7.has(key)) return cache7.get(key);
        let out2 = /* @__PURE__ */ new Map();
        function walk(x, y, sv, p) {
          if (Math.max(x, y) >= 6 && Math.abs(x - y) >= 2) {
            add(x, y, sv, p, 0);
            return;
          }
          if (x === 6 && y === 6) {
            let w2 = tb(a, b, sv, t);
            add(7, 6, 1 - sv, p * w2, 1);
            add(6, 7, 1 - sv, p * (1 - w2), 1);
            return;
          }
          let w = sv === 0 ? h[0] : 1 - h[1];
          walk(x + 1, y, 1 - sv, p * w);
          walk(x, y + 1, 1 - sv, p * (1 - w));
        }
        function add(x, y, s2, p, tb2) {
          let k = [x, y, s2, tb2].join();
          out2.set(k, (out2.get(k) || 0) + p);
        }
        walk(0, 0, s, 1);
        let r = [...out2].map(([k, p]) => [...k.split(",").map(Number), p]);
        cache7.set(key, r);
        return r;
      }
      let states = /* @__PURE__ */ new Map([["0,0,0,0,0,-1,0,0,0", 0.5], ["0,0,0,0,1,-1,0,0,0", 0.5]]), out = [];
      let need = (best + 1) / 2;
      while (states.size) {
        let next = /* @__PURE__ */ new Map();
        for (let [key, p] of states) {
          let [x, y, g, h2, s, f, t, sa, sb] = key.split(",").map(Number);
          if (x === need || y === need) {
            out.push({ sets: [x, y], games: [g, h2], first: f, tbs: t, serviceGames: [sa, sb], p });
            continue;
          }
          for (let [u, v, sv, z, w] of set(s, x === need - 1 && y === need - 1 ? finalTarget : target)) {
            let win = +(v > u), regular = u + v - z, ga = Math.floor(regular / 2) + (s === 0 ? regular % 2 : 0), k = [x + (win === 0), y + (win === 1), g + u, h2 + v, sv, f < 0 ? win : f, t + z, sa + ga, sb + regular - ga].join();
            next.set(k, (next.get(k) || 0) + p * w);
          }
        }
        states = next;
      }
      return out;
    }
    function grade2(rows, market, line = 0, side = "over", player = 0) {
      let win = 0, push = 0, mean = 0, total = 0;
      for (let r of rows) {
        let o = 1 - player, v = { aces: r.aces?.[player], doubleFaults: r.doubleFaults?.[player], winner: r.sets?.[player] - r.sets?.[o], totalGames: r.games?.[0] + r.games?.[1], gameSpread: r.games?.[player] - r.games?.[o], setSpread: r.sets?.[player] - r.sets?.[o], totalSets: r.sets?.[0] + r.sets?.[1], playerGames: r.games?.[player], playerSets: r.sets?.[player], firstSet: +(r.first === player), tiebreak: +(r.tbs > 0) }[market];
        if (!Number.isFinite(v)) throw Error("Unsupported market");
        let d = market === "winner" ? v : market.endsWith("Spread") ? v + line : side === "under" ? line - v : v - line;
        total += r.p;
        mean += v * r.p;
        if (d > 0) win += r.p;
        else if (d === 0) push += r.p;
      }
      return { win: win / total, push: push / total, loss: Math.max(0, 1 - (win + push) / total), mean: mean / total };
    }
    function joint(rows, legs) {
      if (!Array.isArray(legs) || !legs.length || legs.length > 20) throw Error("Invalid legs");
      let win = 0, loss = 0, push = 0;
      for (const r of rows) {
        const grades = legs.map((l) => grade2([{ ...r, p: 1 }], l.market, l.line, l.side, l.player));
        if (grades.some((g) => g.loss > 0)) loss += r.p;
        else if (grades.some((g) => g.push > 0)) push += r.p;
        else win += r.p;
      }
      const n = win + loss + push;
      return { win: win / n, loss: loss / n, push: push / n };
    }
    var cache6 = /* @__PURE__ */ new Map();
    if (typeof self !== "undefined") self.onmessage = (e) => {
      try {
        let { id: id2, profile, market, line, side, player } = e.data;
        let { a, b, best, target, finalTarget } = profile, k = JSON.stringify([a, b, best, target, finalTarget]);
        if (!cache6.has(k)) {
          if (cache6.size >= 4) cache6.delete(cache6.keys().next().value);
          cache6.set(k, distribution2(a, b, best, target, finalTarget));
        }
        let props2 = ["aces", "doubleFaults"], needsProps = props2.includes(market) || market === "joint" && e.data.legs?.some((l) => props2.includes(l.market));
        if (market === "propSummary" || needsProps) {
          if (market === "joint") throw Error("Joint count-market dependence not validated");
          const get = (m, i) => {
            let pk = JSON.stringify([k, m, i, profile.propRates]);
            if (!cache6.has(pk)) {
              if (cache6.size >= 8) cache6.delete(cache6.keys().next().value);
              cache6.set(pk, propMarginal(cache6.get(k) || distribution2(a, b, best, target, finalTarget), profile, m, i));
            }
            return cache6.get(pk);
          };
          const result2 = market === "propSummary" ? [0, 1].map((i) => Object.fromEntries(props2.map((m) => {
            let rows = get(m, i), mean = grade2(rows, m, 0, "over", i).mean, line2 = Math.floor(mean) + 0.5;
            return [m, { line: line2, ...grade2(rows, m, line2, "over", i) }];
          }))) : grade2(get(market, player), market, line, side, player);
          self.postMessage({ id: id2, result: result2 });
          return;
        }
        let result = market === "joint" ? joint(cache6.get(k), e.data.legs) : grade2(cache6.get(k), market, line, side, player);
        if (market === "winner") {
          const clamp = (x) => Math.max(0.02, Math.min(0.98, x));
          const delta = 0.02;
          result.sensitivity = [grade2(distribution2(clamp(a - delta), clamp(b + delta), best, target, finalTarget), market, line, side, player).win, grade2(distribution2(clamp(a + delta), clamp(b - delta), best, target, finalTarget), market, line, side, player).win];
        }
        self.postMessage({ id: id2, result });
      } catch (e2) {
        self.postMessage({ id: e.data.id, error: e2.message });
      }
    };
    if (typeof module !== "undefined") module.exports = { distribution: distribution2, grade: grade2, joint };
  }
});

// pp52-props.js
var require_pp52_props = __commonJS({
  "pp52-props.js"(exports, module) {
    function propMarginal3(rows, profile, market, player) {
      const p = [profile.a, profile.b][player], r = profile.propRates?.[player];
      const rate = market === "aces" ? r?.acePerPoint : market === "doubleFaults" ? r?.doubleFaultPerPoint : NaN;
      if (!Number.isFinite(rate) || rate < 0 || rate > (market === "aces" ? p : 1 - p) || !Number.isFinite(p) || p <= 0 || p >= 1) throw Error("Missing or inconsistent prop statistics");
      const q = 1 - p, ep = 4 * (p ** 4 + q ** 4) + 5 * 4 * (p ** 4 * q + q ** 4 * p) + 6 * 10 * (p ** 4 * q * q + q ** 4 * p * p) + 20 * p ** 3 * q ** 3 * (6 + 2 / (p * p + q * q));
      const opportunities = /* @__PURE__ */ new Map();
      for (const row of rows) {
        const games = row.serviceGames?.[player];
        if (!Number.isFinite(games)) throw Error("Service opportunities unavailable");
        const n = games * ep + row.tbs * 6;
        const lo = Math.floor(n), f = n - lo;
        for (const [k, w] of [[lo, 1 - f], [lo + 1, f]]) opportunities.set(k, (opportunities.get(k) || 0) + row.p * w);
      }
      const out = [];
      for (const [n, w] of opportunities) {
        if (n > 512) throw Error("Opportunity limit exceeded");
        let mass = [1];
        for (let i = 0; i < n; i++) {
          mass.push(0);
          for (let j = i + 1; j >= 0; j--) mass[j] = (mass[j] || 0) * (1 - rate) + (j ? mass[j - 1] * rate : 0);
        }
        for (let k = 0; k < mass.length; k++) out[k] = (out[k] || 0) + w * mass[k];
      }
      return out.map((p2, k) => ({ p: p2, [market]: player === 0 ? [k, 0] : [0, k] }));
    }
    if (typeof module !== "undefined") module.exports = { propMarginal: propMarginal3 };
  }
});

// pp66-audit.js
var require_pp66_audit = __commonJS({
  "pp66-audit.js"(exports, module) {
    (function(root) {
      const normalize2 = (value) => String(value ?? "").normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]/g, "");
      const names = (competitor) => [
        competitor.team?.displayName,
        competitor.team?.shortDisplayName,
        competitor.team?.name
      ].map(normalize2).filter(Boolean);
      const parseScore2 = (value) => /^(0|[1-9]\d*)$/.test(String(value)) ? Number(value) : NaN;
      function outcome(quote, events) {
        const teams = String(quote.match ?? "").split(" @ ").map(normalize2);
        const start = Date.parse(quote.start);
        if (teams.length !== 2 || teams.some((team) => !team) || teams[0] === teams[1] || !Number.isFinite(start)) return null;
        const matches = /* @__PURE__ */ new Map();
        for (const event of events) {
          const competitors = event.competitions?.[0]?.competitors;
          if (!(Math.abs(Date.parse(event.date) - start) <= 36e5) || competitors?.length !== 2) continue;
          const aliases = competitors.map(names);
          const ordered = teams.map((team) => aliases.flatMap((list, i) => list.includes(team) ? [i] : []));
          if (ordered.some((indices) => indices.length !== 1) || ordered[0][0] === ordered[1][0]) continue;
          const [away, home] = ordered.map(([i]) => competitors[i]);
          if (away.homeAway && away.homeAway !== "away" || home.homeAway && home.homeAway !== "home") continue;
          const key = event.id ? String(event.id) : /* @__PURE__ */ Symbol();
          const score2 = [away.score, home.score].map(parseScore2);
          const status3 = event.status?.type?.name;
          const previous = matches.get(key);
          if (previous && (previous.status !== status3 || String(previous.score) !== String(score2))) return null;
          matches.set(key, { status: status3, score: score2 });
        }
        if (matches.size !== 1) return null;
        const [{ status: status2, score }] = matches.values();
        if (["STATUS_CANCELED", "STATUS_CANCELLED"].includes(status2)) return "void";
        if (status2 !== "STATUS_FINAL" || !score.every(Number.isSafeInteger)) return null;
        if (quote.key?.startsWith("soccer_") && ["spreads", "totals"].includes(quote.market) && !Number.isInteger(quote.line * 2)) return null;
        let delta;
        if (quote.market === "totals") {
          const side = String(quote.side ?? "").toLowerCase();
          if (!["over", "under"].includes(side) || !Number.isFinite(quote.line)) return null;
          delta = (score[0] + score[1] - quote.line) * (side === "under" ? -1 : 1);
        } else if (quote.market === "h2h" || quote.market === "spreads") {
          const subject = normalize2(quote.subject);
          const index = teams.indexOf(subject);
          if (quote.market === "h2h" && quote.threeWay === true && subject === "draw") {
            return score[0] === score[1] ? "win" : "loss";
          }
          if (index < 0) return null;
          delta = score[index] - score[1 - index];
          if (quote.market === "spreads") {
            if (!Number.isFinite(quote.line)) return null;
            delta += quote.line;
          } else if (delta === 0) {
            return quote.threeWay === true ? "loss" : null;
          }
        } else {
          return null;
        }
        return delta > 0 ? "win" : delta < 0 ? "loss" : "push";
      }
      function scoreboardDates(start) {
        const format = (time) => new Date(time).toISOString().slice(0, 10).replaceAll("-", "");
        return format(start - 864e5) + "-" + format(start + 864e5);
      }
      root.PP66Audit = { outcome, scoreboardDates };
      if (typeof module !== "undefined") module.exports = root.PP66Audit;
    })(typeof window === "undefined" ? globalThis : window);
  }
});

// netlify/functions/profile-cache.mjs
import { createHash } from "node:crypto";
var cacheKey = (parts) => createHash("sha256").update(JSON.stringify(parts)).digest("hex");
async function persistent(key, value, fetcher = fetch) {
  const url2 = process.env.SUPABASE_URL, secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url2 || !secret) return null;
  try {
    const base = new URL(url2);
    if (base.protocol !== "https:") return null;
    const endpoint2 = base.origin + "/rest/v1/pp_tennis_profile_cache";
    const headers = { apikey: secret, Authorization: "Bearer " + secret, "Content-Type": "application/json" };
    if (value !== void 0) {
      await fetcher(endpoint2, { method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ cache_key: key, profile: value, expires_at: new Date(Date.now() + 3e5).toISOString() }), signal: AbortSignal.timeout(2e3) });
      return null;
    }
    const r = await fetcher(endpoint2 + "?cache_key=eq." + key + "&expires_at=gt." + encodeURIComponent((/* @__PURE__ */ new Date()).toISOString()) + "&select=profile&limit=1", { headers, signal: AbortSignal.timeout(2e3) });
    if (!r.ok) return null;
    const rows = await r.json();
    const p = rows[0]?.profile;
    return p && p.modelVersion === "tennis-v53-experimental" && [p.a, p.b].every((x) => Number.isFinite(x) && x > 0 && x < 1) && Date.parse(p.asOf) > Date.now() - 3e5 ? p : null;
  } catch {
    return null;
  }
}

// netlify/functions/tennis-profile.mjs
var cache = /* @__PURE__ */ new Map();
var inflight = /* @__PURE__ */ new Map();
var predictions = /* @__PURE__ */ new Map();
var DAY = 864e5;
function context(rows, names, surface, cutoff) {
  const ratings = /* @__PURE__ */ new Map(), workload = /* @__PURE__ */ new Map();
  const end = Date.parse(cutoff.slice(0, 4) + "-" + cutoff.slice(4, 6) + "-" + cutoff.slice(6, 8));
  for (const r of [...rows].sort((a, b) => a.tourney_date.localeCompare(b.tourney_date))) {
    if (r.tourney_date >= cutoff || !/^[0-9]{8}$/.test(r.tourney_date) || /RET|W\/O|DEF|ABD/i.test(r.score || "")) continue;
    const w = norm(r.winner_name), l = norm(r.loser_name);
    if (!w || !l || w === l) continue;
    for (const key of ["overall", norm(r.surface)]) {
      const a = key + w, b = key + l, x = ratings.get(a) || 1500, y = ratings.get(b) || 1500, d = 24 * (1 - 1 / (1 + 10 ** ((y - x) / 400)));
      ratings.set(a, x + d);
      ratings.set(b, y - d);
    }
    const t = r.match_date;
    if (!/^[0-9]{8}$/.test(t || "")) continue;
    const age = (end - Date.parse(t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8))) / DAY;
    if (age >= 1 && age <= 14 && Number(r.minutes) > 0) for (const n of [w, l]) {
      const v = workload.get(n) || { minutes7: 0, minutes14: 0, matches14: 0 };
      v.minutes14 += Number(r.minutes);
      v.matches14++;
      if (age <= 7) v.minutes7 += Number(r.minutes);
      workload.set(n, v);
    }
  }
  return names.map((n) => ({ overallElo: ratings.get("overall" + norm(n)) ?? null, surfaceElo: ratings.get(norm(surface) + norm(n)) ?? null, workload: workload.get(norm(n)) ?? null }));
}
function adjustContext(raw, ctx, coeff = { elo: 0, fatigue: 0 }) {
  const elo = ctx.every((x) => Number.isFinite(x.surfaceElo)) ? (ctx[0].surfaceElo - ctx[1].surfaceElo) / 400 : 0;
  const fatigue = ctx.every((x) => x.workload && Number.isFinite(x.workload.minutes7)) ? (ctx[0].workload.minutes7 - ctx[1].workload.minutes7) / 600 : 0;
  const d = Math.max(-0.15, Math.min(0.15, coeff.elo * elo - coeff.fatigue * fatigue));
  return raw.map((p, i) => 1 / (1 + Math.exp(-(Math.log(p / (1 - p)) + (i ? -d : d)))));
}
function parseCSV(text) {
  let rows = [], row = [], v = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    let c = text[i];
    if (c === '"') {
      if (quoted && text[i + 1] === '"') {
        v += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (c === "," || c === "\n")) {
      row.push(v.replace(/\r$/, ""));
      v = "";
      if (c === "\n") {
        rows.push(row);
        row = [];
      }
    } else v += c;
  }
  if (v || row.length) {
    row.push(v);
    rows.push(row);
  }
  let head = rows.shift() || [];
  head[0] = head[0]?.replace(/^\uFEFF/, "");
  return rows.filter((r) => r.length === head.length).map((r) => Object.fromEntries(head.map((k, i) => [k, r[i]])));
}
var norm = (s) => String(s || "").normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]/g, "");
function estimate(rows, names, surface, cutoff) {
  const date = (s) => Date.UTC(+s.slice(0, 4), +s.slice(4, 6) - 1, +s.slice(6, 8));
  const end = date(cutoff), eligible = [];
  let baseS = 0, baseW = 0;
  for (const r of rows) {
    if (!/^\d{8}$/.test(r.tourney_date) || r.tourney_date >= cutoff || /RET|W\/O|DEF|ABD/i.test(r.score || "")) continue;
    const age = (end - date(r.tourney_date)) / 864e5;
    if (age < 0 || age > 730) continue;
    const same = norm(r.surface) === norm(surface), weight = Math.exp(-age / 365) * (same ? 1 : 0.25);
    const n = ["w_svpt", "w_1stWon", "w_2ndWon", "l_svpt", "l_1stWon", "l_2ndWon"].map((k) => r[k]?.trim() ? Number(r[k]) : NaN);
    const [s, a, b, t, c, d] = n;
    if (!n.every((x2) => Number.isInteger(x2) && x2 >= 0) || s < 10 || t < 10 || a + b > s || c + d > t) continue;
    eligible.push({ r, s, w: a + b, t, v: c + d, weight, same });
    if (same) {
      baseS += weight * (s + t);
      baseW += weight * (a + b + c + d);
    }
  }
  if (baseS < 2e3) throw Error("Insufficient tour surface baseline");
  const base = baseW / baseS, players = /* @__PURE__ */ new Map();
  function add(name, s, w, t, v, weight, same) {
    let k = norm(name), p = players.get(k) || { sp: 0, sw: 0, rp: 0, rw: 0, matches: 0, surfaceMatches: 0, weight: 0, weight2: 0 };
    p.sp += s * weight;
    p.sw += w * weight;
    p.rp += t * weight;
    p.rw += (t - v) * weight;
    p.matches++;
    p.surfaceMatches += +same;
    p.weight += weight;
    p.weight2 += weight * weight;
    players.set(k, p);
  }
  for (const { r, s, w, t, v, weight, same } of eligible) {
    add(r.winner_name, s, w, t, v, weight, same);
    add(r.loser_name, t, v, s, w, weight, same);
  }
  const prior = 200, rate = (w, n, b) => (w + prior * b) / (n + prior);
  const logit = (p) => Math.log(p / (1 - p)), logistic = (x2) => 1 / (1 + Math.exp(-x2));
  const profiles = names.map((name) => {
    let p = players.get(norm(name));
    if (!p || p.surfaceMatches < 5 || p.sp < 400 || p.rp < 400) throw Error("Insufficient player history");
    let sa = 0, ra = 0;
    for (const { r, s, w, t, v, weight } of eligible) {
      let win = norm(r.winner_name) === norm(name), lose = norm(r.loser_name) === norm(name);
      if (win === lose) continue;
      let opp = players.get(norm(win ? r.loser_name : r.winner_name));
      if (!opp) continue;
      let os = win ? t : s, ow = win ? v : w, rs = win ? s : t, rw = rs - (win ? w : v);
      let oppServe = rate(opp.sw - weight * ow, opp.sp - weight * os, base), oppReturn = rate(opp.rw - weight * rw, opp.rp - weight * rs, 1 - base);
      sa += weight * rs * (oppReturn - (1 - base));
      ra += weight * os * (oppServe - base);
    }
    let serve = rate(p.sw, p.sp, base) + sa / (p.sp + prior), ret = rate(p.rw, p.rp, 1 - base) + ra / (p.rp + prior);
    const clamp = (x2) => Math.max(0.02, Math.min(0.98, x2));
    return { ...p, serve: clamp(serve), return: clamp(ret), effectiveMatches: p.weight ** 2 / p.weight2, serveSE: Math.sqrt(clamp(serve) * (1 - clamp(serve)) / (p.sp + prior)), returnSE: Math.sqrt(clamp(ret) * (1 - clamp(ret)) / (p.rp + prior)) };
  });
  const [x, y] = profiles;
  const ctx = context(rows, names, surface, cutoff);
  const raw = [logistic(logit(x.serve) + logit(1 - y.return) - logit(base)), logistic(logit(y.serve) + logit(1 - x.return) - logit(base))];
  const adjusted = adjustContext(raw, ctx);
  return { a: adjusted[0], b: adjusted[1], rawServe: raw, profiles, baseline: base, propRates: propRates(eligible, names), context: ctx, modelVersion: "tennis-v53-experimental", calibrated: false };
}
function propRates(eligible, names) {
  return names.map((name) => {
    let n = 0, aces = 0, df = 0, second = 0, matches = 0;
    for (const { r, weight } of eligible) {
      let side = norm(r.winner_name) === norm(name) ? "w" : norm(r.loser_name) === norm(name) ? "l" : null;
      if (!side) continue;
      let vals = ["svpt", "ace", "df", "1stIn"].map((k) => r[side + "_" + k]?.trim() ? Number(r[side + "_" + k]) : NaN);
      let [s, a, d, f] = vals;
      if (!vals.every(Number.isInteger) || s <= 0 || a < 0 || d < 0 || f < 0 || f > s || a > s || d > s - f || a + d > s) continue;
      n += weight * s;
      aces += weight * a;
      df += weight * d;
      second += weight * (s - f);
      matches++;
    }
    return matches >= 8 && n >= 400 && second > 0 ? { acePerPoint: aces / n, doubleFaultPerPoint: df / n, secondServeRate: second / n, matches, weightedPoints: n } : null;
  });
}
async function load(tour) {
  let old = cache.get(tour);
  if (old && Date.now() - old.time < 3e5) return old.rows;
  if (inflight.has(tour)) return inflight.get(tour);
  let task = (async () => {
    let url2 = process.env["TENNIS_" + tour + "_CSV_URL"];
    if (!url2 || new URL(url2).protocol !== "https:") throw Error("Licensed independent statistics feed not configured");
    let r = await fetch(url2, { signal: AbortSignal.timeout(1e4), redirect: "error" });
    if (!r.ok) throw Error("Statistics feed unavailable");
    let reader = r.body.getReader(), decoder = new TextDecoder(), text = "", size = 0;
    try {
      while (true) {
        let { done, value } = await reader.read();
        if (done) break;
        size += value.length;
        if (size > 8e6) throw Error("Statistics feed exceeds size limit");
        text += decoder.decode(value, { stream: true });
      }
      text += decoder.decode();
    } finally {
      await reader.cancel().catch(() => {
      });
    }
    let rows = parseCSV(text);
    if (!rows.length || !("w_svpt" in rows[0])) throw Error("Unsupported statistics schema");
    cache.set(tour, { time: Date.now(), rows });
    return rows;
  })();
  inflight.set(tour, task);
  try {
    return await task;
  } finally {
    inflight.delete(tour);
  }
}
var handler = async (event) => {
  try {
    let q = event.queryStringParameters || {}, tour = q.tour, names = [q.a, q.b], surface = q.surface, cutoff = q.date;
    if (!["ATP", "WTA"].includes(tour) || !names.every((n) => typeof n === "string" && n.length > 1 && n.length < 100) || !["Hard", "Clay", "Grass", "Carpet"].includes(surface) || !/^\d{8}$/.test(cutoff || "")) throw Error("Verified surface and match metadata required");
    const persistentKey = cacheKey(["v54", tour, names, surface, cutoff, process.env["TENNIS_" + tour + "_CSV_URL"]]);
    const saved = await persistent(persistentKey);
    if (saved) return { statusCode: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(saved) };
    let rows = await load(tour), key = JSON.stringify([tour, names, surface, cutoff, cache.get(tour)?.time]), p = predictions.get(key);
    if (!p) {
      p = estimate(rows, names, surface, cutoff);
      if (predictions.size >= 128) predictions.delete(predictions.keys().next().value);
      predictions.set(key, p);
    }
    const payload = { ...p, source: "Independent historical match CSV", sourceType: "independent-statistics", asOf: new Date(cache.get(tour).time).toISOString() };
    if (Date.now() - Date.parse(payload.asOf) < 3e5) await persistent(persistentKey, payload);
    return { statusCode: 200, headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=300", "Netlify-CDN-Cache-Control": "public, s-maxage=300, stale-while-revalidate=60", "Netlify-Vary": "query=tour|a|b|surface|date" }, body: JSON.stringify(payload) };
  } catch (e) {
    return { statusCode: 422, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify({ error: e.message }) };
  }
};

// netlify/functions/tennis-outcomes.mjs
var import_pp43_worker = __toESM(require_pp43_worker(), 1);
var import_pp52_props = __toESM(require_pp52_props(), 1);
var { distribution, grade } = import_pp43_worker.default;
var { propMarginal: propMarginal2 } = import_pp52_props.default;
var version = "v57-deterministic";
var memory = /* @__PURE__ */ new Map();
var pending = /* @__PURE__ */ new Map();
async function storage(key, rows, fetcher = fetch) {
  try {
    const u = new URL(process.env.SUPABASE_URL), s = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (u.protocol !== "https:" || !s) return null;
    const endpoint2 = u.origin + "/rest/v1/pp_tennis_outcome_cache", headers = { apikey: s, Authorization: "Bearer " + s, "Content-Type": "application/json" };
    if (rows) {
      await fetcher(endpoint2, { method: "POST", headers: { ...headers, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ cache_key: key, rows, expires_at: new Date(Date.now() + 3e5).toISOString() }), signal: AbortSignal.timeout(1500) });
      return null;
    }
    const r = await fetcher(endpoint2 + "?cache_key=eq." + key + "&expires_at=gt." + encodeURIComponent((/* @__PURE__ */ new Date()).toISOString()) + "&select=rows&limit=1", { headers, signal: AbortSignal.timeout(1500) });
    if (!r.ok) return null;
    const data = (await r.json())[0]?.rows;
    return valid(data) ? data : null;
  } catch {
    return null;
  }
}
function valid(rows) {
  return Array.isArray(rows) && rows.length > 0 && rows.length <= 2e4 && rows.every((r) => Number.isFinite(r.p) && r.p >= 0 && r.p <= 1) && Math.abs(rows.reduce((s, r) => s + r.p, 0) - 1) < 1e-8;
}
function validShape(rows, market, player, best) {
  if (!valid(rows)) return false;
  const pair = (v, max) => Array.isArray(v) && v.length === 2 && v.every((x) => Number.isInteger(x) && x >= 0 && x <= max);
  if (["aces", "doubleFaults"].includes(market)) return rows.every((r) => pair(r[market], 512) && r[market][1 - player] === 0);
  const need = (best + 1) / 2;
  return rows.every((r) => pair(r.sets, need) && Math.max(...r.sets) === need && Math.min(...r.sets) < need && pair(r.games, 7 * best) && pair(r.serviceGames, 7 * best) && Number.isInteger(r.tbs) && r.tbs >= 0 && r.tbs <= best && r.serviceGames[0] + r.serviceGames[1] + r.tbs === r.games[0] + r.games[1]);
}
async function outcomes(profile, market, player, identity, store = storage) {
  const prop = ["aces", "doubleFaults"].includes(market), key = cacheKey([version, identity, profile.asOf, profile.a, profile.b, profile.best, profile.target, profile.finalTarget, prop ? market : "score", prop ? player : null, prop ? profile.propRates : null]);
  const hit = memory.get(key);
  if (hit && hit.until > Date.now()) return hit.rows;
  if (pending.has(key)) return pending.get(key);
  if (pending.size >= 4) throw Error("Calculation busy");
  const task = (async () => {
    let rows = await store(key);
    if (!validShape(rows, market, player, profile.best)) {
      rows = distribution(profile.a, profile.b, profile.best, profile.target, profile.finalTarget);
      if (prop) rows = propMarginal2(rows, profile, market, player);
      if (!validShape(rows, market, player, profile.best)) throw Error("Invalid distribution");
      if (JSON.stringify(rows).length < 2e6) await store(key, rows);
    }
    if (memory.size >= 8) memory.delete(memory.keys().next().value);
    memory.set(key, { rows, until: Date.now() + 3e5 });
    return rows;
  })();
  pending.set(key, task);
  try {
    return await task;
  } finally {
    pending.delete(key);
  }
}
var handler2 = async (event) => {
  try {
    const q = event.queryStringParameters || {}, market = q.market, player = Number(q.player), line = Number(q.line), side = q.side, best = Number(q.best), target = Number(q.target), finalTarget = Number(q.finalTarget);
    if (!["winner", "totalGames", "gameSpread", "setSpread", "totalSets", "playerGames", "playerSets", "aces", "doubleFaults"].includes(market) || !["over", "under"].includes(side) || !["0", "1"].includes(q.player) || !q.line || !Number.isFinite(line) || Math.abs(line) > 500 || ![3, 5].includes(best) || ![7, 10].includes(target) || ![7, 10].includes(finalTarget) || !/^\d{1,20}$/.test(q.id || "")) throw Error("Invalid selection");
    const r = await handler(event);
    if (r.statusCode !== 200) return r;
    const profile = { ...JSON.parse(r.body), best, target, finalTarget };
    const rows = await outcomes(profile, market, player, [q.tour, q.id, q.a, q.b, q.surface, q.date]);
    return { statusCode: 200, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }, body: JSON.stringify(grade(rows, market, line, side, player)) };
  } catch (e) {
    return { statusCode: 422, body: JSON.stringify({ error: e.message }) };
  }
};

// netlify/lib/setka-cup.mjs
var url = "https://tabletennis.setkacup.com/api/Tournaments/en";
var ttl = 45e3;
var day = 864e5;
var dates = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv",
  year: "numeric",
  month: "2-digit",
  day: "2-digit"
});
var status = /* @__PURE__ */ new Map([[1, "scheduled"], [2, "live"], [3, "finished"]]);
var norm2 = (name) => String(name ?? "").normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]/g, "");
var parseScore = (score) => /^[0-9]$/.test(String(score ?? "")) ? Number(score) : null;
var cache2 = /* @__PURE__ */ new Map();
function parseSetka(payload) {
  if (!Array.isArray(payload)) throw Error("Invalid Setka Cup schedule");
  const matches = /* @__PURE__ */ new Map();
  for (const tournament of payload) {
    for (const raw of Array.isArray(tournament?.matches) ? tournament.matches : []) {
      const state = status.get(raw?.statusId);
      if (!state || !Number.isSafeInteger(raw.id) || raw.id <= 0 || !Number.isFinite(Date.parse(raw.startDate))) continue;
      const sides = [raw.player1, raw.player2].map((player, i) => ({
        id: player?.id,
        name: [player?.firstName, player?.lastName].filter(Boolean).join(" ").trim(),
        score: state === "scheduled" ? null : parseScore(raw["player" + (i + 1) + "Score"])
      }));
      if (sides.some((side) => !Number.isSafeInteger(side.id) || side.id <= 0 || !norm2(side.name)) || sides[0].id === sides[1].id) continue;
      if (state === "finished" && (!sides.some((side) => side.id === raw.winner?.id) || sides.some((side) => side.score == null) || sides[0].score === sides[1].score || (sides[0].score > sides[1].score ? sides[0].id : sides[1].id) !== raw.winner.id)) continue;
      const played = state === "finished" && raw.technicalResult === 0;
      const id2 = "setka:" + raw.id;
      const row = {
        id: id2,
        tournament: String(raw.tournamentName || "Setka Cup"),
        date: raw.startDate,
        status: state,
        discipline: "Singles",
        sides,
        winnerId: played ? raw.winner.id : null
      };
      if (!matches.has(id2)) matches.set(id2, row);
    }
  }
  return [...matches.values()].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
}
function setkaDate(time) {
  return dates.format(time);
}
async function setkaBoard(date, fetcher = fetch, now = Date.now()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw Error("Invalid Setka Cup date");
  const cached = cache2.get(date);
  if (cached?.until > now) return cached.request;
  const request = (async () => {
    const response = await fetcher(url + "?" + new URLSearchParams({ date }), {
      signal: AbortSignal.timeout(6500),
      redirect: "error"
    });
    if (!response.ok) throw Error("Setka Cup schedule unavailable");
    return parseSetka(await response.json());
  })();
  if (cache2.size >= 24) cache2.delete(cache2.keys().next().value);
  cache2.set(date, { until: now + ttl, request });
  try {
    return await request;
  } catch (error) {
    if (cache2.get(date)?.request === request) cache2.delete(date);
    throw error;
  }
}
async function setkaHistory(q, load2 = setkaBoard, now = Date.now()) {
  const start = Date.parse(q.start);
  const pair = String(q.match ?? "").split(" @ ").map(norm2);
  const subject = norm2(q.subject);
  if (!/^table_tennis(?:_setka(?:_cup)?)?$/.test(q.key ?? "") || q.market !== "h2h" || !q.event || !(start > now && start < now + 7 * day) || pair.length !== 2 || pair[0] === pair[1] || !pair.includes(subject)) return null;
  const scheduled = await load2(setkaDate(start));
  const matches = scheduled.filter((m) => m.status === "scheduled" && m.sides.every((s) => pair.includes(norm2(s.name))) && Math.abs(Date.parse(m.date) - start) <= 15 * 6e4);
  if (matches.length !== 1) return null;
  const pick = matches[0].sides.find((s) => norm2(s.name) === subject);
  if (!pick) return null;
  const days = await Promise.all(Array.from({ length: 4 }, (_, i) => load2(setkaDate(now - (i + 1) * day))));
  const samples = /* @__PURE__ */ new Map();
  for (const m of days.flat()) {
    if (m.status !== "finished" || !m.winnerId || Date.parse(m.date) >= now || !m.sides.some((s) => s.id === pick.id)) continue;
    samples.set(m.id, { id: m.id, date: m.date, value: m.winnerId === pick.id ? 1 : -1 });
  }
  return {
    source: "independent-results",
    key: q.key,
    event: q.event,
    market: q.market,
    subject: q.subject,
    samples: [...samples.values()]
  };
}

// netlify/lib/mlb-prop-data.mjs
var markets = /* @__PURE__ */ new Map([
  ["batter_hits", ["hitting", "hits"]],
  ["batter_total_bases", ["hitting", "totalBases"]],
  ["batter_home_runs", ["hitting", "homeRuns"]],
  ["pitcher_strikeouts", ["pitching", "strikeOuts"]]
]);
var day2 = 864e5;
var gameTypes = /* @__PURE__ */ new Set(["R", "F", "D", "L", "W"]);
var isoDay = (time) => new Date(time).toISOString().slice(0, 10);
var normalize = (value) => String(value ?? "").normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]/g, "");
var teamName = (value) => {
  const name = normalize(value);
  return ["oaklandathletics", "sacramentoathletics"].includes(name) ? "athletics" : name;
};
var id = (value) => Number.isSafeInteger(value) && value > 0;
var supportsMlbProp = (q) => q.key === "baseball_mlb" && markets.has(q.market);
var cache3 = /* @__PURE__ */ new Map();
async function mlbFetch(path) {
  const cached = cache3.get(path);
  if (cached?.expires > Date.now()) return cached.promise;
  const promise = (async () => {
    const response = await fetch(
      "https://statsapi.mlb.com/api/" + path,
      { signal: AbortSignal.timeout(3500) }
    );
    if (!response.ok) throw Error("MLB data unavailable");
    return response.json();
  })();
  if (cache3.size >= 300) cache3.delete(cache3.keys().next().value);
  cache3.set(path, { expires: Date.now() + 3e5, promise });
  try {
    return await promise;
  } catch (error) {
    if (cache3.get(path)?.promise === promise) cache3.delete(path);
    throw error;
  }
}
async function mlbHistory(q, load2 = mlbFetch, now = Date.now()) {
  if (!supportsMlbProp(q)) return null;
  const start = Date.parse(q.start);
  const teams = String(q.match ?? "").split(" @ ").map(teamName);
  const subject = normalize(q.subject);
  if (!(start > now) || teams.length !== 2 || teams.some((team) => !team) || teams[0] === teams[1] || !subject || !q.event) return null;
  const schedule = await load2("v1/schedule?sportId=1&hydrate=probablePitcher&startDate=" + isoDay(start - day2) + "&endDate=" + isoDay(start + day2));
  const games = (schedule.dates ?? []).flatMap((date) => date.games ?? []).filter((game2) => gameTypes.has(game2.gameType) && id(game2.gamePk) && Math.abs(Date.parse(game2.gameDate) - start) <= 36e5 && teamName(game2.teams?.away?.team?.name) === teams[0] && teamName(game2.teams?.home?.team?.name) === teams[1]);
  if (games.length !== 1) return null;
  const game = games[0];
  if (game.status?.abstractGameState !== "Preview" || /postponed|cancel|suspend/i.test(game.status?.detailedState ?? "") || game.status?.startTimeTBD || !(Date.parse(game.gameDate) > now) || !/^\d{4}-\d{2}-\d{2}$/.test(game.officialDate ?? "")) return null;
  const [group, field] = markets.get(q.market);
  const sides = [game.teams.away, game.teams.home];
  let players;
  if (group === "pitching") {
    players = sides.map((side) => side.probablePitcher);
  } else {
    if (!sides.every((side) => id(side.team.id))) return null;
    const rosters = await Promise.all(sides.map((side) => load2("v1/teams/" + side.team.id + "/roster?rosterType=active&date=" + game.officialDate)));
    players = rosters.flatMap((roster) => (roster.roster ?? []).map((entry) => entry.person));
  }
  const matches = new Set(players.filter((player) => id(player?.id) && normalize(player.fullName) === subject).map((player) => player.id));
  if (matches.size !== 1) return null;
  const [playerId] = matches;
  const year = new Date(now).getUTCFullYear();
  const logs = await Promise.all([year, year - 1, year - 2].map((season) => load2("v1/people/" + playerId + "/stats?stats=gameLog&group=" + group + "&season=" + season + "&sportIds=1")));
  const samples = /* @__PURE__ */ new Map();
  const cutoff = [isoDay(now), game.officialDate].sort()[0];
  for (const { stats } of logs) {
    for (const block of stats ?? []) {
      if (block.group?.displayName !== group || block.type?.displayName !== "gameLog") continue;
      for (const split of block.splits ?? []) {
        const stat = split.stat;
        const gamePk = split.game?.gamePk;
        const value = stat?.[field];
        if (!id(gamePk) || split.player?.id !== playerId || split.sport?.id !== 1 || !gameTypes.has(split.gameType) || gamePk === game.gamePk || !/^\d{4}-\d{2}-\d{2}$/.test(split.date ?? "") || split.date >= cutoff || !Number.isSafeInteger(value) || value < 0 || (group === "pitching" ? stat.gamesStarted !== 1 || !(stat.battersFaced > 0) : !(stat.plateAppearances > 0))) continue;
        const previous = samples.get(gamePk);
        if (previous && (previous.value !== value || previous.date !== split.date)) return null;
        samples.set(gamePk, { id: String(gamePk), date: split.date, value });
      }
    }
  }
  const { key, event, market, subject: name } = q;
  return {
    source: "independent-results",
    key,
    event,
    market,
    subject: name,
    playerId,
    gamePk: game.gamePk,
    samples: [...samples.values()]
  };
}
async function finalMlbResult(q, load2 = mlbFetch, now = Date.now()) {
  if (!supportsMlbProp(q) || !id(q.playerId) || !id(q.gamePk)) return null;
  const feed = await load2("v1.1/game/" + q.gamePk + "/feed/live");
  const game = feed.gameData;
  if (feed.gamePk !== q.gamePk || !gameTypes.has(game?.game?.type) || !(Date.parse(game.datetime?.dateTime) < now)) return null;
  const status2 = game.status?.detailedState;
  if (["Canceled", "Cancelled"].includes(status2)) return "void";
  if (status2 !== "Final") return null;
  const [group, field] = markets.get(q.market);
  const sides = feed.liveData?.boxscore?.teams;
  const players = [sides?.away, sides?.home].flatMap((side) => {
    const player2 = side?.players?.["ID" + q.playerId];
    return player2?.person?.id === q.playerId ? [player2] : [];
  });
  if (players.length !== 1) return null;
  const [player] = players;
  const stat = player.stats?.[group === "hitting" ? "batting" : group];
  if (!stat || (group === "pitching" ? stat.gamesStarted !== 1 || !(stat.battersFaced > 0) : !/^[1-9]00$/.test(player.battingOrder ?? "") || !(stat.plateAppearances > 0))) return null;
  return Number.isSafeInteger(stat[field]) && stat[field] >= 0 ? stat[field] : null;
}

// netlify/functions/extra-history.mjs
var leagues = { baseball_mlb: "baseball/mlb", basketball_wnba: "basketball/wnba", basketball_wncaab: "basketball/womens-college-basketball", soccer_epl: "soccer/eng.1", soccer_spain_la_liga: "soccer/esp.1", soccer_usa_mls: "soccer/usa.1", soccer_germany_bundesliga: "soccer/ger.1", soccer_italy_serie_a: "soccer/ita.1", soccer_france_ligue_one: "soccer/fra.1" };
var norm3 = (s) => String(s || "").normalize("NFKD").replace(new RegExp("\\p{M}", "gu"), "").toLowerCase().replace(/[^a-z0-9]/g, "");
var cache4 = /* @__PURE__ */ new Map();
async function board(path, fetcher) {
  const old = cache4.get(path);
  if (old && old.until > Date.now()) return old.p;
  const p = (async () => {
    const end = /* @__PURE__ */ new Date(), start = new Date(end - 365 * 864e5), fmt = (d) => d.toISOString().slice(0, 10).replaceAll("-", "");
    const r = await fetcher("https://site.api.espn.com/apis/site/v2/sports/" + path + "/scoreboard?limit=1000&dates=" + fmt(start) + "-" + fmt(end), { signal: AbortSignal.timeout(9e3) });
    if (!r.ok) throw Error("feed unavailable");
    return (await r.json()).events || [];
  })();
  cache4.set(path, { p, until: Date.now() + 3e5 });
  return p;
}
function extract(events, q, now = Date.now()) {
  const teams = q.match.split(" @ ").map(norm3);
  if (teams.length !== 2 || teams.some((x) => !x)) return [];
  const subject = norm3(q.subject);
  if (q.market !== "totals" && !teams.includes(subject)) return [];
  const out = [];
  for (const e of events) {
    if (!e.id || !e.status?.type?.completed || !(Date.parse(e.date) < now)) continue;
    const c = e.competitions?.[0]?.competitors;
    if (c?.length !== 2 || c.some((x) => x.score == null || x.score === "" || !Number.isFinite(Number(x.score)))) continue;
    const names = c.map((x) => [x.team?.displayName, x.team?.shortDisplayName, x.team?.name].map(norm3));
    const idx = names.findIndex((ns) => ns.includes(subject));
    if (q.market === "totals") {
      if (!names.some((ns) => teams.some((t) => ns.includes(t)))) continue;
      out.push({ id: e.id, date: e.date, value: Number(c[0].score) + Number(c[1].score) });
    } else if (idx >= 0) out.push({ id: e.id, date: e.date, value: Number(c[idx].score) - Number(c[1 - idx].score) });
  }
  return out;
}
async function handler3(event) {
  const q = event.queryStringParameters || {}, path = leagues[q.key];
  const response = (statusCode, data) => ({ statusCode, headers: { "Content-Type": "application/json", "Cache-Control": statusCode === 200 ? "public, max-age=300" : "no-store" }, body: JSON.stringify(data) });
  if (supportsMlbProp(q)) {
    if (!q.subject || !q.match || q.subject.length > 150 || q.match.length > 250 || !q.event || q.event.length > 150)
      return response(404, { error: "Invalid MLB prop" });
    try {
      const history = await mlbHistory(q);
      return history ? response(200, history) : response(404, { error: "MLB player or event unavailable" });
    } catch {
      return response(503, { error: "MLB player history unavailable" });
    }
  }
  if (/^table_tennis(?:_[a-z0-9_]+)?$/.test(q.key ?? "") && q.market === "h2h") {
    if (!q.subject || !q.match || q.subject.length > 150 || q.match.length > 250 || !q.event || q.event.length > 150)
      return response(404, { error: "Invalid table tennis pick" });
    try {
      const h = await setkaHistory(q);
      return h ? response(200, h) : response(404, { error: "Setka Cup match could not be verified" });
    } catch {
      return response(503, { error: "Independent Setka Cup history unavailable" });
    }
  }
  if (!path || !["h2h", "spreads", "totals"].includes(q.market) || !q.event || !q.subject || !q.match || q.match.length > 250 || q.subject.length > 150 || !(Date.parse(q.start) > Date.now())) return response(404, { error: "Unsupported independent history" });
  try {
    return response(200, { source: "independent-results", key: q.key, event: q.event, market: q.market, subject: q.subject, samples: extract(await board(path, fetch), q) });
  } catch {
    return response(503, { error: "Independent feed unavailable" });
  }
}

// netlify/functions/mlb-prop-result.mjs
async function handler4(event) {
  const q = event.queryStringParameters ?? {};
  const response = (statusCode, body) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": statusCode === 200 ? "public, max-age=300" : "no-store"
    },
    body: JSON.stringify(body)
  });
  try {
    const value = await finalMlbResult({
      key: "baseball_mlb",
      market: q.market,
      playerId: Number(q.playerId),
      gamePk: Number(q.gamePk)
    });
    return value === null ? response(404, { error: "Final starter stat unavailable" }) : response(200, value === "void" ? { result: "void" } : { value });
  } catch {
    return response(503, { error: "MLB result unavailable" });
  }
}

// netlify/functions/table-tennis-matches.mjs
var endpoint = "https://api.tabletennisapi.com/v1/matches";
var allowed = /* @__PURE__ */ new Set(["scheduled", "live", "finished", "unconfirmed"]);
var cache5 = /* @__PURE__ */ new Map();
function parseMatches(body) {
  if (!Array.isArray(body?.data)) throw Error("Unsupported score feed response");
  const matches = /* @__PURE__ */ new Map();
  for (const match of body.data) {
    const sides = [match.sides?.find((s) => s.side === "a"), match.sides?.find((s) => s.side === "b")];
    if (!match.id || !allowed.has(match.status) || !Number.isFinite(Date.parse(match.start_time)) || !sides.every((side) => typeof side?.name === "string" && side.name.trim() && !/^(?:tbd|tba|bye)$/i.test(side.name.trim()))) continue;
    matches.set(String(match.id), {
      id: String(match.id),
      tournament: match.event?.name ?? "",
      date: match.start_time,
      discipline: match.discipline ?? "",
      status: match.status,
      sides: sides.map((side, i) => {
        const score = match.score?.[i === 0 ? "a" : "b"];
        return { name: side.name, score: Number.isSafeInteger(score) && score >= 0 ? score : null };
      })
    });
  }
  return {
    matches: [...matches.values()].sort((a, b) => Date.parse(a.date) - Date.parse(b.date)),
    partial: !!body.meta?.next_page || !!body.meta?.next_cursor
  };
}
function createHandler({
  key = () => process.env.TABLE_TENNIS_API_KEY,
  fetcher = fetch,
  now = () => Date.now(),
  memo = /* @__PURE__ */ new Map(),
  publicFeed = setkaBoard
} = {}) {
  const response = (statusCode, data) => ({
    statusCode,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": statusCode === 200 ? "public, max-age=30" : "no-store"
    },
    body: JSON.stringify(data)
  });
  let previousPublic;
  async function publicSnapshot() {
    const date = setkaDate(now());
    try {
      const matches = await publicFeed(date);
      previousPublic = { date, matches, fetchedAt: new Date(now()).toISOString() };
      return { ...previousPublic, stale: false };
    } catch (error) {
      if (previousPublic?.date === date && now() - Date.parse(previousPublic.fetchedAt) <= 9e5)
        return { ...previousPublic, stale: true };
      throw error;
    }
  }
  return async function handler6(event) {
    if (event.httpMethod && event.httpMethod !== "GET") return response(405, { status: "method-not-allowed" });
    const credential = key();
    async function publicScores() {
      try {
        const { matches, fetchedAt, stale } = await publicSnapshot();
        return response(200, { status: "ok", source: "Setka Cup", matches, fetchedAt, stale });
      } catch {
        return response(502, { status: "unavailable" });
      }
    }
    if (!credential) return publicScores();
    const date = new Intl.DateTimeFormat("en-CA", {
      timeZone: "America/New_York",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).format(now());
    if (!memo.has(date) || memo.get(date).until <= now()) {
      const request = (async () => {
        const params = new URLSearchParams({ date, per_page: "100" });
        const result = await fetcher(endpoint + "?" + params, {
          headers: { Authorization: "Bearer " + credential },
          signal: AbortSignal.timeout(6e3)
        });
        if (!result.ok) throw Error("Score feed unavailable");
        return parseMatches(await result.json());
      })();
      memo.clear();
      memo.set(date, { until: now() + 3e4, request });
    }
    try {
      const [premium, publicData] = await Promise.allSettled([
        memo.get(date).request,
        publicSnapshot()
      ]);
      if (premium.status !== "fulfilled" && publicData.status !== "fulfilled") return response(502, { status: "unavailable" });
      return response(200, {
        status: "ok",
        source: premium.status === "fulfilled" ? publicData.status === "fulfilled" ? "Table Tennis API and Setka Cup" : "Table Tennis API" : "Setka Cup",
        matches: [...publicData.value?.matches ?? [], ...premium.value?.matches ?? []],
        partial: !!premium.value?.partial,
        stale: !!publicData.value?.stale,
        fetchedAt: publicData.value?.fetchedAt
      });
    } catch {
      return response(502, { status: "unavailable" });
    }
  };
}
var handler5 = createHandler({ memo: cache5 });

// netlify/lib/accuracy-settlement.mjs
var import_pp66_audit = __toESM(require_pp66_audit(), 1);
var scoreboards = new Map(Object.entries({
  baseball_mlb: "baseball/mlb",
  basketball_wnba: "basketball/wnba",
  basketball_nba: "basketball/nba",
  americanfootball_nfl: "football/nfl",
  icehockey_nhl: "hockey/nhl",
  basketball_ncaab: "basketball/mens-college-basketball",
  basketball_wncaab: "basketball/womens-college-basketball",
  americanfootball_ncaaf: "football/college-football",
  soccer_epl: "soccer/eng.1",
  soccer_spain_la_liga: "soccer/esp.1",
  soccer_usa_mls: "soccer/usa.1",
  soccer_germany_bundesliga: "soccer/ger.1",
  soccer_italy_serie_a: "soccer/ita.1",
  soccer_france_ligue_one: "soccer/fra.1"
}));
function settleQuote({ fetcher = fetch, mlb = finalMlbResult, now = Date.now() } = {}) {
  const boards = /* @__PURE__ */ new Map();
  return async (row) => {
    const q = row.quote;
    const time = Date.parse(row.starts_at);
    if (!q || q.key !== row.sport || q.market !== row.market || Date.parse(q.start) !== time || !(time < now)) return null;
    if (supportsMlbProp(q)) {
      const side = String(q.side).toLowerCase();
      if (!["over", "under"].includes(side) || !Number.isFinite(q.line) || q.line < 0 || !Number.isInteger(q.line * 2)) return null;
      const value = await mlb(q);
      if (value === "void") return "void";
      if (!Number.isSafeInteger(value) || value < 0) return null;
      const delta = (value - q.line) * (side === "under" ? -1 : 1);
      return delta > 0 ? "win" : delta < 0 ? "loss" : "push";
    }
    if (!scoreboards.has(q.key) || !["h2h", "spreads", "totals"].includes(q.market)) return null;
    const url2 = "https://site.api.espn.com/apis/site/v2/sports/" + scoreboards.get(q.key) + "/scoreboard?limit=1000&dates=" + import_pp66_audit.default.scoreboardDates(time);
    if (!boards.has(url2)) boards.set(url2, (async () => {
      const response = await fetcher(url2, { signal: AbortSignal.timeout(4500) });
      if (!response.ok) throw Error("Scoreboard unavailable");
      const { events } = await response.json();
      if (!Array.isArray(events)) throw Error("Invalid scoreboard");
      return events;
    })());
    return import_pp66_audit.default.outcome(q, await boards.get(url2));
  };
}
async function settlePending({ database, settle = settleQuote(), now = () => /* @__PURE__ */ new Date() }) {
  const rows = await database.claim();
  let settled = 0;
  let failures = 0;
  let next = 0;
  async function work() {
    while (next < rows.length) {
      const row = rows[next++];
      try {
        const result = await settle(row);
        if (result && await database.finish(row, result, now().toISOString())) settled++;
      } catch {
        failures++;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(8, rows.length) }, work));
  return { examined: rows.length, settled, failures };
}

// netlify/functions/accuracy-settle.mjs
async function accuracy_settle_default() {
  const url2 = process.env.SUPABASE_URL;
  const secret = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url2 || !secret) return Response.json({ status: "Cloud settlement is unconfigured" });
  const headers = {
    apikey: secret,
    Authorization: "Bearer " + secret,
    "Content-Type": "application/json"
  };
  async function request(path, init) {
    const response = await fetch(new URL("/rest/v1/" + path, url2), {
      ...init,
      headers: { ...headers, ...init.headers },
      signal: AbortSignal.timeout(4500)
    });
    if (!response.ok) throw Error("Accuracy ledger HTTP " + response.status);
    return response.json();
  }
  try {
    const report = await settlePending({ database: {
      claim: () => request("rpc/pp_accuracy_claim", { method: "POST", body: JSON.stringify({ p_limit: 16 }) }),
      finish: async (row, result, settledAt) => {
        const filter = new URLSearchParams({
          owner_id: "eq." + row.owner_id,
          prediction_id: "eq." + row.prediction_id,
          result: "is.null",
          last_checked_at: "eq." + row.last_checked_at,
          select: "prediction_id"
        });
        const saved = await request("pp_accuracy_predictions?" + filter, {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify({ result, settled_at: settledAt })
        });
        return saved.length === 1;
      }
    } });
    return Response.json(report, { status: report.failures ? 502 : 200 });
  } catch {
    return Response.json({ error: "Cloud settlement failed" }, { status: 503 });
  }
}
export {
  handler3 as extraHistory,
  handler4 as mlbPropResult,
  accuracy_settle_default as runAccuracySettlement,
  handler5 as tableTennisMatches,
  handler2 as tennisOutcomes,
  handler as tennisProfile
};
