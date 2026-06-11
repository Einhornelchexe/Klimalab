/**
 * M1 1D latitudinal energy-balance model — standard diffusive solver.
 *
 * Port of backend/climate_model/models/m1_latitudinal_ebm.py (solve_m1 + diagnostics).
 * Numerical algorithm: implicit Euler time stepping with tridiagonal Thomas solver.
 * All quantities in °C (Celsius) scale, consistent with the Python reference.
 *
 * Reference values:
 *   M1_P0: solveM1({S0:1361, A_OLR:203.3, B_OLR:2.09, D:0.649, C_land:2.66e6,
 *     C_ocean:3.95e8, f_land:0.29, alpha_free:0.3, alpha_ice:0.62, T_freeze:-10,
 *     DT_ice:2, F:0}) → gmt ≈ 16.0796, grad ≈ 31.7316, pa ≈ -3.834.
 *   M1_P1 sample: same but B_OLR:2.0039156439964194, D:0.6086243442060217,
 *     C_ocean:387034314.17929924 → gmt ≈ 16.6981, grad ≈ 33.6046, pa ≈ -3.2251.
 *
 * @module m1
 */

export const M1_CONST = Object.freeze({
    N_X: 65,
    S2: -0.48,
    T_INIT: 15.0,
    T_MAX: 3.15e8,
    DT: 1e6,
    SECONDS_PER_YEAR: 365.25 * 86400,
});

/**
 * Second Legendre polynomial P2(x) = (3x² − 1)/2.
 * @param {number|number[]} x
 * @returns {number|number[]}
 */
export function p2(x) {
    if (typeof x === 'number') return 0.5 * (3 * x * x - 1);
    return x.map(v => 0.5 * (3 * v * v - 1));
}

/**
 * Annual-mean insolation at sine-latitude x.
 * S(x) = (S0/4) · (1 + s₂ · P₂(x)).
 * @param {number|number[]} x - sin(latitude) ∈ [−1, 1]
 * @param {number} S0 - solar constant (W m⁻²)
 * @param {number} [s2=-0.48] - Legendre P2 coefficient
 * @returns {number|number[]}
 */
export function insolation(x, S0, s2 = M1_CONST.S2) {
    if (typeof x === 'number') return (S0 / 4) * (1 + s2 * p2(x));
    return x.map(v => (S0 / 4) * (1 + s2 * p2(v)));
}

/**
 * Smooth ice-albedo transition via tanh.
 * If dt_ice ≤ 0 a hard Heaviside step is used:
 *   α = α_ice if T < T_freeze else α_free.
 * @param {number|number[]} T - temperature(s) in °C
 * @param {number} alpha_free
 * @param {number} alpha_ice
 * @param {number} T_freeze - freeze threshold (°C)
 * @param {number} dt_ice - smoothing width (°C); ≤ 0 for hard step
 * @returns {number|number[]}
 */
export function iceAlbedo(T, alpha_free, alpha_ice, T_freeze, dt_ice) {
    if (typeof T === 'number') {
        if (dt_ice <= 0) return T < T_freeze ? alpha_ice : alpha_free;
        return alpha_free + 0.5 * (alpha_ice - alpha_free) * (1 - Math.tanh((T - T_freeze) / dt_ice));
    }
    const n = T.length;
    const out = new Array(n);
    if (dt_ice <= 0) {
        for (let i = 0; i < n; i++) out[i] = T[i] < T_freeze ? alpha_ice : alpha_free;
    } else {
        for (let i = 0; i < n; i++) {
            out[i] = alpha_free + 0.5 * (alpha_ice - alpha_free) * (1 - Math.tanh((T[i] - T_freeze) / dt_ice));
        }
    }
    return out;
}

/**
 * Run the standard M1 diffusive EBM.
 *
 * @param {Object} p - parameter object.
 * @param {number} p.S0
 * @param {number} p.A_OLR
 * @param {number} p.B_OLR
 * @param {number} p.D
 * @param {number} p.C_land
 * @param {number} p.C_ocean
 * @param {number} [p.f_land=0.29]
 * @param {number} p.alpha_free
 * @param {number} p.alpha_ice
 * @param {number} p.T_freeze
 * @param {number} p.DT_ice
 * @param {number} [p.F=0] - constant forcing (W m⁻²)
 * @param {number} [p.F_aer=0] - aerosol forcing (W m⁻²)
 * @param {boolean} [p.hard_ice=false]
 * @param {number} [p.t_max=3.15e8]
 * @param {number} [p.dt=1e6]
 * @param {number} [p.N_x=65]
 * @param {number} [p.s2=-0.48]
 * @param {number|number[]} [p.T_init=15]
 * @returns {{x:number[], lat:number[], T:number[], gmt:number, dT:number, grad:number, pa:number|null, iceLine:number|null, iceLineLat:number|null}}
 */
