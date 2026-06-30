import { initBackground } from './background.js';
import { initNav } from './nav.js';
import { loadExport } from './data.js';

// ---------------------------------------------------------------------------
// Pool data — transcribed from research/parameters/parameter_pool.yaml
// ---------------------------------------------------------------------------
const POOLS = {
M0: [
  {id:'lambda',l:'λ (Feedback)',u:'W/(m²·K)',d:'Klima-Feedback-Parameter',s:'IPCC AR6 WG1 (2021)',
   p0_v:1.24,p0_k:'lambda',
   p1:{k:'lambda_p1',t:'triangular',min:0.93,mod:1.24,max:1.48},
   p2:{k:'lambda_p2',t:'uniform',min:0.74,max:1.86,p2m:'stress_test'},k:'primitive'},
  {id:'C',l:'C (Wärmekapazität)',u:'J/(m²·K)',d:'Effektive Wärmekapazität',s:'North et al. (1981)',
   p0_v:2.5e8,p0_k:'C',
   p1:{k:'C_p1',t:'triangular',min:1.5e8,mod:2.5e8,max:4.0e8},
   p2:{k:'C_p2',t:'uniform',min:5.0e7,max:1.0e9,p2m:'stress_test'},k:'primitive'},
  {id:'DeltaF_2xCO2',l:'ΔF₂ₓCO₂ (Forcing)',u:'W/m²',d:'Strahlungsantrieb bei CO₂-Verdopplung',s:'Myhre et al. (1998)',
   p0_v:3.71,p0_k:'DeltaF_2xCO2',
   p1:{k:'DeltaF_2xCO2_p1',t:'triangular',min:3.65,mod:3.71,max:3.95},
   p2:{k:'DeltaF_2xCO2_p2',t:'discrete',v:[3.71,3.93,3.99],p2m:'scenario_set'},k:'primitive'},
  {id:'F_aer',l:'F_aer (Aerosol)',u:'W/m²',d:'Aerosol-Forcing',s:'Bellouin et al. (2020)',
   p2:{k:'F_aer_p2',t:'uniform',min:-2.0,max:-0.3,p2m:'stress_test'},k:'primitive'},
  {id:'lambda_1',l:'λ₁ (Feedb.-Steig.)',u:'W/(m²·K²)',d:'Steigung für λ(T)',s:'Andrews et al. (2018)',
   p2:{k:'lambda_1_p2',t:'uniform',min:-0.2,max:0.4,p2m:'stress_test'},k:'primitive'},
  {id:'C_mixed',l:'C_mixed (Mix-Layer)',u:'J/(m²·K)',d:'Two-Box Mischschicht',s:'Geoffroy et al. (2013)',
   p2:{k:'C_mixed_p2',t:'uniform',min:4.0e7,max:2.5e8,p2m:'stress_test'},k:'primitive'},
  {id:'C_deep',l:'C_deep (Tiefsee)',u:'J/(m²·K)',d:'Two-Box Tiefozean',s:'Geoffroy et al. (2013)',
   p2:{k:'C_deep_p2',t:'uniform',min:5.0e8,max:4.0e9,p2m:'stress_test'},k:'primitive'},
  {id:'gamma_exchange',l:'γ (Austauschrate)',u:'W/(m²·K)',d:'Mischschicht-Tiefosean Austausch',s:'Geoffroy et al. (2013)',
   p2:{k:'gamma_exchange_p2',t:'uniform',min:0.3,max:1.5,p2m:'stress_test'},k:'primitive'},
  {id:'t_ramp',l:'t_ramp (Rampenzeit)',u:'Jahre',d:'Ramp-Zeit transientes Forcing',s:'CMIP5/CMIP6',
   p2:{k:'t_ramp_p2',t:'discrete',v:[50,100,200],p2m:'scenario_set'},k:'primitive'},
  // structural switches
  {id:'direct_total_forcing',l:'Forcing-Modus: Direkt',u:'–',d:'Direktes Gesamtforcing',s:'intern',k:'switch',p0_v:0,p0_k:'direct_total_forcing'},
  {id:'component_forcing_from_co2',l:'Forcing-Modus: CO₂-Mapping',u:'–',d:'Myhre-Mapping',s:'intern',k:'switch',p0_v:0,p0_k:'component_forcing_from_co2'},
  {id:'component_forcing_with_aerosols',l:'Forcing-Modus: CO₂+Aerosol',u:'–',d:'Aerosol-Pfad',s:'intern',k:'switch',p0_v:0,p0_k:'component_forcing_with_aerosols'},
  {id:'co2_forcing_mode_p2',l:'CO₂-Mapping (P2)',u:'–',d:'Strukturschalter P2',s:'intern',k:'switch',p2:{k:'co2_forcing_mode_p2',p2m:'structural_switch'}},
  {id:'transient_mode_p2',l:'Transient-Modus (P2)',u:'–',d:'Transiente Rampe',s:'intern',k:'switch',p2:{k:'transient_mode_p2',p2m:'structural_switch'}},
  {id:'two_box_mode_p2',l:'Two-Box-Modus (P2)',u:'–',d:'Two-Box aktiv',s:'intern',k:'switch',p2:{k:'two_box_mode_p2',p2m:'structural_switch'}},
  {id:'nonlinear_lambda_mode_p2',l:'Nichtlineares λ (P2)',u:'–',d:'λ(T) aktiv',s:'intern',k:'switch',p2:{k:'nonlinear_lambda_mode_p2',p2m:'structural_switch'}},
],
M1: [
  {id:'S0',l:'S₀ (Solarkonstante)',u:'W/m²',d:'Exogener Szenarioinput',s:'Kopp & Lean (2011)',
   p0_v:1361,p0_k:'S0',
   p1:{k:'S0_p1',t:'triangular',min:1360,mod:1361,max:1362},
   p2:{k:'S0_p2',t:'discrete',v:[1360,1365,1370],p2m:'scenario_set'},k:'primitive'},
  {id:'A_OLR',l:'A_OLR (OLR Intercept)',u:'W/m²',d:'OLR-Intercept',s:'North & Coakley',
   p0_v:203.3,p0_k:'A_OLR',
   p1:{k:'A_OLR_p1',t:'triangular',min:193.1,mod:203.3,max:213.5},
   p2:{k:'A_OLR_p2',t:'discrete',v:[203.3,210.2,211.2],p2m:'scenario_set'},k:'primitive'},
  {id:'B_OLR',l:'B_OLR (OLR Steigung)',u:'W/(m²·K)',d:'OLR-Steigung',s:'North & Coakley',
   p0_v:2.09,p0_k:'B_OLR',
   p1:{k:'B_OLR_p1',t:'triangular',min:1.90,mod:2.09,max:2.15},
   p2:{k:'B_OLR_p2',t:'uniform',min:1.55,max:2.30,p2m:'stress_test'},k:'primitive'},
  {id:'D_diffusion',l:'D (Diffusion)',u:'W/(m²·K)',d:'Meridionaler Diffusionskoeffizient',s:'North-Review',
   p0_v:0.649,p0_k:'D_diffusion',
   p1:{k:'D_diffusion_p1',t:'triangular',min:0.50,mod:0.649,max:0.75},
   p2:{k:'D_diffusion_p2',t:'uniform',min:0.25,max:1.00,p2m:'stress_test'},k:'primitive'},
  {id:'C_land',l:'C_land (Land Kapazität)',u:'J/(m²·K)',d:'Wärmekapazität Land',s:'TransEBM Table 2',
   p0_v:2.66e6,p0_k:'C_land',
   p1:{k:'C_land_p1',t:'triangular',min:2.0e6,mod:2.66e6,max:3.5e6},
   p2:{k:'C_land_p2',t:'uniform',min:1.5e6,max:5.0e6,p2m:'stress_test'},k:'primitive'},
  {id:'C_ocean',l:'C_ocean (Ozean Kapazität)',u:'J/(m²·K)',d:'Wärmekapazität Ozean',s:'TransEBM tuned',
   p0_v:3.95e8,p0_k:'C_ocean',
   p1:{k:'C_ocean_p1',t:'triangular',min:3.0e8,mod:3.95e8,max:4.0e8},
   p2:{k:'C_ocean_p2',t:'uniform',min:1.5e8,max:8.0e8,p2m:'stress_test'},k:'primitive'},
  {id:'alpha_free',l:'α_free (Freie Albedo)',u:'–',d:'Albedo eisfreie Flächen',s:'Budyko/North',
   p0_v:0.30,p0_k:'alpha_free',
   p1:{k:'alpha_free_p1',t:'triangular',min:0.27,mod:0.30,max:0.33},
   p2:{k:'alpha_free_p2',t:'uniform',min:0.27,max:0.33,p2m:'stress_test'},k:'primitive'},
  {id:'alpha_ice',l:'α_ice (Eis-Albedo)',u:'–',d:'Albedo eisbedeckter Flächen',s:'Budyko/North',
   p0_v:0.62,p0_k:'alpha_ice',
   p1:{k:'alpha_ice_p1',t:'triangular',min:0.56,mod:0.62,max:0.68},
   p2:{k:'alpha_ice_p2',t:'uniform',min:0.55,max:0.75,p2m:'stress_test'},k:'primitive'},
  {id:'T_freeze',l:'T_freeze (Gefrierpunkt)',u:'°C',d:'Schwellentemperatur für Eis',s:'Budyko/North',
   p0_v:-10,p0_k:'T_freeze',
   p1:{k:'T_freeze_p1',t:'triangular',min:-12.5,mod:-10.0,max:-7.5},
   p2:{k:'T_freeze_p2',t:'uniform',min:-15,max:0,p2m:'stress_test'},k:'primitive'},
  {id:'DT_ice',l:'ΔT_ice (Übergangsbreite)',u:'K',d:'Glättungsbreite Eis-Albedo-Übergang',s:'DR3 M1_DTICE',
   p0_v:2,p0_k:'DT_ice',
   p1:{k:'DT_ice_p1',t:'triangular',min:1.0,mod:2.0,max:3.0},
   p2:{k:'DT_ice_p2',t:'uniform',min:0.1,max:10,p2m:'stress_test'},k:'primitive'},
  {id:'f_land_zonal',l:'f_land (Landanteil zonal)',u:'–',d:'Zonaler Landanteil',s:'modern ref',
   p0_v:0.29,p0_k:'f_land_zonal',
   p1:null,
   p2:{k:'f_land_zonal_p2',p2m:'scenario_set'},k:'field'},
  {id:'e_orbital',l:'e (Exzentrizität)',u:'–',d:'Orbitale Exzentrizität',s:'Berger/TransEBM',
   p0_v:0.016740,p0_k:'e_orbital',
   p1:null,
   p2:{k:'e_orbital_p2',t:'discrete',v:[0.005,0.0325,0.06],p2m:'scenario_set'},k:'primitive'},
  {id:'obliquity',l:'Obliquität',u:'rad',d:'Erdachsenneigung',s:'Berger/TransEBM',
   p0_v:0.409253,p0_k:'obliquity',
   p1:null,
   p2:{k:'obliquity_p2',t:'discrete',v:[0.385718,0.398808,0.427606],p2m:'scenario_set'},k:'primitive'},
  {id:'perihelion',l:'Perihel',u:'rad',d:'Perihellänge',s:'Berger/TransEBM',
   p0_v:1.783037,p0_k:'perihelion',
   p1:null,
   p2:{k:'perihelion_p2',t:'discrete',v:[0,1.570796,4.712389],p2m:'scenario_set'},k:'primitive'},
  // Phase 12
  {id:'q_olr',l:'q_olr (OLR Kopplung)',u:'–',d:'Kopplungsindex A_OLR/B_OLR',s:'intern',
   p1:{k:'q_olr_p1',t:'triangular',min:0.95,mod:1.0,max:1.05},k:'primitive'},
  {id:'q_ice',l:'q_ice (Eis Kopplung)',u:'–',d:'Kopplungsindex Eis-Albedo-Familie',s:'intern',
   p1:{k:'q_ice_p1',t:'triangular',min:0.9,mod:1.0,max:1.1},k:'primitive'},
  {id:'F_aer_M1',l:'F_aer (Aerosol M1)',u:'W/m²',d:'Additives Aerosol-Forcing',s:'Bellouin et al. (2020)',
   p2:{k:'F_aer_M1_p2',t:'uniform',min:-1.5,max:0.5,p2m:'stress_test'},k:'primitive'},
  {id:'D_eq',l:'D_eq (Äquator-Diff.)',u:'W/(m²·K)',d:'Diffusion Äquatorregion',s:'intern',
   p2:{k:'D_eq_p2',t:'triangular',min:0.45,mod:0.649,max:0.85,p2m:'stress_test'},k:'primitive'},
  {id:'D_mid',l:'D_mid (Mittelbr.-Diff.)',u:'W/(m²·K)',d:'Diffusion Mittelbreiten',s:'intern',
   p2:{k:'D_mid_p2',t:'triangular',min:0.45,mod:0.649,max:0.85,p2m:'stress_test'},k:'primitive'},
  {id:'D_pol',l:'D_pol (Polare Diff.)',u:'W/(m²·K)',d:'Diffusion polare Breiten',s:'intern',
   p2:{k:'D_pol_p2',t:'triangular',min:0.45,mod:0.649,max:0.85,p2m:'stress_test'},k:'primitive'},
  {id:'A_ref_p0_m1',l:'A_ref (M1 Referenz)',u:'W/m²',d:'Referenz-OLR-Intercept für CO2',s:'M1 P0-Tuning',
   p0_v:203.3,p0_k:'A_ref_p0_m1',k:'primitive'},
  {id:'CO2_ref_p0_m1',l:'CO₂_ref (M1)',u:'ppm',d:'Präindustrielles Referenz-CO2',s:'IPCC',
   p0_v:278.3,p0_k:'CO2_ref_p0_m1',k:'primitive'},
  {id:'CO2_p2_m1',l:'CO₂ (M1 P2)',u:'ppm',d:'CO2-Szenarien',s:'M1 P2',
   p2:{k:'CO2_p2_m1',t:'discrete',v:[185,264,315,369,560],p2m:'scenario_set'},k:'primitive'},
  {id:'CO2_s_p2_m1',l:'CO₂_s (M1 P2)',u:'W/m²',d:'Forcing-Konvention',s:'M1 P2',
   p2:{k:'CO2_s_p2_m1',t:'discrete',v:[5.35,3.93,3.99],p2m:'scenario_set'},k:'primitive'},
  // Switches
  {id:'transport_north_diffusion',l:'Transport: North-Diffusion',u:'–',d:'Standard-Transport',s:'intern',k:'switch',p0_v:0,p0_k:'transport_north_diffusion'},
  {id:'transport_budyko',l:'Transport: Budyko',u:'–',d:'Budyko-Relaxation',s:'intern',k:'switch',p2:{k:'transport_budyko',p2m:'structural_switch'}},
  {id:'transport_sellers',l:'Transport: Sellers',u:'–',d:'Sellers-artiger Transport',s:'intern',k:'switch',p2:{k:'transport_sellers',p2m:'structural_switch'}},
  {id:'alpha_snow_p2',l:'α_snow (3-Zustand)',u:'–',d:'Schnee-Albedo Schema',s:'intern',k:'switch',p2:{k:'alpha_snow_p2',t:'uniform',min:0.70,max:0.85,p2m:'structural_switch'}},
  {id:'hard_ice_p2',l:'Harte Eis-Schwelle',u:'–',d:'Diskrete Eis-Albedo',s:'intern',k:'switch',p2:{k:'hard_ice_p2',p2m:'structural_switch'}},
  {id:'aerosol_mode_p2',l:'Aerosol-Modus (P2)',u:'–',d:'Aktiviert Aerosol-Forcing',s:'intern',k:'switch',p2:{k:'aerosol_mode_p2',p2m:'structural_switch'}},
  {id:'variable_D_mode_p2',l:'Variables D (P2)',u:'–',d:'Breitenabhängiges D',s:'intern',k:'switch',p2:{k:'variable_D_mode_p2',p2m:'structural_switch'}},
  {id:'S_annual_mean_profile_p2',l:'Insolation: S(x,t) saisonal',u:'–',d:'Saisonale Insolation',s:'intern',k:'switch',p2:{k:'S_annual_mean_profile_p2',p2m:'structural_switch'}},
],
M2: [
  {id:'CO2',l:'CO₂',u:'ppm',d:'CO₂-Konzentration',s:'Ziegler & Rehfeld 2021',
   p0_v:315,p0_k:'CO2',
   p2:{k:'CO2_p2',t:'discrete',v:[185,264,315,369,560],p2m:'scenario_set'},k:'primitive'},
  {id:'CO2_ref',l:'CO₂_ref',u:'ppm',d:'Referenz-CO₂',s:'Ziegler & Rehfeld 2021',
   p0_v:315,p0_k:'CO2_ref',
   p2:{k:'CO2_ref_p2',t:'discrete',v:[278.3,315],p2m:'scenario_set'},k:'primitive'},
  {id:'CO2_s',l:'CO₂_s (Forcing-Koeff.)',u:'W/m²',d:'CO₂-Forcingkoeffizient',s:'Myhre 1998',
   p0_v:5.35,p0_k:'CO2_s',
   p1:{k:'CO2_s_p1',t:'triangular',min:5.30,mod:5.35,max:5.40},
   p2:{k:'CO2_s_p2',t:'discrete',v:[5.35,3.93,3.99],p2m:'scenario_set'},k:'primitive'},
  {id:'A_ref',l:'A_ref (OLR Referenz)',u:'W/m²',d:'OLR-Referenzintercept',s:'Ziegler & Rehfeld 2021',
   p0_v:210.2,p0_k:'A_ref',
   p1:{k:'A_ref_p1',t:'triangular',min:209.9,mod:210.2,max:210.5},
   p2:{k:'A_ref_p2',t:'discrete',v:[210.2,210.3],p2m:'scenario_set'},k:'primitive'},
  {id:'B_damping',l:'B_damping (Dämpfung)',u:'W/(m²·K)',d:'Radiative Dämpfung',s:'Ziegler & Rehfeld 2021',
   p0_v:2.13,p0_k:'B_damping',
   p1:{k:'B_damping_p1',t:'triangular',min:2.03,mod:2.13,max:2.23},
   p2:{k:'B_damping_p2',t:'uniform',min:1.90,max:2.30,p2m:'stress_test'},k:'primitive'},
  {id:'S0_TransEBM',l:'S₀ (TransEBM)',u:'W/m²',d:'Solarkonstante',s:'Ziegler & Rehfeld 2021',
   p0_v:1362,p0_k:'S0_TransEBM',
   p1:{k:'S0_TransEBM_p1',t:'triangular',min:1361.5,mod:1362,max:1362.5},
   p2:{k:'S0_TransEBM_p2',t:'discrete',v:[1360,1362,1365,1370],p2m:'scenario_set'},k:'primitive'},
  {id:'e_orbital_TransEBM',l:'e (Exzentrizität)',u:'–',d:'Orbitale Exzentrizität',s:'Berger',
   p0_v:0.01674,p0_k:'e_orbital_TransEBM',
   p2:{k:'e_orbital_TransEBM_p2',t:'discrete',v:[0.005,0.0325,0.06],p2m:'scenario_set'},k:'primitive'},
  {id:'obliquity_TransEBM',l:'Obliquität',u:'rad',d:'Erdachsenneigung',s:'Berger',
   p0_v:0.409253,p0_k:'obliquity_TransEBM',
   p2:{k:'obliquity_TransEBM_p2',t:'discrete',v:[0.385718,0.398808,0.427606],p2m:'scenario_set'},k:'primitive'},
  {id:'perihelion_TransEBM',l:'Perihel',u:'rad',d:'Perihellänge',s:'Berger',
   p0_v:1.783037,p0_k:'perihelion_TransEBM',
   p2:{k:'perihelion_TransEBM_p2',t:'discrete',v:[0,1.570796,4.712389],p2m:'scenario_set'},k:'primitive'},
  // Fields & bundles
  {id:'world_mask',l:'Land-See-Maske',u:'–',d:'Moderne Referenzkarte',s:'intern',
   p0_v:'modern_default',p0_k:'world_mask',
   p2:{k:'world_mask_p2',p2m:'scenario_set'},k:'field'},
  {id:'ice_mask',l:'Eismaske',u:'–',d:'Eis-/Schneemaske',s:'intern',
   p0_v:'ICE_MAP_false',p0_k:'ice_mask',
   p2:{k:'ice_mask_p2',p2m:'scenario_set'},k:'field'},
  {id:'albedo_coefficient_bundle',l:'Albedo-Bündel',u:'–',d:'Albedo-Koeffizienten',s:'TransEBM Table 1',
   p0_v:0.32,p0_k:'albedo_coefficient_bundle',
   p2:{k:'albedo_coefficient_bundle_p2',p2m:'scenario_set'},k:'field_bundle'},
  {id:'heat_capacity_coefficient_bundle',l:'Wärmekap.-Bündel',u:'J/(m²·K)',d:'Wärmekapazitäts-Koeff.',s:'TransEBM Table 2',
   p0_v:3.9447e8,p0_k:'heat_capacity_coefficient_bundle',
   p2:{k:'heat_capacity_coefficient_bundle_p2',p2m:'scenario_set'},k:'field_bundle'},
  {id:'kappa_bundle',l:'κ-Bündel',u:'W/°C',d:'Transportkoeffizienten',s:'TransEBM Table 1',
   p0_v:0.90,p0_k:'kappa_bundle',
   p2:{k:'kappa_bundle_p2',p2m:'scenario_set'},k:'field_bundle'},
  // Numerical
  {id:'grid_resolution',l:'Gitterauflösung',u:'–',d:'Standard T42_128x64',s:'intern',
   p0_v:'T42_128x64',p0_k:'grid_resolution',
   p2:{k:'grid_resolution_p2',p2m:'scenario_set'},k:'numerical'},
  {id:'time_steps_per_year',l:'Zeitschritte/Jahr',u:'–',d:'Numerische Auflösung',s:'intern',
   p0_v:48,p0_k:'time_steps_per_year',
   p2:{k:'time_steps_per_year_p2',t:'discrete',v:[24,48,96],p2m:'stress_test'},k:'numerical'},
  {id:'spinup_years',l:'Spinup-Jahre',u:'Jahre',d:'Dauer bis Equilibrierung',s:'intern',
   p0_v:35,p0_k:'spinup_years',
   p2:{k:'spinup_years_p2',t:'uniform',min:10,max:100,p2m:'stress_test'},k:'numerical'},
  // Structural switches
  {id:'ice_ebm_p2',l:'ICE_EBM (interakt. Eis)',u:'–',d:'Seeeis-Komponente',s:'intern',k:'switch',p2:{k:'ice_ebm_p2',p2m:'structural_switch'}},
  {id:'orig_parameterization_p2',l:'ORIG Param.',u:'–',d:'Vorgängerparametrisierung',s:'intern',k:'switch',p2:{k:'orig_parameterization_p2',p2m:'structural_switch'}},
],
M3: [
  // Screening-Achsen (kein P1 — deterministisches Screening mit Szenario-/P2-Charakter)
  {id:'co2_multiplier',l:'CO₂-Faktor',u:'×',d:'Vielfaches des Kontroll-CO₂ (Screening-Achse)',s:'M3.12 Screening-DOE',
   p0_v:1,p0_k:'co2_multiplier',
   p1:null,
   p2:{k:'co2_multiplier_screening',t:'discrete',v:[0.5,1,2,4],p2m:'screening_grid'},k:'primitive'},
  {id:'solar_scale',l:'Solar-Skalierung',u:'–',d:'Faktor auf die Solarkonstante (Screening-Achse)',s:'M3.12 Screening-DOE',
   p0_v:1.0,p0_k:'solar_scale',
   p1:null,
   p2:{k:'solar_scale_screening',t:'discrete',v:[0.97,0.98,0.99,1.0,1.01],p2m:'screening_grid'},k:'primitive'},
  // Feste Standardkonfiguration (P0)
  {id:'CO2_control_m3',l:'CO₂ (Kontrolle)',u:'ppmv',d:'Kontroll-CO₂ über radmod-Namelist (×2 = 600)',s:'ExoPlaSim radmod-Default',
   p0_v:300,p0_k:'CO2_control_m3',k:'primitive'},
  {id:'S0_m3',l:'S₀ (Solarkonstante)',u:'W/m²',d:'Earthlike-Solarkonstante bei solar_scale = 1',s:'ExoPlaSim Earthlike',
   p0_v:1367,p0_k:'S0_m3',k:'primitive'},
  {id:'resolution_m3',l:'Auflösung',u:'–',d:'Spektral T21, 32×64 Gauß-Gitter',s:'Paradise et al. (2022)',
   p0_v:'T21_32x64',p0_k:'resolution_m3',k:'numerical'},
  {id:'layers_m3',l:'Vertikalschichten',u:'–',d:'Atmosphärische Schichten (3D)',s:'ExoPlaSim Standard',
   p0_v:10,p0_k:'layers_m3',k:'numerical'},
  {id:'run_years_m3',l:'Laufzeit',u:'Jahre',d:'Modelljahre je Lauf (Gleichgewichtsstandard)',s:'M3.8 / M3.10',
   p0_v:35,p0_k:'run_years_m3',k:'numerical'},
  {id:'analysis_window_m3',l:'Analysefenster',u:'Jahre',d:'Mittelung über die letzten N Jahre (last10)',s:'M3-Standard (eingefroren)',
   p0_v:10,p0_k:'analysis_window_m3',k:'numerical'},
  {id:'ncpus_m3',l:'Rechenweise',u:'–',d:'Seriell (ncpus = 1; MPI nicht verfügbar)',s:'M3.11 Benchmark',
   p0_v:1,p0_k:'ncpus_m3',k:'numerical'},
  // Szenario-Schalter (P2)
  {id:'termination_p2_m3',l:'Termination-Shock (P2)',u:'–',d:'Abruptes solar_scale → 1.0 nach Spinup',s:'M3.15 Toy',k:'switch',p2:{k:'termination_p2_m3',p2m:'scenario_set'}},
  {id:'ensemble_seed_m3',l:'Ensemble-Seed (P2)',u:'–',d:'Distinkte SEED je Member (interne Variabilität)',s:'M3.13 Ensemble',k:'switch',p2:{k:'ensemble_seed_m3',p2m:'scenario_set'}},
],
};

