let fleetDialogSequence = 0;
let fleetDeletedItems = [];
let pendingFleetRestore = null;
let pendingFleetEmergency = null;
// ─── Data ───
const STORAGE_KEY = "fleet_demo_v1";

// ساختار کامل خودرو طبق دسته‌بندی پروژه:
// bodyType: 'sedan' | 'pickup_single' | 'pickup_double' | 'van' | 'minibus' | 'truck'
// serviceType: 'passenger' | 'cargo' | 'both'
// passengerCapacity: عدد (در صورت سرویس مسافر/ترکیبی)
// cargoCapacity: عدد نمونه/بسته (ظرفیت بار ساده برای دمو)
// hasFridge: true/false
// fridgeCapacity: عدد (در صورت یخچال‌دار بودن)
// shiftStart / shiftEnd: ساعت فعالیت ("07:00" تا "16:00") یا null برای ۲۴ساعته
// ownership: 'org' | 'contractor'
// contractorName: نام شرکت طرف قرارداد (در صبورت ownership=contractor)
// status: 'ok' | 'down' | 'maintenance'
// plate, name: مشخصات نمایشی

const defaultVehicles = [
  {
    id: 1,
    name: "خودرو ۱ (سواری)",
    plate: "۱۲۳-الف",
    bodyType: "sedan",
    serviceType: "both",
    passengerCapacity: 3,
    cargoCapacity: 5,
    hasFridge: false,
    fridgeCapacity: 0,
    shiftStart: "07:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 2,
    name: "خودرو ۲ (سواری)",
    plate: "۴۵۶-ب",
    bodyType: "sedan",
    serviceType: "cargo",
    passengerCapacity: 0,
    cargoCapacity: 5,
    hasFridge: false,
    fridgeCapacity: 0,
    shiftStart: "07:00",
    shiftEnd: "22:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 3,
    name: "خودرو ۳ (وانت یخچالی)",
    plate: "۷۸۹-ج",
    bodyType: "pickup_single",
    serviceType: "cargo",
    passengerCapacity: 0,
    cargoCapacity: 8,
    hasFridge: true,
    fridgeCapacity: 4,
    shiftStart: null,
    shiftEnd: null,
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 4,
    name: "خودرو ۴ (سواری)",
    plate: "۴۴۴-ش",
    bodyType: "sedan",
    serviceType: "passenger",
    passengerCapacity: 3,
    cargoCapacity: 5,
    hasFridge: false,
    fridgeCapacity: 0,
    shiftStart: "08:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 5,
    name: "خودرو ۵ (وانت یخچالی)",
    plate: "۵۵۵-س",
    bodyType: "pickup_single",
    serviceType: "both",
    passengerCapacity: 1,
    cargoCapacity: 5,
    hasFridge: true,
    fridgeCapacity: 5,
    shiftStart: "08:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 6,
    name: "خودرو ۶ (وانت دوکابین)",
    plate: "۶۶۶-ی",
    bodyType: "pickup_double",
    serviceType: "both",
    passengerCapacity: 3,
    cargoCapacity: 5,
    hasFridge: false,
    fridgeCapacity: 0,
    shiftStart: "08:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 7,
    name: "خودرو ۷ (وانت یخچالی)",
    plate: "۷۷۷-ب",
    bodyType: "pickup_single",
    serviceType: "both",
    passengerCapacity: 1,
    cargoCapacity: 5,
    hasFridge: true,
    fridgeCapacity: 5,
    shiftStart: "08:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
  {
    id: 8,
    name: "خودرو ۸ (وانت دوکابین)",
    plate: "۸۸۸-ل",
    bodyType: "pickup_double",
    serviceType: "cargo",
    passengerCapacity: 0,
    cargoCapacity: 5,
    hasFridge: false,
    fridgeCapacity: 0,
    shiftStart: "08:00",
    shiftEnd: "16:00",
    ownership: "org",
    contractorName: "",
    status: "ok",
  },
];

const defaultUnits = [
  "امور اداری",
  "بهداشت و درمان",
  "واحد فنی",
  "مرکز مدیریت بیماری‌های واگیر",
  "آزمایشگاه مرکزی",
  "مرکز بهداشت شهرستان",
  "امور پشتیبانی",
  "فناوری اطلاعات",
  "تدارکات",
  "اورژانس",
];

const defaultSamples = [
  {
    id: 101,
    carId: 1,
    unit: "امور اداری",
    origin: "کلینیک شریعتی",
    destination: "آزمایشگاه مرکزی",
    time: "09:30",
    status: "delivered",
  },
  {
    id: 102,
    carId: 1,
    unit: "بهداشت و درمان",
    origin: "بیمارستان امام",
    destination: "آزمایشگاه پاتولوژی",
    time: "10:00",
    status: "pending",
  },
  {
    id: 103,
    carId: 2,
    unit: "واحد فنی",
    origin: "درمانگاه ولیعصر",
    destination: "مرکز تشخیص طبی",
    time: "11:15",
    status: "pending",
  },
];

function dateOffset(days) {
  const t = new Date();
  t.setDate(t.getDate() - days);
  return t.toLocaleDateString("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
}
const defaultHistory = [
  {
    id: 1,
    date: dateOffset(1),
    carId: 1,
    carName: "خودرو ۱",
    unit: "امور اداری",
    origin: "کلینیک شریعتی",
    destination: "آزمایشگاه مرکزی",
    time: "09:10",
  },
  {
    id: 2,
    date: dateOffset(1),
    carId: 2,
    carName: "خودرو ۲",
    unit: "واحد فنی",
    origin: "درمانگاه ولیعصر",
    destination: "مرکز تشخیص طبی",
    time: "12:40",
  },
  {
    id: 3,
    date: dateOffset(2),
    carId: 3,
    carName: "خودرو ۳ (وانت یخچالی)",
    unit: "بهداشت و درمان",
    origin: "بیمارستان امام",
    destination: "آزمایشگاه پاتولوژی",
    time: "08:20",
  },
  {
    id: 4,
    date: dateOffset(3),
    carId: 1,
    carName: "خودرو ۱",
    unit: "امور اداری",
    origin: "مرکز بهداشت شمال",
    destination: "آزمایشگاه مرکزی",
    time: "10:05",
  },
  {
    id: 5,
    date: dateOffset(2),
    carId: 1,
    carName: "خودرو ۱",
    unit: "پشتیبانی",
    origin: "کلینیک شریعتی",
    destination: "آزمایشگاه پاتولوژی",
    time: "11:30",
  },
  {
    id: 6,
    date: dateOffset(3),
    carId: 2,
    carName: "خودرو ۲",
    unit: "امور اداری",
    origin: "بیمارستان امام",
    destination: "آزمایشگاه مرکزی",
    time: "14:15",
  },
  {
    id: 7,
    date: dateOffset(4),
    carId: 3,
    carName: "خودرو ۳ (وانت یخچالی)",
    unit: "بهداشت و درمان",
    origin: "مرکز بهداشت شمال",
    destination: "مرکز تشخیص طبی",
    time: "09:45",
  },
  {
    id: 8,
    date: dateOffset(0),
    carId: 1,
    carName: "خودرو ۱",
    unit: "امور اداری",
    origin: "کلینیک شریعتی",
    destination: "آزمایشگاه مرکزی",
    time: "09:30",
  },
  {
    id: 9,
    date: dateOffset(4),
    carId: 1,
    carName: "خودرو ۱",
    unit: "پشتیبانی",
    origin: "درمانگاه ولیعصر",
    destination: "آزمایشگاه مرکزی",
    time: "13:00",
  },
];

// مراکز (مبدأ/مقصد): در سامانه واقعی ادمین آن‌ها را با کلیک روی نقشه ثبت می‌کند؛
// این‌ها فقط داده اولیه دمو هستند.
const defaultCenters = [
  { id: 1, name: "کلینیک شریعتی", lat: 35.7219, lng: 51.4347 },
  { id: 2, name: "بیمارستان امام", lat: 35.705, lng: 51.401 },
  { id: 3, name: "درمانگاه ولیعصر", lat: 35.682, lng: 51.395 },
  { id: 4, name: "مرکز بهداشت شمال", lat: 35.74, lng: 51.46 },
  { id: 5, name: "آزمایشگاه مرکزی", lat: 35.6961, lng: 51.4231 },
  { id: 6, name: "آزمایشگاه پاتولوژی", lat: 35.71, lng: 51.41 },
  { id: 7, name: "مرکز تشخیص طبی", lat: 35.675, lng: 51.405 },
];

// ─── لایه ذخیره‌سازی (localStorage) ───
// نکته: این لایه به‌گونه‌ای نوشته شده که بعداً جایگزینی آن با فراخوانی API واقعی
// فقط نیاز به تغییر همین چند تابع دارد، نه کل برنامه (توابع دیگر فقط load/save را صدا می‌زنند)
// نسخهٔ قبلی پیش از مهاجرت پشتیبان می‌شود؛ رکوردهای موجود بازنویسی نمی‌شوند.
function loadState() {
  return {
    schemaVersion: 3,
    vehicles: [],
    samples: [],
    history: [],
    centers: [],
    units: [],
    usedUnits: [],
    users: [],
    nextSampleId: 1,
    nextVehicleId: 1,
    nextCenterId: 1,
    nextUserId: 1,
  };
}

function saveState() {
  if (currentUser)
    queueServerPreferences(
      JSON.parse(JSON.stringify(userPreferences(currentUser))),
    );
}

const state = loadState();
let vehicles = state.vehicles;
let samples = state.samples;
let nextSampleId = state.nextSampleId;
let nextVehicleId = state.nextVehicleId;
let centers = state.centers;
let nextCenterId = state.nextCenterId;
let requesterUnits = state.units;
let usedRequesterUnits = state.usedUnits;
let appUsers = state.users;
let nextUserId = state.nextUserId;
let pendingConfirmAction = null;
let currentUser = null;
let sessionExpiresAt = 0;
samples.forEach((sample) => {
  if (!sample.date) sample.date = dateOffset(0);
});
const todayStr = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tehran",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
let history = state.history || [];
let historyFilter = "all";
let historyUnitFilter = "all";
let historySearch = "";
let historySort = "date_desc";
let historyPageSize = 10;
let historyPage = 1;

// سازگاری با کد قبلی: cars با samples تعبیه‌شده (مشتق‌شده، نه منبع اصلی داده)
function getCarsWithSamples() {
  return vehicles.map((v) => ({
    ...v,
    samples: todaySamples().filter((s) => s.carId === v.id),
  }));
}

// ─── ابزارهای کمکی عمومی ───
const faNum = (n) => Number(n).toLocaleString("fa-IR");
const ESC_MAP = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
};
// نام مراکز و واحدها ورودی کاربر است؛ پیش از درج در HTML escape می‌شود
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
const todaySamples = () => samples.filter((s) => s.date === todayStr());
const getCenter = (name) => centers.find((c) => c.name === name);

const CAR_COLORS = ["var(--primary)", "var(--success)", "var(--warning)", "var(--accent)", "var(--danger)"];
const carColor = (car, idx) => car.color || CAR_COLORS[idx % CAR_COLORS.length];
// ─── Helpers ───
const capacityOf = (car) => car.cargoCapacity || 0;
const pct = (car) =>
  capacityOf(car) === 0
    ? 0
    : Math.round((car.samples.length / capacityOf(car)) * 100);
const badgeClass = (car) =>
  pct(car) >= 100
    ? "badge-red"
    : pct(car) >= 60
      ? "badge-amber"
      : "badge-green";
const badgeText = (car) =>
  car.samples.length >= capacityOf(car)
    ? "پر"
    : `${capacityOf(car) - car.samples.length} ظرفیت خالی`;
const fillClass = (car) =>
  pct(car) >= 100 ? "fill-red" : pct(car) >= 60 ? "fill-amber" : "fill-green";

// Loaded from vehicle_types after authentication; no hardcoded reference list.
const BODY_TYPE_LABELS = Object.create(null);
const SERVICE_TYPE_LABELS = {
  passenger: "مسافر",
  cargo: "بار",
  both: "مسافر و بار",
};
const STATUS_LABELS = {
  ok: "آماده به کار",
  down: "خراب",
  maintenance: "در حال تعمیر",
};
const OWNERSHIP_LABELS = {
  org: "دولتی",
  contractor: "پیمان‌کار",
};

// آیا خودرو در این ساعت مشخص فعال است؟ (شیفت کاری)
function isWithinShift(car, time) {
  if (!car.shiftStart && !car.shiftEnd) return true;
  const toMinutes = (value) => {
    const match = /^(\d{2}):(\d{2})$/.exec(String(value || ""));
    if (!match || +match[1] > 23 || +match[2] > 59) return null;
    return +match[1] * 60 + +match[2];
  };
  const current = toMinutes(time),
    start = toMinutes(car.shiftStart),
    end = toMinutes(car.shiftEnd);
  if (current === null || start === null || end === null) return false;
  return start <= end
    ? current >= start && current <= end
    : current >= start || current <= end;
}

// اختلاف دو ساعت "HH:MM" به دقیقه (مقدار مطلق)
function minutesDiff(t1, t2) {
  const [h1, m1] = t1.split(":").map(Number);
  const [h2, m2] = t2.split(":").map(Number);
  return Math.abs(h1 * 60 + m1 - (h2 * 60 + m2));
}

// فاصله Haversine (km)
function hasCenterCoordinates(center) {
  return (
    !!center &&
    typeof center.lat === "number" &&
    Number.isFinite(center.lat) &&
    Math.abs(center.lat) <= 90 &&
    typeof center.lng === "number" &&
    Number.isFinite(center.lng) &&
    Math.abs(center.lng) <= 180
  );
}
function haversine(a, b) {
  if (!hasCenterCoordinates(a) || !hasCenterCoordinates(b)) return null;
  const R = 6371,
    toR = (d) => (d * Math.PI) / 180;
  const dLat = toR(b.lat - a.lat),
    dLng = toR(b.lng - a.lng);
  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

function getSampleStatus(date, time) {
  const today = todayStr();
  const d = date || today;
  if (d > today) return "pending"; // روزهای آینده: هنوز در صف
  if (d < today) return "overdue"; // روز گذشته و تحویل‌نشده: تاخیر
  const now = new Date();
  const [h, m] = String(time).split(":").map(Number);
  const t = new Date();
  t.setHours(h, m, 0, 0);
  const diff = (t - now) / 60000;
  if (diff > 15) return "pending";
  if (diff >= -30) return "active";
  return "overdue";
}

// ─── Render ───
function render() {
  applyRoleVisibility();
  if (!currentUser) {
    clearProtectedContent();
    return;
  }
  if (canAccess("fleet.read")) {
    renderStats();
    renderCars();
    renderVehicles();
    renderVehicleSidebar();
    renderDashboard();
    renderCentersList();
    renderCentersMap();
  } else clearFleetContent();
  if (canAccess("requests.create")) {
    renderCenterSelects();
    renderUnitList();
    renderCarSelect();
  } else
    ["origin", "destination", "carSelect", "unitList"].forEach((id) =>
      document.getElementById(id)?.replaceChildren(),
    );
  if (allowedTabs().includes("requests")) renderRequests();
  else document.getElementById("requestsTbody").replaceChildren();
  if (allowedTabs().includes("history")) renderHistory();
  else document.getElementById("historyTbody").replaceChildren();
  if (typeof renderWorkflowPanel === "function") renderWorkflowPanel();
  renderUnitOverview();
  renderUsersPanel();
  renderUnitsPanel();
  renderMissions();
  updateBell();
  refreshGuides();
  const unitInput = document.getElementById("unitInput");
  unitInput.disabled = currentUser.role === "requester";
  if (currentUser.role === "requester")
    unitInput.value = currentUser.unit || "";
}

function renderStats() {
  const cars = getCarsWithSamples();
  const activeCars = cars.filter((c) => c.status === "ok").length;
  const todays = todaySamples();
  const live = samples.filter(
    (s) => s.status !== "delivered" && s.date >= todayStr(),
  );
  const pending = live.filter(
    (s) => getSampleStatus(s.date, s.time) === "pending",
  ).length;
  const moving = live.filter(
    (s) => getSampleStatus(s.date, s.time) === "active",
  ).length;
  const fa = (n) => n.toLocaleString("fa-IR");
  document.getElementById("statsBar").innerHTML = `
    <div class="stat-card"><div class="stat-icon blue"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg></div><div><div class="stat-value">${fa(activeCars)}</div><div class="stat-label">خودروهای فعال</div><div class="stat-sub">از ${fa(cars.length)} خودرو</div></div></div>
    <div class="stat-card"><div class="stat-icon green"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><rect x="8" y="2" width="8" height="4" rx="1"/></svg></div><div><div class="stat-value">${fa(pending)}</div><div class="stat-label">درخواست‌های در انتظار</div><div class="stat-sub">در انتظار تخصیص</div></div></div>
    <div class="stat-card"><div class="stat-icon purple"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/></svg></div><div><div class="stat-value">${fa(moving)}</div><div class="stat-label">نمونه‌های در حال انتقال</div><div class="stat-sub">در مسیر به مقصد</div></div></div>
    <div class="stat-card"><div class="stat-icon amber"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg></div><div><div class="stat-value">${fa(todays.length)}</div><div class="stat-label">درخواست‌های امروز</div><div class="stat-sub">کل درخواست‌ها</div></div></div>`;
}

function renderCars() {
  const gridEl = document.getElementById("carsGrid");
  if (!gridEl) return;
  const cars = getCarsWithSamples();
  document.getElementById("carsGrid").innerHTML = cars
    .map(
      (car) => `
    <div class="car-card">
      <div class="car-header">
        <div class="car-title">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
          ${esc(car.name)} — ${esc(car.plate)}
        </div>
        <div style="display:flex;gap:6px;align-items:center">
          <span class="badge ${badgeClass(car)}">${badgeText(car)}</span>
          <button onclick="handleCarEmergency(${car.id})" title="بررسی بحران و پیش‌نمایش انتقال ایمن"
            style="background:var(--danger-surface);border:none;border-radius:6px;padding:3px 8px;cursor:pointer;font-size:.75rem;color:var(--danger)">
            🚨 بحران
          </button>
        </div>
      </div>
      <div class="car-body">
        <div class="progress-wrap">
          <div class="progress-info">
            <span>${car.samples.length} از ${capacityOf(car)} نمونه</span>
            <span>${pct(car)}%</span>
          </div>
          <div class="progress-bar">
            <div class="progress-fill ${fillClass(car)}" style="width:${pct(car)}%"></div>
          </div>
        </div>
        ${
          car.samples.length === 0
            ? `<div class="empty-state">
               <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M20 7H4a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
               <div>نمونه‌ای ثبت نشده</div>
             </div>`
            : `<ul class="sample-list">
               ${car.samples
                 .map((s) => {
                   const st =
                     s.status === "delivered"
                       ? "delivered"
                       : s.progress === "enroute"
                         ? "active"
                         : getSampleStatus(s.date, s.time);
                   const statusIcon =
                     st === "delivered" ? "✅" : st === "overdue" ? "⚠️" : "🕐";
                   const statusColor =
                     st === "delivered"
                       ? "var(--success)"
                       : st === "overdue"
                         ? "var(--danger)"
                         : "var(--text-muted)";
                   return `<li class="sample-item" style="border-right: 3px solid ${statusColor}">
                   <div class="sample-info">
                     <span style="font-size:.8rem">${statusIcon}</span>
                     <span class="sample-route">${esc(s.origin)} ← ${esc(s.destination)}</span>
                   </div>
                   <span class="sample-time">${esc(s.time)}</span>
                   <button class="btn-delete" onclick="deleteSample(${s.id})" title="حذف"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
                   </button>
                 </li>`;
                 })
                 .join("")}
             </ul>`
        }
      </div>
    </div>`,
    )
    .join("");
}

function renderCarSelect() {
  const sel = document.getElementById("carSelect");
  if (!sel) return;
  const prev = sel.value;
  sel.innerHTML = getCarsWithSamples()
    .map((car) => {
      const remaining = Math.max(
        capacityOf(car) -
          (serverCapacityUsage.find(
            (x) => x.carId === car.id && x.date === todayStr(),
          )?.used || 0),
        0,
      );
      const label =
        remaining === 0
          ? "ظرفیت تکمیل است"
          : `${faNum(remaining)} ظرفیت باقی‌مانده برای امروز`;
      return `<option value="${car.id}" ${remaining === 0 ? "disabled" : ""}>${esc(car.name)} (${label})</option>`;
    })
    .join("");
  if (prev && [...sel.options].some((o) => o.value === prev && !o.disabled))
    sel.value = prev;
}

function renderVehicleSidebar() {
  const el = document.getElementById("vehicleSidebar");
  if (!el) return;
  const cars = getCarsWithSamples();
  const fa = (n) => n.toLocaleString("fa-IR");
  el.innerHTML = cars
    .map((car, i) => {
      const color = carColor(car, i);
      const cap = capacityOf(car),
        count = car.samples.length;
      const C = 213.6,
        filled = cap ? Math.min(count / cap, 1) * C : 0;
      const ringColor =
        count >= cap && cap > 0
          ? "var(--danger)"
          : count > 0
            ? "var(--primary)"
            : "var(--success)";
      const status =
        car.status !== "ok"
          ? ["خارج از سرویس", "badge-red"]
          : count >= cap
            ? ["ظرفیت تکمیل است", "badge-red"]
            : count > 0
              ? ["در حال حمل نمونه", "badge-green"]
              : ["آماده به کار", "badge-green"];
      return `<div class="vside-card">
      <div>
        <div class="vside-name"><span class="vside-dot" style="background:${color}"></span>${esc(car.name)}</div>
        <div class="vside-plate">پلاک ${esc(car.plate)}</div>
        <div class="vside-tags">
          <span class="badge ${status[1]}">${status[0]}</span>
          ${car.hasFridge ? '<span class="tag tag-cold">❄️ یخچال‌دار</span>' : ""}
        </div>
        <button class="btn-crisis" onclick="handleCarEmergency(${car.id})" title="بررسی بحران و پیش‌نمایش انتقال ایمن">🚨 بحران</button>
      </div>
      <div class="ring-wrap">
        <svg class="ring" viewBox="0 0 80 80">
          <g transform="rotate(-90 40 40)">
            <circle class="ring-bg" cx="40" cy="40" r="34"/>
            <circle class="ring-fill" cx="40" cy="40" r="34" style="stroke:${ringColor};stroke-dasharray:${filled} ${C}"/>
          </g>
          <text x="40" y="45" text-anchor="middle" class="ring-text">${fa(count)}/${fa(cap)}</text>
        </svg>
        <div class="ring-label">ظرفیت</div>
      </div>
    </div>`;
    })
    .join("");
}
// ─── داشبورد: خلاصه اطلاعات آماری (به‌جای نقشه) ───
const DASH_TOP_N = 5; // تعداد ردیف در هر باکس رتبه‌بندی
const RECENT_DAYS = 5; // بازه «درخواست‌های موفق اخیر»

function parseLocalDate(str) {
  const [y, m, d] = str.split("-").map(Number);
  return new Date(y, m - 1, d);
}

const DASH_ICONS = {
  vehicle: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>`,
  users: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>`,
  pin: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>`,
};

function getDashboardData() {
  return {
    ...serverDashboard,
    readyCars: getCarsWithSamples()
      .filter((c) => c.status === "ok")
      .map((car) => ({
        car,
        idx: vehicles.findIndex((v) => v.id === car.id),
        remaining: Math.max(capacityOf(car) - car.samples.length, 0),
      }))
      .sort((a, b) => b.remaining - a.remaining),
  };
}

function dashBoxHead(title, sub, icon) {
  return `<div class="dash-box-head">
      <div>
        <div class="dash-box-title">${title}</div>
        <div class="dash-box-sub">${sub}</div>
      </div>
      <span class="dash-box-icon">${icon}</span>
    </div>`;
}

function rankBox(title, sub, icon, rows, unitLabel) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  const body =
    rows.length === 0
      ? `<div class="empty-state">داده‌ای برای نمایش وجود ندارد</div>`
      : `<ol class="rank-list">${rows
          .map(
            (r, i) => `<li class="rank-row">
          <span class="rank-num">${faNum(i + 1)}</span>
          <div class="rank-main">
            <div class="rank-label">${esc(r.label)}</div>
            <div class="rank-bar"><div class="rank-fill" style="width:${Math.round((r.value / max) * 100)}%"></div></div>
          </div>
          <span class="rank-count">${faNum(r.value)} <small>${unitLabel}</small></span>
        </li>`,
          )
          .join("")}</ol>`;
  return `<div class="dash-box">${dashBoxHead(title, sub, icon)}${body}</div>`;
}

function recentBox(days, total) {
  const max = Math.max(...days.map((d) => d.value), 1);
  const bars = days
    .map((d, idx) => {
      const label = formatRouteDate(d.date);
      const h = d.value ? Math.max(Math.round((d.value / max) * 100), 8) : 3;
      return `<div class="recent-day">
        <div class="recent-bar-wrap"><div class="recent-bar" style="height:${h}%"></div></div>
        <div class="recent-count">${faNum(d.value)}</div>
        <div class="recent-label">${esc(label)}</div>
      </div>`;
    })
    .join("");
  return `<div class="dash-box">
    ${dashBoxHead("درخواست‌های موفق", `انجام‌شده در ${faNum(RECENT_DAYS)} روز گذشته`, DASH_ICONS.check)}
    <div class="recent-total"><b>${faNum(total)}</b> درخواست انجام‌شده</div>
    <div class="recent-days">${bars}</div>
  </div>`;
}

function readyBox(rows) {
  const body =
    rows.length === 0
      ? `<div class="empty-state">امروز خودروی آماده به کاری وجود ندارد</div>`
      : `<ul class="ready-list">${rows
          .map(({ car, idx, remaining }) => {
            const shift =
              car.shiftStart && car.shiftEnd
                ? `${car.shiftStart} تا ${car.shiftEnd}`
                : "۲۴ ساعته";
            return `<li class="ready-row">
          <span class="legend-dot" style="background:${carColor(car, idx)}"></span>
          <div class="ready-main">
            <div class="ready-name">${esc(car.name)}</div>
            <div class="ready-sub">پلاک ${esc(car.plate)} · ${shift}</div>
          </div>
          <span class="badge ${remaining > 0 ? "badge-green" : "badge-red"}">${
            remaining > 0
              ? `${faNum(remaining)} ظرفیت باقی‌مانده`
              : "ظرفیت تکمیل"
          }</span>
        </li>`;
          })
          .join("")}</ul>`;
  return `<div class="dash-box">${dashBoxHead(
    "خودروهای آماده به کار امروز",
    `${faNum(rows.length)} خودرو در وضعیت آماده به کار`,
    DASH_ICONS.clock,
  )}${body}</div>`;
}

function renderDashboard() {
  const el = document.getElementById("dashBoxes");
  if (!el) return;
  const d = getDashboardData();
  el.innerHTML = [
    rankBox(
      "پرماموریت‌ترین خودروها",
      `${faNum(DASH_TOP_N)} خودروی فعال با بیشترین ماموریت (۷ روز اخیر)`,
      DASH_ICONS.vehicle,
      d.topVehicles,
      "ماموریت",
    ),
    rankBox(
      "پردرخواست‌ترین واحدها",
      `${faNum(DASH_TOP_N)} واحد با بیشترین درخواست خودرو`,
      DASH_ICONS.users,
      d.topUnits,
      "درخواست",
    ),
    rankBox(
      "پرترددترین مراکز",
      "به‌عنوان مبدأ یا مقصد",
      DASH_ICONS.pin,
      d.topCenters,
      "تردد",
    ),
    recentBox(d.days, d.recentTotal),
    readyBox(d.readyCars),
  ].join("");
}

function renderRequests() {
  const tbody = document.getElementById("requestsTbody");
  if (!tbody) return;
  const cars = getCarsWithSamples();
  const carMap = Object.fromEntries(cars.map((c) => [c.id, c]));
  const rows = samples
    .filter(
      (s) =>
        canSeeSample(s) &&
        (currentUser?.role === "unit_manager"
          ? ["scheduled", "enroute"].includes(s.progress)
          : s.date >= todayStr()),
    )
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  tbody.innerHTML =
    rows.length === 0
      ? `<tr><td colspan="5" class="empty-state">امروز درخواستی ثبت نشده است</td></tr>`
      : rows
          .map((s) => {
            const car = carMap[s.carId];
            const st =
              s.status === "delivered"
                ? "delivered"
                : s.progress === "enroute"
                  ? "active"
                  : getSampleStatus(s.date, s.time);
            const stInfo = {
              delivered: ["انجام‌شده", "badge-green"],
              active: ["در حال حمل", "badge-blue"],
              pending: ["در انتظار", "badge-amber"],
              overdue: ["تاخیر", "badge-red"],
            }[st];
            const color = car
              ? carColor(
                  car,
                  vehicles.findIndex((v) => v.id === car.id),
                )
              : "var(--text-muted)";
            return `<tr>
          <td class="req-route">${esc(s.origin)} ← ${esc(s.destination)}${s.unit ? `<div class="req-unit">${esc(s.unit)}</div>` : ""}</td>
          <td><span class="time-chip">${esc(s.time)}</span></td>
          <td><span class="badge ${stInfo[1]}">${stInfo[0]}</span></td>
          <td><span class="req-car"><span class="legend-dot" style="background:${color}"></span>${car ? esc(car.name) : esc(s.carName || "—")}</span></td>
                    <td><span class="req-actions">
            ${canDeliverSample(s) && s.status !== "delivered" ? `<button class="icon-btn success" title="پایان مأموریت" onclick="deliverSample(${s.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg></button>` : ""}
            ${currentUser?.role === "unit_manager" && canAccess("requests.read") ? `<button class="quiet-button" onclick="showUnitRequestDetails(${s.id})">جزئیات</button>` : ""}
            ${canDeleteSample(s) ? `<button class="icon-btn danger" title="حذف" onclick="deleteSample(${s.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button>` : ""}
          </span></td>
        </tr>`;
          })
          .join("");
}
function historyRequesterName(h) {
  const user = appUsers.find((u) => u.id === h.requesterUserId);
  return user ? userDisplayName(user) || "—" : "—";
}
function historyVisibleRows() {
  return history.filter(canSeeSample);
}
function historyFilteredRows() {
  const faDate = (d) => formatRouteDate(d);
  const query = historySearch.trim().toLowerCase();
  const rows = historyVisibleRows().filter((h) => {
    if (historyFilter !== "all" && h.date !== historyFilter) return false;
    if (historyUnitFilter !== "all" && String(h.unit || "") !== historyUnitFilter) return false;
    if (!query) return true;
    return [
      h.origin,
      h.destination,
      h.unit,
      h.carName,
      h.plate,
      h.time,
      h.date,
      faDate(h.date),
      historyRequesterName(h),
    ].some((value) => String(value || "").toLowerCase().includes(query));
  });
  const cmpText = (a, b) => String(a || "").localeCompare(String(b || ""), "fa");
  const sorters = {
    date_asc: (a, b) =>
      String(a.date || "").localeCompare(String(b.date || "")) ||
      String(a.time || "").localeCompare(String(b.time || "")) ||
      Number(a.id) - Number(b.id),
    date_desc: (a, b) =>
      String(b.date || "").localeCompare(String(a.date || "")) ||
      String(b.time || "").localeCompare(String(a.time || "")) ||
      Number(b.id) - Number(a.id),
    time_asc: (a, b) => String(a.time || "").localeCompare(String(b.time || "")) || Number(a.id) - Number(b.id),
    time_desc: (a, b) => String(b.time || "").localeCompare(String(a.time || "")) || Number(b.id) - Number(a.id),
    car: (a, b) => cmpText(a.carName, b.carName) || Number(b.id) - Number(a.id),
    unit: (a, b) => cmpText(a.unit, b.unit) || Number(b.id) - Number(a.id),
  };
  return rows.sort(sorters[historySort] || sorters.date_desc);
}
function renderHistory() {
  const tbody = document.getElementById("historyTbody");
  if (!tbody) return;
  const faDate = (d) => formatRouteDate(d);
  const visibleHistory = historyVisibleRows();
  const sel = document.getElementById("historyFilter");
  if (sel) {
    const dates = [...new Set(visibleHistory.map((h) => h.date).filter(Boolean))].sort().reverse();
    if (historyFilter !== "all" && !dates.includes(historyFilter)) historyFilter = "all";
    sel.innerHTML =
      `<option value="all">همه روزها</option>` +
      dates
        .map(
          (d) =>
            `<option value="${esc(d)}" ${historyFilter === d ? "selected" : ""}>${faDate(d)}</option>`,
        )
        .join("");
  }
  const unitSel = document.getElementById("historyUnitFilter");
  if (unitSel) {
    const units = [...new Set(visibleHistory.map((h) => h.unit).filter(Boolean))].sort(
      (a, b) => String(a).localeCompare(String(b), "fa"),
    );
    if (historyUnitFilter !== "all" && !units.includes(historyUnitFilter)) historyUnitFilter = "all";
    unitSel.innerHTML =
      `<option value="all">همه واحدها</option>` +
      units
        .map(
          (u) =>
            `<option value="${esc(u)}" ${historyUnitFilter === u ? "selected" : ""}>${esc(u)}</option>`,
        )
        .join("");
  }
  const rows = historyFilteredRows();
  const pageSize = Math.max(1, Number(historyPageSize) || 10);
  const pages = Math.max(1, Math.ceil(rows.length / pageSize));
  historyPage = Math.min(Math.max(1, historyPage), pages);
  const start = (historyPage - 1) * pageSize;
  const pageRows = rows.slice(start, start + pageSize);
  tbody.innerHTML =
    pageRows.length === 0
      ? '<tr><td colspan="8" class="empty-state">موردی با این فیلترها ثبت نشده</td></tr>'
      : pageRows
          .map(
            (h) => `<tr>
      <td>${faDate(h.date)}</td>
      <td class="req-route">${esc(h.origin)} ← ${esc(h.destination)}</td>
      <td>${esc(h.unit || "—")}</td>
      <td><span class="time-chip">${esc(h.time || "—")}</span></td>
      <td>${esc(h.carName || "—")}</td>
      <td dir="ltr">${esc(h.plate || "—")}</td>
      <td>${esc(historyRequesterName(h))}</td>
      <td><span class="badge badge-green">انجام‌شده</span></td>
    </tr>`,
          )
          .join("");
  const count = document.getElementById("historyCount");
  if (count)
    count.textContent = rows.length
      ? `${rows.length.toLocaleString("fa-IR")} سابقه — صفحهٔ ${historyPage.toLocaleString("fa-IR")} از ${pages.toLocaleString("fa-IR")}`
      : "۰ سابقه";
  const pagination = document.getElementById("historyPagination");
  if (pagination) {
    pagination.innerHTML =
      pages <= 1
        ? ""
        : `<button type="button" class="btn-secondary" ${historyPage <= 1 ? "disabled" : ""} onclick="goHistoryPage(${historyPage - 1})">صفحهٔ قبل</button>
           <span>صفحهٔ ${historyPage.toLocaleString("fa-IR")} از ${pages.toLocaleString("fa-IR")}</span>
           <button type="button" class="btn-secondary" ${historyPage >= pages ? "disabled" : ""} onclick="goHistoryPage(${historyPage + 1})">صفحهٔ بعد</button>`;
  }
}
function goHistoryPage(page) {
  historyPage = Number(page) || 1;
  renderHistory();
  document.getElementById("tab-history")?.scrollIntoView({ block: "start", behavior: "smooth" });
}
function applyHistoryFilter() {
  historyFilter = document.getElementById("historyFilter")?.value || "all";
  historyUnitFilter = document.getElementById("historyUnitFilter")?.value || "all";
  historySearch = document.getElementById("historySearch")?.value || "";
  historySort = document.getElementById("historySort")?.value || "date_desc";
  historyPageSize = Number(document.getElementById("historyPageSize")?.value) || 10;
  historyPage = 1;
  renderHistory();
}
function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}
function historyExportRows() {
  const rows = historyFilteredRows();
  if (!rows.length) {
    showToast("warning", "برای خروجی، حداقل یک سابقه با فیلتر فعلی لازم است.");
    return null;
  }
  return rows;
}
function historyFilterSummary() {
  const parts = [];
  if (historyFilter !== "all") parts.push(`تاریخ: ${formatRouteDate(historyFilter)}`);
  if (historyUnitFilter !== "all") parts.push(`واحد: ${historyUnitFilter}`);
  if (historySearch.trim()) parts.push(`جستجو: ${historySearch.trim()}`);
  return parts.length ? parts.join(" | ") : "همهٔ سوابق قابل مشاهده";
}
function exportHistoryXlsx() {
  const rows = historyExportRows();
  if (!rows) return;
  if (!window.XlsxLite?.buildXlsx) {
    showToast("error", "ابزار خروجی XLSX بارگذاری نشده است.");
    return;
  }
  const data = [
    [
      "شماره درخواست",
      "تاریخ",
      "مسیر",
      "واحد سازمانی",
      "زمان",
      "خودرو",
      "پلاک",
      "ثبت‌کننده",
      "وضعیت",
    ],
    ...rows.map((h) => [
      h.id,
      formatRouteDate(h.date),
      `${h.origin || ""} ← ${h.destination || ""}`,
      h.unit || "",
      h.time || "",
      h.carName || "",
      h.plate || "",
      historyRequesterName(h),
      "انجام‌شده",
    ]),
  ];
  try {
    const bytes = window.XlsxLite.buildXlsx([
      { name: "سوابق سفرها", rows: data },
      { name: "فیلترها", rows: [["شرح فیلتر"], [historyFilterSummary()]] },
    ]);
    const stamp = new Date().toISOString().replace(/[-:T]/g, "").slice(0, 14);
    downloadBlob(
      new Blob([bytes], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      }),
      `behmasir-history-${stamp}.xlsx`,
    );
    showToast("success", `${rows.length.toLocaleString("fa-IR")} سابقه به XLSX خروجی شد.`);
  } catch (e) {
    showToast("error", "ساخت خروجی XLSX ناموفق بود.");
  }
}
function exportHistoryPdf() {
  const rows = historyExportRows();
  if (!rows) return;
  const win = window.open("", "_blank", "width=1000,height=760");
  if (!win) {
    showToast("error", "مرورگر پنجرهٔ خروجی را باز نکرد؛ اجازهٔ بازشدن پنجره را فعال کنید.");
    return;
  }
  const faDate = (d) => formatRouteDate(d);
  const bodyRows = rows
    .map(
      (h) => `<tr><td>${esc(h.id)}</td><td>${faDate(h.date)}</td><td>${esc(h.origin)} ← ${esc(h.destination)}</td><td>${esc(h.unit || "—")}</td><td>${esc(h.time || "—")}</td><td>${esc(h.carName || "—")}</td><td dir="ltr">${esc(h.plate || "—")}</td><td>${esc(historyRequesterName(h))}</td><td>انجام‌شده</td></tr>`,
    )
    .join("");
  const printTheme = `data-theme="${document.documentElement.dataset.theme || "light"}" data-color-theme="${document.documentElement.dataset.colorTheme || "corporate-blue"}"`;
  win.document.write(`<!doctype html><html lang="fa" dir="rtl" ${printTheme}><head><meta charset="utf-8"><title>سوابق سفرها — بهمسیر</title><link rel="stylesheet" href="${new URL("theme.css", location.href).href}"><style>
    @page { size: A4 landscape; margin: 12mm; }
    body { font-family: Vazirmatn, Tahoma, sans-serif; color: var(--text); background: var(--card); font-size: 11px; }
    h1 { margin: 0 0 4px; font-size: 18px; }
    .meta { color: var(--text-muted); margin: 0 0 12px; line-height: 1.8; }
    .hint { background: var(--soft-accent); border: 1px solid var(--border); border-radius: 8px; padding: 8px 10px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid var(--border); padding: 5px 6px; text-align: right; vertical-align: top; }
    th { background: var(--table-header); }
    tr { break-inside: avoid; }
    @media print { .hint { display: none; } }
  </style></head><body>
  <h1>سوابق سفرها — سامانه مدیریت ناوگان خودروها (بهمسیر)</h1>
  <p class="meta">تاریخ تهیه: ${esc(new Date().toLocaleString("fa-IR"))} | تعداد سوابق: ${rows.length.toLocaleString("fa-IR")} | فیلتر: ${esc(historyFilterSummary())}</p>
  <div class="hint">در پنجرهٔ چاپ، برای ذخیره به‌صورت PDF گزینهٔ «Save as PDF» یا «ذخیره به‌صورت PDF» را انتخاب کنید.</div>
  <table><thead><tr><th>شماره</th><th>تاریخ</th><th>مسیر</th><th>واحد سازمانی</th><th>زمان</th><th>خودرو</th><th>پلاک</th><th>ثبت‌کننده</th><th>وضعیت</th></tr></thead><tbody>${bodyRows}</tbody></table>
  </body></html>`);
  win.document.close();
  win.focus();
  setTimeout(() => win.print(), 400);
}

// ─── Actions ───
async function deleteSample(id) {
  const r = samples.find((x) => x.id === id);
  if (!r) return;
  await serverWrite("requests/" + id, "DELETE", { version: r.version });
}

async function deliverSample(id) {
  const r = samples.find((x) => x.id === id);
  if (!r) return;
  const route = r.origin && r.destination ? `مأموریت «${r.origin} ← ${r.destination}»` : "مأموریت";
  await serverWrite(
    "requests/" + id + "/deliver",
    "POST",
    { version: r.version },
    false,
    undefined,
    `${route} انجام شد و در سوابق ثبت شد.`,
  );
}

function addSample() {
  if (!requireAccess("requests.create")) return;
  if (
    typeof serverWorkflowVersion !== "undefined" &&
    serverWorkflowVersion === 1 &&
    !(typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled)
  ) {
    const isAdmin = currentUser?.role === "admin";
    showToast(
      "info",
      isAdmin
        ? "ثبت درخواست فعلاً ممکن نیست؛ گردش تأیید هنوز فعال نشده است. در بخش «گردش درخواست» ابتدا «تعریف مجوز / تأییدکننده» را کامل کنید؛ با تکمیل مجوزها گردش خودکار فعال می‌شود."
        : "ثبت درخواست فعلاً ممکن نیست؛ گردش تأیید هنوز فعال نشده است. لطفاً به مدیر سیستم اطلاع دهید تا گردش درخواست را فعال کند.",
    );
    return;
  }
  const origin = document.getElementById("origin").value;
  const destination = document.getElementById("destination").value;
  const carId = parseInt(document.getElementById("carSelect").value);
  const unit =
    currentUser.role === "requester"
      ? currentUser.unit
      : document.getElementById("unitInput").value.trim();
  // مقادیر ISO/HMS که picker مستقیماً در dataset ذخیره کرده است
  // مقدار فعلی فیلد ملاک است تا dataset قدیمی پس از پاک‌کردن فرم ثبت نشود.
  const pickedTime = window._timePicker?.getValue();
  const timeRaw = pickedTime
    ? `${String(pickedTime.h).padStart(2, "0")}:${String(pickedTime.m).padStart(2, "0")}:00`
    : "";
  const dateRaw = window._datePicker?.getValue() || "";
  const alertEl = document.getElementById("formAlert");
  const errorIcon = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
  if (!origin || !destination || !timeRaw || !unit || !dateRaw) {
    alertEl.innerHTML = `<div class="alert alert-error">${errorIcon} لطفاً همه فیلدها را پر کنید.</div>`;
    return;
  }
  if (origin === destination) {
    alertEl.innerHTML = `<div class="alert alert-error">${errorIcon} مبدأ و مقصد نمی‌توانند یکسان باشند.</div>`;
    return;
  }
  // انتخابگرها مقدار معتبر و نرمال‌شده را برمی‌گردانند.
  const time = timeRaw.slice(0, 5);
  const dateISO = dateRaw;

  alertEl.innerHTML = "";
  openRouteOptionsModal({
    origin,
    destination,
    time,
    date: dateISO,
    unit,
    preferredCarId: carId,
  });
}

// ─── موتور پیشنهاد مسیر: چند گزینه می‌سازد، کاربر یکی را انتخاب می‌کند ───
// هر گزینه شامل: نوع (مستقل / ترکیبی‌با‌سفر‌دیگر)، خودرو، توضیح، و امتیاز برای رتبه‌بندی «بهترین پیشنهاد»
const MAX_CLUSTER_TIME_DIFF_MIN = 15; // طبق نیازمندی: حداکثر ۱۵ دقیقه اختلاف
const CLUSTER_RADIUS_KM_ORIGIN = 1.0; // هم‌پوشانی مبدأ
const CLUSTER_RADIUS_KM_DEST = 1.0; // هم‌پوشانی مقصد

function buildRouteOptions({
  origin,
  destination,
  time,
  date,
  preferredCarId,
}) {
  const reqDate = date || todayStr();
  const loadOn = (car) =>
    serverCapacityUsage.find((x) => x.carId === car.id && x.date === reqDate)
      ?.used || 0;
  const locMap = Object.fromEntries(centers.map((c) => [c.name, c]));
  const nO = locMap[origin],
    nD = locMap[destination];
  const cars = getCarsWithSamples();
  const options = [];

  // گزینه‌های ترکیب با سفرهای موجود روی خودروهای دیگر (یا همان خودرو) که هنوز ظرفیت دارند
  if (hasCenterCoordinates(nO) && hasCenterCoordinates(nD)) {
    cars.forEach((car) => {
      if (car.status !== "ok") return;
      if (loadOn(car) >= capacityOf(car)) return;
      if (!isWithinShift(car, time)) return;

      samples
        .filter(
          (s) =>
            s.carId === car.id &&
            s.date === reqDate &&
            s.status !== "delivered",
        )
        .forEach((s) => {
          const sO = locMap[s.origin],
            sD = locMap[s.destination];
          if (!hasCenterCoordinates(sO) || !hasCenterCoordinates(sD)) return;
          const dOrigin = haversine(nO, sO);
          const dDest = haversine(nD, sD);
          const timeDiff = minutesDiff(time, s.time);
          const overlaps =
            dOrigin <= CLUSTER_RADIUS_KM_ORIGIN &&
            dDest <= CLUSTER_RADIUS_KM_DEST;

          if (overlaps && timeDiff <= MAX_CLUSTER_TIME_DIFF_MIN) {
            // امتیاز: هرچه فاصله زمانی و مکانی کمتر، امتیاز بالاتر (بهتر)
            const score = 100 - timeDiff * 2 - (dOrigin + dDest) * 20;
            options.push({
              type: "cluster",
              carId: car.id,
              score,
              timeDiff,
              distKm: (dOrigin + dDest).toFixed(2),
              estMin: Math.round(((dOrigin + dDest) / 30) * 60) + 5,
              withSample: s,
              label: `ترکیب با سفر موجود در ${car.name}`,
              desc: `این سفر با درخواست «${s.origin} ← ${s.destination}» (ساعت ${s.time}) در همان ${car.name} هم‌پوشانی مسیری دارد. اختلاف زمانی: ${timeDiff} دقیقه.`,
            });
          }
        });
    });
  }

  // گزینه‌های مستقل: هر خودروی دارای ظرفیت و شیفت مناسب (غیر از موارد بالا)
  const clusterCarIds = new Set(options.map((o) => o.carId));
  cars.forEach((car) => {
    if (car.status !== "ok") return;
    if (loadOn(car) >= capacityOf(car)) return;
    if (!isWithinShift(car, time)) return;
    if (clusterCarIds.has(car.id)) return; // قبلاً به‌عنوان گزینه ترکیبی اضافه شد

    const isPreferred = car.id === preferredCarId;
    const dDirect = haversine(nO, nD);
    options.push({
      type: "solo",
      carId: car.id,
      score: -loadOn(car) / capacityOf(car), // نسبت اشغال روز درخواست؛ بدون امتیاز انتخاب دستی
      distKm: dDirect === null ? null : dDirect.toFixed(2),
      estMin: dDirect === null ? null : Math.round((dDirect / 30) * 60) + 5,
      label: `سفر مستقل با ${car.name}`,
      desc: `${isPreferred ? "این خودرو در فرم انتخاب شده است؛ انتخاب دستی امتیاز اضافه ندارد. " : ""}نسبت ظرفیت اشغال‌شدهٔ روز درخواست: ${faNum(Math.round((loadOn(car) / capacityOf(car)) * 100))}٪.${dDirect === null ? " مختصات یک یا هر دو مرکز ثبت نشده است؛ فاصله و زمان سفر قابل برآورد نیست." : ""}`,
    });
  });

  // مرتب‌سازی بر اساس امتیاز (بهترین اول)
  options.sort((a, b) => {
    // سفر ترکیبی معتبر، سپس نسبت اشغال کمتر؛ انتخاب فرم حتی در تساوی دخالت ندارد.
    const typeOrder =
      Number(b.type === "cluster") - Number(a.type === "cluster");
    if (typeOrder) return typeOrder;
    if (a.score !== b.score) return b.score - a.score;
    const aCar = cars.find((car) => car.id === a.carId);
    const bCar = cars.find((car) => car.id === b.carId);
    const remainingOrder =
      capacityOf(bCar) - loadOn(bCar) - (capacityOf(aCar) - loadOn(aCar));
    return (
      remainingOrder ||
      a.carId - b.carId ||
      (a.withSample?.id || 0) - (b.withSample?.id || 0)
    );
  });
  return options.slice(0, 4); // حداکثر ۴ گزینه برای دمو، تا انتخاب برای کاربر سخت نشود
}

let vehicleShiftPickers = null;

let pendingRequest = null; // درخواست در حال بررسی (هنوز ثبت نشده)
let pendingOptions = [];
let selectedOptionIdx = 0;

function openRouteOptionsModal(request) {
  if (!requireAccess("requests.create")) return;
  destroyOptionMap();
  const requestedDate = new Date(`${request.date}T00:00:00Z`);
  if (
    !request.unit ||
    String(request.unit).trim().length > 100 ||
    !Number.isFinite(requestedDate.getTime()) ||
    requestedDate.toISOString().slice(0, 10) !== request.date
  ) {
    showToast("error", "واحد یا تاریخ درخواست معتبر نیست.");
    return;
  }
  if (
    !centers.some((c) => c.name === request.origin) ||
    !centers.some((c) => c.name === request.destination) ||
    request.origin === request.destination ||
    !/^\d{2}:\d{2}$/.test(request.time) ||
    +request.time.slice(0, 2) > 23 ||
    +request.time.slice(3) > 59 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(request.date) ||
    request.date < todayStr()
  ) {
    showToast("error", "مبدأ، مقصد، تاریخ یا ساعت درخواست معتبر نیست.");
    return;
  }
  pendingRequest = {
    ...request,
    unit: currentUser.role === "requester" ? currentUser.unit : request.unit,
    requesterUserId: currentUser.id,
  };
  pendingOptions = buildRouteOptions(request);
  selectedOptionIdx = 0;

  if (pendingOptions.length === 0) {
    document.getElementById("modalRoot").innerHTML = `
      <div class="modal-overlay">
        <div class="modal-box" style="max-width:440px">
          <div class="modal-head">
            <div class="modal-title">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              هیچ خودروی مناسبی پیدا نشد
            </div>
            <button class="modal-close" onclick="closeModal()">✕</button>
          </div>
          <div class="modal-body">
            هیچ‌کدام از خودروها در این بازه زمانی، ظرفیت یا شیفت کاری مناسب ندارند. لطفاً زمان دیگری انتخاب کنید یا وضعیت خودروها را در تب «خودروها» بررسی کنید.
          </div>
          <div class="modal-foot">
            <button class="btn-secondary" onclick="closeModal()">بستن</button>
          </div>
        </div>
      </div>`;
    return;
  }

  renderRouteOptionsModal();
}

// تاریخِ درخواست با همان تقویم جلالی انتخابگر نمایش داده می‌شود.
function formatRouteDate(iso) {
  const { jy, jm, jd } = jalaliCalendar.toParts(iso);
  return `${jy}/${String(jm).padStart(2, "0")}/${String(jd).padStart(2, "0")}`.replace(
    /\d/g,
    (digit) => "۰۱۲۳۴۵۶۷۸۹"[Number(digit)],
  );
}

function renderRouteOptionsModal() {
  const cars = getCarsWithSamples();
  const carMap = Object.fromEntries(cars.map((c) => [c.id, c]));
  destroyOptionMap();

  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box">
        <div class="modal-head">
          <div class="modal-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="1 6 1 22 8 18 16 22 23 18 23 2 16 6 8 2 1 6"/></svg>
            انتخاب مسیر پیشنهادی
          </div>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div style="font-size:.85rem;color:var(--text-muted);margin-bottom:6px">
            درخواست: <b style="color:var(--text)">${esc(pendingRequest.origin)} ← ${esc(pendingRequest.destination)}</b> — ساعت ${esc(pendingRequest.time)} — تاریخ ${esc(formatRouteDate(pendingRequest.date || todayStr()))} — ${esc(pendingRequest.unit)}
          </div>
          <div style="font-size:.8rem;color:var(--text-muted);margin-bottom:14px">
            رتبه‌بندی بر اساس قابلیت ترکیب مسیر، اختلاف زمانی (حداکثر ${MAX_CLUSTER_TIME_DIFF_MIN} دقیقه) و نسبت ظرفیت اشغال‌شدهٔ همان روز است؛ انتخاب خودرو در فرم امتیاز اضافه ندارد. در تساوی، ظرفیت باقی‌مانده بیشتر و سپس شناسهٔ خودرو ملاک است. انتخاب نهایی با شماست.
          </div>
          <div class="route-options">
            ${pendingOptions
              .map((opt, i) => {
                const car = carMap[opt.carId];
                const isBest = i === 0;
                return `
              <div class="route-option ${i === selectedOptionIdx ? "selected" : ""}" onclick="selectRouteOption(${i})">
                <div class="route-option-head">
                  <div class="route-option-title">
                    ${opt.type === "cluster" ? "🔗" : "🚗"} ${esc(opt.label)}
                  </div>
                  <span class="route-option-badge ${isBest ? "best" : "alt"}">${isBest ? "پیشنهاد برتر" : "گزینه جایگزین"}</span>
                </div>
                <div class="route-option-desc">${esc(opt.desc)}</div>
                <div class="route-option-meta">
                  <span>🚙 ${esc(car.name)} — ${esc(car.plate)}<span>📦 ${faNum(Math.max(capacityOf(car) - (serverCapacityUsage.find((x) => x.carId === car.id && x.date === (pendingRequest.date || todayStr()))?.used || 0), 0))} ظرفیت باقی‌مانده آن روز</span>
                  ${opt.type === "cluster" ? `<span>⏱ اختلاف ${opt.timeDiff} دقیقه</span>` : ""}
                  ${opt.distKm ? `<span>📏 ${opt.distKm} کیلومتر</span>` : ""}
                  ${opt.estMin ? `<span>⏳ تقریباً ${opt.estMin} دقیقه</span>` : ""}
                </div>
              </div>`;
              })
              .join("")}
          </div>
          <div class="option-map-wrap" id="optionMapWrap" style="display:none">
            <div class="option-map-title">نمایش سفر ترکیبی روی نقشه</div>
            <div class="option-map-hint">فقط برای درک بهتر فاصله مبدأها از هم است؛ خطوط مستقیم‌اند و نه مسیر واقعی خیابان‌ها را نشان می‌دهند و نه موقعیت زنده خودرو را.</div>
            <div id="optionMap"></div>
            <ol class="stop-list" id="optionMapStops"></ol>
            <div class="option-map-note" id="optionMapNote"></div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn-secondary" onclick="closeModal()">انصراف</button>
          <button class="btn-primary" onclick="confirmRouteOption()">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            تأیید و ثبت نمونه
          </button>
        </div>
      </div>
    </div>`;

  updateOptionMap();
}

function selectRouteOption(i) {
  if (!requireAccess("requests.create")) return;
  selectedOptionIdx = i;
  // بدون بازسازی کل مودال، تا نقشه و اسکرول حفظ شود
  document
    .querySelectorAll(".route-option")
    .forEach((el, idx) => el.classList.toggle("selected", idx === i));
  updateOptionMap();
}

async function confirmRouteOption() {
  if (!pendingRequest) return;
  const option = pendingOptions[selectedOptionIdx];
  if (!option) return;
  pendingRequest.operationKey ||= crypto.randomUUID();
  await serverWrite(
    "requests",
    "POST",
    {
      origin: pendingRequest.origin,
      destination: pendingRequest.destination,
      unit: pendingRequest.unit,
      date: pendingRequest.date,
      time: pendingRequest.time,
      carId: option.carId,
    },
    true,
    pendingRequest.operationKey,
  );
}

function closeModal() {
  if (typeof destroyWorkflowPickers === "function") destroyWorkflowPickers();
  fleetDialogSequence++;
  fleetDeletedItems = [];
  pendingFleetRestore = null;
  pendingFleetEmergency = null;
  window.Pickers?.closeAll();
  pendingConfirmAction = null;
  if (vehicleShiftPickers) {
    Object.values(vehicleShiftPickers).forEach((picker) => picker.destroy());
    vehicleShiftPickers = null;
  }
  destroyOptionMap();
  document.getElementById("modalRoot").innerHTML = "";
  pendingRequest = null;
  pendingOptions = [];
}

// ─── بازیابی کنترل‌شده و پیش‌نمایش بحران ───
function fleetLoading(title) {
  closeModal();
  const seq = fleetDialogSequence;
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">${esc(title)}</h2><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body"><p>در حال دریافت اطلاعات…</p></div></section></div>`;
  return seq;
}
function fleetReadError(error, seq) {
  if (seq !== fleetDialogSequence) return;
  if (error.status === 401) lockServerView();
  else {
    closeModal();
    showToast("error", error.message);
  }
}
async function openDeletedVehicles(before = null) {
  if (currentUser?.role !== "admin") return;
  const seq = fleetLoading("خودروهای حذف‌شده");
  try {
    const data = await apiRequest(
      "vehicles/deleted" +
        (before ? "?before=" + encodeURIComponent(before) : ""),
    );
    if (seq !== fleetDialogSequence || currentUser?.role !== "admin") return;
    fleetDeletedItems = data.items;
    document.getElementById("modalRoot").innerHTML =
      `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">خودروهای حذف‌شده</h2><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body settings-stack"><p>بازیابی فقط رکورد خودرو را برمی‌گرداند؛ خودرو در وضعیت غیرعملیاتی «تعمیرات» قرار می‌گیرد و اتصال‌های قبلی رانندگان خودکار فعال نمی‌شوند.</p>${data.items.length ? data.items.map((v) => `<article class="settings-card"><strong>${esc(v.name)}</strong><p>پلاک: ${esc(v.plate)} · نسخه: ${faNum(v.version)}</p><p>زمان حذف (UTC): <span dir="ltr">${esc(v.deletedAt)}</span></p><button class="btn-secondary" onclick="openVehicleRestore(${Number(v.id)})">بررسی بازیابی</button></article>`).join("") : "<p>خودروی حذف‌شده‌ای در این صفحه وجود ندارد.</p>"}</div><div class="modal-foot"><button class="btn-secondary" onclick="closeModal()">بستن</button>${data.cursor ? `<button class="btn-secondary" onclick="openDeletedVehicles(${Number(data.cursor)})">صفحهٔ بعد</button>` : ""}</div></section></div>`;
  } catch (error) {
    fleetReadError(error, seq);
  }
}
function openVehicleRestore(id) {
  if (currentUser?.role !== "admin") return;
  const vehicle = fleetDeletedItems.find((v) => v.id === id);
  if (!vehicle) return;
  closeModal();
  pendingFleetRestore = { vehicle, key: crypto.randomUUID() };
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">بازیابی خودرو</h2><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body settings-stack"><p>خودرو: <b>${esc(vehicle.name)}</b> — پلاک ${esc(vehicle.plate)}</p><p>پس از بازیابی، خودرو در وضعیت «تعمیرات» است؛ پیش از استفاده باید بررسی و راننده دوباره تخصیص داده شود. این کار بازگردانی نسخهٔ قدیمی مشخصات نیست.</p><div class="form-group"><label for="fleetRestoreReason">دلیل بازیابی (۵ تا ۵۰۰ نویسه)</label><textarea id="fleetRestoreReason" maxlength="500" rows="3"></textarea></div></div><div class="modal-foot"><button class="btn-secondary" onclick="openDeletedVehicles()">بازگشت به فهرست</button><button class="btn-primary" data-fleet-submit onclick="submitVehicleRestore()">بازیابی در وضعیت تعمیرات</button></div></section></div>`;
}
async function submitVehicleRestore() {
  const pending = pendingFleetRestore;
  if (!pending || currentUser?.role !== "admin") return;
  const reason = document.getElementById("fleetRestoreReason").value.trim();
  if ([...reason].length < 5) {
    showToast("warning", "دلیل تغییر، حداقل ۵ نویسه، وارد کنید.");
    return;
  }
  await fleetWrite(
    "vehicles/" + pending.vehicle.id + "/restore",
    { version: pending.vehicle.version, reason },
    pending.key,
    () =>
      showToast(
        "success",
        "خودرو بازیابی شد؛ وضعیت تعمیرات دارد و نیازمند بررسی و تخصیص مجدد راننده است.",
      ),
  );
}
async function handleCarEmergency(id) {
  if (!requireAccess("fleet.write")) return;
  const vehicle = vehicles.find((v) => v.id === id);
  if (!vehicle) return;
  const seq = fleetLoading("پیش‌نمایش مدیریت بحران");
  try {
    const plan = await apiRequest(
      "vehicles/" +
        id +
        "/emergency-preview?version=" +
        encodeURIComponent(vehicle.version),
    );
    if (seq !== fleetDialogSequence || !canAccess("fleet.write")) return;
    pendingFleetEmergency = { plan, key: crypto.randomUUID() };
    const detail = (r) =>
      `درخواست ${faNum(r.requestId)}: ${esc(r.origin)} ← ${esc(r.destination)} · ${esc(formatRouteDate(r.date))}، ${esc(r.time)}`;
    document.getElementById("modalRoot").innerHTML =
      `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">پیش‌نمایش مدیریت بحران</h2><button class="modal-close" onclick="closeModal()">×</button></div><div class="modal-body settings-stack"><p>خودروی مبدأ: <b>${esc(plan.source.name)}</b> — ${esc(plan.source.plate)}</p><p><b>با تأیید، خودروی مبدأ خارج از سرویس می‌شود.</b> فقط مأموریت‌های شروع‌نشدهٔ قابل‌انتقال جابه‌جا می‌شوند؛ ${faNum(plan.moves.length)} مورد از ${faNum(plan.total)} مأموریت باز.</p><p>انتخاب مقصد محافظه‌کارانه است: نوع خودرو، مالکیت/پیمان‌کار، قابلیت سرویس، یخچال، شیفت، ظرفیت روزانه و راننده بررسی می‌شوند. چون مدت سفر ثبت نشده، در این انتقال خودکار برای هر خودرو و راننده در هر روز حداکثر یک مأموریت باز پذیرفته می‌شود؛ موارد دیگر برای تصمیم دستی باقی می‌مانند. این پیشنهاد تضمین بهینه‌بودن مسیر یا تحویل فیزیکی بار نیست.</p><h3>انتقال‌های پیشنهادی</h3>${plan.moves.length ? plan.moves.map((r) => `<article class="settings-card"><p>${detail(r)}</p><p>مقصد: <b>${esc(r.targetName)}</b> — ${esc(r.targetPlate)}</p><p>راننده‌ها: ${r.drivers.map((d) => esc(d.name)).join("، ")}</p></article>`).join("") : "<p>انتقال خودکار مجازی پیدا نشد؛ تأیید فقط بحران و خارج‌ازسرویس‌شدن مبدأ را ثبت می‌کند.</p>"}<h3>موارد منتقل‌نشونده</h3>${plan.blocked.length ? plan.blocked.map((r) => `<article class="settings-card"><p>${detail(r)}</p><p>${esc(r.reason)}</p></article>`).join("") : "<p>موردی نیست.</p>"}<div class="form-group"><label for="fleetEmergencyReason">دلیل بحران (۵ تا ۵۰۰ نویسه)</label><textarea id="fleetEmergencyReason" maxlength="500" rows="3"></textarea></div><label class="checkbox-row"><input type="checkbox" id="fleetEmergencyAck">می‌پذیرم که مأموریت‌های درحال اجرا منتقل نمی‌شوند و تحویل حضوری و هماهنگی عملیاتی، نیازمند رسیدگی جداگانه است.</label></div><div class="modal-foot"><button class="btn-secondary" onclick="closeModal()">انصراف</button><button class="btn-secondary" onclick="handleCarEmergency(${Number(id)})">پیش‌نمایش تازه</button><button class="btn-primary" data-fleet-submit onclick="submitFleetEmergency()">ثبت بحران و اجرای انتقال‌های بالا</button></div></section></div>`;
  } catch (error) {
    fleetReadError(error, seq);
  }
}
async function submitFleetEmergency() {
  const pending = pendingFleetEmergency;
  if (!pending || !canAccess("fleet.write")) return;
  const reason = document.getElementById("fleetEmergencyReason").value.trim();
  const acknowledged = document.getElementById("fleetEmergencyAck").checked;
  if ([...reason].length < 5 || !acknowledged) {
    showToast(
      "warning",
      "دلیل بحران را وارد و محدودیت‌های انتقال را تأیید کنید.",
    );
    return;
  }
  const plan = pending.plan;
  await fleetWrite(
    "vehicles/" + plan.source.id + "/emergency",
    {
      version: plan.source.version,
      fingerprint: plan.fingerprint,
      reason,
      acknowledged,
    },
    pending.key,
    (result) =>
      showToast(
        result.blocked.length ? "warning" : "success",
        `مبدأ خارج از سرویس شد؛ ${faNum(result.moved)} از ${faNum(result.total)} مأموریت منتقل شد. ${faNum(result.blocked.length)} مورد نیازمند رسیدگی جداگانه است.`,
      ),
  );
}
async function fleetWrite(path, data, key, success) {
  if (serverBusy) {
    showToast("warning", "عملیات قبلی هنوز در حال انجام است.");
    return;
  }
  const seq = fleetDialogSequence;
  serverBusy = true;
  document
    .querySelectorAll("[data-fleet-submit]")
    .forEach((b) => (b.disabled = true));
  let committed = false;
  try {
    const result = await apiRequest(path, "POST", data, key);
    committed = true;
    if (seq === fleetDialogSequence) closeModal();
    await refreshServerState();
    render();
    success(result);
  } catch (error) {
    if (error.status === 401) lockServerView();
    if (error.status === 409 && seq === fleetDialogSequence) {
      pendingFleetEmergency = null;
      pendingFleetRestore = null;
      try {
        await refreshServerState();
        render();
      } catch {}
      showToast(
        "warning",
        "اطلاعات تغییر کرده است؛ فهرست یا پیش‌نمایش را دوباره باز کنید.",
      );
    }
    showToast(
      committed ? "warning" : "error",
      committed
        ? "عملیات ثبت شد، ولی تازه‌سازی انجام نشد؛ پیش از تکرار وضعیت را بررسی کنید."
        : error.message,
    );
  } finally {
    serverBusy = false;
    if (seq === fleetDialogSequence)
      document
        .querySelectorAll("[data-fleet-submit]")
        .forEach(
          (b) => (b.disabled = !pendingFleetEmergency && !pendingFleetRestore),
        );
  }
}

// ─── اعلان‌ها ───
function workflowAlerts() {
  return (window.workflowPendingItems || []).map((item) => ({
    icon: "📋",
    text: `در انتظار اقدام شما: ${item.label} (${item.state})`,
    tab: "workflow",
  }));
}
function getAlerts() {
  const alerts = workflowAlerts();
  if (!canAccess("fleet.read")) return alerts;
  samples.forEach((s) => {
    if (
      s.status !== "delivered" &&
      getSampleStatus(s.date, s.time) === "overdue"
    )
      alerts.push({
        icon: "⏰",
        text: `تاخیر: ${s.origin} ← ${s.destination} (ساعت ${s.time})`,
      });
  });
  getCarsWithSamples().forEach((c) => {
    if (c.status !== "ok")
      alerts.push({ icon: "🔧", text: `${c.name} خارج از سرویس است` });
    else if (c.samples.length >= capacityOf(c) && capacityOf(c) > 0)
      alerts.push({ icon: "📦", text: `${c.name} به ظرفیت کامل رسیده` });
  });
  return alerts;
}
function updateBell() {
  const badge = document.getElementById("bellBadge");
  if (!badge) return;
  const n = getAlerts().length;
  const previous = Number(badge.dataset.count || 0);
  badge.style.display = n ? "flex" : "none";
  badge.textContent = n.toLocaleString("fa-IR");
  if (n > previous) {
    badge.classList.remove("bell-pulse");
    void badge.offsetWidth;
    badge.classList.add("bell-pulse");
    setTimeout(() => badge.classList.remove("bell-pulse"), 1400);
  }
  badge.dataset.count = String(n);
}
function openAlertsModal() {
  if (!currentUser) return;
  const alerts = getAlerts();
  document.getElementById("modalRoot").innerHTML = `<div class="modal-overlay">
    <div class="modal-box" style="max-width:460px">
      <div class="modal-head"><div class="modal-title">🔔 اعلان‌ها</div><button class="modal-close" onclick="closeModal()">✕</button></div>
      <div class="modal-body">${
        alerts.length === 0
          ? '<div class="empty-state">اعلانی وجود ندارد ✔</div>'
          : `<div class="alert-list">${alerts.map((a) => a.tab ? `<button type="button" class="alert-item alert-item--link" onclick="closeModal();switchTab('${a.tab}')">${a.icon} ${esc(a.text)}</button>` : `<div class="alert-item">${a.icon} ${esc(a.text)}</div>`).join("")}</div>`
      }</div>
    </div></div>`;
}

// ─── Tabs ───
function switchTab(name) {
  if (!currentUser || !allowedTabs().includes(name)) {
    showToast("error", "به این بخش دسترسی ندارید.");
    return;
  }
  window.GuideTour?.stop();
  closeModal();
  currentTab = name;
  document
    .querySelectorAll(".tab-btn[data-tab]")
    .forEach((button) =>
      button.classList.toggle("active", button.dataset.tab === name),
    );
  document
    .querySelectorAll(".tab-panel")
    .forEach((panel) =>
      panel.classList.toggle("active", panel.id === `tab-${name}`),
    );
  if (name === "workflow" && typeof renderWorkflowPanel === "function") renderWorkflowPanel(true);
  if (name === "centers") initCentersMap();
  if (name === "vehicles") renderVehicles();
  refreshGuides();
  maybeShowGuide(name);
}

// ─── Clock ───
function updateClock() {
  const now = new Date();
  document.getElementById("clock").textContent = now.toLocaleTimeString(
    "fa-IR",
    { timeZone: "Asia/Tehran", hour12: false },
  );
  const d = document.getElementById("todayDate");
  if (d)
    d.textContent = now.toLocaleDateString("fa-IR-u-ca-persian", {
      timeZone: "Asia/Tehran",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
}
setInterval(updateClock, 1000);
updateClock();
setInterval(updateBell, 15000);
updateBell();

// ════════════════════════════════════════════
// نقشه — فقط در دو جا استفاده می‌شود:
//   ۱) تب «مراکز»: ادمین با کلیک روی نقشه، یک مرکز (مبدأ/مقصد) ثبت و نام‌گذاری می‌کند
//   ۲) پنجره پیشنهاد مسیر: نمایش سفر اشتراکی پیشنهادی با خطوط مستقیم
// خودروها روی نقشه نمایش داده نمی‌شوند (سامانه GPS ندارد) و مسیر خیابانی هم رسم نمی‌شود.
// ════════════════════════════════════════════
const TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const DEFAULT_MAP_CENTER = [35.7, 51.41];
const MAP_UNAVAILABLE_HTML = `<div class="map-unavailable">بارگذاری نقشه ممکن نشد. اتصال اینترنت را بررسی کنید.</div>`;
const ALERT_ICON_ERR = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>`;
const ALERT_ICON_OK = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>`;

function createBaseMap(el, options = {}) {
  const m = L.map(el, { zoomControl: false, ...options }).setView(
    DEFAULT_MAP_CENTER,
    12,
  );
  L.control
    .zoom({ zoomInTitle: "بزرگ‌نمایی نقشه", zoomOutTitle: "کوچک‌نمایی نقشه" })
    .addTo(m);
  L.tileLayer(TILE_URL, { attribution: "© OpenStreetMap" }).addTo(m);
  return m;
}

function showAlert(el, type, text) {
  if (!el) return;
  const message = document.createElement("div");
  message.className = `alert alert-${type === "ok" ? "success" : "error"}`;
  message.setAttribute("role", type === "ok" ? "status" : "alert");
  const icon = document.createElement("span");
  icon.setAttribute("aria-hidden", "true");
  icon.innerHTML = type === "ok" ? ALERT_ICON_OK : ALERT_ICON_ERR;
  const copy = document.createElement("span");
  copy.textContent = text;
  message.append(icon, copy);
  el.replaceChildren(message);
}
// ─── فهرست‌های مبدأ/مقصد و واحد در فرم ثبت درخواست ───

function renderCenterSelects() {
  ["origin", "destination"].forEach((id) => {
    const sel = document.getElementById(id);
    if (!sel) return;
    const prev = sel.value;
    sel.innerHTML =
      `<option value="">انتخاب کنید...</option>` +
      centers
        .map((c) => `<option value="${esc(c.name)}">${esc(c.name)}</option>`)
        .join("");
    if (prev && centers.some((c) => c.name === prev)) sel.value = prev;
  });
}

function renderUnitList() {
  const el = document.getElementById("unitList");
  if (!el) return;
  el.innerHTML = requesterUnits
    .map((unit) => `<option value="${esc(unit)}"></option>`)
    .join("");
}

// ─── تب مراکز (ادمین) ───
let centersMap = null;
let centersLayer = null;
let draftMarker = null;
let draftPoint = null;

function initCentersMap() {
  if (!requireAccess("fleet.read")) return;
  const el = document.getElementById("centersMap");
  if (!el) return;
  if (typeof L === "undefined") {
    el.innerHTML = MAP_UNAVAILABLE_HTML;
    return;
  }
  if (!centersMap) {
    centersMap = createBaseMap(el);
    centersLayer = L.layerGroup().addTo(centersMap);
    centersMap.on("click", (e) => setDraftPoint(e.latlng.lat, e.latlng.lng));
  }
  // تب تا این لحظه مخفی بوده؛ اندازه نقشه باید دوباره محاسبه شود
  setTimeout(() => centersMap.invalidateSize(), 60);
  renderCentersMap();
}

function renderCentersMap() {
  if (!centersMap) return;
  centersLayer.clearLayers();
  centers.filter(hasCenterCoordinates).forEach((c) => {
    L.circleMarker([c.lat, c.lng], {
      radius: 8,
      fillColor: themeColor("--primary"),
      color: themeColor("--card"),
      weight: 2,
      fillOpacity: 0.9,
      bubblingMouseEvents: false, // کلیک روی مرکز موجود، نقطه جدید نسازد
    })
      .addTo(centersLayer)
      .bindTooltip(esc(c.name), { direction: "top" })
      .on("click", function () {
        this.openTooltip();
      });
  });
}

function setDraftPoint(lat, lng) {
  if (!requireAccess("centers.write")) return;
  draftPoint = { lat, lng };
  if (centersMap) {
    if (draftMarker) draftMarker.setLatLng([lat, lng]);
    else
      draftMarker = L.circleMarker([lat, lng], {
        radius: 10,
        fillColor: themeColor("--warning"),
        color: themeColor("--card"),
        weight: 3,
        fillOpacity: 0.95,
        interactive: false,
      }).addTo(centersMap);
  }
  const coords = document.getElementById("centerCoords");
  if (coords) {
    coords.textContent = `${lat.toFixed(5)}، ${lng.toFixed(5)}`;
    coords.classList.add("has-point");
  }
  const nameEl = document.getElementById("centerName");
  if (nameEl) nameEl.focus();
}

function clearDraft() {
  draftPoint = null;
  if (draftMarker && centersMap) centersMap.removeLayer(draftMarker);
  draftMarker = null;
  const coords = document.getElementById("centerCoords");
  if (coords) {
    coords.textContent = "موقعیت انتخاب نشده است؛ ثبت نام مرکز همچنان ممکن است";
    coords.classList.remove("has-point");
  }
}

async function saveCenter() {
  const name = document.getElementById("centerName").value.trim();
  const point = hasCenterCoordinates(draftPoint)
    ? { lat: draftPoint.lat, lng: draftPoint.lng }
    : { lat: null, lng: null };
  if (await serverWrite("centers", "POST", { name, ...point })) {
    clearDraft();
    document.getElementById("centerName").value = "";
  }
}

function renderCentersList() {
  const el = document.getElementById("centersList");
  if (!el) return;
  const countEl = document.getElementById("centersCount");
  if (countEl) countEl.textContent = `(${faNum(centers.length)})`;
  el.innerHTML =
    centers.length === 0
      ? `<li class="empty-state">هنوز مرکزی ثبت نشده است</li>`
      : centers
          .map(
            (c) => `<li class="center-item">
      <div class="center-info">
        <div class="center-name">${esc(c.name)}</div>
        <div class="center-coords">${hasCenterCoordinates(c) ? `${c.lat.toFixed(5)}، ${c.lng.toFixed(5)}` : "موقعیت روی نقشه ثبت نشده است"}</div>
      </div>
      <span class="req-actions">
        <button class="icon-btn" title="نمایش روی نقشه" onclick="focusCenter(${c.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg></button>
        <button class="icon-btn" title="تغییر نام" onclick="openCenterRenameModal(${c.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
        <button class="icon-btn danger" title="حذف" onclick="deleteCenter(${c.id})"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg></button>
      </span>
    </li>`,
          )
          .join("");
}

function focusCenter(id) {
  const c = centers.find((x) => x.id === id);
  if (!hasCenterCoordinates(c)) {
    showToast("info", "برای این مرکز موقعیت روی نقشه ثبت نشده است.");
    return;
  }
  if (!centersMap) {
    showToast(
      "warning",
      "نقشه در دسترس نیست؛ نام مرکز همچنان قابل استفاده است.",
    );
    return;
  }
  centersMap.setView([c.lat, c.lng], 15);
}

function openCenterRenameModal(id) {
  if (!requireAccess("centers.write")) return;
  const c = centers.find((x) => x.id === id);
  if (!c) return;
  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box" style="max-width:440px">
        <div class="modal-head">
          <div class="modal-title">تغییر نام مرکز</div>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-group">
            <label for="cr_name">نام مرکز</label>
            <input type="text" id="cr_name" value="${esc(c.name)}" onkeydown="if(event.key==='Enter') saveCenterRename(${c.id})">
          </div>
          <div id="cr_alert"></div>
        </div>
        <div class="modal-foot">
          <button class="btn-secondary" onclick="closeModal()">انصراف</button>
          <button class="btn-primary" onclick="saveCenterRename(${c.id})">ذخیره</button>
        </div>
      </div>
    </div>`;
  document.getElementById("cr_name").focus();
}

async function saveCenterRename(id) {
  const r = centers.find((x) => x.id === id);
  if (r)
    await serverWrite(
      "centers/" + id,
      "PUT",
      {
        name: document.getElementById("cr_name").value.trim(),
        version: r.version,
      },
      true,
    );
}

function deleteCenter(id) {
  const r = centers.find((x) => x.id === id);
  if (r)
    openLocalConfirm("حذف مرکز", `مرکز «${r.name}» حذف شود؟`, () =>
      serverWrite("centers/" + id, "DELETE", { version: r.version }, true),
    );
}

// ─── نقشه سفر اشتراکی (داخل پنجره پیشنهاد مسیر) ───
let optionMap = null;
let optionMapLayer = null;

function destroyOptionMap() {
  if (optionMap) {
    optionMap.stop();
    optionMap.remove();
    optionMap = null;
    optionMapLayer = null;
  }
}

// ترتیب توقف‌ها در سفر ترکیبی: مبدأها به‌ترتیب ساعت، سپس مقصد(ها)
function buildSharedTripStops(opt) {
  const s = opt.withSample;
  const origins = [
    { name: s.origin, time: s.time, who: "سفر موجود" },
    {
      name: pendingRequest.origin,
      time: pendingRequest.time,
      who: "درخواست جدید",
    },
  ].sort((a, b) => a.time.localeCompare(b.time));
  const dests = [
    { name: s.destination, who: "سفر موجود" },
    { name: pendingRequest.destination, who: "درخواست جدید" },
  ];
  const raw = [
    ...origins.map((o) => ({ ...o, kind: "origin" })),
    ...dests.map((d) => ({ ...d, kind: "dest" })),
  ];
  const stops = [];
  raw.forEach((r) => {
    const c = getCenter(r.name);
    if (!hasCenterCoordinates(c)) return;
    const last = stops[stops.length - 1];
    // یک مرکز مشترک (مثلاً مبدأ یکسان) فقط یک نقطه حساب می‌شود
    if (last && last.kind === r.kind && last.name === r.name) {
      last.who += " و " + r.who;
      return;
    }
    stops.push({ ...r, lat: c.lat, lng: c.lng });
  });
  return stops;
}

function updateOptionMap() {
  const wrap = document.getElementById("optionMapWrap");
  if (!wrap) return;
  const opt = pendingOptions[selectedOptionIdx];
  // نقشه فقط برای پیشنهاد سفر اشتراکی (ترکیبی) نمایش داده می‌شود
  if (!opt || opt.type !== "cluster") {
    wrap.style.display = "none";
    return;
  }
  wrap.style.display = "block";

  const stops = buildSharedTripStops(opt);
  const listEl = document.getElementById("optionMapStops");
  listEl.innerHTML = stops
    .map(
      (st, i) => `<li>
      <span class="stop-pin ${st.kind}">${faNum(i + 1)}</span>
      <span>${st.kind === "origin" ? "مبدأ" : "مقصد"}: <b>${esc(st.name)}</b>
      <small>(${esc(st.who)}${st.kind === "origin" ? `، ساعت ${st.time}` : ""})</small></span>
    </li>`,
    )
    .join("");

  const originStops = stops.filter((st) => st.kind === "origin");
  const noteEl = document.getElementById("optionMapNote");
  noteEl.textContent =
    originStops.length === 2
      ? `فاصله مستقیم مبدأها از هم: ${haversine(originStops[0], originStops[1]).toFixed(2)} کیلومتر`
      : "مبدأ هر دو درخواست یکی است.";

  const mapEl = document.getElementById("optionMap");
  if (typeof L === "undefined") {
    mapEl.innerHTML = MAP_UNAVAILABLE_HTML;
    return;
  }
  if (!optionMap) {
    optionMap = createBaseMap(mapEl, {
      scrollWheelZoom: false,
      zoomAnimation: false,
      fadeAnimation: false,
      markerZoomAnimation: false,
    });
    optionMapLayer = L.layerGroup().addTo(optionMap);
  }
  optionMapLayer.clearLayers();
  optionMap.invalidateSize();

  const points = stops.map((st) => [st.lat, st.lng]);
  // اتصال مبدأها به‌هم و مبدأ آخر به مقصد، همه با خط مستقیم
  if (points.length > 1) {
    L.polyline(points, { color: themeColor("--primary"), weight: 3, opacity: 0.85 }).addTo(
      optionMapLayer,
    );
  }
  stops.forEach((st, i) => {
    L.marker([st.lat, st.lng], {
      icon: L.divIcon({
        className: "",
        html: `<div class="stop-pin ${st.kind}">${faNum(i + 1)}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      }),
    })
      .addTo(optionMapLayer)
      .bindTooltip(esc(st.name), { direction: "top", offset: [0, -10] });
  });

  if (points.length === 1) optionMap.setView(points[0], 14, { animate: false });
  else if (points.length > 1)
    optionMap.fitBounds(L.latLngBounds(points), {
      animate: false,
      padding: [30, 30],
      maxZoom: 15,
    });
}