export function solveM1({
    S0,
    A_OLR,
    B_OLR,
    D,
    C_land,
    C_ocean,
    f_land = 0.29,
    alpha_free,
    alpha_ice,
    T_freeze,
    DT_ice,
    F = 0,
    F_aer = 0,
    hard_ice = false,
    t_max = M1_CONST.T_MAX,
    dt = M1_CONST.DT,
    N_x = M1_CONST.N_X,
    s2 = M1_CONST.S2,
    T_init = M1_CONST.T_INIT,
}) {
    const _dt_ice = hard_ice ? 0.01 : DT_ice;

    // Grid
    const x = linspace(-1, 1, N_x);
    const dx = 2 / (N_x - 1);
    const xEdges = new Array(N_x - 1);
    for (let i = 0; i < N_x - 1; i++) xEdges[i] = 0.5 * (x[i] + x[i + 1]);

    const coeffEdges = new Array(N_x - 1);
    for (let i = 0; i < N_x - 1; i++) coeffEdges[i] = D * (1 - xEdges[i] * xEdges[i]) / (dx * dx);

    // Heat capacity (zonally uniform when f_land is constant)
    const C_field = new Array(N_x);
    for (let i = 0; i < N_x; i++) C_field[i] = f_land * C_land + (1 - f_land) * C_ocean;

    // Annual-mean insolation profile (time-independent)
    const S_arr = insolation(x, S0, s2);

    // Initial temperature
    let T = new Array(N_x);
    const T_init_arr = new Array(N_x);
    if (typeof T_init === 'number') {
        for (let i = 0; i < N_x; i++) T[i] = T_init;
        for (let i = 0; i < N_x; i++) T_init_arr[i] = T_init;
    } else {
        if (T_init.length !== N_x) throw new Error(`T_init length must be ${N_x}, got ${T_init.length}`);
        for (let i = 0; i < N_x; i++) T[i] = T_init[i];
        for (let i = 0; i < N_x; i++) T_init_arr[i] = T_init[i];
    }

    // Pre-compute constant part of the LHS diagonal
    const main = new Array(N_x);
    for (let i = 0; i < N_x; i++) main[i] = C_field[i] / dt + B_OLR;

    const nSteps = Math.floor(t_max / dt) + 1;

    // Time stepping
    for (let step = 1; step < nSteps; step++) {
        const alpha = iceAlbedo(T, alpha_free, alpha_ice, T_freeze, _dt_ice);

        // RHS
        const rhs = new Array(N_x);
        for (let i = 0; i < N_x; i++) {
            rhs[i] = C_field[i] / dt * T[i] + S_arr[i] * (1 - alpha[i]) - A_OLR + F + F_aer;
        }

        // Tridiagonal matrix
        const diag = main.slice();
        for (let i = 0; i < N_x; i++) {
            if (i > 0) diag[i] += coeffEdges[i - 1];
            if (i < N_x - 1) diag[i] += coeffEdges[i];
        }
        const sub = new Array(N_x);
        sub[0] = 0;
        for (let i = 1; i < N_x; i++) sub[i] = -coeffEdges[i - 1];
        const sup = new Array(N_x - 1);
        for (let i = 0; i < N_x - 1; i++) sup[i] = -coeffEdges[i];

        T = solveTridiag(diag, sub, sup, rhs);
    }

    // Diagnostics
    const gmt = 0.5 * trapz(T, x);
    const dT = gmt - 0.5 * trapz(T_init_arr, x);
    const grad = equatorToPoleGradient(T, x);
    const pa = polarAmplification(T, T_init_arr, x);
    const ice = diagnosticIceLine(T, x, alpha_free, alpha_ice, T_freeze, _dt_ice);

    const lat = x.map(xi => Math.asin(xi) * 180 / Math.PI);

    return {
        x: x.slice(),
        lat,
        T: T.slice(),
        gmt,
        dT,
        grad,
        pa,
        iceLine: ice ? ice.x : null,
        iceLineLat: ice ? ice.lat : null,
    };
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function linspace(start, end, n) {
    const arr = new Array(n);
    const step = (end - start) / (n - 1);
    for (let i = 0; i < n; i++) arr[i] = start + step * i;
    return arr;
}

function trapz(y, x) {
    let sum = 0;
    for (let i = 0; i < x.length - 1; i++) {
        sum += (y[i] + y[i + 1]) * (x[i + 1] - x[i]) / 2;
    }
    return sum;
}

function interp(x0, x, y) {
    const n = x.length;
    if (x0 <= x[0]) return y[0];
    if (x0 >= x[n - 1]) return y[n - 1];
    let lo = 0, hi = n - 1;
    while (lo < hi - 1) {
        const mid = (lo + hi) >> 1;
        if (x[mid] <= x0) lo = mid;
        else hi = mid;
    }
    const t = (x0 - x[lo]) / (x[hi] - x[lo]);
    return y[lo] + t * (y[hi] - y[lo]);
}

function equatorToPoleGradient(T, x) {
    const T_eq = interp(0, x, T);
    const T_pole_n = interp(1, x, T);
    const T_pole_s = interp(-1, x, T);
    return T_eq - 0.5 * (T_pole_n + T_pole_s);
}

function polarAmplification(T_final, T_init, x) {
    const N = x.length;
    const lat_deg = new Array(N);
    const cos_phi = new Array(N);
    for (let i = 0; i < N; i++) {
        lat_deg[i] = Math.asin(x[i]) * 180 / Math.PI;
        cos_phi[i] = Math.max(Math.cos(lat_deg[i] * Math.PI / 180), 0);
    }
    const anom = new Array(N);
    for (let i = 0; i < N; i++) anom[i] = T_final[i] - T_init[i];

    let sumW = 0, sumWx = 0;
    for (let i = 0; i < N; i++) {
        sumW += cos_phi[i];
        sumWx += anom[i] * cos_phi[i];
    }
    const deltaGlobal = sumWx / sumW;
    if (Math.abs(deltaGlobal) < 1e-12) return null;

    let sumPolW = 0, sumPolWx = 0;
    for (let i = 0; i < N; i++) {
        if (Math.abs(lat_deg[i]) >= 60) {
            sumPolW += cos_phi[i];
            sumPolWx += anom[i] * cos_phi[i];
        }
    }
    if (sumPolW === 0) return null;
    const deltaPol = sumPolWx / sumPolW;
    return deltaPol / deltaGlobal;
}

function diagnosticIceLine(T, x, alpha_free, alpha_ice, T_freeze, dt_ice) {
    if (Math.abs(alpha_ice - alpha_free) < 1e-15) return null;
    const albedo = iceAlbedo(T, alpha_free, alpha_ice, T_freeze, dt_ice);
    const mid = 0.5 * (alpha_free + alpha_ice);
    const diff = albedo.map(a => a - mid);
    let idx = -1;
    for (let i = 0; i < diff.length - 1; i++) {
        if (diff[i] === 0) { idx = i; break; }
        if (diff[i] * diff[i + 1] < 0) { idx = i; break; }
    }
    if (idx === -1) return null;
    const s0 = diff[idx];
    const s1 = diff[idx + 1];
    const x_s = x[idx] + (x[idx + 1] - x[idx]) * (0 - s0) / (s1 - s0);
    const iceLineLat = Math.asin(x_s) * 180 / Math.PI;
    return { x: x_s, lat: iceLineLat };
}

function solveTridiag(diag, sub, sup, rhs) {
    const n = diag.length;
    const c = new Array(n);
    const d = new Array(n);
    c[0] = sup[0] / diag[0];
    d[0] = rhs[0] / diag[0];
    for (let i = 1; i < n; i++) {
        const denom = diag[i] - sub[i] * c[i - 1];
        c[i] = (i < n - 1 ? sup[i] : 0) / denom;
        d[i] = (rhs[i] - sub[i] * d[i - 1]) / denom;
    }
    const x = new Array(n);
    x[n - 1] = d[n - 1];
    for (let i = n - 2; i >= 0; i--) {
        x[i] = d[i] - c[i] * x[i + 1];
    }
    return x;
}