// ---------- Helper: format distribution ----------
function fmtDist(obj) {
  if (!obj) return '—';
  if (obj.t === 'triangular') return `triangular\nmin=${obj.min}, mode=${obj.mod}, max=${obj.max}`;
  if (obj.t === 'uniform') return `uniform\nmin=${obj.min}, max=${obj.max}`;
  if (obj.t === 'discrete') return `discrete\n{${obj.v.join(', ')}}`;
  if (obj.p2m) return `Schalter: ${obj.p2m.replace(/_/g,' ')}`;
  return '—';
}

// ---------- Generate section for a model ----------
function buildSection(modelId, formulaHtml, poolData, noteHtml) {
  const section = document.createElement('section');
  section.className = 'block';
  section.id = modelId.toLowerCase();
  section.setAttribute('data-section', modelId.toLowerCase());

  const wrap = document.createElement('div');
  wrap.className = 'wrap';

  const eyebrow = document.createElement('div');
  eyebrow.className = 'eyebrow';
  eyebrow.innerHTML = `<span class="n">Modell ${modelId}</span> Parameter-Pool <span class="ln"></span>`;
  wrap.appendChild(eyebrow);

  const head = document.createElement('h2');
  head.className = 'section-head';
  head.textContent = `Parameter-Pool: ${modelId}`;
  wrap.appendChild(head);

  // Formula block
  const formulaDiv = document.createElement('div');
  formulaDiv.className = 'formula-block';
  formulaDiv.innerHTML = formulaHtml;
  wrap.appendChild(formulaDiv);

  // Optional context note (e.g. M3 sits outside the validated matrix)
  if (noteHtml) {
    const noteDiv = document.createElement('div');
    noteDiv.innerHTML = noteHtml;
    wrap.appendChild(noteDiv);
  }

  // Pool table
  const tableWrapper = document.createElement('div');
  tableWrapper.className = 'pool-table-wrapper';
  const table = document.createElement('table');
  table.className = 'pool-table';
  table.id = `pool-table-${modelId.toLowerCase()}`;
  
  const thead = document.createElement('thead');
  thead.innerHTML = `<tr>
    <th>Parameter</th><th>Einheit</th><th>P0-Wert</th><th>P1-Verteilung</th><th>P2-Verteilung</th><th>Quelle</th><th>Realisiert (Min–Max)</th>
  </tr>`;
  table.appendChild(thead);
  
  const tbody = document.createElement('tbody');
  poolData.forEach(param => {
    const tr = document.createElement('tr');
    const keys = [];
    if (param.p0_k) keys.push(param.p0_k);
    if (param.p1 && param.p1.k) keys.push(param.p1.k);
    if (param.p2 && param.p2.k) keys.push(param.p2.k);
    tr.setAttribute('data-keys', keys.join(','));
    
    const p0Str = param.p0_v !== undefined && param.p0_v !== null ? String(param.p0_v) : '—';
    const p1Str = fmtDist(param.p1);
    const p2Str = fmtDist(param.p2);
    const sourceStr = param.s || '';
    const p2Note = param.p2 && param.p2.p2m ? `<span class="tag-p2">P2 ${param.p2.p2m.replace(/_/g,' ')}</span>` : '';
    
    tr.innerHTML = `
      <td><b>${param.l}</b><br><small>${param.d||''}</small></td>
      <td class="mono">${param.u}</td>
      <td class="mono">${p0Str}</td>
      <td class="mono" style="white-space:pre-wrap">${p1Str}</td>
      <td class="mono" style="white-space:pre-wrap">${p2Str} ${p2Note}</td>
      <td class="source-note">${sourceStr}</td>
      <td class="realized">—</td>
    `;
    tbody.appendChild(tr);
  });
  
  table.appendChild(tbody);
  tableWrapper.appendChild(table);
  wrap.appendChild(tableWrapper);
  
  section.appendChild(wrap);
  return section;
}

