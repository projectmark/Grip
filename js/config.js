/* ==========================================================================
   GRIP (Ride Or Die 2.0) — Single Source of Truth Configuratie
   ========================================================================== */

(function (global) {
  'use strict';

  const APP_META = {
  name: 'GRIP',
  subtitle: 'Ride Or Die 2.0',
  version: '2.0.0',
  storageKey: 'grip_ride_or_die_v2',
  weatherCachePrefix: 'grip_weather_v2_',
  fuelCacheKey: 'grip_cbs_fuel_v2',
};

  const API_CONFIG = {
  timezone: 'Europe/Amsterdam',
  weatherBaseUrl: 'https://api.open-meteo.com/v1/forecast',
  weatherModel: 'knmi_seamless',
  geocodingBaseUrl: 'https://geocoding-api.open-meteo.com/v1/search',
  reverseGeocodeBaseUrl: 'https://nominatim.openstreetmap.org/reverse',
  osrmBaseUrl: 'https://router.project-osrm.org/route/v1/driving',
  cbsBaseUrl: 'https://opendata.cbs.nl/ODataApi/odata/80416NED/TypedDataSet',
  minForceIntervalMs: 15 * 1000,
  slotMatchMaxDiffMs: 45 * 60 * 1000,
  geocodeCount: 6,
  citySuggestionLimit: 8,
  timeouts: {
    weather: 7000,
    geocode: 4000,
    reverseGeocode: 4000,
    geolocation: 8000,
    osrm: 6000,
    cbs: 6500,
  },
  cache: {
    weatherTtlMs: 10 * 60 * 1000,
    fuelTtlMs: 12 * 60 * 60 * 1000,
  },
};

  const DEFAULT_SETTINGS = Object.freeze({
  theme: 'light', // 'light' | 'auto' | 'dark'
  dayMode: 'today', // 'today' | 'next_workday'
  activeView: 'cockpit', // 'cockpit' | 'route' | 'garage' | 'profiles' | 'settings'
  hideIntermediateScores: true,
  simpleMode: false,
  fullscreenMode: false,
});

  const VALIDATION_BOUNDS = Object.freeze({
  maxStringLength: 60,
  maxProfiles: 25,
  maxBackupBytes: 512 * 1024,
  latitude: { min: -90, max: 90 },
  longitude: { min: -180, max: 180 },
  minTemp: { min: 0, max: 18 },
  maxGusts: { min: 35, max: 80 },
  motoConsumption: { min: 1.5, max: 20 },
  motoTankLiters: { min: 4, max: 45 },
  carConsumption: { min: 2, max: 25 },
  carTankLiters: { min: 15, max: 110 },
  unmannedDiscount: { min: 0, max: 0.35 },
  highwayMarkup: { min: 0, max: 0.35 },
  workdaysPerWeek: { min: 1, max: 7 },
  motoSharePercent: { min: 0, max: 100 },
  manualFuelPrice: { min: 0.5, max: 5.0 },
  validThemes: ['light', 'auto', 'dark'],
  validDayModes: ['today', 'next_workday'],
  validViews: ['cockpit', 'route', 'garage', 'profiles', 'settings'],
  validPumpModes: ['unmanned', 'cbs', 'highway', 'manual'],
  validChartRanges: [30, 90],
  validFuelTypes: ['euro95', 'super98', 'diesel'],
  validRainTolerances: ['strict_dry', 'short_shower', 'moderate_rain', 'all_weather'],
  validWaterproofLevels: ['none', 'shower_ok', 'waterproof'],
  validJacketWarmth: ['mesh', 'allround', 'winter'],
  validPantsWarmth: ['jeans', 'allround', 'winter'],
  validGlovesWarmth: ['summer', 'mid', 'winter', 'heated'],
});

  const WEATHER_DEFAULTS = Object.freeze({
  temp: 11,
  apparentTemp: 9,
  windSpeedKmh: 15,
  gustsKmh: 26,
  windDirDeg: 230,
  rainMm: 0,
  rainProb: 10,
  wmoCode: 2,
  visibilityM: 10000,
  fallbackCurrentWindKmh: 12,
  fallbackCurrentGustsKmh: 22,
  fallbackPressureHpa: 1015,
});

  const UI_CONFIG = Object.freeze({
  scoreRingCircumference: 301.59,
  scoreAnimDurationMs: 700,
  windGaugeMaxKmh: 80,
  tempGaugeMinC: -5,
  tempGaugeSpanC: 35,
  fuelChartWidth: 720,
  fuelChartHeight: 210,
  hourlyStripHours: 27,
  hourlyLookbackHours: 2,
  snackbarDurationMs: 3200,
});

  const ROUTE_CONFIG = {
  intervalMinutes: 15,
  minTailMinutes: 3,
  fallbackRoadFactor: 1.28,
  fallbackSpeedKmh: 76,
  fallbackSteps: 16,
  bucketDecimals: 1,
  nearestCityRadiusKm: 16,
  departureAlternativeOffsets: [-30, -15, 0, 15, 30, 45, 60, 90],
  bestAltScoreMin: 80,
  bestAltRainMaxMm: 0.1,
  secondAltMinGain: 8,
};

  const FUEL_CONFIG = {
  cbsLookbackDays: 120,
  super98Spread: 0.195,
  reserveFillFraction: 0.8,
  workweeksPerYear: 48,
  defaultOneWayKm: 35,
  fallbackDaysCount: 90,
  defaultPumpMode: 'unmanned',
  defaultUnmannedDiscount: 0.10,
  defaultHighwayMarkup: 0.15,
  defaultChartRange: 30,
  defaultWorkdaysPerWeek: 4,
  defaultMotoSharePercent: 75,
  fallbackBasePrices: {
    euro95: 2.196,
    super98: 2.391,
    diesel: 2.361,
  },
  manualDefaults: {
    euro95: 2.19,
    super98: 2.39,
    diesel: 2.36,
  },
};

  const BEAUFORT_LIMITS = [1, 5, 11, 19, 28, 38, 49, 61, 74, 88, 102, 117];

  const GRIP_LEVELS = {
  freezing: { percent: 25, label: 'Glad & vorstrisico', level: 'red' },
  coldWet: { percent: 50, label: 'Koud & spekglad (< 7 °C)', level: 'yellow' },
  heavyRain: { percent: 55, label: 'Glad & nat (zware regen)', level: 'yellow' },
  autumnLeaves: { percent: 65, label: 'Nat herfstbladerdek', level: 'yellow' },
  damp: { percent: 75, label: 'Vochtig asfalt', level: 'yellow' },
  trace: { percent: 85, label: 'Licht vochtig wegdek', level: 'green' },
  dry: { percent: 100, label: 'Optimaal droog', level: 'green' },
};

  const THRESHOLDS = {
  RAIN: {
    TRACE_MM: 0.05,
    LIGHT_MM: 0.15,
    MODERATE_MM: 0.8,
    HEAVY_MM: 1.5,
    SEVERE_MM: 2.0,
    CLOUDBURST_MM: 3.5,
    HIGH_PROB_PERCENT: 60,
    SEVERE_PROB_PERCENT: 75,
  },
  WIND: {
    MODERATE_GUSTS: 40,
    STRONG_GUSTS: 50,
    DEFAULT_MAX_GUSTS: 55,
    DANGEROUS_GUSTS: 75,
    STORM_GUSTS: 90,
  },
  TEMP: {
    FREEZING: 1.5,
    ICE_RISK: 2.0,
    HEATED_GLOVES_FLOOR: 3.0,
    COLD_RISK: 4.0,
    COMPOUND_COLD_WET: 7.0,
    DEFAULT_MIN: 8,
    FRESH_UPPER: 8.0,
    WARM_WARNING: 25,
    EXTREME_HEAT: 31,
  },
  SOLAR: {
    MAX_ALTITUDE_DEG: 18,
    MAX_AZIMUTH_DIFF_DEG: 35,
  },
};

  const WINTER_CODES = new Set([48, 56, 57, 66, 67, 71, 73, 75, 77, 85, 86]);
  const THUNDER_CODES = new Set([95, 96, 97, 99]);

  const WMO_CODES = {
  0: { label: 'Onbewolkt', emoji: '☀️' },
  1: { label: 'Licht bewolkt', emoji: '🌤️' },
  2: { label: 'Half bewolkt', emoji: '⛅' },
  3: { label: 'Zwaar bewolkt', emoji: '☁️' },
  45: { label: 'Mistig', emoji: '🌫️' },
  48: { label: 'Aanvriezende mist', emoji: '🥶🌫️' },
  51: { label: 'Lichte motregen', emoji: '🌦️' },
  53: { label: 'Matige motregen', emoji: '🌦️' },
  55: { label: 'Dichte motregen', emoji: '🌧️' },
  56: { label: 'Lichte ijzel / motregen', emoji: '🧊' },
  57: { label: 'Dichte ijzel', emoji: '🧊' },
  61: { label: 'Lichte regen', emoji: '🌧️' },
  63: { label: 'Matige regen', emoji: '🌧️' },
  65: { label: 'Zware regen', emoji: '⛈️' },
  66: { label: 'Lichte ijsregen', emoji: '🧊' },
  67: { label: 'Zware ijsregen', emoji: '🧊' },
  71: { label: 'Lichte sneeuwval', emoji: '❄️' },
  73: { label: 'Matige sneeuwval', emoji: '❄️' },
  75: { label: 'Zware sneeuwval', emoji: '❄️' },
  77: { label: 'Sneeuwkorrels', emoji: '❄️' },
  80: { label: 'Lichte regenbuien', emoji: '🌦️' },
  81: { label: 'Matige regenbuien', emoji: '🌧️' },
  82: { label: 'Felle regenbuien', emoji: '⛈️' },
  85: { label: 'Lichte sneeuwbuien', emoji: '🌨️' },
  86: { label: 'Zware sneeuwbuien', emoji: '🌨️' },
  95: { label: 'Onweer', emoji: '⛈️' },
  96: { label: 'Onweer met lichte hagel', emoji: '⛈️🧊' },
  97: { label: 'Zwaar onweer', emoji: '⛈️' },
  99: { label: 'Onweer met zware hagel', emoji: '⛈️🧊' },
};

  const DEDUCTION_RULES = {
  INSTANT_NOGO: {
    freezing: -65,
    thunder: -60,
    stormGusts: -55,
    cloudburst: {
      all_weather: -50,
      flexible: -55,
      avoid: -60,
    },
  },
  RAIN_TIERS: {
    severe: { all_weather: -28, flexible: -38, avoid: -50 },
    moderate: { all_weather: -16, flexible: -26, avoid: -38 },
    light: { all_weather: -9, flexible: -18, avoid: -28 },
    trace: { all_weather: -3, flexible: -7, avoid: -10 },
    probOnly: { all_weather: 0, flexible: 0, avoid: -10 },
  },
  WIND_TIERS: {
    overUserPlus10: -30,
    overUser: -20,
    over50: -15,
    over40: -5,
  },
  COMPOUND: {
    coldWet: -22,
    autumnLeaves: -8,
    coldHeatedGloves: -5,
    coldNoHeatedGloves: -20,
    fresh: -10,
    extremeHeat: -20,
    extremeHeatWithMesh: -12,
    noRainProtection: -6,
  },
  CAPS: {
    instantNoGo: 30,
    red: 45,
    yellowOrColdWet: 78,
  },
  TRIP_EXPOSURE: {
    briefMaxMm: 0.6,
    intermittentMaxMm: 1.5,
    strictDryPenalty: -15,
    briefShowerBonus: 5,
    briefShowerCap: 86,
    sustainedOnShort: -14,
    sustainedOnModerate: -10,
    jacketSoak: -8,
    pantsSoak: -6,
    bootsSoak: -6,
    glovesSoak: -5,
    allWeatherFactor: 0.35,
  },
};

  const WATERPROOF_LEVELS = {
  none: {
    id: 'none',
    label: 'Niet waterdicht',
    shortLabel: 'Niet waterdicht',
    desc: 'Wordt nat bij vrijwel elke regenbui',
  },
  shower_ok: {
    id: 'shower_ok',
    label: 'Redelijk (5–10m oké)',
    shortLabel: 'Redelijk waterdicht',
    desc: 'Houdt een kort buitje (5–10 min) tegen, slaat door bij langdurige/gietende regen',
  },
  waterproof: {
    id: 'waterproof',
    label: '100% Waterdicht',
    shortLabel: '100% Waterdicht',
    desc: 'Blijft droog, ook tijdens langdurige of zware regenval',
  },
};

  const TRIP_RAIN_TOLERANCES = {
  strict_dry: {
    id: 'strict_dry',
    baseProfile: 'avoid',
    label: 'Droog aankomen',
    desc: 'Liever geen regen onderweg; je wilt droog op bestemming aankomen.',
  },
  short_shower: {
    id: 'short_shower',
    baseProfile: 'flexible',
    label: 'Kort buitje oké (5–10 min)',
    desc: 'Een licht of kort buitje (5–10 min) kan wel, gietende regen over het traject niet.',
  },
  moderate_rain: {
    id: 'moderate_rain',
    baseProfile: 'flexible',
    label: 'Incidenteel nat / matige bui oké',
    desc: 'Regen onderweg is prima zolang het niet giet of door je kleding slaat.',
  },
  all_weather: {
    id: 'all_weather',
    baseProfile: 'all_weather',
    label: 'Nat is prima (Doorrijder)',
    desc: 'Regen maakt weinig uit; alleen rood bij gevaar (vorst, onweer, storm, wolkbreuk).',
  },
};

  const GEAR_ZONES_CONFIG = [
  {
    id: 'jacket',
    emoji: '🧥',
    label: 'Motorjas',
    warmthOptions: [
      { id: 'mesh', label: 'Doorwaaijas (Mesh)' },
      { id: 'allround', label: '3-seizoenen / Leer' },
      { id: 'winter', label: 'Warme jas (Thermo)' },
    ],
  },
  {
    id: 'pants',
    emoji: '👖',
    label: 'Motorbroek',
    warmthOptions: [
      { id: 'jeans', label: 'Motorjeans / Zomer' },
      { id: 'allround', label: 'Textiel / Leer' },
      { id: 'winter', label: 'Warme winterbroek' },
    ],
  },
  {
    id: 'gloves',
    emoji: '🧤',
    label: 'Handschoenen',
    warmthOptions: [
      { id: 'summer', label: 'Zomerhandschoenen' },
      { id: 'mid', label: 'Mid-season' },
      { id: 'winter', label: 'Winterhandschoenen' },
      { id: 'heated', label: 'Verwarmd / Handvat' },
    ],
  },
  {
    id: 'boots',
    emoji: '🥾',
    label: 'Laarzen & Sokken-bescherming',
    warmthOptions: null,
  },
];

  const GEAR_EXTRAS_CATALOG = [
  { id: 'rain_jacket', label: 'Losse regenjas', emoji: '☔' },
  { id: 'rain_pants', label: 'Losse regenbroek', emoji: '🛡️' },
  { id: 'rain_overshoes', label: 'Regenoverschoenen (tegen natte sokken)', emoji: '🥾' },
  { id: 'extra_pinlock', label: 'Pinlock anti-condens vizier', emoji: '🪖' },
  { id: 'extra_sunvisor', label: 'Zonnevizier / donker vizier', emoji: '🕶️' },
  { id: 'extra_collar', label: 'Windkol / nekwarmer', emoji: '🧣' },
];

  const NL_CITIES = [
  { name: 'Amsterdam', province: 'Noord-Holland', lat: 52.3676, lon: 4.9041 },
  { name: 'Rotterdam', province: 'Zuid-Holland', lat: 51.9244, lon: 4.4777 },
  { name: 'Den Haag', province: 'Zuid-Holland', lat: 52.0705, lon: 4.3007 },
  { name: 'Utrecht', province: 'Utrecht', lat: 52.0907, lon: 5.1214 },
  { name: 'Eindhoven', province: 'Noord-Brabant', lat: 51.4416, lon: 5.4697 },
  { name: 'Tilburg', province: 'Noord-Brabant', lat: 51.5606, lon: 5.0919 },
  { name: 'Groningen', province: 'Groningen', lat: 53.2194, lon: 6.5665 },
  { name: 'Almere', province: 'Flevoland', lat: 52.3508, lon: 5.2647 },
  { name: 'Breda', province: 'Noord-Brabant', lat: 51.5719, lon: 4.7683 },
  { name: 'Nijmegen', province: 'Gelderland', lat: 51.8126, lon: 5.8372 },
  { name: 'Apeldoorn', province: 'Gelderland', lat: 52.2112, lon: 5.9699 },
  { name: 'Haarlem', province: 'Noord-Holland', lat: 52.3874, lon: 4.6462 },
  { name: 'Arnhem', province: 'Gelderland', lat: 51.9851, lon: 5.8987 },
  { name: 'Enschede', province: 'Overijssel', lat: 52.2215, lon: 6.8937 },
  { name: 'Amersfoort', province: 'Utrecht', lat: 52.1561, lon: 5.3878 },
  { name: 'Zaanstad', province: 'Noord-Holland', lat: 52.4531, lon: 4.8136 },
  { name: "'s-Hertogenbosch", province: 'Noord-Brabant', lat: 51.6978, lon: 5.3037 },
  { name: 'Zwolle', province: 'Overijssel', lat: 52.5168, lon: 6.0830 },
  { name: 'Zoetermeer', province: 'Zuid-Holland', lat: 52.0575, lon: 4.4931 },
  { name: 'Leiden', province: 'Zuid-Holland', lat: 52.1601, lon: 4.4970 },
  { name: 'Leeuwarden', province: 'Friesland', lat: 53.2012, lon: 5.7999 },
  { name: 'Maastricht', province: 'Limburg', lat: 50.8514, lon: 5.6910 },
  { name: 'Dordrecht', province: 'Zuid-Holland', lat: 51.8133, lon: 4.6901 },
  { name: 'Ede', province: 'Gelderland', lat: 52.0402, lon: 5.6649 },
  { name: 'Alphen aan den Rijn', province: 'Zuid-Holland', lat: 52.1292, lon: 4.6555 },
  { name: 'Alkmaar', province: 'Noord-Holland', lat: 52.6324, lon: 4.7534 },
  { name: 'Emmen', province: 'Drenthe', lat: 52.7858, lon: 6.8976 },
  { name: 'Delft', province: 'Zuid-Holland', lat: 52.0116, lon: 4.3571 },
  { name: 'Deventer', province: 'Overijssel', lat: 52.2550, lon: 6.1639 },
  { name: 'Hilversum', province: 'Noord-Holland', lat: 52.2292, lon: 5.1669 },
];

  const COMMUTE_PRESETS = [
  { id: 'utr_ams', label: 'Utrecht ↔ Amsterdam (A2)', from: NL_CITIES[3], to: NL_CITIES[0] },
  { id: 'haa_ams', label: 'Haarlem ↔ Amsterdam (A9)', from: NL_CITIES[11], to: NL_CITIES[0] },
  { id: 'dhg_rtm', label: 'Den Haag ↔ Rotterdam (A13)', from: NL_CITIES[2], to: NL_CITIES[1] },
  { id: 'til_ehv', label: 'Tilburg ↔ Eindhoven (A58)', from: NL_CITIES[5], to: NL_CITIES[4] },
  { id: 'arn_nij', label: 'Arnhem ↔ Nijmegen (A325)', from: NL_CITIES[12], to: NL_CITIES[9] },
  { id: 'amf_utr', label: 'Amersfoort ↔ Utrecht (A28)', from: NL_CITIES[14], to: NL_CITIES[3] },
];

  const VEHICLE_PRESETS = {
  motorcycles: [
    {
      id: 'generic_moto',
      name: 'Standaard Motor (Allround)',
      consumption: 5.0,
      tankLiters: 15.0,
      fuelType: 'euro95',
      note: 'Anonieme standaardwaarde • 5,0 L/100km (1 op 20)',
    },
    {
      id: 'hornet_2002',
      name: 'Honda CB600F Hornet (2002)',
      consumption: 5.8,
      tankLiters: 16.0,
      fuelType: 'euro95',
      note: '600cc viercilinder carburateur • 5,8 L/100km (1 op 17,2)',
    },
    {
      id: 'mt07',
      name: 'Yamaha MT-07',
      consumption: 4.3,
      tankLiters: 14.0,
      fuelType: 'euro95',
      note: 'CP2 twin • zuinige woon-werk naked',
    },
    {
      id: 'duke790',
      name: 'KTM 790 Duke',
      consumption: 4.6,
      tankLiters: 14.0,
      fuelType: 'euro95',
      note: 'Scherpe parallel-twin',
    },
    {
      id: 'z900',
      name: 'Kawasaki Z900',
      consumption: 5.7,
      tankLiters: 17.0,
      fuelType: 'euro95',
      note: '948cc viercilinder',
    },
    {
      id: 'r1250gs',
      name: 'BMW R 1250 GS',
      consumption: 5.1,
      tankLiters: 20.0,
      fuelType: 'euro95',
      note: 'Lange-afstand touring boxer',
    },
    {
      id: 'africa_twin',
      name: 'Honda CRF1100L Africa Twin',
      consumption: 4.9,
      tankLiters: 18.8,
      fuelType: 'euro95',
      note: 'Allround adventure commuter',
    },
    {
      id: 'street_triple',
      name: 'Triumph Street Triple 765',
      consumption: 5.4,
      tankLiters: 15.0,
      fuelType: 'euro95',
      note: 'Sportieve driecilinder',
    },
    {
      id: 'tracer9',
      name: 'Yamaha Tracer 9 GT',
      consumption: 5.0,
      tankLiters: 18.0,
      fuelType: 'euro95',
      note: 'Sport-tourer met kuip',
    },
  ],
  cars: [
    {
      id: 'generic_car',
      name: 'Standaard Auto (Hatchback)',
      consumption: 6.0,
      tankLiters: 45.0,
      fuelType: 'euro95',
      note: 'Anonieme standaardwaarde • 6,0 L/100km (1 op 16,7)',
    },
    {
      id: 'swift_sport',
      name: 'Suzuki Swift Sport',
      consumption: 6.6,
      tankLiters: 42.0,
      fuelType: 'euro95',
      note: 'Lichte sportieve hatchback • referentie-auto',
    },
    {
      id: 'golf',
      name: 'Volkswagen Golf 1.5 TSI',
      consumption: 5.9,
      tankLiters: 50.0,
      fuelType: 'euro95',
      note: 'Allround middenklasser',
    },
    {
      id: 'clio_rs',
      name: 'Renault Clio R.S.',
      consumption: 7.4,
      tankLiters: 45.0,
      fuelType: 'super98',
      note: 'Hot hatch op Euro 98',
    },
    {
      id: 'mx5',
      name: 'Mazda MX-5 2.0',
      consumption: 6.9,
      tankLiters: 45.0,
      fuelType: 'euro95',
      note: 'Lichtgewicht roadster',
    },
    {
      id: 'peugeot_208',
      name: 'Peugeot 208 1.2 PureTech',
      consumption: 5.4,
      tankLiters: 44.0,
      fuelType: 'euro95',
      note: 'Compacte woon-werkauto',
    },
    {
      id: 'yaris_hybrid',
      name: 'Toyota Yaris Hybrid',
      consumption: 4.1,
      tankLiters: 36.0,
      fuelType: 'euro95',
      note: 'Ultra-zuinige hybride',
    },
    {
      id: 'octavia_tdi',
      name: 'Skoda Octavia 2.0 TDI',
      consumption: 4.7,
      tankLiters: 45.0,
      fuelType: 'diesel',
      note: 'Diesel snelwegcruiser',
    },
    {
      id: 'focus_ecoboost',
      name: 'Ford Focus 1.0 EcoBoost',
      consumption: 6.1,
      tankLiters: 52.0,
      fuelType: 'euro95',
      note: 'Ruime station / hatchback',
    },
  ],
};

  function createDefaultProfile(overrides = {}) {
  const id = overrides.id || 'profile_default';
  const defaultOrigin = NL_CITIES[3]; // Utrecht (centraal NL)
  const defaultDest = NL_CITIES[14]; // Amersfoort
  const defaultMoto = VEHICLE_PRESETS.motorcycles[0];
  const defaultCar = VEHICLE_PRESETS.cars[0];
  return {
    id,
    name: overrides.name || 'Standaard Profiel',
    riderTag: overrides.riderTag || 'Woon-werk & recreatief',
    route: {
      origin: { name: defaultOrigin.name, lat: defaultOrigin.lat, lon: defaultOrigin.lon },
      destination: { name: defaultDest.name, lat: defaultDest.lat, lon: defaultDest.lon },
      morningTime: '08:00',
      eveningTime: '17:00',
      workdays: [1, 2, 3, 4, 5],
      ...(overrides.route || {}),
    },
    preferences: {
      morningRainTolerance: 'short_shower',
      eveningRainTolerance: 'short_shower',
      minTemp: THRESHOLDS.TEMP.DEFAULT_MIN - 1,
      maxGusts: THRESHOLDS.WIND.DEFAULT_MAX_GUSTS,
      ...(overrides.preferences || {}),
    },
    gearZones: {
      jacket: { warmth: 'allround', waterproof: 'shower_ok' },
      pants: { warmth: 'allround', waterproof: 'shower_ok' },
      gloves: { warmth: 'mid', waterproof: 'shower_ok' },
      boots: { waterproof: 'shower_ok' },
      ...(overrides.gearZones || {}),
    },
    gear: {
      rain_jacket: false,
      rain_pants: false,
      rain_overshoes: false,
      extra_pinlock: true,
      extra_sunvisor: false,
      extra_collar: false,
      ...(overrides.gear || {}),
    },
    garage: {
      motorcycle: {
        presetId: defaultMoto.id,
        name: defaultMoto.name,
        consumption: defaultMoto.consumption,
        tankLiters: defaultMoto.tankLiters,
        fuelType: defaultMoto.fuelType,
      },
      car: {
        presetId: defaultCar.id,
        name: defaultCar.name,
        consumption: defaultCar.consumption,
        tankLiters: defaultCar.tankLiters,
        fuelType: defaultCar.fuelType,
      },
      ...(overrides.garage || {}),
    },
  };
}

  global.GRIP = global.GRIP || {};
  global.GRIP.Config = {
    APP_META,
    API_CONFIG,
    DEFAULT_SETTINGS,
    VALIDATION_BOUNDS,
    WEATHER_DEFAULTS,
    UI_CONFIG,
    ROUTE_CONFIG,
    FUEL_CONFIG,
    BEAUFORT_LIMITS,
    GRIP_LEVELS,
    THRESHOLDS,
    WINTER_CODES,
    THUNDER_CODES,
    WMO_CODES,
    DEDUCTION_RULES,
    WATERPROOF_LEVELS,
    TRIP_RAIN_TOLERANCES,
    GEAR_ZONES_CONFIG,
    GEAR_EXTRAS_CATALOG,
    NL_CITIES,
    COMMUTE_PRESETS,
    VEHICLE_PRESETS,
    createDefaultProfile,
  };
})(window);