// ════════════════════════════════════════════
// مدیریت خودرو (تعریف / ویرایش / حذف)
// ════════════════════════════════════════════

function renderVehicles() {
  const grid = document.getElementById("vehiclesGrid");
  if (!grid) return; // اگر تب هنوز در DOM نیست

  let deletedButton = document.getElementById("deletedVehiclesButton");
  if (currentUser?.role === "admin" && !deletedButton) {
    deletedButton = document.createElement("button");
    deletedButton.id = "deletedVehiclesButton";
    deletedButton.className = "btn-secondary";
    deletedButton.style.marginBottom = "12px";
    deletedButton.textContent = "خودروهای حذف‌شده / بازیابی";
    deletedButton.onclick = () => openDeletedVehicles();
    grid.before(deletedButton);
  } else if (currentUser?.role !== "admin") deletedButton?.remove();
  const cars = getCarsWithSamples();
  grid.innerHTML = cars
    .map((car) => {
      const statusTagClass =
        car.status === "ok"
          ? "tag-status-ok"
          : car.status === "down"
            ? "tag-status-down"
            : "tag-status-busy";
      const shiftLabel =
        car.shiftStart && car.shiftEnd
          ? `${car.shiftStart} تا ${car.shiftEnd}`
          : "۲۴ ساعته";
      return `
    <div class="vehicle-card ${car.status !== "ok" ? "status-down" : ""}">
      <div class="vehicle-card-head">
        <div>
          <div class="vehicle-name">${esc(car.name)}</div>
          <div class="vehicle-plate">پلاک: ${esc(car.plate)}</div>
        </div>
        <div class="vehicle-actions">
          <button class="icon-btn" title="${vehicleHasOpenMission(car.id) ? "ویرایش پس از اتمام یا حذف درخواست باز امکان‌پذیر است" : "ویرایش مشخصات خودرو"}" aria-disabled="${vehicleHasOpenMission(car.id)}" onclick="openVehicleForm(${car.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.1 2.1 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          </button>
          <button class="icon-btn danger" title="حذف" onclick="deleteVehicle(${car.id})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>
          </button>
        </div>
      </div>
      <div class="vehicle-tags">
        <span class="tag">${esc(BODY_TYPE_LABELS[car.bodyType] || car.bodyType)}</span>
        <span class="tag">${SERVICE_TYPE_LABELS[car.serviceType] || car.serviceType}</span>
        ${car.hasFridge ? `<span class="tag tag-cold">❄️ یخچال‌دار</span>` : ""}
        <span class="tag ${statusTagClass}">${STATUS_LABELS[car.status]}</span>
      </div>
      <div class="vehicle-meta">
        ${car.serviceType !== "cargo" ? `<div>👤 ظرفیت مسافر: <b>${car.passengerCapacity}</b> نفر</div>` : ""}
        ${car.serviceType !== "passenger" ? `<div>📦 ظرفیت بار: <b>${car.cargoCapacity}</b> واحد${car.hasFridge ? ` (از این میان ${car.fridgeCapacity} واحد یخچالی)` : ""}</div>` : ""}
        <div>🕐 ساعت فعالیت: <b>${shiftLabel}</b></div>
        <div>🏢 مالکیت: <b>${OWNERSHIP_LABELS[car.ownership]}</b>${car.ownership === "contractor" && car.contractorName ? ` — ${esc(car.contractorName)}` : ""}</div>
        <div>📊 وضعیت فعلی: <b>${car.samples.length}/${capacityOf(car)}</b> ظرفیت اشغال‌شده</div>
      </div>
    </div>`;
    })
    .join("");
}