// ---------- Build entire page ----------
function buildPage() {
  const app = document.getElementById('app');
  if (!app) return;
  
  const subNav = document.createElement('nav');
  subNav.className = 'sub-nav';
  subNav.id = 'toc';
  subNav.innerHTML = `<div class="wrap">
    <a href="#m0">M0</a>
    <a href="#m1">M1</a>
    <a href="#m2">M2</a>
    <a href="#m3">M3</a>
  </div>`;
  app.appendChild(subNav);

  const formulas = {
    M0: `<p><code>C · dΔT/dt = F(t) − λ·ΔT</code></p><p>Diagnostik: <code>ECS = ΔF₂ₓCO₂ / λ</code>, <code>τ = C / λ</code></p>`,
    M1: `<p><code>C(x) · ∂T/∂t = S(x)·(1 − α(x,T)) − (A + B·T) + ∂<sub>x</sub>(D · ∂<sub>x</sub>T)</code></p><p>mit <em>x = sin(Breite)</em></p>`,
    M2: `<p><code>C(φ,λ) · ∂T/∂t = S(φ,λ)·(1 − α) − (A + B·T) + ∇·(D ∇T)</code></p><p>TransEBM v1.0 (Ziegler &amp; Rehfeld 2021)</p>`,
    M3: `<p>ExoPlaSim löst die <em>primitiven Gleichungen</em> der Atmosphäre auf einem 3D-Gitter (T21 · 10 Schichten) — <b>keine</b> geschlossene EBM-Formel.</p><p>Explorative Antwortfläche aus dem Screening (r² ≈ 0.999 — <b>kein</b> trainiertes Surrogat, <b>kein</b> P1):</p><p><code>ΔT<sub>glob</sub> ≈ 7.39 · ln(CO₂-Faktor) + 273.45 · (solar_scale − 1) + 0.14</code> &nbsp;[K]</p><div class="diag">≈ +5.1 K je CO₂-Verdopplung &nbsp;·&nbsp; ≈ −2.7 K je −1 % Solar &nbsp;·&nbsp; −2 % Solar ≈ eine CO₂-Verdopplung</div>`,
  };

  const notes = {
    M3: `<p class="expert-only" style="font-size:13px;color:var(--mute);max-width:780px;margin:0 0 6px;">M3 steht <b>neben</b> der validierten M0/M1/M2-Matrix, nicht darin. Es hat bewusst <b>kein literaturgestütztes P1-Band</b> und wird nicht Monte-Carlo-gesampelt; die beiden Achsen CO₂-Faktor und Solar-Skalierung werden als deterministisches <b>Screening</b> (Szenario-/P2-Charakter) variiert. Die Spalte „Realisiert" bleibt darum leer. Alle Werte stammen aus den committeten M3-Ergebnis-JSONs.</p><p class="simple-only" style="font-size:13px;color:var(--mute);max-width:780px;margin:0 0 6px;">M3 läuft <b>neben</b> den geprüften Modellen M0–M2, nicht über ihnen. Es hat keine abgesicherte Unsicherheits-Spanne und wird nicht zufällig durchgewürfelt — stattdessen werden CO₂ und Sonne auf einem festen Raster durchgespielt. Darum bleibt die Spalte „Realisiert" leer.</p>`,
  };

  for (const mid of ['M0','M1','M2','M3']) {
    const section = buildSection(mid, formulas[mid], POOLS[mid], notes[mid]);
    app.appendChild(section);
  }
}

