const STORAGE_KEY = "pwcms_complaints_v1";
const LOG_KEY = "pwcms_logs_v1";

const DEFAULT_COMPLAINTS = [
  {
    id: "CMP-1001",
    citizen: "Mithun Kumar D C",
    zone: "Ward 151 - Koramangala",
    gps: "12.9352, 77.6245",
    description: "Overflowing roadside bin near 80 Feet Road junction",
    evidence: "koramangala_bin.jpg (1.2 MB)",
    crew: "Crew A - Ramesh K",
    status: "Resolved"
  },
  {
    id: "CMP-1002",
    citizen: "Nithin R",
    zone: "Ward 80 - Indiranagar",
    gps: "12.9784, 77.6408",
    description: "Mixed dry/wet waste accumulation outside metro exit",
    evidence: "indiranagar_site.jpg (0.9 MB)",
    crew: "Crew B - Suresh M",
    status: "In Progress"
  },
  {
    id: "CMP-1003",
    citizen: "Pavish",
    zone: "Ward 177 - Bannerghatta Rd",
    gps: "12.8895, 77.5968",
    description: "Community bin full past 90% capacity near college gate",
    evidence: "bannerghatta_bin.jpg (1.6 MB)",
    crew: "Unassigned",
    status: "Pending"
  }
];

const DEFAULT_LOGS = [
  { time: "10:15:42 AM", action: "RESOLVE", detail: "CMP-1001 verified with closure photo (Ward 151)" },
  { time: "10:12:10 AM", action: "DISPATCH", detail: "CMP-1002 assigned to Crew B - Suresh M (In Progress)" },
  { time: "10:08:25 AM", action: "REPORT", detail: "CMP-1003 logged at GPS 12.8895, 77.5968 (Pending)" }
];

const FIELD_CREWS = [
  "Crew A - Ramesh K",
  "Crew B - Suresh M",
  "Crew C - Anil P",
  "Crew D - Kiran V"
];

let complaints = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [...DEFAULT_COMPLAINTS];
let logs = JSON.parse(localStorage.getItem(LOG_KEY)) || [...DEFAULT_LOGS];

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(complaints));
  localStorage.setItem(LOG_KEY, JSON.stringify(logs));
}

function addLog(action, detail) {
  const time = new Date().toLocaleTimeString();
  logs.unshift({ time, action, detail });
  saveState();
}