function vehicleHasOpenMission(vehicleId) {
  return samples.some(
    (sample) => sample.carId === vehicleId && sample.status !== "delivered",
  );
}
function openVehicleForm(vehicleId) {
  if (!requireAccess("fleet.write")) return;
  closeModal();
  const isEdit = vehicleId != null;
  if (isEdit && vehicleHasOpenMission(vehicleId)) {
    showToast(
      "warning",
      "این خودرو درخواست باز دارد؛ پس از اتمام یا حذف آن درخواست می‌توانید خودرو را ویرایش کنید.",
    );
    return;
  }
  const v = isEdit
    ? vehicles.find((x) => x.id === vehicleId)
    : {
        name: "",
        plate: "",
        bodyType:
          serverVehicleTypes.find((t) => t.isActive && !t.deletedAt)?.code ||
          "",
        serviceType: "cargo",
        passengerCapacity: 0,
        cargoCapacity: 5,
        hasFridge: false,
        fridgeCapacity: 0,
        shiftStart: "07:00",
        shiftEnd: "16:00",
        is24h: false,
        ownership: "org",
        contractorName: "",
        status: "ok",
      };
  if (!v) {
    showToast("error", "خودرو پیدا نشد.");
    return;
  }
  const typeChoices = serverVehicleTypes.filter(
    (t) => (t.isActive && !t.deletedAt) || (isEdit && t.code === v.bodyType),
  );
  if (!typeChoices.length) {
    showToast("error", "نوع خودرو فعالی در دیتابیس تعریف نشده است.");
    return;
  }
  const is24h = !v.shiftStart && !v.shiftEnd;

  document.getElementById("modalRoot").innerHTML = `
    <div class="modal-overlay">
      <div class="modal-box">
        <div class="modal-head">
          <div class="modal-title">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="1" y="3" width="15" height="13" rx="2"/><path d="M16 8h4l3 5v3h-7V8z"/><circle cx="5.5" cy="18.5" r="2.5"/><circle cx="18.5" cy="18.5" r="2.5"/></svg>
            ${isEdit ? "ویرایش خودرو" : "افزودن خودرو جدید"}
          </div>
          <button class="modal-close" onclick="closeModal()">✕</button>
        </div>
        <div class="modal-body">
          <div class="form-grid">
            <div class="form-group">
              <label>نام/شناسه خودرو</label>
              <input type="text" id="vf_name" value="${esc(v.name)}" placeholder="مثلاً خودرو ۴">
            </div>
            <div class="form-group">
              <label>پلاک</label>
              <input type="text" id="vf_plate" value="${esc(v.plate)}" placeholder="مثلاً ۱۲۳-د">
            </div>

            <div class="form-group">
              <label>نوع بدنه</label>
              <select id="vf_bodyType">
                ${typeChoices
                  .map(
                    (t) =>
                      `<option value="${esc(t.code)}" ${v.bodyType === t.code ? "selected" : ""}>${esc(t.title)}${!t.isActive || t.deletedAt ? " (غیرفعال)" : ""}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label>نوع سرویس‌دهی</label>
              <select id="vf_serviceType" onchange="toggleCapacityFields()">
                ${Object.entries(SERVICE_TYPE_LABELS)
                  .map(
                    ([k, l]) =>
                      `<option value="${k}" ${v.serviceType === k ? "selected" : ""}>${l}</option>`,
                  )
                  .join("")}
              </select>
            </div>

            <div class="form-group" id="vf_passengerWrap">
              <label>ظرفیت مسافر (نفر)</label>
              <input type="number" id="vf_passengerCapacity" min="0" max="20" value="${v.passengerCapacity}">
            </div>
            <div class="form-group" id="vf_cargoWrap">
              <label>ظرفیت بار (تعداد واحد/نمونه)</label>
              <input type="number" id="vf_cargoCapacity" min="0" max="100" value="${v.cargoCapacity}">
            </div>

            <div class="form-group full">
              <div class="checkbox-row">
                <input type="checkbox" id="vf_hasFridge" ${v.hasFridge ? "checked" : ""} onchange="toggleFridgeField()">
                <label for="vf_hasFridge">دارای محفظه یخچالی</label>
              </div>
            </div>
            <div class="form-group" id="vf_fridgeWrap" style="display:${v.hasFridge ? "flex" : "none"}">
              <label>ظرفیت یخچال (واحد)</label>
              <input type="number" id="vf_fridgeCapacity" min="0" max="50" value="${v.fridgeCapacity}">
            </div>

            <div class="form-group full">
              <div class="checkbox-row">
                <input type="checkbox" id="vf_is24h" ${is24h ? "checked" : ""} onchange="toggleShiftFields()">
                <label for="vf_is24h">فعالیت ۲۴ ساعته</label>
              </div>
            </div>
            <div class="form-group" id="vf_shiftStartWrap" style="display:${is24h ? "none" : "flex"}">
              <label>شروع شیفت کاری</label>
              <input type="text" id="vf_shiftStart" inputmode="numeric" autocomplete="off" dir="ltr" data-picker="time" value="${esc(v.shiftStart || "07:00")}">
            </div>
            <div class="form-group" id="vf_shiftEndWrap" style="display:${is24h ? "none" : "flex"}">
              <label>پایان شیفت کاری</label>
              <input type="text" id="vf_shiftEnd" inputmode="numeric" autocomplete="off" dir="ltr" data-picker="time" value="${esc(v.shiftEnd || "16:00")}">
            </div>

            <div class="form-group">
              <label>وضعیت عملیاتی</label>
              <select id="vf_status">
                ${Object.entries(STATUS_LABELS)
                  .map(
                    ([k, l]) =>
                      `<option value="${k}" ${v.status === k ? "selected" : ""}>${l}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group">
              <label>مالکیت</label>
              <select id="vf_ownership" onchange="toggleContractorField()">
                ${Object.entries(OWNERSHIP_LABELS)
                  .map(
                    ([k, l]) =>
                      `<option value="${k}" ${v.ownership === k ? "selected" : ""}>${l}</option>`,
                  )
                  .join("")}
              </select>
            </div>
            <div class="form-group full" id="vf_contractorWrap" style="display:${v.ownership === "contractor" ? "flex" : "none"}">
              <label>نام شرکت طرف قرارداد</label>
              <input type="text" id="vf_contractorName" value="${esc(v.contractorName || "")}" placeholder="مثلاً شرکت حمل‌ونقل ایران‌پیک">
            </div>
          </div>
        </div>
        <div class="modal-foot">
          <button class="btn-secondary" onclick="closeModal()">انصراف</button>
          <button class="btn-primary" onclick="saveVehicleForm(${isEdit ? vehicleId : "null"})">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="20 6 9 17 4 12"/></svg>
            ${isEdit ? "ذخیره تغییرات" : "افزودن خودرو"}
          </button>
        </div>
      </div>
    </div>`;

  vehicleShiftPickers = {
    start: Pickers.createTimePicker({
      input: document.getElementById("vf_shiftStart"),
      locale: persianLocale,
    }),
    end: Pickers.createTimePicker({
      input: document.getElementById("vf_shiftEnd"),
      locale: persianLocale,
    }),
  };
  const startParts = (v.shiftStart || "07:00").split(":").map(Number);
  const endParts = (v.shiftEnd || "16:00").split(":").map(Number);
  vehicleShiftPickers.start.setValue(startParts[0], startParts[1]);
  vehicleShiftPickers.end.setValue(endParts[0], endParts[1]);
  toggleCapacityFields();
  toggleShiftFields();
}

function toggleCapacityFields() {
  const st = document.getElementById("vf_serviceType").value;
  document.getElementById("vf_passengerWrap").style.display =
    st === "cargo" ? "none" : "flex";
  document.getElementById("vf_cargoWrap").style.display =
    st === "passenger" ? "none" : "flex";
}

function toggleFridgeField() {
  const checked = document.getElementById("vf_hasFridge").checked;
  document.getElementById("vf_fridgeWrap").style.display = checked
    ? "flex"
    : "none";
}

function toggleShiftFields() {
  const is24h = document.getElementById("vf_is24h").checked;
  if (vehicleShiftPickers)
    Object.values(vehicleShiftPickers).forEach((picker) =>
      picker.setDisabled(is24h),
    );
  document.getElementById("vf_shiftStartWrap").style.display = is24h
    ? "none"
    : "flex";
  document.getElementById("vf_shiftEndWrap").style.display = is24h
    ? "none"
    : "flex";
}

function toggleContractorField() {
  const ownership = document.getElementById("vf_ownership").value;
  document.getElementById("vf_contractorWrap").style.display =
    ownership === "contractor" ? "flex" : "none";
}

async function saveVehicleForm(id) {
  const is24 = document.getElementById("vf_is24h").checked;
  const start = vehicleShiftPickers?.start.getValue(),
    end = vehicleShiftPickers?.end.getValue();
  if (!is24 && (!start || !end)) {
    showToast("error", "شیفت معتبر وارد کنید.");
    return;
  }
  const fmt = (x) =>
    `${String(x.h).padStart(2, "0")}:${String(x.m).padStart(2, "0")}`;
  const val = (k) => document.getElementById("vf_" + k).value;
  const hasFridge = document.getElementById("vf_hasFridge").checked;
  const b = {
    name: val("name").trim(),
    plate: val("plate").trim(),
    bodyType: val("bodyType"),
    vehicleTypeId: serverVehicleTypes.find((t) => t.code === val("bodyType"))
      ?.id,
    serviceType: val("serviceType"),
    passengerCapacity: Number(val("passengerCapacity")),
    cargoCapacity: Number(val("cargoCapacity")),
    hasFridge,
    fridgeCapacity: hasFridge ? Number(val("fridgeCapacity")) : 0,
    shiftStart: is24 ? null : fmt(start),
    shiftEnd: is24 ? null : fmt(end),
    status: val("status"),
    ownership: val("ownership"),
    contractorName:
      val("ownership") === "contractor" ? val("contractorName").trim() : "",
  };
  if (id) b.version = vehicles.find((x) => x.id === id)?.version;
  await serverWrite(
    "vehicles" + (id ? "/" + id : ""),
    id ? "PUT" : "POST",
    b,
    true,
  );
}

function deleteVehicle(id) {
  const r = vehicles.find((x) => x.id === id);
  if (r)
    openLocalConfirm(
      "حذف خودرو",
      `خودرو «${r.name}» حذف شود؟ سوابق حفظ می‌شوند.`,
      () =>
        serverWrite("vehicles/" + id, "DELETE", { version: r.version }, true),
    );
}

// ─── ابزار تاریخ جلالی (الگوریتم استاندارد jalaali-js) ───

// ─── توست (جایگزین alert مرورگر) ───
function showToast(type, text) {
  const kind = ["success", "error", "warning", "info"].includes(type)
    ? type
    : "info";
  const labels = {
    success: "انجام شد",
    error: "نیاز به بررسی",
    warning: "توجه",
    info: "اطلاع‌رسانی",
  };
  const signs = { success: "✓", error: "!", warning: "!", info: "i" };
  let root = document.getElementById("toastRoot");
  if (!root) {
    root = document.createElement("div");
    root.id = "toastRoot";
    document.body.append(root);
  }
  const toast = document.createElement("div");
  toast.className = `toast toast-${kind}`;
  toast.setAttribute("role", kind === "error" ? "alert" : "status");
  toast.innerHTML = `<span class="toast-symbol" aria-hidden="true">${signs[kind]}</span><div class="toast-copy"><strong>${labels[kind]}</strong><p></p></div><button type="button" class="toast-close" aria-label="بستن پیام" data-tooltip="بستن پیام">×</button>`;
  toast.querySelector("p").textContent = String(text);
  root.replaceChildren(toast);
  let timer,
    remaining = kind === "error" ? 7000 : String(text).length > 110 ? 9000 : 6000,
    started;
  const dismiss = () => {
    clearTimeout(timer);
    toast.classList.remove("show");
    setTimeout(() => toast.remove(), 250);
  };
  const resume = () => {
    if (toast.matches(":hover") || toast.contains(document.activeElement))
      return;
    clearTimeout(timer);
    started = Date.now();
    timer = setTimeout(dismiss, remaining);
  };
  const pause = () => {
    clearTimeout(timer);
    if (started) remaining = Math.max(0, remaining - (Date.now() - started));
    started = null;
  };
  toast.querySelector("button").addEventListener("click", dismiss);
  toast.addEventListener("pointerenter", pause);
  toast.addEventListener("pointerleave", resume);
  toast.addEventListener("focusin", pause);
  toast.addEventListener("focusout", resume);
  requestAnimationFrame(() => toast.classList.add("show"));
  resume();
}

// ─── اتصال تقویم جلالی به Picker جدید ───
// این توابع همان الگوریتم jalaali-js هستند که قبلاً داشتیم؛
// فقط در یک آبجکت calendar جمع شده‌اند تا به picker تزریق شوند.
const JALALI_MONTHS = [
  "فروردین",
  "اردیبهشت",
  "خرداد",
  "تیر",
  "مرداد",
  "شهریور",
  "مهر",
  "آبان",
  "آذر",
  "دی",
  "بهمن",
  "اسفند",
];
const JALALI_WEEK = ["ش", "ی", "د", "س", "چ", "پ", "ج"]; // شروع هفته: شنبه

function div(a, b) {
  return ~~(a / b);
}
function mod(a, b) {
  return a - ~~(a / b) * b;
}
function jalCal(jy) {
  const breaks = [
    -61, 9, 38, 199, 426, 686, 756, 818, 1111, 1181, 1210, 1635, 2060, 2097,
    2192, 2262, 2324, 2394, 2456, 3178,
  ];
  const bl = breaks.length,
    gy = jy + 621;
  let leapJ = -14,
    jp = breaks[0],
    jm,
    jump,
    leap,
    leapG,
    march,
    n,
    i;
  for (i = 1; i < bl; i += 1) {
    jm = breaks[i];
    jump = jm - jp;
    if (jy < jm) break;
    leapJ += div(jump, 33) * 8 + div(mod(jump, 33), 4);
    jp = jm;
  }
  n = jy - jp;
  leapJ += div(n, 33) * 8 + div(mod(n, 33) + 3, 4);
  if (mod(jump, 33) === 4 && jump - n === 4) leapJ += 1;
  leapG = div(gy, 4) - div((div(gy, 100) + 1) * 3, 4) - 150;
  march = 20 + leapJ - leapG;
  if (jump - n < 6) n = n - jump + div(jump + 4, 33) * 33;
  leap = mod(mod(n + 1, 33) - 1, 4);
  if (leap === -1) leap = 4;
  return { leap, gy, march };
}
function g2d(gy, gm, gd) {
  let d =
    div((gy + div(gm - 8, 6) + 100100) * 1461, 4) +
    div(153 * mod(gm + 9, 12) + 2, 5) +
    gd -
    34840408;
  d = d - div(div(gy + 100100 + div(gm - 8, 6), 100) * 3, 4) + 752;
  return d;
}
function d2g(jdn) {
  let j = 4 * jdn + 139361631;
  j = j + div(div(4 * jdn + 183187720, 146097) * 3, 4) * 4 - 3908;
  const i = div(mod(j, 1461), 4) * 5 + 308;
  const gd = div(mod(i, 153), 5) + 1;
  const gm = mod(div(i, 153), 12) + 1;
  const gy = div(j, 1461) - 100100 + div(8 - gm, 6);
  return { gy, gm, gd };
}
function j2d(jy, jm, jd) {
  const r = jalCal(jy);
  return g2d(r.gy, 3, r.march) + (jm - 1) * 31 - div(jm, 7) * (jm - 7) + jd - 1;
}
function d2j(jdn) {
  const gy = d2g(jdn).gy,
    jy0 = gy - 621,
    r = jalCal(jy0),
    jdn1f = g2d(gy, 3, r.march);
  let jy = jy0,
    k = jdn - jdn1f,
    jm,
    jd;
  if (k >= 0) {
    if (k <= 185) {
      jm = 1 + div(k, 31);
      jd = mod(k, 31) + 1;
      return { jy, jm, jd };
    }
    k -= 186;
  } else {
    jy -= 1;
    k += 179;
    if (r.leap === 1) k += 1;
  }
  jm = 7 + div(k, 30);
  jd = mod(k, 30) + 1;
  return { jy, jm, jd };
}

const jalaliCalendar = {
  months: JALALI_MONTHS,
  weekDays: JALALI_WEEK,
  weekStart: 0, // شنبه = اولین ستون
  todayISO() {
    return todayStr();
  },
  toParts(iso) {
    const [gy, gm, gd] = iso.split("-").map(Number);
    return d2j(g2d(gy, gm, gd)); // → { jy, jm, jd }
  },
  fromParts(jy, jm, jd) {
    const g = d2g(j2d(jy, jm, jd));
    return `${g.gy}-${String(g.gm).padStart(2, "0")}-${String(g.gd).padStart(2, "0")}`;
  },
  monthLen(jy, jm) {
    if (jm <= 6) return 31;
    if (jm <= 11) return 30;
    return jalCal(jy).leap === 0 ? 30 : 29;
  },
};

const persianLocale = {
  digits: "۰۱۲۳۴۵۶۷۸۹",
  dir: "rtl",
};

// ─── ورود و نقش‌ها: نسخهٔ نمایشی محلی؛ این لایه جای امنیت سمت سرور را نمی‌گیرد. ───
const ROLE_LABELS = {
  admin: "مدیر سیستم",
  dispatcher: "مسئول ناوگان",
  requester: "درخواست‌کننده",
  driver: "راننده",
  unit_manager: "مدیر واحد",
};
const ROLE_RULES = {
  admin: {
    tabs: [
      "dashboard",
      "vehicles",
      "requests",
      "centers",
      "history",
      "units",
      "users",
    ],
    permissions: ["*"],
  },
  dispatcher: {
    tabs: ["dashboard", "vehicles", "requests", "centers", "history", "units"],
    permissions: [
      "fleet.read",
      "fleet.write",
      "centers.write",
      "units.write",
      "requests.create",
      "requests.manage",
    ],
  },
  requester: {
    tabs: ["requests", "history"],
    permissions: ["requests.create", "requests.own"],
  },
  driver: { tabs: ["missions"], permissions: ["missions.write"] },
};
const SESSION_KEY = "fleet_demo_session_v1";
const THEME_KEY = "fleet_demo_theme_v1";
const COLOR_THEME_KEY = "fleet_demo_color_theme_v1";
const APPEARANCE_VALUES = ["light", "dark", "system"];
const DEFAULT_COLOR_THEME = "corporate-blue";
const COLOR_THEMES = [
  {
    id: "corporate-blue",
    fa: "آبی سازمانی",
    en: "Corporate Blue",
  },
  {
    id: "teal",
    fa: "سبزآبی",
    en: "Teal",
  },
  {
    id: "navy-slate",
    fa: "سرمه‌ای و خاکستری",
    en: "Navy & Slate",
  },
  {
    id: "turquoise",
    fa: "فیروزه‌ای",
    en: "Turquoise",
  },
  {
    id: "olive-sage",
    fa: "سبز زیتونی",
    en: "Olive & Sage",
  },
  {
    id: "muted-indigo",
    fa: "بنفش ملایم",
    en: "Muted Purple / Indigo",
  },
  {
    id: "charcoal-silver",
    fa: "زغالی و نقره‌ای",
    en: "Charcoal & Silver",
  },
  {
    id: "multicolor",
    fa: "رنگی",
    en: "Multicolor",
  },
];
const BANNER_KEY = "fleet_demo_banner_v1";
const BANNER_VALUES = ["off", "fleet", "organization", "geometric"];
const DEFAULT_BANNER = "fleet";
const BANNERS = [
  { id: "fleet", fa: "ناوگان هوشمند", en: "Fleet" },
  { id: "organization", fa: "فضای سازمانی", en: "Organization" },
  { id: "geometric", fa: "نقش هندسی", en: "Geometric" },
  { id: "off", fa: "بدون تصویر", en: "Off" },
];
function normalizeBanner(value) {
  return BANNER_VALUES.includes(value) ? value : DEFAULT_BANNER;
}
function currentBanner() {
  if (currentUser) {
    const prefs = userPreferences(currentUser);
    if (prefs.banner) return normalizeBanner(prefs.banner);
  }
  try {
    const stored = localStorage.getItem(BANNER_KEY);
    if (stored) return normalizeBanner(stored);
  } catch {
    /* storage unavailable */
  }
  return DEFAULT_BANNER;
}
function applyBanner(value) {
  const banner = normalizeBanner(value);
  const element = document.getElementById("pageBanner");
  if (element) {
    element.dataset.banner = banner;
    element.hidden = banner === "off";
  }
  document.querySelectorAll("[data-banner-choice]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.bannerChoice === banner),
    );
  });
}
function setBanner(value) {
  if (!BANNER_VALUES.includes(value)) return;
  applyBanner(value);
  if (currentUser) userPreferences(currentUser).banner = value;
  try {
    localStorage.setItem(BANNER_KEY, value);
    if (currentUser) saveState();
  } catch {
    showToast(
      "warning",
      "تنظیم تصویر اعمال شد، اما ذخیرهٔ انتخاب ممکن نشد؛ فضای ذخیره‌سازی را بررسی کنید.",
    );
  }
}
function themeColor(name, fallback = "") {
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(name)
    .trim();
  return value || fallback;
}
const PASSWORD_ITERATIONS = 120000;
let currentTab = "dashboard";
let missionFilter = "current";
const shownGuides = new Set();
const GUIDE_VERSION = 2;