// ---------- Scroll Spy ----------
function initScrollSpy() {
  const toc = document.getElementById('toc');
  if (!toc) return;
  const sections = Array.from(document.querySelectorAll('section[data-section]'));
  if (sections.length === 0) return;
  const topNav = document.querySelector('nav.top');
  
  const updateActive = () => {
    const offset = topNav ? topNav.offsetHeight : 65;
    const scrollY = window.scrollY + offset + 40;
    let current = sections[0].getAttribute('data-section');
    for (const section of sections) {
      if (scrollY >= section.offsetTop) {
        current = section.getAttribute('data-section');
      }
    }
    const links = toc.querySelectorAll('a');
    links.forEach(link => {
      const href = link.getAttribute('href')?.substring(1);
      link.classList.toggle('active', href === current);
    });
  };
  
  window.addEventListener('scroll', updateActive, { passive: true });
  updateActive();
}

// ---------- Enrich with realized ranges from export ----------
async function enrichRealized() {
  try {
    const data = await loadExport();
    const models = data.models || {};
    for (const modelId of ['M0','M1','M2']) {
      const model = models[modelId];
      if (!model) continue;
      const table = document.getElementById(`pool-table-${modelId.toLowerCase()}`);
      if (!table) continue;
      const rows = table.querySelectorAll('tbody tr');
      // collect all sample parameters across all manifests for this model
      const allSamples = [];
      const spaces = model.parameter_spaces || {};
      for (const spaceId of Object.keys(spaces)) {
        const manifests = spaces[spaceId].manifests || [];
        for (const m of manifests) {
          const samples = m.samples || [];
          for (const s of samples) {
            if (s.parameters) allSamples.push(s.parameters);
          }
        }
      }
      if (allSamples.length === 0) continue;
      rows.forEach(tr => {
        const keysStr = tr.getAttribute('data-keys');
        if (!keysStr) return;
        const keys = keysStr.split(',').filter(k => k);
        const values = [];
        for (const key of keys) {
          for (const params of allSamples) {
            if (params.hasOwnProperty(key)) {
              const v = parseFloat(params[key]);
              if (!isNaN(v)) values.push(v);
            }
          }
        }
        const cell = tr.querySelector('.realized');
        if (cell) {
          if (values.length > 0) {
            values.sort((a,b) => a-b);
            const min = values[0];
            const max = values[values.length-1];
            const median = values[Math.floor(values.length/2)];
            cell.textContent = `${min.toPrecision(4)} … ${max.toPrecision(4)} (Median ${median.toPrecision(4)})`;
            cell.classList.add('mono');
          } else {
            cell.textContent = 'nicht verfügbar';
          }
        }
      });
    }
  } catch (e) {
    console.warn('Realized ranges could not be loaded', e);
  }
}

// ---------- Init ----------
initBackground();
initNav();
document.addEventListener('DOMContentLoaded', () => {
  buildPage();
  initScrollSpy();
  const topNav = document.querySelector('nav.top');
  if (topNav) {
    document.documentElement.style.setProperty('--nav-height', `${topNav.offsetHeight}px`);
  }
  enrichRealized();
});