function isValidGPS(value) {
  const parts = value.split(",").map((s) => s.trim());
  if (parts.length !== 2) return false;
  const lat = Number(parts[0]);
  const lng = Number(parts[1]);
  return (
    !Number.isNaN(lat) &&
    !Number.isNaN(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function render() {
  // Update KPI counters
  document.getElementById("stat-total").textContent = complaints.length;
  document.getElementById("stat-pending").textContent = complaints.filter((c) => c.status === "Pending").length;
  document.getElementById("stat-progress").textContent = complaints.filter((c) => c.status === "In Progress").length;
  document.getElementById("stat-resolved").textContent = complaints.filter((c) => c.status === "Resolved").length;

  // Render complaint table
  const tbody = document.getElementById("complaints-body");
  tbody.innerHTML = "";

  complaints.forEach((c) => {
    const tr = document.createElement("tr");
    const badgeClass =
      c.status === "Pending"
        ? "badge-pending"
        : c.status === "In Progress"
        ? "badge-progress"
        : "badge-resolved";

    let actionHTML = `<span style="color:#4ade80;font-weight:600;">Closed &amp; Verified</span>`;
    if (c.status === "Pending") {
      actionHTML = `<button class="btn-primary btn-sm" onclick="advanceStatus('${c.id}')">Dispatch Crew</button>`;
    } else if (c.status === "In Progress") {
      actionHTML = `<button class="btn-secondary btn-sm" onclick="advanceStatus('${c.id}')">Verify &amp; Resolve</button>`;
    }

    tr.innerHTML = `
      <td><strong>${c.id}</strong></td>
      <td>${c.citizen}<br><small style="color:#94a3b8;">${c.zone}</small></td>
      <td><code>${c.gps}</code></td>
      <td>${c.description}<br><small style="color:#94a3b8;">${c.evidence}</small></td>
      <td>${c.crew}</td>
      <td><span class="badge ${badgeClass}">${c.status}</span></td>
      <td>${actionHTML}</td>
    `;
    tbody.appendChild(tr);
  });

  // Render activity log
  const logList = document.getElementById("activity-log");
  logList.innerHTML = "";
  logs.forEach((item) => {
    const li = document.createElement("li");
    li.className = "log-item";
    li.innerHTML = `
      <span class="log-msg"><strong>${item.action}:</strong> ${item.detail}</span>
      <span class="log-time">${item.time}</span>
    `;
    logList.appendChild(li);
  });
}

window.advanceStatus = function (id) {
  const ticket = complaints.find((c) => c.id === id);
  if (!ticket) return;

  if (ticket.status === "Pending") {
    ticket.crew = FIELD_CREWS[Math.floor(Math.random() * FIELD_CREWS.length)];
    ticket.status = "In Progress";
    addLog("DISPATCH", `${ticket.id} assigned to ${ticket.crew} (Pending -> In Progress)`);
  } else if (ticket.status === "In Progress") {
    ticket.status = "Resolved";
    addLog("RESOLVE", `${ticket.id} marked Resolved with photo verification`);
  }
  saveState();
  render();
};

document.getElementById("fill-gps-btn").addEventListener("click", () => {
  const lat = (12.88 + Math.random() * 0.12).toFixed(4);
  const lng = (77.55 + Math.random() * 0.11).toFixed(4);
  document.getElementById("gps").value = `${lat}, ${lng}`;
});

document.getElementById("complaint-form").addEventListener("submit", (e) => {
  e.preventDefault();
  const feedback = document.getElementById("form-feedback");
  const citizen = document.getElementById("citizen-name").value.trim();
  const zone = document.getElementById("zone").value;
  const gps = document.getElementById("gps").value.trim();
  const description = document.getElementById("description").value.trim();
  const photoInput = document.getElementById("photo");

  // Equivalence Partitioning: GPS validation
  if (!isValidGPS(gps)) {
    feedback.textContent = "Invalid GPS format. Enter valid Latitude, Longitude (e.g., 12.9716, 77.5946).";
    feedback.className = "feedback error";
    return;
  }

  // Boundary Value Analysis: 0MB < file <= 2MB JPEG
  let evidenceLabel = "geo_photo_verified.jpg (1.1 MB)";
  if (photoInput.files.length > 0) {
    const file = photoInput.files[0];
    const maxBytes = 2 * 1024 * 1024;
    if (file.size === 0 || file.size > maxBytes) {
      feedback.textContent = "Boundary error: Photo must be greater than 0MB and at most 2MB.";
      feedback.className = "feedback error";
      return;
    }
    if (!file.name.toLowerCase().endsWith(".jpg") && !file.name.toLowerCase().endsWith(".jpeg")) {
      feedback.textContent = "Invalid format: Only .jpg / .jpeg images are accepted.";
      feedback.className = "feedback error";
      return;
    }
    evidenceLabel = `${file.name} (${(file.size / (1024 * 1024)).toFixed(2)} MB)`;
  }

  const nextId = `CMP-${1001 + complaints.length}`;
  complaints.unshift({
    id: nextId,
    citizen,
    zone,
    gps,
    description,
    evidence: evidenceLabel,
    crew: "Unassigned",
    status: "Pending"
  });

  addLog("REPORT", `${nextId} created by ${citizen} at GPS ${gps} (Pending)`);
  saveState();
  render();

  feedback.textContent = `Success: ${nextId} logged with status 'Pending'. Regional counter incremented.`;
  feedback.className = "feedback success";
  e.target.reset();
});

document.getElementById("reset-demo-btn").addEventListener("click", () => {
  complaints = [...DEFAULT_COMPLAINTS];
  logs = [...DEFAULT_LOGS];
  saveState();
  render();
});

render();