function canAccess(permission) {
  if (!currentUser || !currentUser.active || sessionExpiresAt <= Date.now())
    return false;
  if (currentUser.role === "unit_manager")
    return (
      currentUser.access?.enforced === true &&
      ["requests.read", "reports.read"].includes(permission) &&
      currentUser.access.permissions.includes(permission)
    );
  const rule = ROLE_RULES[currentUser.role];
  return (
    !!rule &&
    (rule.permissions.includes("*") || rule.permissions.includes(permission))
  );
}
function requireAccess(permission) {
  if (canAccess(permission)) return true;
  showToast(
    "error",
    "برای این عملیات دسترسی ندارید یا نشست شما پایان یافته است.",
  );
  return false;
}
function allowedTabs() {
  const workflowTabs = typeof serverWorkflowVersion !== 'undefined' && serverWorkflowVersion === 1 ? ['workflow'] : [];
  if (!currentUser || sessionExpiresAt <= Date.now()) return [];
  if (currentUser.role === "unit_manager")
    return [
      "unit-overview",
      ...(canAccess("requests.read") ? ["requests", "history"] : []),
      ...workflowTabs,
    ];
  return [...(ROLE_RULES[currentUser.role]?.tabs || []), ...workflowTabs];
}
function isFleetManager() {
  return canAccess("requests.manage");
}
function canSeeSample(record) {
  return !!currentUser;
}
function canDeleteSample(record) {
  return (
    !!record &&
    record.status !== "delivered" &&
    (isFleetManager() ||
      (canAccess("requests.own") &&
        record.requesterUserId === currentUser.id &&
        record.status !== "delivered" &&
        record.progress !== "enroute"))
  );
}
function canDeliverSample(record) {
  if (!record || record.status === "delivered") return false;
  return (
    isFleetManager() ||
    (canAccess("missions.write") &&
      canSeeSample(record) &&
      record.date <= todayStr() &&
      record.progress === "enroute")
  );
}
function clearFleetContent() {
  if (centersLayer) centersLayer.clearLayers();
  clearDraft();
  [
    "statsBar",
    "carsGrid",
    "vehicleSidebar",
    "dashBoxes",
    "vehiclesGrid",
    "centersList",
  ].forEach((id) => document.getElementById(id)?.replaceChildren());
}
function clearProtectedContent() {
  clearFleetContent();
  [
    "requestsTbody",
    "historyTbody",
    "unitOverviewPanel",
    "usersPanel",
    "unitsPanel",
    "missionsPanel",
    "origin",
    "destination",
    "carSelect",
    "unitList",
  ].forEach((id) => document.getElementById(id)?.replaceChildren());
}
function userDisplayName(user) {
  return String(user?.name || user?.unit || user?.roleTitle || "").trim();
}
function applyRoleVisibility() {
  const tabs = allowedTabs();
  if (!tabs.includes(currentTab)) currentTab = tabs[0] || "";
  document.getElementById("tab-requests").querySelector(".form-card").hidden =
    !canAccess("requests.create") || (typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled);
  document
    .querySelector("#tab-requests .req-layout")
    .classList.toggle("read-only", currentUser?.role === "unit_manager" || document.querySelector("#tab-requests .form-card").hidden);
  document.querySelector("#tab-requests .req-list-head > span").textContent =
    currentUser?.role === "unit_manager"
      ? "درخواست‌های باز محدوده"
      : "درخواست‌های امروز و پیش‌رو";
  document
    .querySelectorAll(".tab-btn[data-tab]")
    .forEach((b) => b.classList.toggle("active", b.dataset.tab === currentTab));
  document
    .querySelectorAll(".tab-panel")
    .forEach((p) => p.classList.toggle("active", p.id === "tab-" + currentTab));
  document.body.dataset.auth = currentUser ? "open" : "locked";
  document.getElementById("loginView").hidden = !!currentUser;
  document.querySelectorAll(".tab-btn[data-tab]").forEach((button) => {
    button.hidden = !tabs.includes(button.dataset.tab);
  });
  document.querySelectorAll(".tab-panel").forEach((panel) => {
    panel.hidden = !tabs.includes(panel.id.replace("tab-", ""));
  });
  document.querySelector(".bell-btn").hidden =
    !canAccess("fleet.read") &&
    !(
      typeof serverWorkflowVersion !== "undefined" &&
      serverWorkflowVersion === 1 &&
      currentUser?.role !== "driver"
    );
  const userLabel = document.getElementById("currentUserLabel");
  const name = currentUser
    ? String(userDisplayName(currentUser) || "").trim()
    : "";
  const role = currentUser
    ? currentUser.roleTitle || ROLE_LABELS[currentUser.role] || "نقش ناشناخته"
    : "";
  userLabel.textContent = currentUser
    ? `${name || "کاربر"}${name === role ? "" : ` · ${role}`}`
    : "ورود به سامانه";
  userLabel.dataset.tooltip = userLabel.textContent;
}

const bytesToHex = (buffer) =>
  [...new Uint8Array(buffer)]
    .map((n) => n.toString(16).padStart(2, "0"))
    .join("");
function hexToBytes(text) {
  return new Uint8Array(text.match(/../g).map((x) => parseInt(x, 16)));
}

function userPreferences(user) {
  if (!user.preferences)
    user.preferences = {
      theme: null,
      appearance: null,
      colorTheme: null,
      banner: null,
      dismissedGuides: [],
      hideModalCloseHelp: false,
      guideVersion: 0,
      guideSeen: [],
      adminReminderVersion: 0,
    };
  return user.preferences;
}
function writeSession() {}

async function bootLocalAccess() {
  const storedTheme = readStoredTheme();
  applyThemeState(storedTheme.appearance, storedTheme.colorTheme);
  try {
    await refreshServerState();
    enterLocalApp();
  } catch (e) {
    if (e.status !== 401) showToast("error", e.message);
    lockServerView();
  }
  document.getElementById("loginSubmit").disabled = false;
  document.getElementById("loginStatus").textContent =
    "برای ادامه، وارد حساب خود شوید.";
}
async function loginLocal(event) {
  event.preventDefault();
  const button = document.getElementById("loginSubmit");
  button.disabled = true;
  try {
    await apiRequest("login", "POST", {
      username: document
        .getElementById("loginUsername")
        .value.trim()
        .toLowerCase(),
      password: document.getElementById("loginPassword").value,
    });
    document.getElementById("loginPassword").value = "";
    await refreshServerState();
    shownGuides.clear();
    enterLocalApp();
    document.getElementById("loginError").textContent = "";
  } catch (e) {
    document.getElementById("loginError").textContent = e.message;
  } finally {
    button.disabled = false;
  }
}
function enterLocalApp() {
  historyFilter = "all";
  historyUnitFilter = "all";
  historySearch = "";
  historySort = "date_desc";
  historyPageSize = 10;
  historyPage = 1;
  const searchBox = document.getElementById("historySearch");
  if (searchBox) searchBox.value = "";
  const sortBox = document.getElementById("historySort");
  if (sortBox) sortBox.value = "date_desc";
  const sizeBox = document.getElementById("historyPageSize");
  if (sizeBox) sizeBox.value = "10";
  missionFilter = "current";
  document.getElementById("formAlert").replaceChildren();
  const savedTheme = currentThemeState();
  applyThemeState(savedTheme.appearance, savedTheme.colorTheme);
  const tabs = allowedTabs();
  currentTab =
    typeof serverWorkflowEnabled !== "undefined" &&
    serverWorkflowEnabled &&
    tabs.includes("workflow") &&
    ["requester", "unit_manager"].includes(currentUser.role)
      ? "workflow"
      : tabs[0];
  render();
  switchTab(currentTab);
  maybeRemindAdminSetup();
}
async function logoutLocal(message = "از حساب خارج شدید.") {
  try {
    await apiRequest("logout", "POST", {});
  } catch (e) {
    if (e.status !== 401) {
      showToast("error", e.message);
      return;
    }
  }
  lockServerView();
  if (message) showToast("success", message);
}
setInterval(() => {
  if (currentUser && sessionExpiresAt <= Date.now())
    logoutLocal("نشست پایان یافت؛ دوباره وارد شوید.");
}, 30000);
window.addEventListener("storage", (event) => {
  if (
    !currentUser &&
    (event.key === THEME_KEY || event.key === COLOR_THEME_KEY)
  ) {
    const state = readStoredTheme();
    applyThemeState(state.appearance, state.colorTheme);
  }
});

// ─── واحدهای مستقل؛ حذف درخواست، نام واحد را از فهرست پاک نمی‌کند. ───
function rememberUnit(name) {
  const value = String(name || "").trim();
  if (!value || value.length > 100) return false;
  if (!requesterUnits.includes(value)) requesterUnits.push(value);
  return true;
}
async function addUnit() {
  if (
    await serverWrite("units", "POST", {
      name: document.getElementById("newUnitName").value.trim(),
      parentId: unitParentInput("newUnitParent"),
    })
  )
    document.getElementById("newUnitName").value = "";
}
function unitIsInUse(name) {
  return (
    usedRequesterUnits.includes(name) || appUsers.some((x) => x.unit === name)
  );
}
function removeUnit(index) {
  const name = requesterUnits[index],
    r = serverUnitRecords.find((x) => x.name === name);
  if (r)
    openLocalConfirm("حذف واحد", `واحد «${name}» حذف شود؟`, () =>
      serverWrite("units/" + r.id, "DELETE", { version: r.version }, true),
    );
}
function unitParentInput(field) {
  const value = document.getElementById(field).value;
  return value === "" ? null : Number(value);
}
function unitParentOptions(excludedId = null, selectedId = null) {
  return (
    `<option value="" ${selectedId === null ? "selected" : ""}>بدون والد — سطح اول</option>` +
    serverUnitRecords
      .filter((r) => r.id !== excludedId && !r.ancestorIds.includes(excludedId))
      .map(
        (r) =>
          `<option value="${r.id}" ${r.id === selectedId ? "selected" : ""}>${esc(r.path)}</option>`,
      )
      .join("")
  );
}
function openUnitParentForm(id) {
  if (!requireAccess("units.write")) return;
  const r = serverUnitRecords.find((x) => x.id === id);
  if (!r) return;
  closeModal();
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><div class="modal-box"><div class="modal-head"><h2 class="modal-title">تغییر والد واحد</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div>
  <form onsubmit="event.preventDefault();saveUnitParent(${r.id},${r.version})"><div class="modal-body form-grid">
  <p class="full">واحد: <strong>${esc(r.name)}</strong></p>
  <p class="full">این عملیات، واحد و تمام زیرواحدهای آن را در ساختار جابه‌جا می‌کند؛ محدوده‌های دارای مجوز زیرواحدها ممکن است تغییر کنند؛ پس از جابه‌جایی، دسترسی‌ها و تأییدکنندگان را بررسی کنید.</p>
  <div class="form-group full"><label for="unitParentEdit">واحد بالادست</label><select id="unitParentEdit">${unitParentOptions(r.id, r.parentId)}</select></div>
  </div><div class="modal-foot"><button type="button" class="btn-secondary" onclick="closeModal()">انصراف</button><button type="submit" class="btn-primary">ذخیرهٔ والد</button></div></form></div></div>`;
}
async function saveUnitParent(id, expectedVersion) {
  await serverWrite(
    "units/" + id + "/parent",
    "PUT",
    {
      version: expectedVersion,
      parentId: unitParentInput("unitParentEdit"),
    },
    true,
  );
}
function openUnitRenameForm(id) {
  if (!requireAccess("units.write")) return;
  const r = serverUnitRecords.find((x) => x.id === id);
  if (!r) return;
  closeModal();
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><div class="modal-box"><div class="modal-head"><h2 class="modal-title">تغییر نام واحد</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div>
  <form onsubmit="event.preventDefault();saveUnitRename(${r.id},${r.version})"><div class="modal-body form-grid">
  <p class="full">نام فعلی: <strong>${esc(r.name)}</strong></p>
  <p class="full">شناسه، کاربران و ارتباط‌های واحد حفظ می‌شوند. نام ثبت‌شده در درخواست‌های قبلی تغییر نمی‌کند؛ تاریخچهٔ تغییر نام نیز نگهداری می‌شود.</p>
  <div class="form-group full"><label for="unitRenameInput">نام جدید واحد</label><input id="unitRenameInput" type="text" maxlength="100" required value="${esc(r.name)}"></div>
  </div><div class="modal-foot"><button type="button" class="btn-secondary" onclick="closeModal()">انصراف</button><button type="submit" class="btn-primary">ذخیرهٔ نام</button></div></form></div></div>`;
}
async function saveUnitRename(id, expectedVersion) {
  await serverWrite(
    "units/" + id + "/name",
    "PUT",
    {
      version: expectedVersion,
      name: document.getElementById("unitRenameInput").value.trim(),
    },
    true,
  );
}
function renderUnitsPanel() {
  const el = document.getElementById("unitsPanel");
  if (!canAccess("units.write")) {
    el.replaceChildren();
    return;
  }
  el.innerHTML = `<div class="section-heading"><div><span class="eyebrow">ساختار سازمانی</span><h2>واحدهای درخواست‌کننده</h2><p>واحدها می‌توانند مستقل باشند یا زیرمجموعهٔ واحد دیگر قرار بگیرند. هر کاربر فقط واحدهایی را می‌بیند که برای او مشخص شده است. مدیریت واحدها به مجوز جداگانه نیاز دارد.</p></div></div>
  ${currentUser?.role === "admin" ? '<div class="admin-reminder" role="note"><strong>مدیر سیستم:</strong> برای اختصاص نقش و مجوز به کاربران، ابتدا نقش هر کاربر را در بخش «کاربران» تعیین کنید؛ سپس مجوزهای گردش درخواست (ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص) را در بخش «گردش درخواست» ← دکمهٔ «تعریف مجوز / تأییدکننده» تعریف کنید.</div>' : ""}
  <div class="management-card"><form class="unit-create-form" onsubmit="event.preventDefault();addUnit()">
  <div class="form-group"><label for="newUnitName">نام واحد جدید</label><input id="newUnitName" type="text" maxlength="100" required></div>
  <div class="form-group"><label for="newUnitParent">واحد بالادست</label><select id="newUnitParent">${unitParentOptions()}</select></div>
  <button class="btn-primary" type="submit">افزودن واحد</button></form>
  <ul class="unit-tree-list">${serverUnitRecords
    .map((r) => {
      const parent = serverUnitRecords.find((x) => x.id === r.parentId);
      const hasChildren = serverUnitRecords.some((x) => x.parentId === r.id);
      return `<li class="unit-row unit-tree-row" style="--unit-depth:${Math.min(r.depth, 10)}"><div class="unit-tree-info"><strong>${esc(r.name)}</strong><small>${parent ? "بالادست: " + esc(parent.name) : "سطح اول"}</small></div><div class="unit-tree-actions"><button class="quiet-button" onclick="openUnitRenameForm(${r.id})">تغییر نام</button><button class="quiet-button" onclick="openUnitParentForm(${r.id})">تغییر والد</button><button class="quiet-button" ${hasChildren ? 'disabled title="واحد دارای زیرواحد فعال است"' : ""} onclick="removeUnit(${requesterUnits.indexOf(r.name)})">حذف</button></div></li>`;
    })
    .join("")}</ul></div>`;
}

// ─── مدیریت حساب‌ها فقط برای مدیر سیستم ───
function renderUnitOverview() {
  const el = document.getElementById("unitOverviewPanel");
  if (currentUser?.role !== "unit_manager") {
    el.replaceChildren();
    return;
  }
  const names = serverScopeUnits.map((u) => esc(u.name)).join("، ");
  const stats = serverScopeReport;
  const labels = {
    scheduled: "زمان‌بندی‌شده",
    enroute: "در حال اجرا",
    delivered: "انجام‌شده",
    cancelled: "لغوشده",
  };
  el.innerHTML =
    `<div class="section-heading"><div><span class="eyebrow">مشاهدهٔ محدوده‌دار</span><h2>گزارش واحد</h2><p>واحدهای مجاز: ${names || "هیچ محدودهٔ فعالی تعیین نشده است."}</p><p>این مرحله فقط مشاهده است؛ ایجاد، تأیید، ویرایش و تخصیص مجاز نیست.</p></div></div>` +
    (canAccess("reports.read") && stats
      ? `<div class="management-card"><h3>آمار درخواست‌های محدوده — تمام تاریخ‌ها</h3><p>کل درخواست‌ها: <b>${faNum(stats.total)}</b></p><div class="unit-report-summary">${Object.entries(
          labels,
        )
          .map(
            ([key, title]) =>
              `<div><span>${title}</span><strong>${faNum(stats.byStatus[key] || 0)}</strong></div>`,
          )
          .join(
            "",
          )}</div><div class="unit-report-scroll"><table class="req-table"><thead><tr><th>واحد</th><th>کل درخواست‌ها</th></tr></thead><tbody>${stats.byUnit.map((r) => `<tr><td>${esc(r.name)}</td><td>${faNum(r.total)}</td></tr>`).join("") || '<tr><td colspan="2">محدوده‌ای برای گزارش وجود ندارد.</td></tr>'}</tbody></table></div></div>`
      : '<div class="management-card"><p>مجوز مشاهدهٔ گزارش برای این حساب فعال نیست.</p></div>');
}
function showUnitRequestDetails(id) {
  if (currentUser?.role !== "unit_manager" || !requireAccess("requests.read"))
    return;
  const r =
    samples.find((x) => x.id === id) || history.find((x) => x.id === id);
  if (!r) return;
  closeModal();
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">جزئیات درخواست ${faNum(r.id)}</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div><div class="modal-body settings-stack"><p>مبدأ: ${esc(r.origin)}</p><p>مقصد: ${esc(r.destination)}</p><p>واحد زمان ثبت: ${esc(r.unit || "—")}</p><p>تاریخ: ${esc(formatRouteDate(r.date))} — ساعت: ${esc(r.time)}</p><p>خودرو: ${esc(r.carName || "—")} — پلاک: ${esc(r.plate || "—")}</p><p>شناسهٔ ثبت‌کننده: ${faNum(r.requesterUserId)}</p></div></section></div>`;
}

function renderUsersPanel() {
  const el = document.getElementById("usersPanel");
  if (!canAccess("users.write")) {
    el.replaceChildren();
    return;
  }
  el.innerHTML = `<div class="section-heading"><div><span class="eyebrow">مدیریت دسترسی کاربران</span><h2>کاربران سامانه</h2><p>نقش و تخصیص خودرو، بخش‌های قابل استفاده را مشخص می‌کند.</p></div><button class="btn-primary" onclick="openUserForm(null)">افزودن کاربر</button></div>
  ${currentUser?.role === "admin" ? '<div class="admin-reminder" role="note"><strong>مدیر سیستم:</strong> برای اختصاص نقش و مجوز به کاربران، نقش هر کاربر را از همین بخش (دکمهٔ «ویرایش و تغییر رمز») تعیین کنید؛ مجوزهای گردش درخواست و تعیین تأییدکننده در بخش «گردش درخواست» ← دکمهٔ «تعریف مجوز / تأییدکننده» انجام می‌شود.</div>' : ""}
  <div class="management-card user-grid">${appUsers.map((u) => `<article class="account-card"><div class="account-title"><h3>${esc(userDisplayName(u))}</h3><span class="badge ${u.active ? "badge-green" : "badge-red"}">${u.active ? "فعال" : "غیرفعال"}</span></div><p dir="ltr" class="username">${esc(u.username)}</p><p>${esc(u.roleTitle || ROLE_LABELS[u.role] || "نقش نامعتبر")}</p>${u.role === "requester" ? `<p>واحد: ${esc(u.unit || "—")}</p>` : ""}${u.role === "driver" ? `<p>خودرو: ${esc((u.vehicleIds || []).map((id) => vehicles.find((v) => v.id === id)?.name || "حذف‌شده").join("، ") || "بدون تخصیص")}</p>` : ""}<button class="quiet-button" ${!Object.hasOwn(ROLE_LABELS, u.role) ? 'disabled title="مدیریت این نقش در فرم قدیمی پشتیبانی نمی‌شود"' : ""} onclick="openUserForm(${u.id})">ویرایش و تغییر رمز</button></article>`).join("")}</div>`;
}
let ufSelectedVehicles = [];
const ufVehicleLabel = (v) => `${v.name}${v.plate ? ` — ${v.plate}` : ""}${v.status !== "ok" ? " (غیرفعال)" : ""}`;
function driverVehicleChoices() {
  return vehicles.filter((v) => v.status === "ok" || ufSelectedVehicles.includes(v.id));
}
function renderDriverVehiclePicker() {
  const list = driverVehicleChoices();
  const dl = document.getElementById("uf_vehicleOptions");
  if (dl)
    dl.innerHTML = list
      .filter((v) => !ufSelectedVehicles.includes(v.id))
      .map((v) => `<option value="${esc(ufVehicleLabel(v))}"></option>`)
      .join("");
  const box = document.getElementById("uf_vehicleSelected");
  if (box)
    box.innerHTML = ufSelectedVehicles
      .map((vehicleId) => {
        const v = vehicles.find((x) => x.id === vehicleId);
        if (!v) return "";
        return `<span class="chip">${esc(ufVehicleLabel(v))}<button type="button" onclick="removeDriverVehicle(${v.id})" aria-label="حذف ${esc(v.name)}">×</button></span>`;
      })
      .join("");
}
function addDriverVehicleByName(value) {
  const normalize = (s) => String(s || "").replace(/\s+/g, " ").trim();
  const label = normalize(value);
  if (!label) return;
  const list = driverVehicleChoices();
  const v =
    list.find((x) => normalize(ufVehicleLabel(x)) === label) ||
    list.find(
      (x) =>
        normalize(x.name) === label ||
        normalize(x.plate) === label ||
        normalize(ufVehicleLabel(x)).includes(label),
    );
  if (!v) {
    showToast("error", "خودروی معتبر و آماده به کاری با این مشخصات پیدا نشد.");
    return;
  }
  if (ufSelectedVehicles.includes(v.id)) {
    showToast("info", "این خودرو قبلاً انتخاب شده است.");
    return;
  }
  ufSelectedVehicles.push(v.id);
  const input = document.getElementById("uf_vehicleSearch");
  if (input) input.value = "";
  renderDriverVehiclePicker();
}
function removeDriverVehicle(id) {
  ufSelectedVehicles = ufSelectedVehicles.filter((x) => x !== id);
  renderDriverVehiclePicker();
}
function openUserForm(id) {
  if (!requireAccess("users.write")) return;
  const foundUser = appUsers.find((x) => x.id === id);
  if (foundUser && !Object.hasOwn(ROLE_LABELS, foundUser.role)) {
    showToast("warning", "مدیریت این نقش در فرم قدیمی پشتیبانی نمی‌شود.");
    return;
  }
  closeModal();
  const u = appUsers.find((x) => x.id === id) || {
    name: "",
    username: "",
    role: "requester",
    unit: requesterUnits[0] || "",
    vehicleIds: [],
    active: true,
  };
  ufSelectedVehicles = Array.isArray(u.vehicleIds) ? [...u.vehicleIds] : [];
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><div class="modal-box"><div class="modal-head"><h2 class="modal-title">${id ? "ویرایش کاربر" : "کاربر جدید"}</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div>
  <form onsubmit="event.preventDefault();saveUserForm(${id || "null"})"><div class="modal-body form-grid">
  <div class="form-group"><label for="uf_name">نام کامل</label><input id="uf_name" type="text" maxlength="80" value="${esc(u.name || "")}" required></div>
  <div class="form-group"><label for="uf_username">نام کاربری لاتین</label><input id="uf_username" type="text" dir="ltr" autocomplete="off" maxlength="32" value="${esc(u.username)}" required></div>
  <div class="form-group"><label for="uf_role">نقش</label><select id="uf_role" data-editing="${id || ""}" onchange="toggleUserFields()">${Object.entries(
    ROLE_LABELS,
  )
    .map(([value, label]) => {
      const occupied = appUsers.some((x) => x.active && x.role === value && x.id !== id);
      const disable = value === "dispatcher" && occupied;
      return `<option value="${value}" ${u.role === value ? "selected" : ""} ${disable ? "disabled" : ""}>${label}${value === "admin" && occupied ? " (جایگزینی مدیر فعلی)" : ""}</option>`;
    })
    .join("")}</select><small id="uf_adminReplace" hidden style="display:block;font-size:12.5px;line-height:1.7;color:var(--primary-dark);background:var(--surface-subtle);border:1px solid var(--border);border-radius:8px;padding:6px 9px"></small></div>
  <div class="form-group"><label for="uf_password">${id ? "رمز جدید" : "رمز عبور"}</label><input id="uf_password" type="password" aria-describedby="uf_passwordHelp" oninput="this.setCustomValidity('')" autocomplete="new-password" minlength="8" maxlength="128" ${id ? "" : "required"}><small id="uf_passwordHelp" class="field-hint">${id ? "خالی یعنی بدون تغییر. " : ""}حداقل ۸ نویسه، شامل حرف بزرگ و کوچک انگلیسی، رقم و علامت خاص.</small></div>
  <div id="uf_roleHelp" class="info-box info-box--info full" role="note" hidden><span class="info-box-icon" aria-hidden="true">i</span><div class="info-box-text"></div></div>
  <div class="form-group full" id="uf_unitWrap"><label for="uf_unit">واحد درخواست‌کننده</label><select id="uf_unit">${requesterUnits.map((unit) => `<option value="${esc(unit)}" ${u.unit === unit ? "selected" : ""}>${esc(unit)}</option>`).join("")}</select></div>
  <fieldset class="form-group full" id="uf_vehicleWrap"><legend>خودروهای تخصیص‌یافته به راننده</legend><div class="autocomplete-field"><label class="sr-only" for="uf_vehicleSearch">جستجوی خودرو</label><input id="uf_vehicleSearch" type="search" list="uf_vehicleOptions" placeholder="جستجوی خودرو بر اساس نام یا پلاک..." autocomplete="off" onchange="addDriverVehicleByName(this.value)"><datalist id="uf_vehicleOptions"></datalist><div id="uf_vehicleSelected" class="chips" aria-live="polite"></div><small class="field-hint">فقط خودروهای آماده به کار قابل انتخاب‌اند. برای حذف، روی × کنار نام خودرو بزنید.</small></div></fieldset>
  <label class="checkbox-row full"><input id="uf_active" type="checkbox" ${u.active ? "checked" : ""}>حساب فعال باشد</label>
  </div><div class="modal-foot"><button type="button" class="btn-secondary" onclick="closeModal()">انصراف</button><button class="btn-primary" id="saveUserButton" type="submit">ذخیرهٔ کاربر</button></div></form></div></div>`;
  toggleUserFields();
}
function toggleUserFields() {
  const select = document.getElementById("uf_role"), role = select.value;
  document.getElementById("uf_unitWrap").hidden = !["requester", "unit_manager"].includes(role);
  document.getElementById("uf_vehicleWrap").hidden = role !== "driver";
  const id = select.dataset.editing ? Number(select.dataset.editing) : null;
  const note = document.getElementById("uf_adminReplace");
  const holder = appUsers.find((x) => x.active && x.role === "admin" && x.id !== id);
  if (note) {
    note.hidden = !(role === "admin" && holder);
    note.textContent = holder
      ? `با ذخیره، مدیر سیستم فعال فعلی (${userDisplayName(holder)}) غیرفعال می‌شود و این حساب جایگزین او می‌شود. اگر مدیر فعلی خودتان هستید، پس از ذخیره از حساب خارج می‌شوید.`
      : "";
  }
  const help = document.getElementById("uf_roleHelp");
  if (help) {
    let message = "";
    if (id === currentUser?.id && currentUser?.role === "admin")
      message = "نقش و وضعیت حساب مدیر فعال قابل تغییر نیست. برای جابه‌جایی نقش مدیر، نقش «مدیر سیستم» را به یک کاربر فعال دیگر بدهید.";
    else if (role === "dispatcher")
      message = "فقط یک حساب فعال می‌تواند نقش مسئول ناوگان داشته باشد؛ برای تغییر، ابتدا حساب فعال فعلی این نقش را غیرفعال کنید.";
    help.hidden = !message;
    const text = help.querySelector(".info-box-text");
    if (text) text.textContent = message;
  }
  if (role === "driver") renderDriverVehiclePicker();
}
function validatePasswordField(id, optional = false) {
  const field = document.getElementById(id), value = field.value;
  const valid = (optional && value === "") ||
    (value.length >= 8 && value.length <= 128 && !/[\x00-\x1F\x7F]/.test(value) &&
     /[A-Z]/.test(value) && /[a-z]/.test(value) && /[0-9]/.test(value) &&
     /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/.test(value));
  field.setCustomValidity(valid ? "" : "رمز باید ۸ تا ۱۲۸ نویسه و شامل حرف بزرگ و کوچک انگلیسی، رقم و علامت خاص باشد.");
  return field.reportValidity();
}
async function saveUserForm(id) {
  if (!validatePasswordField("uf_password", Boolean(id))) return;
  const role = document.getElementById("uf_role").value;
  const b = {
    name: document.getElementById("uf_name").value.trim(),
    username: document.getElementById("uf_username").value.trim().toLowerCase(),
    role,
    active: document.getElementById("uf_active").checked,
    password: document.getElementById("uf_password").value,
    unit:
      ["requester", "unit_manager"].includes(role) ? document.getElementById("uf_unit").value : null,
    vehicleIds: role === "driver" ? [...ufSelectedVehicles] : [],
  };
  if (role === "driver" && ufSelectedVehicles.length === 0) {
    showToast("error", "حداقل یک خودروی آماده به کار برای راننده انتخاب کنید.");
    return;
  }
  if (id) b.version = appUsers.find((x) => x.id === id)?.version;
  const replaceSelf = role === "admin" && b.active && appUsers.some((x) => x.active && x.role === "admin" && x.id !== id && x.id === currentUser?.id);
  if (replaceSelf) {
    if (serverBusy) return showToast("warning", "عملیات قبلی هنوز در حال انجام است.");
    serverBusy = true;
    try {
      await apiRequest("users" + (id ? "/" + id : ""), id ? "PUT" : "POST", b);
      closeModal();
      lockServerView();
      showToast("success", "مدیر سیستم جایگزین ذخیره شد. لطفاً با حساب مدیر جدید وارد شوید.");
    } catch (e) {
      showToast("error", e.message);
    } finally {
      serverBusy = false;
    }
    return;
  }
  await serverWrite(
    "users" + (id ? "/" + id : ""),
    id ? "PUT" : "POST",
    b,
    true,
  );
}

// ─── راهنماهای قابل خاموش‌کردن برای هر حساب و هر بخش ───
const SECTION_GUIDES = {
  dashboard: [
    "داشبورد ناوگان",
    "در این قسمت وضعیت خودروها، تعداد درخواست‌های امروز و موارد نیازمند پیگیری را یک‌جا ببینید. برای بررسی جزئیات یا انجام عملیات، به بخش خودروها یا درخواست‌ها بروید.",
  ],
  vehicles: [
    "مدیریت خودروها",
    "در این قسمت می‌توانید مشخصات خودروها را ویرایش کنید یا خودروی جدید تعریف کنید.\nخودروهایی که در حال حاضر برای آنها مأموریتی در نظر گرفته شده‌ است، تا اتمام یا حذف آن مأموریت قابل ویرایش نیستند.",
  ],
  requests: [
    "ثبت و پیگیری درخواست",
    "در این بخش می‌توانید درخواست جدید ثبت کنید.\nهر شخص، فقط درخواست‌های خودش را می‌بیند.",
  ],
  centers: [
    "مراکز مبدأ و مقصد",
    "برای ایجاد یک مرکز جدید می‌توانید بر روی نقشه یک نقطه را انتخاب کنید و نام آن را ثبت کنید.\nدر صورت عدم بارگذاری نقشه آنلاین، همچنان می‌توانید تنها با واردکردن یک نام، مرکز جدیدی را ثبت کنید.",
  ],
  history: [
    "سوابق سفرها",
    "مدیر و مسئول ناوگان می‌توانند همهٔ سوابق را ببینند در حالی که سایرین فقط سوابق درخواست‌های خودشان را می‌بینند.",
  ],
  units: [
    "واحدهای درخواست‌کننده",
    "در این قسمت می‌توانید واحد جدید را به فهرست اضافه کنید.\nحذف هر درخواست، واحد آن را پاک نمی‌کند،\nواحدی که برای آن قبلاً مأموریتی ثبت شده، قابل حذف نیست.",
  ],
  users: [
    "مدیریت حساب‌ها",
    "برای هر کاربر نقش تعیین کنید. راننده فقط خودروهای تخصیص‌یافته را می‌بیند.",
  ],
  missions: [
    "پنل راننده",
    "درخواست‌های جاری، آینده و انجام‌شده را می‌توانید به صورت جداگانه مشاهده کنید. ابتدا «شروع مأموریت» و سپس «پایان مأموریت» را بزنید.",
  ],
};

function sectionGuideInfo(tab) {
  if (typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled && tab === "requests")
    return ["مأموریت‌های ثبت‌شده", "درخواست جدید و تأییدهای آن را در بخش «گردش درخواست» انجام دهید. این بخش مأموریت‌های تخصیص‌یافته را در محدودهٔ مجاز شما نشان می‌دهد؛ عملیات اجرایی نیز به مجوز حساب شما وابسته است."];

  if (currentUser?.role === "unit_manager" && tab === "requests")
    return [
      "مشاهدهٔ درخواست‌های محدوده",
      "در این بخش فقط درخواست‌های واحدهای مجاز خود را مشاهده می‌کنید. در این مرحله ایجاد، تأیید، ویرایش، حذف یا تخصیص درخواست مجاز نیست.",
    ];
  if (currentUser?.role === "unit_manager" && tab === "history")
    return [
      "سوابق سفرهای محدوده",
      "در این بخش سوابق درخواست‌های انجام‌شدهٔ واحدهای مجاز خود را می‌بینید؛ نه صرفاً درخواست‌های ثبت‌شده توسط خودتان.\nسوابق زیرواحدها فقط در صورت قرارگرفتن در محدودهٔ مجاز قابل مشاهده است.\nدر این بخش فقط می‌توانید سوابق را ببینید؛ امکان تغییر یا حذف آن‌ها وجود ندارد.",
    ];
  return SECTION_GUIDES[tab];
}
function guideDismissed(tab) {
  return (userPreferences(currentUser).dismissedGuides || []).includes(tab);
}
function refreshGuides() {
  document.querySelectorAll(".guide-banner").forEach((node) => node.remove());
  if (!currentUser) return;
  allowedTabs().forEach((tab) => {
    if (guideDismissed(tab)) return;
    const info = sectionGuideInfo(tab);
    if (!info) return;
    const banner = document.createElement("aside");
    banner.className = "guide-banner";
    banner.innerHTML = `<div><strong>${esc(info[0])}</strong><p>${esc(info[1])}</p></div><div class="guide-actions"><button onclick="showSectionGuide('${tab}')">راهنمای بخش</button><button onclick="dismissGuide('${tab}')">عدم نمایش</button></div>`;
    document.getElementById(`tab-${tab}`).prepend(banner);
  });
  renderAdminSetupBanner();
}
function renderAdminSetupBanner() {
  document.querySelectorAll(".admin-setup-banner").forEach((node) => node.remove());
  if (
    !currentUser ||
    currentUser.role !== "admin" ||
    (typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled)
  )
    return;
  const target = document.getElementById("tab-dashboard");
  if (!target) return;
  const banner = document.createElement("aside");
  banner.className = "guide-banner admin-setup-banner";
  banner.innerHTML = `<div><strong>یادآوری مدیر سیستم — پیش از شروع درخواست‌ها</strong><p>گردش درخواست هنوز فعال نشده است. به بخش «گردش درخواست» بروید و دکمهٔ «تعریف مجوز / تأییدکننده» را کامل کنید؛ با تکمیل مجوزهای ثبت، تأیید مدیر واحد، تأیید مسئول ناوگان و تخصیص، گردش خودکار فعال می‌شود. برای تغییر دستی بخش‌ها، پنجرهٔ «فعال‌سازی و بخش‌های ناوگان» در همان بخش است.</p></div><div class="guide-actions"><button onclick="switchTab('workflow')">رفتن به گردش درخواست</button></div>`;
  target.prepend(banner);
}
function maybeRemindAdminSetup() {
  if (!currentUser || currentUser.role !== "admin") return;
  if (typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled) return;
  const pref = userPreferences(currentUser);
  if (pref.adminReminderVersion === GUIDE_VERSION) return;
  pref.adminReminderVersion = GUIDE_VERSION;
  saveState();
  setTimeout(() => {
    if (
      currentUser?.role === "admin" &&
      !(typeof serverWorkflowEnabled !== "undefined" && serverWorkflowEnabled) &&
      !window.GuideTour?.active() &&
      !document.querySelector(".modal-overlay")
    )
      showToast(
        "info",
        "مدیر سیستم: گردش درخواست هنوز فعال نشده است. در بخش «گردش درخواست» ابتدا «تعریف مجوز / تأییدکننده» را کامل کنید؛ با تکمیل مجوزها گردش خودکار فعال می‌شود.",
      );
  }, 1800);
}
function dismissGuide(tab) {
  if (!currentUser || !allowedTabs().includes(tab)) return;
  const pref = userPreferences(currentUser);
  pref.dismissedGuides = [...new Set([...(pref.dismissedGuides || []), tab])];
  saveState();
  refreshGuides();
  closeGuide();
  showToast(
    "success",
    "راهنمای این بخش پنهان شد؛ از تنظیمات قابل بازنمایش است.",
  );
}
function maybeShowGuide(tab) {
  if (!currentUser || guideDismissed(tab)) return;
  const pref = userPreferences(currentUser);
  if (pref.guideVersion !== GUIDE_VERSION) {
    pref.guideVersion = GUIDE_VERSION;
    pref.guideSeen = [];
  }
  if ((pref.guideSeen || []).includes(tab) || shownGuides.has(tab)) return;
  pref.guideSeen = [...new Set([...(pref.guideSeen || []), tab])];
  shownGuides.add(tab);
  saveState();
  showSectionGuide(tab);
}
function showSectionGuide(tab = currentTab) {
  if (!currentUser || !allowedTabs().includes(tab)) return;
  window.Pickers?.closeAll();
  const workflowState = typeof workflowData !== "undefined" ? workflowData : null;
  if (
    window.GuideTour?.startSection(tab, {
      user: currentUser,
      can: canAccess,
      workflowEnabled:
        typeof serverWorkflowEnabled !== "undefined" && !!serverWorkflowEnabled,
      workflow: workflowState,
    })
  )
    return;
  const info = sectionGuideInfo(tab);
  if (!info) return;
  document.getElementById("guideRoot").dataset.guideTab = tab;
  document.getElementById("guideRoot").innerHTML =
    `<div class="guide-overlay"><section class="guide-dialog" role="dialog" aria-modal="true" aria-labelledby="guideTitle"><button type="button" class="modal-close guide-close" aria-label="بستن راهنما" onclick="requestCloseGuide()">×</button><span class="eyebrow">راهنمای ${esc(currentUser.roleTitle || ROLE_LABELS[currentUser.role] || "کاربر")}</span><h2 id="guideTitle">${esc(info[0])}</h2><p>${esc(info[1])}</p><label class="checkbox-row"><input id="guideDontShow" type="checkbox">این راهنما دوباره نمایش داده نشود</label><div class="guide-foot"><button class="btn-primary" onclick="finishGuide('${tab}')">متوجه شدم</button></div></section></div>`;
  document.querySelector(".guide-foot button").focus();
}
function finishGuide(tab) {
  if (document.getElementById("guideDontShow")?.checked) dismissGuide(tab);
  else closeGuide();
}
function requestCloseGuide() {
  finishGuide(
    document.getElementById("guideRoot").dataset.guideTab || currentTab,
  );
}
function closeGuide() {
  document.getElementById("guideRoot").replaceChildren();
}
function resetGuides() {
  if (!currentUser) return;
  Object.assign(userPreferences(currentUser), {
    dismissedGuides: [],
    hideModalCloseHelp: false,
    guideVersion: 0,
    guideSeen: [],
    adminReminderVersion: 0,
  });
  shownGuides.clear();
  saveState();
  refreshGuides();
  closeModal();
  showSectionGuide(currentTab);
}
// ─── تنظیمات ظاهری و رمز شخصی ───
function normalizeAppearance(value) {
  if (value === "colorful") return "light";
  return APPEARANCE_VALUES.includes(value) ? value : "system";
}
function normalizeColorTheme(value) {
  if (value === "colorful") return "teal";
  return COLOR_THEMES.some((theme) => theme.id === value)
    ? value
    : DEFAULT_COLOR_THEME;
}
function legacyThemeState(value) {
  if (value === "colorful") return { appearance: "light", colorTheme: "teal" };
  return {
    appearance: normalizeAppearance(value),
    colorTheme: DEFAULT_COLOR_THEME,
  };
}
function readStoredTheme() {
  let storedAppearance = null;
  let storedColor = null;
  try {
    storedAppearance = localStorage.getItem(THEME_KEY);
    storedColor = localStorage.getItem(COLOR_THEME_KEY);
  } catch {
    storedAppearance = null;
    storedColor = null;
  }
  if (storedAppearance === "colorful")
    return { appearance: "light", colorTheme: "teal" };
  return {
    appearance: normalizeAppearance(storedAppearance),
    colorTheme: storedColor
      ? normalizeColorTheme(storedColor)
      : DEFAULT_COLOR_THEME,
  };
}
function currentThemeState() {
  if (currentUser) {
    const prefs = userPreferences(currentUser);
    if (prefs.appearance || prefs.colorTheme)
      return {
        appearance: normalizeAppearance(prefs.appearance),
        colorTheme: normalizeColorTheme(prefs.colorTheme),
      };
    if (prefs.theme) return legacyThemeState(prefs.theme);
  }
  return readStoredTheme();
}
function resolvedAppearance(appearance) {
  const requested = normalizeAppearance(appearance);
  return requested === "system"
    ? matchMedia("(prefers-color-scheme: dark)").matches
      ? "dark"
      : "light"
    : requested;
}
function applyThemeState(appearance, colorTheme) {
  const mode = normalizeAppearance(appearance);
  const family = normalizeColorTheme(colorTheme);
  const resolved = resolvedAppearance(mode);
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.dataset.colorTheme = family;
  root.dataset.appearance = mode;
  root.style.colorScheme = resolved === "dark" ? "dark" : "light";
  const select = document.getElementById("loginTheme");
  if (select) select.value = mode;
  const colorSelect = document.getElementById("loginColorTheme");
  if (colorSelect) colorSelect.value = family;
  const profile = document.getElementById("profileTheme");
  if (profile) profile.value = mode;
  document.querySelectorAll("[data-appearance-choice]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.appearanceChoice === mode),
    );
  });
  document.querySelectorAll("[data-color-choice]").forEach((button) => {
    button.setAttribute(
      "aria-pressed",
      String(button.dataset.colorChoice === family),
    );
  });
  document.querySelectorAll(".color-preview").forEach((preview) => {
    preview.dataset.theme = resolved;
  });
  const live = document.getElementById("themeLivePreview");
  if (live) {
    live.dataset.theme = resolved;
    live.dataset.colorTheme = family;
  }
  applyBanner(currentBanner());
}
function applyTheme(appearanceValue, colorThemeValue) {
  if (colorThemeValue !== undefined) {
    applyThemeState(appearanceValue, colorThemeValue);
    return;
  }
  if (appearanceValue === "colorful") {
    applyThemeState("light", "teal");
    return;
  }
  const state = currentThemeState();
  applyThemeState(normalizeAppearance(appearanceValue), state.colorTheme);
}
function persistThemeSelection(appearance, colorTheme) {
  if (currentUser) {
    const prefs = userPreferences(currentUser);
    prefs.appearance = appearance;
    prefs.colorTheme = colorTheme;
    prefs.theme = appearance;
  }
  try {
    localStorage.setItem(THEME_KEY, appearance);
    localStorage.setItem(COLOR_THEME_KEY, colorTheme);
    if (currentUser) saveState();
  } catch {
    showToast(
      "warning",
      "ظاهر تغییر کرد، اما ذخیرهٔ انتخاب ممکن نشد؛ فضای ذخیره‌سازی را بررسی کنید.",
    );
  }
}
function setAppearance(value) {
  if (!APPEARANCE_VALUES.includes(value)) return;
  const state = currentThemeState();
  applyThemeState(value, state.colorTheme);
  persistThemeSelection(value, state.colorTheme);
}
function setColorTheme(value) {
  if (!COLOR_THEMES.some((theme) => theme.id === value)) return;
  const state = currentThemeState();
  applyThemeState(state.appearance, value);
  persistThemeSelection(state.appearance, value);
}
function setTheme(value) {
  if (value === "colorful") {
    setColorTheme("teal");
    setAppearance("light");
    return;
  }
  setAppearance(value);
}
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => {
  const state = currentThemeState();
  if (state.appearance === "system")
    applyThemeState(state.appearance, state.colorTheme);
});

function openPreferences() {
  if (!currentUser) return;
  closeModal();
  const state = currentThemeState();
  const resolved = resolvedAppearance(state.appearance);
  const appearanceCards = [
    ["light", "روشن", "Light"],
    ["dark", "تیره", "Dark"],
    ["system", "مطابق تنظیمات دستگاه", "System"],
  ]
    .map(
      ([value, label, en]) =>
        `<button type="button" class="theme-choice appearance-choice" data-appearance-choice="${value}" aria-pressed="${state.appearance === value}" onclick="setAppearance('${value}')"><span class="appearance-preview appearance-preview-${value}" data-theme="${value === "dark" ? "dark" : "light"}" aria-hidden="true"><span class="ap-header"></span><span class="ap-body"><i></i><i></i></span></span><strong>${label}</strong><small>${en}</small><span class="theme-selected" aria-hidden="true">✓</span></button>`,
    )
    .join("");
  const colorCards = COLOR_THEMES.map(
    (theme) =>
      `<button type="button" class="theme-choice color-choice" data-color-choice="${theme.id}" aria-pressed="${state.colorTheme === theme.id}" onclick="setColorTheme('${theme.id}')"><span class="color-preview" data-theme="${resolved}" data-color-theme="${theme.id}" aria-hidden="true"><span class="cp-header"></span><span class="cp-body"><span class="cp-card"><i class="cp-line"></i><i class="cp-btn"></i></span></span></span><span class="color-choice-names"><strong>${theme.fa}</strong><small>${theme.en}</small></span><span class="theme-selected" aria-hidden="true">✓</span></button>`,
  ).join("");
  const banner = currentBanner();
  const bannerCards = BANNERS.map(
    (item) =>
      `<button type="button" class="banner-choice" data-banner-choice="${item.id}" aria-pressed="${banner === item.id}" onclick="setBanner('${item.id}')"><span class="banner-thumb banner-thumb-${item.id}" aria-hidden="true">${item.id === "off" ? "" : '<span class="banner-thumb-art"></span>'}</span><span class="banner-choice-names"><strong>${item.fa}</strong><small>${item.en}</small></span><span class="theme-selected" aria-hidden="true">✓</span></button>`,
  ).join("");
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box preferences-dialog"><div class="modal-head"><h2 class="modal-title">تنظیمات</h2><button type="button" class="modal-close" aria-label="بستن تنظیمات" onclick="closeModal()">×</button></div>
  <div class="modal-body"><div class="settings-tabs" role="tablist" aria-label="موضوع تنظیمات">${[
    ["appearance", "ظاهر"],
    ["password", "تغییر رمز"],
    ["guides", "راهنماها"],
  ]
    .map(
      ([id, label], i) =>
        `<button type="button" id="settingsTab-${id}" role="tab" aria-controls="settingsPanel-${id}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}" onclick="selectSettingsTab('${id}')">${label}</button>`,
    )
    .join("")}</div>
  <section id="settingsPanel-appearance" class="settings-stack settings-panel" role="tabpanel" aria-labelledby="settingsTab-appearance"><h3>ظاهر سامانه</h3><p class="settings-note">حالت نمایش و خانوادهٔ رنگی مستقل از هم انتخاب می‌شوند؛ هر تغییر بلافاصله اعمال و برای حساب شما ذخیره می‌شود.</p>
  <h4 class="theme-settings-section-title">۱. حالت نمایش</h4>
  <div class="theme-choices appearance-choices" role="group" aria-label="حالت نمایش">${appearanceCards}</div>
  <h4 class="theme-settings-section-title">۲. خانوادهٔ رنگی</h4>
  <div class="theme-choices color-theme-choices" role="group" aria-label="خانوادهٔ رنگی">${colorCards}</div>
  <h4 class="theme-settings-section-title">۳. پیش‌نمایش زنده</h4>
  <div id="themeLivePreview" class="theme-live-preview" data-theme="${resolved}" data-color-theme="${state.colorTheme}" aria-label="پیش‌نمایش زنده پوسته">
    <div class="tlp-header"><span class="tlp-brand" aria-hidden="true"></span><span class="tlp-tabs"><span class="is-active">تب فعال</span><span>تب غیرفعال</span></span></div>
    <div class="tlp-body"><div class="tlp-card">
      <p class="tlp-title">عنوان نمونه</p>
      <p class="tlp-text">متن توضیحی برای نمایش خوانایی و کنتراست در پوستهٔ انتخابی.</p>
      <label class="tlp-field">کادر ورودی<input type="text" value="نمونه متن" readonly /></label>
      <div class="tlp-buttons"><span class="tlp-btn tlp-btn-primary">دکمه اصلی</span><span class="tlp-btn tlp-btn-secondary">دکمه ثانویه</span></div>
      <div class="tlp-badges"><span class="tlp-badge tlp-badge-ok">تأییدشده</span><span class="tlp-badge tlp-badge-warn">در انتظار تأیید</span><span class="tlp-badge tlp-badge-danger">ردشده</span></div>
    </div></div>
  </div>
  <h4 class="theme-settings-section-title">۴. تصویر بالای صفحات</h4>
  <p class="settings-note">تصویر شاخص به‌صورت اختیاری بالای محتوای اصلی و پایین‌تر از نوار ناوبری نمایش داده می‌شود و با رنگ پوسته هماهنگ می‌شود.</p>
  <div class="banner-choices" role="group" aria-label="تصویر بالای صفحات">${bannerCards}</div>
  </section>
  <section id="settingsPanel-password" class="settings-stack settings-panel" role="tabpanel" aria-labelledby="settingsTab-password" hidden><h3>تغییر رمز حساب</h3><p class="settings-note">برای تغییر رمز، رمز فعلی و رمز جدید را وارد کنید. اگر رمز فعلی را فراموش کرده‌اید، با مدیر سیستم تماس بگیرید.</p><form class="settings-stack" onsubmit="event.preventDefault();changeOwnPassword()"><label for="ownOldPassword">رمز فعلی</label><input type="password" id="ownOldPassword" autocomplete="current-password" required><label for="ownNewPassword">رمز جدید؛ حداقل ۸ نویسه، شامل حرف بزرگ و کوچک انگلیسی، رقم و علامت خاص</label><input type="password" id="ownNewPassword" oninput="this.setCustomValidity('')" autocomplete="new-password" minlength="8" maxlength="128" required><button class="btn-primary" id="ownPasswordButton">ذخیرهٔ رمز</button></form></section>
  <section id="settingsPanel-guides" class="settings-stack settings-panel" role="tabpanel" aria-labelledby="settingsTab-guides" hidden><h3>نمایش راهنماها</h3><p class="settings-note">راهنمای هر بخش و راهنمای بستن پنجره را می‌توانید دوباره فعال کنید.</p><button type="button" class="btn-secondary" onclick="resetGuides()">بازنمایش همهٔ راهنماها</button><button type="button" class="btn-secondary" onclick="closeModal();showSectionGuide()">راهنمای بخش فعلی</button><button type="button" class="btn-secondary" onclick="restoreModalCloseHelp()">بازنمایش راهنمای بستن پنجره</button></section>
  </div></section></div>`;
  applyThemeState(state.appearance, state.colorTheme);
}
function selectSettingsTab(id, focus = false) {
  if (!["appearance", "password", "guides"].includes(id)) return;
  document.querySelectorAll(".settings-tabs [role=tab]").forEach((button) => {
    const active = button.id === `settingsTab-${id}`;
    button.setAttribute("aria-selected", String(active));
    button.tabIndex = active ? 0 : -1;
    if (active && focus) button.focus();
  });
  document.querySelectorAll(".settings-panel").forEach((panel) => {
    panel.hidden = panel.id !== `settingsPanel-${id}`;
  });
}

async function changeOwnPassword() {
  if (!validatePasswordField("ownNewPassword")) return;
  await serverWrite(
    "password",
    "POST",
    {
      oldPassword: document.getElementById("ownOldPassword").value,
      newPassword: document.getElementById("ownNewPassword").value,
    },
    true,
  );
}

// ─── مأموریت‌های راننده، مناسب موبایل و شامل رزروهای روزهای آینده ───
function setMissionFilter(value) {
  if (!["current", "future", "completed"].includes(value)) return;
  missionFilter = value;
  renderMissions();
}
async function startMission(id) {
  const r = samples.find((x) => x.id === id);
  if (!r) return;
  const route = r.origin && r.destination ? `«${r.origin} ← ${r.destination}»` : "";
  await serverWrite(
    "requests/" + id + "/start",
    "POST",
    { version: r.version },
    false,
    undefined,
    `مأموریت ${route} شروع شد. پس از رسیدن، دکمهٔ «پایان مأموریت» را بزنید.`,
  );
}
function renderMissions() {
  const el = document.getElementById("missionsPanel");
  if (!canAccess("missions.write")) {
    el.replaceChildren();
    return;
  }
  const all = samples.filter(canSeeSample),
    open = all.filter((s) => s.status !== "delivered" && s.date <= todayStr()),
    future = all.filter((s) => s.status !== "delivered" && s.date > todayStr()),
    done = all.filter((s) => s.status === "delivered");
  const selected =
    missionFilter === "future"
      ? future
      : missionFilter === "completed"
        ? done
        : open;
  const rows = [...selected].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  const assignedCars = vehicles.filter((vehicle) =>
    currentUser.vehicleIds?.includes(vehicle.id),
  );
  el.innerHTML = `<div class="driver-heading"><span class="eyebrow">پنل شخصی راننده</span><h1>درخواست‌های شما</h1><p>${esc(userDisplayName(currentUser))} · ${esc(formatRouteDate(todayStr()))}</p><div class="driver-plates">${assignedCars.map((vehicle) => `<span>${esc(vehicle.name)} · پلاک: <b dir="ltr" class="plate-value">${esc(vehicle.plate)}</b></span>`).join("")}</div></div>
  <div class="mission-switch" role="group" aria-label="فیلتر درخواست‌ها">${[
    ["current", "درخواست‌های جاری", open.length],
    ["future", "درخواست‌های آینده", future.length],
    ["completed", "درخواست‌های انجام‌شده", done.length],
  ]
    .map(
      ([v, l, n]) =>
        `<button class="${missionFilter === v ? "selected" : ""}" aria-pressed="${missionFilter === v}" onclick="setMissionFilter('${v}')">${l}<span>${faNum(n)}</span></button>`,
    )
    .join("")}</div>
  <div class="mission-list">${
    rows.length
      ? rows
          .map((s) => {
            const car = vehicles.find((v) => v.id === s.carId),
              reserved = s.date > todayStr(),
              delivered = s.status === "delivered",
              enroute = s.progress === "enroute";
            const delayed =
              !reserved &&
              !delivered &&
              !enroute &&
              getSampleStatus(s.date, s.time) === "overdue";
            const label = delivered
              ? "انجام‌شده"
              : reserved
                ? "رزرو"
                : enroute
                  ? "در مسیر"
                  : delayed
                    ? "با تأخیر؛ نیاز به پیگیری"
                    : "در انتظار حرکت";
            return `<article class="mission-card"><div class="mission-top"><span class="badge ${delivered ? "badge-green" : enroute ? "badge-blue" : delayed ? "badge-red" : "badge-amber"}">${label}</span><span class="mission-number">درخواست ${faNum(s.id)}</span></div>
    <div class="mission-route"><div><span>مبدأ</span><strong>${esc(s.origin)}</strong></div><div><span>مقصد</span><strong>${esc(s.destination)}</strong></div></div>
    <div class="mission-details"><span>تاریخ <b>${esc(formatRouteDate(s.date))}</b></span><span>ساعت <b><bdi dir="ltr">${esc(s.time.replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[Number(d)]))}</bdi></b></span><span>خودرو <b>${esc(car?.name || "حذف‌شده")}</b></span><span>واحد <b>${esc(s.unit || "—")}</b></span></div>
    ${!delivered && !reserved ? `<div class="mission-actions">${enroute ? `<button class="btn-primary" onclick="confirmMissionDelivery(${s.id})">پایان مأموریت</button>` : `<button class="btn-primary" onclick="startMission(${s.id})">شروع مأموریت</button>`}<button class="btn-secondary" onclick="showMissionDetails(${s.id})">جزئیات</button></div>` : `<button class="quiet-button" onclick="showMissionDetails(${s.id})">جزئیات درخواست</button>`}</article>`;
          })
          .join("")
      : `<div class="driver-empty"><h2>درخواستی در این بخش ندارید</h2><p>درخواست‌های روزهای بعد را در «درخواست‌های آینده» ببینید.</p></div>`
  }</div>`;
}
function showMissionDetails(id) {
  const sample = samples.find((s) => s.id === id);
  if (!requireAccess("missions.write") || !sample || !canSeeSample(sample))
    return;
  closeModal();
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box"><div class="modal-head"><h2 class="modal-title">جزئیات درخواست ${faNum(id)}</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div><div class="modal-body settings-stack"><p>مبدأ: <b>${esc(sample.origin)}</b></p><p>مقصد: <b>${esc(sample.destination)}</b></p><p>تاریخ: ${esc(formatRouteDate(sample.date))} · ساعت: ${esc(String(sample.time).replace(/\d/g,d=>"۰۱۲۳۴۵۶۷۸۹"[Number(d)]))}</p><p>واحد: <b>${esc(sample.unit)}</b></p><p>پلاک خودرو: <b dir="ltr" class="plate-value">${esc(vehicles.find((vehicle) => vehicle.id === sample.carId)?.plate || "—")}</b></p></div></section></div>`;
}
function confirmMissionDelivery(id) {
  const sample = samples.find((s) => s.id === id);
  if (!sample || !canDeliverSample(sample)) {
    showToast("error", "پایان این مأموریت قابل ثبت نیست.");
    return;
  }
  openLocalConfirm(
    "تأیید پایان مأموریت",
    `پایان مأموریت «${sample.origin} ← ${sample.destination}» ثبت شود؟`,
    () => {
      deliverSample(id);
      closeModal();
    },
  );
}
function openLocalConfirm(title, message, action) {
  if (!currentUser) return;
  closeModal();
  pendingConfirmAction = action;
  document.getElementById("modalRoot").innerHTML =
    `<div class="modal-overlay"><section class="modal-box" style="max-width:480px"><div class="modal-head"><h2 class="modal-title">${esc(title)}</h2><button class="modal-close" aria-label="بستن" onclick="closeModal()">×</button></div><div class="modal-body"><p>${esc(message)}</p></div><div class="modal-foot"><button class="btn-secondary" onclick="closeModal()">انصراف</button><button class="btn-primary" onclick="confirmLocalAction()">تأیید</button></div></section></div>`;
}
function confirmLocalAction() {
  const action = pendingConfirmAction;
  pendingConfirmAction = null;
  if (currentUser && action) action();
}

setInterval(() => {
  if (canAccess("missions.write")) renderMissions();
}, 60000);

// ─── mount کردن picker ها روی input های موجود ───
const dateInput = document.getElementById("dateInput");
const timeInput = document.getElementById("timeInput");

if (dateInput) {
  const dp = Pickers.createDatePicker({
    input: dateInput,
    calendar: jalaliCalendar,
    locale: persianLocale,
    onPick(iso) {
      // مقدار ISO ذخیره می‌شود؛ تابع addSample موقع ثبت آن را می‌خواند
      dateInput.dataset.iso = iso;
    },
  });
  // مقدار اولیه
  dp.setValue(todayStr());
  window._datePicker = dp; // برای دسترسی در addSample
}

if (timeInput) {
  const tp = Pickers.createTimePicker({
    input: timeInput,
    locale: persianLocale,
    onPick(hms) {
      timeInput.dataset.hms = hms;
    },
  });
  tp.setValue(8, 0);
  window._timePicker = tp;
}

// ─── رفتار مشترک مودال‌ها، رمزها و راهنمای اشاره ───
// کنترل‌های مشترک، بدون واردکردن مقدار رمز یا متن کاربر به HTML.
function eyeIcon(revealed) {
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>${revealed ? "" : '<path d="M3 3l18 18"/>'}</svg>`;
}
function enhancePasswordInputs() {
  document.querySelectorAll('input[type="password"]').forEach((input) => {
    if (input.dataset.passwordManaged) return;
    input.dataset.passwordManaged = "true";
    const wrap = document.createElement("div");
    wrap.className = "password-control";
    input.before(wrap);
    wrap.append(input);
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "password-toggle";
    toggle.setAttribute("aria-controls", input.id);
    toggle.setAttribute("aria-pressed", "false");
    const update = () => {
      const revealed = input.type === "text";
      const label = revealed ? "پنهان‌کردن رمز" : "نمایش رمز";
      toggle.setAttribute("aria-label", label);
      toggle.dataset.tooltip = label;
      toggle.setAttribute("aria-pressed", String(revealed));
      toggle.innerHTML = eyeIcon(revealed);
    };
    toggle.addEventListener("click", () => {
      input.type = input.type === "password" ? "text" : "password";
      update();
      hideAppTooltip();
    });
    wrap.append(toggle);
    update();
  });
}
function setModalCloseHelpHidden(hidden) {
  if (!currentUser) return;
  userPreferences(currentUser).hideModalCloseHelp = hidden;
  saveState();
}
function restoreModalCloseHelp() {
  setModalCloseHelpHidden(false);
  document
    .querySelectorAll(".modal-close-help")
    .forEach((node) => node.remove());
  enhanceDialogs();
  showToast("success", "راهنمای بستن پنجره دوباره فعال شد.");
}
function makeModalCloseHelp() {
  const help = document.createElement("aside");
  help.className = "modal-close-help full";
  help.innerHTML = `<strong>راهنمای بستن پنجره</strong><p>برای بستن، ضربدر را بزنید، از کلید گریز (Esc) استفاده کنید یا روی فضای بیرون پنجره کلیک کنید.</p><label class="checkbox-row"><input type="checkbox" data-dismiss-close-help>این راهنمای بستن دوباره نمایش داده نشود</label><small>بازنمایش از تنظیمات ← راهنماها امکان‌پذیر است.</small>`;
  help
    .querySelector("input")
    .addEventListener("change", (event) =>
      setModalCloseHelpHidden(event.target.checked),
    );
  return help;
}
let dialogScrollLocked = false,
  previousBodyOverflow = "";
function enhanceDialogs() {
  const dialogs = [
    ...document.querySelectorAll(
      "#modalRoot .modal-box, #guideRoot .guide-dialog",
    ),
  ];
  if (dialogs.length && !dialogScrollLocked) {
    window.Pickers?.closeAll();
    previousBodyOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogScrollLocked = true;
  } else if (!dialogs.length && dialogScrollLocked) {
    document.body.style.overflow = previousBodyOverflow;
    dialogScrollLocked = false;
  }
  dialogs.forEach((dialog) => {
    dialog.setAttribute("role", "dialog");
    dialog.setAttribute("aria-modal", "true");
    if (
      !dialog.getAttribute("aria-label") &&
      !dialog.getAttribute("aria-labelledby")
    )
      dialog.setAttribute(
        "aria-label",
        dialog.querySelector(".modal-title")?.textContent.trim() ||
          "پنجرهٔ سامانه",
      );
    const close = dialog.querySelector(".modal-close");
    if (close) {
      close.type = "button";
      if (!close.getAttribute("aria-label"))
        close.setAttribute("aria-label", "بستن پنجره");
      close.dataset.tooltip = close.getAttribute("aria-label");
    }
    if (
      currentUser &&
      !userPreferences(currentUser).hideModalCloseHelp &&
      !dialog.querySelector(".modal-close-help")
    ) {
      const help = makeModalCloseHelp();
      const body = dialog.querySelector(".modal-body");
      if (body) body.prepend(help);
      else dialog.querySelector("p")?.after(help);
    }
    if (!dialog.dataset.dialogReady) {
      dialog.dataset.dialogReady = "true";
      if (!dialog.contains(document.activeElement))
        (close || dialog).focus({ preventScroll: true });
    }
  });
}
// بستن فقط وقتی فشار و رهاکردن اشاره‌گر هر دو روی همان پس‌زمینه باشد.
let backdropPointer = null;
document.addEventListener(
  "pointerdown",
  (event) => {
    backdropPointer = null;
    if (event.button !== 0 || event.pickerDismissed) return;
    const overlay = event.target.closest?.(".modal-overlay, .guide-overlay");
    if (overlay && event.target === overlay)
      backdropPointer = {
        overlay,
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        moved: false,
      };
  },
  true,
);
document.addEventListener(
  "pointermove",
  (event) => {
    if (
      backdropPointer &&
      event.pointerId === backdropPointer.id &&
      Math.hypot(
        event.clientX - backdropPointer.x,
        event.clientY - backdropPointer.y,
      ) > 8
    )
      backdropPointer.moved = true;
  },
  true,
);
document.addEventListener(
  "pointerup",
  (event) => {
    const press = backdropPointer;
    backdropPointer = null;
    if (
      !press ||
      press.moved ||
      event.pointerId !== press.id ||
      event.target !== press.overlay ||
      !press.overlay.isConnected
    )
      return;
    hideAppTooltip();
    if (press.overlay.classList.contains("guide-overlay")) requestCloseGuide();
    else closeModal();
  },
  true,
);
document.addEventListener(
  "pointercancel",
  () => {
    backdropPointer = null;
  },
  true,
);
function topDialog() {
  return (
    document.querySelector("#guideRoot .guide-dialog") ||
    document.querySelector("#modalRoot .modal-box")
  );
}
document.addEventListener(
  "keydown",
  (event) => {
    const dialog = topDialog();
    // Let the browser handle arrows, Tab and Escape in an open real select.
    // In particular Escape must close the picker, not discard its parent form.
    if (typeof CSS !== "undefined" && CSS.supports("appearance", "base-select") &&
        document.querySelector("select:open")) return;
    if (event.key === "Escape") {
      hideAppTooltip();
      if (!dialog) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      if (dialog.classList.contains("guide-dialog")) requestCloseGuide();
      else closeModal();
      return;
    }
    const tab = event.target.closest?.(".settings-tabs [role=tab]");
    if (tab && ["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      const tabs = [...tab.parentElement.querySelectorAll("[role=tab]")],
        i = tabs.indexOf(tab);
      const next =
        event.key === "Home"
          ? 0
          : event.key === "End"
            ? tabs.length - 1
            : (i + (event.key === "ArrowLeft" ? 1 : -1) + tabs.length) %
              tabs.length;
      selectSettingsTab(tabs[next].id.replace("settingsTab-", ""), true);
    }
    if (event.key === "Tab" && dialog) {
      const items = [
        ...dialog.querySelectorAll(
          'button, input, select, textarea, a[href], [tabindex="0"]',
        ),
      ].filter(
        (node) =>
          !node.disabled && node.tabIndex >= 0 && node.getClientRects().length,
      );
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0],
        last = items.at(-1);
      if (
        !dialog.contains(document.activeElement) ||
        (!event.shiftKey && document.activeElement === last) ||
        (event.shiftKey && document.activeElement === first)
      ) {
        event.preventDefault();
        (event.shiftKey ? last : first).focus();
      }
    }
  },
  true,
);
// پیام اعتبارسنجی فارسی، به‌جای متن بومیِ وابسته به زبان مرورگر.
document.addEventListener(
  "invalid",
  (event) => {
    event.preventDefault();
    const input = event.target;
    const name =
      input.labels?.[0]?.textContent.trim() ||
      input.getAttribute("aria-label") ||
      "این مقدار";
    const text = input.validity.valueMissing
      ? `${name} را وارد کنید.`
      : `${name} را با قالب و بازهٔ معتبر وارد کنید.`;
    showToast("warning", text);
    if (input.getClientRects().length) input.focus();
  },
  true,
);
const tooltip = document.createElement("div");
tooltip.id = "appTooltip";
tooltip.className = "app-tooltip";
tooltip.setAttribute("role", "tooltip");
tooltip.hidden = true;
document.body.append(tooltip);
let tooltipAnchor = null,
  tooltipHadDescription = false,
  tooltipDismissTimer = null;
function hideAppTooltip() {
  clearTimeout(tooltipDismissTimer);
  if (tooltipAnchor && !tooltipHadDescription) {
    const ids = (tooltipAnchor.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== tooltip.id);
    if (ids.length)
      tooltipAnchor.setAttribute("aria-describedby", ids.join(" "));
    else tooltipAnchor.removeAttribute("aria-describedby");
  }
  tooltip.hidden = true;
  tooltipAnchor = null;
}
function showAppTooltip(anchor) {
  if (!anchor?.dataset.tooltip || !anchor.getClientRects().length) return;
  hideAppTooltip();
  tooltipAnchor = anchor;
  const ids = (anchor.getAttribute("aria-describedby") || "")
    .split(/\s+/)
    .filter(Boolean);
  tooltipHadDescription = ids.includes(tooltip.id);
  if (!tooltipHadDescription)
    anchor.setAttribute("aria-describedby", [...ids, tooltip.id].join(" "));
  tooltip.textContent = anchor.dataset.tooltip;
  tooltip.dataset.kind = anchor.matches(".danger, .btn-delete")
    ? "danger"
    : anchor.getAttribute("aria-disabled") === "true"
      ? "warning"
      : "info";
  tooltip.hidden = false;
  const rect = anchor.getBoundingClientRect(),
    width = tooltip.offsetWidth,
    height = tooltip.offsetHeight;
  tooltip.style.left = `${Math.max(8, Math.min(rect.left + rect.width / 2 - width / 2, innerWidth - width - 8))}px`;
  tooltip.style.top = `${Math.max(8, rect.top - height - 10 >= 8 ? rect.top - height - 10 : Math.min(rect.bottom + 10, innerHeight - height - 8))}px`;
}
const TOOLTIP_TRANSLATIONS = {
  "Zoom in": "بزرگ‌نمایی نقشه",
  "Zoom out": "کوچک‌نمایی نقشه",
  Marker: "نشانگر موقعیت",
  Layers: "لایه‌های نقشه",
  Close: "بستن",
  Previous: "قبلی",
  Next: "بعدی",
};
function enhanceTooltips() {
  document.querySelectorAll("[title]").forEach((node) => {
    const title = node.getAttribute("title");
    if (title) node.dataset.tooltip = TOOLTIP_TRANSLATIONS[title] || title;
    node.removeAttribute("title");
  });
  document
    .querySelectorAll(
      ".pk-input-trigger, .pk-nav, .password-toggle, .toast-close",
    )
    .forEach((node) => {
      if (!node.dataset.tooltip && node.getAttribute("aria-label"))
        node.dataset.tooltip = node.getAttribute("aria-label");
    });
}
document.addEventListener("pointerover", (event) => {
  if (tooltip.contains(event.target)) clearTimeout(tooltipDismissTimer);
  const node = event.target.closest?.("[data-tooltip]");
  if (node && !node.contains(event.relatedTarget)) showAppTooltip(node);
});
document.addEventListener("pointerout", (event) => {
  if (
    tooltipAnchor &&
    !tooltipAnchor.contains(event.relatedTarget) &&
    !tooltip.contains(event.relatedTarget)
  ) {
    clearTimeout(tooltipDismissTimer);
    tooltipDismissTimer = setTimeout(hideAppTooltip, 150);
  }
});
document.addEventListener("focusin", (event) => {
  const node = event.target.closest?.("[data-tooltip]");
  if (node) showAppTooltip(node);
  else hideAppTooltip();
});
document.addEventListener("focusout", () => hideAppTooltip());
window.addEventListener("resize", hideAppTooltip);
document.addEventListener("scroll", hideAppTooltip, true);
const uiObserver = new MutationObserver(() => {
  enhancePasswordInputs();
  enhanceDialogs();
  enhanceTooltips();
  if (tooltipAnchor && !tooltipAnchor.isConnected) hideAppTooltip();
});
uiObserver.observe(document.body, {
  childList: true,
  subtree: true,
  attributes: true,
  attributeFilter: ["title"],
});
enhancePasswordInputs();
enhanceTooltips();

// این متغیرها فقط در حافظهٔ صفحه‌اند؛ دادهٔ عملیاتی در localStorage ذخیره نمی‌شود.
let serverWorkflowVersion = 0;
let serverWorkflowEnabled = false;
let serverScopeReport = null;
let serverScopeUnits = [];
let serverDashboard = {
  topVehicles: [],
  topUnits: [],
  topCenters: [],
  days: [],
  recentTotal: 0,
};
let serverCsrf = "";
let serverRevision = -1;
let serverUnitRecords = [];
let serverVehicleTypes = [];
let serverCapacityUsage = [];
let serverHistoryCursor = null;
let serverBusy = false;
let preferenceQueue = Promise.resolve();
async function apiRequest(path, method = "GET", data, operationKey) {
  const headers = { Accept: "application/json" };
  if (method !== "GET") {
    headers["Content-Type"] = "application/json";
    if (serverCsrf) headers["X-CSRF-Token"] = serverCsrf;
    if (operationKey) headers["Idempotency-Key"] = operationKey;
  }
  let response;
  try {
    response = await fetch("/api/" + path, {
      method,
      headers,
      credentials: "same-origin",
      cache: "no-store",
      body: method === "GET" ? undefined : JSON.stringify(data || {}),
    });
  } catch {
    throw new Error(
      method === "GET"
        ? "ارتباط با سرور برقرار نشد."
        : "پاسخ سرور دریافت نشد؛ نتیجهٔ عملیات نامشخص است. پیش از تکرار، وضعیت را بررسی کنید.",
    );
  }
  let result;
  try {
    result = await response.json();
  } catch {
    throw new Error("پاسخ API معتبر نیست؛ تنظیم مسیر /api/ را بررسی کنید.");
  }
  if (!response.ok)
    throw Object.assign(new Error(result.error || "درخواست انجام نشد."), {
      status: response.status,
    });
  return result;
}
function lockServerView() {
  serverWorkflowVersion = 0;
  serverWorkflowEnabled = false;
  if (typeof clearWorkflowView === 'function') clearWorkflowView();
  document.getElementById("deletedVehiclesButton")?.remove();
  closeModal();
  closeGuide();
  currentUser = null;
  sessionExpiresAt = 0;
  serverCsrf = "";
  serverRevision = -1;
  serverScopeReport = null;
  serverScopeUnits = [];
  serverDashboard = {
    topVehicles: [],
    topUnits: [],
    topCenters: [],
    days: [],
    recentTotal: 0,
  };
  document.getElementById("unitInput").value = "";
  serverVehicleTypes = [];
  for (const code of Object.keys(BODY_TYPE_LABELS))
    delete BODY_TYPE_LABELS[code];
  vehicles = [];
  samples = [];
  history = [];
  centers = [];
  requesterUnits = [];
  serverUnitRecords = [];
  serverCapacityUsage = [];
  serverHistoryCursor = null;
  usedRequesterUnits = [];
  appUsers = [];
  render();
  document.getElementById("loginPassword").value = "";
}
async function refreshServerState() {
  let d;
  try {
    d = await apiRequest("state?revision=" + serverRevision);
  } catch (error) {
    if (currentUser?.role === "unit_manager") lockServerView();
    throw error;
  }
  if (currentUser?.role === "unit_manager" && d.unchanged) {
    lockServerView();
    throw new Error(
      "بک‌اند مشاهدهٔ واحدی باید مجوزها را دوباره بررسی کند؛ ورود مجدد لازم است.",
    );
  }
  if (
    d.currentUser?.role === "unit_manager" &&
    (d.scopedReadVersion !== 1 ||
      d.currentUser.access?.enforced !== true ||
      !Array.isArray(d.currentUser.access.permissions) ||
      !Array.isArray(d.currentUser.access.unitIds))
  ) {
    lockServerView();
    throw new Error("نسخهٔ بک‌اند و رابطِ مشاهدهٔ واحدی هماهنگ نیست.");
  }
  if (
    d.currentUser &&
    (currentUser?.id !== d.currentUser.id ||
      JSON.stringify(currentUser?.access) !==
        JSON.stringify(d.currentUser.access))
  ) {
    closeModal();
    closeGuide();
  }
  serverWorkflowVersion = d.workflowVersion === 1 ? 1 : 0;
  serverWorkflowEnabled = d.workflowEnabled === true;
  serverCsrf = d.csrfToken;
  sessionExpiresAt = d.sessionExpiresAt;
  if (d.unchanged) return false;
  if (!Array.isArray(d.vehicleTypes)) {
    throw new Error(
      "بک‌اند و رابط هم‌نسخه نیستند؛ اطلاعات انواع خودرو دریافت نشد.",
    );
  }
  if (
    !Array.isArray(d.unitRecords) ||
    d.unitRecords.some(
      (r) =>
        !Number.isSafeInteger(r.id) ||
        !Number.isSafeInteger(r.version) ||
        !Array.isArray(r.ancestorIds) ||
        !Number.isInteger(r.depth) ||
        typeof r.path !== "string",
    )
  ) {
    throw new Error(
      "بک‌اند و رابط واحدهای درختی هم‌نسخه نیستند؛ فایل‌ها را بررسی کنید.",
    );
  }
  serverVehicleTypes = d.vehicleTypes;
  for (const code of Object.keys(BODY_TYPE_LABELS))
    delete BODY_TYPE_LABELS[code];
  for (const type of serverVehicleTypes)
    BODY_TYPE_LABELS[type.code] = type.title;
  serverRevision = d.revision;
  serverDashboard = d.dashboard || {
    topVehicles: [],
    topUnits: [],
    topCenters: [],
    days: [],
    recentTotal: 0,
  };
  serverScopeReport = d.scopeReport || null;
  serverScopeUnits = d.scopeUnits || [];
  vehicles = d.vehicles;
  samples = d.samples;
  history = d.history;
  centers = d.centers;
  requesterUnits = d.units;
  usedRequesterUnits = d.usedUnits;
  appUsers = d.users;
  currentUser = d.currentUser;
  sessionExpiresAt = d.sessionExpiresAt;
  serverUnitRecords = d.unitRecords;
  serverCapacityUsage = d.capacityUsage;
  serverHistoryCursor = d.historyCursor;
  return true;
}
async function serverWrite(path, method, data, close = false, operationKey, successMessage = "اطلاعات روی سرور ثبت شد.") {
  if (serverBusy) {
    showToast("warning", "عملیات قبلی هنوز در حال انجام است.");
    return null;
  }
  serverBusy = true;
  let committed = false;
  try {
    const result = await apiRequest(path, method, data, operationKey);
    committed = true;
    if (close) closeModal();
    await refreshServerState();
    render();
    showToast("success", successMessage);
    return result;
  } catch (e) {
    if (e.status === 401) lockServerView();
    showToast(
      committed ? "warning" : "error",
      committed
        ? "عملیات ثبت شد، اما تازه‌سازی صفحه انجام نشد؛ قبل از تکرار وضعیت را بررسی کنید."
        : e.message,
    );
    // فقط بازخوانی؛ نوشتن مبهم یا متعارض خودکار تکرار نمی‌شود.
    if (!committed && e.status === 409) {
      try {
        await refreshServerState();
        render();
      } catch {}
    }
    return null;
  } finally {
    serverBusy = false;
  }
}
function queueServerPreferences(value) {
  preferenceQueue = preferenceQueue
    .catch(() => {})
    .then(async () => {
      try {
        await apiRequest("preferences", "PUT", value);
      } catch (e) {
        showToast("error", "تنظیمات ذخیره نشد: " + e.message);
      }
    });
}
async function loadMoreServerHistory() {
  if (!serverHistoryCursor) return;
  try {
    const scopeUserId =
      currentUser?.role === "unit_manager" ? currentUser.id : null;
    const d = await apiRequest("history?before=" + serverHistoryCursor);
    if (scopeUserId !== null) {
      const sameScope =
        currentUser?.id === scopeUserId &&
        currentUser.role === "unit_manager" &&
        JSON.stringify(d.access?.permissions) ===
          JSON.stringify(currentUser.access?.permissions) &&
        JSON.stringify(d.access?.unitIds) ===
          JSON.stringify(currentUser.access?.unitIds);
      if (!sameScope) {
        await refreshServerState();
        render();
        return;
      }
    }
    const ids = new Set(history.map((x) => x.id));
    history.push(...d.items.filter((x) => !ids.has(x.id)));
    const sampleIds = new Set(samples.map((x) => x.id));
    samples.push(...d.items.filter((x) => !sampleIds.has(x.id)));
    serverHistoryCursor = d.cursor;
    renderHistory();
    if (currentUser?.role === "driver") renderMissions();
  } catch (e) {
    if (currentUser?.role === "unit_manager") lockServerView();
    showToast("error", e.message);
  }
}
const originalRenderServerHistory = renderHistory;
renderHistory = function () {
  originalRenderServerHistory();
  document.getElementById("serverHistoryMore")?.remove();
  if (!serverHistoryCursor) return;
  const button = document.createElement("button");
  button.id = "serverHistoryMore";
  button.className = "btn-secondary";
  button.type = "button";
  button.textContent = "نمایش سوابق قدیمی‌تر";
  button.onclick = loadMoreServerHistory;
  document
    .getElementById("historyTbody")
    .closest(".req-list-card")
    ?.append(button);
};
// به‌روزرسانی دوره‌ای؛ در زمان ویرایش مودال، فرم کاربر بازسازی نمی‌شود.
setInterval(async () => {
  if (
    !currentUser ||
    document.hidden ||
    serverBusy ||
    (currentUser.role !== "unit_manager" &&
      (document.querySelector(".modal-overlay,.guide-overlay") ||
        document.activeElement?.matches("input,select,textarea")))
  )
    return;
  try {
    if (await refreshServerState()) render();
  } catch (e) {
    if (e.status === 401) lockServerView();
  }
}, 30000);

const originalServerRenderMissions = renderMissions;
renderMissions = function () {
  originalServerRenderMissions();
  document.getElementById("serverMissionMore")?.remove();
  if (
    currentUser?.role !== "driver" ||
    missionFilter !== "completed" ||
    !serverHistoryCursor
  )
    return;
  const button = document.createElement("button");
  button.id = "serverMissionMore";
  button.type = "button";
  button.className = "btn-secondary";
  button.textContent = "نمایش درخواست‌های انجام‌شدهٔ قدیمی‌تر";
  button.onclick = loadMoreServerHistory;
  document.getElementById("missionsPanel").append(button);
};

bootLocalAccess();
