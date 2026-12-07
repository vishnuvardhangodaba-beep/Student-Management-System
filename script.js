"use strict";

const STORAGE_KEY = "students";
const THEME_KEY = "studentManagementTheme";
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PAGE_SIZE = 8;
const DEFAULT_PHOTO = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='64' height='64' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='32' fill='%23dce5ef'/%3E%3Ccircle cx='32' cy='23' r='12' fill='%238699ad'/%3E%3Cpath d='M10 60c2-14 10-21 22-21s20 7 22 21' fill='%238699ad'/%3E%3C/svg%3E";

let storageRecoveryBlocked = false;
let students = loadStudents();
let charts = {};
let activeSearch = "";
let currentPage = 1;
let editingIndex = null;
let formRevision = 0;
let currentSubmission = 0;
let submissionInProgress = false;

const byId = (id) => document.getElementById(id);
const form = byId("studentForm");
const fieldIds = ["name", "roll", "branch", "marks", "photo"];

function loadStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) throw new Error("Student data is not a list");
    const validStudents = [];
    let rejectedEntries = 0;
    parsed.forEach((item) => {
      if (!item || typeof item !== "object") { rejectedEntries++; return; }
      const name = String(item.name ?? "").trim();
      const roll = String(item.roll ?? "").trim();
      const branch = String(item.branch ?? "").trim();
      const marks = Number(item.marks);
      if (!name || !roll || !branch || !Number.isFinite(marks) || marks < 0 || marks > 100) { rejectedEntries++; return; }
      const photo = typeof item.photo === "string" && /^data:image\/(?:jpeg|png|webp);base64,/i.test(item.photo) ? item.photo : "";
      validStudents.push(Object.assign(item, { name, roll, branch, marks, photo }));
    });
    if (rejectedEntries) {
      try { localStorage.setItem(`${STORAGE_KEY}.corruptBackup`, raw); }
      catch (error) { storageRecoveryBlocked = true; console.error("Could not back up invalid student records:", error); }
    }
    return validStudents;
  } catch (error) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) localStorage.setItem(`${STORAGE_KEY}.corruptBackup`, raw);
    } catch (_) { /* Storage may be disabled or full. */ }
    console.error("Could not read saved student data:", error);
    return [];
  }
}

function saveData() {
  if (storageRecoveryBlocked) {
    showMessage("Changes are paused because saved records could not be backed up. Free browser storage and reload.", true);
    return false;
  }
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
    render();
    return true;
  } catch (error) {
    showMessage("Could not save changes. Browser storage may be full; try a smaller photo.", true);
    console.error("Could not save student data:", error);
    return false;
  }
}

function showMessage(message, isError = false) {
  const target = byId("formMessage");
  target.textContent = message;
  target.classList.toggle("error-message", isError);
}

function setError(id, message) {
  byId(`${id}Error`).textContent = message;
  byId(id).setAttribute("aria-invalid", message ? "true" : "false");
}

function clearErrors() { fieldIds.forEach((id) => setError(id, "")); }

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    if (!file) return resolve("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return reject(new Error("Choose a JPEG, PNG, or WebP image."));
    if (file.size > MAX_PHOTO_BYTES) return reject(new Error("Photo must be 2 MB or smaller."));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The selected photo could not be read."));
    reader.readAsDataURL(file);
  });
}

async function addStudent(event) {
  event?.preventDefault();
  if (submissionInProgress) return;
  clearErrors(); showMessage("");
  const name = byId("name").value.trim();
  const roll = byId("roll").value.trim();
  const branch = byId("branch").value.trim();
  const rawMarks = byId("marks").value.trim();
  const marks = Number(rawMarks);
  const file = byId("photo").files[0];
  let valid = true;
  if (!name) { setError("name", "Enter a student name."); valid = false; }
  if (!roll) { setError("roll", "Enter a roll number."); valid = false; }
  else if (students.some((student, index) => index !== editingIndex && student.roll.toLocaleLowerCase() === roll.toLocaleLowerCase())) {
    setError("roll", "That roll number is already assigned to a student."); valid = false;
  }
  if (!branch) { setError("branch", "Enter a branch."); valid = false; }
  if (rawMarks === "" || !Number.isFinite(marks) || marks < 0 || marks > 100) { setError("marks", "Enter a number from 0 to 100."); valid = false; }
  if (!valid) return;

  submissionInProgress = true;
  const submissionId = ++currentSubmission;
  const revision = formRevision;
  const targetIndex = editingIndex;
  byId("saveStudentBtn").disabled = true;
  try {
    const uploadedPhoto = await readPhoto(file);
    if (revision !== formRevision) return;
    if (students.some((student, index) => index !== targetIndex && student.roll.toLocaleLowerCase() === roll.toLocaleLowerCase())) {
      setError("roll", "That roll number is already assigned to a student."); return;
    }
    const wasEditing = targetIndex !== null;
    const previous = wasEditing ? students[targetIndex] : null;
    const record = { name, roll, branch, marks, photo: uploadedPhoto || previous?.photo || "" };
    if (!wasEditing) students.push(record);
    else students[targetIndex] = record;
    if (!saveData()) {
      if (!wasEditing) students.pop(); else students[targetIndex] = previous;
      return;
    }
    closeStudentModal();
    setToast(wasEditing ? "Student details updated." : "Student added successfully.");
  } catch (error) { if (revision === formRevision) setError("photo", error.message); }
  finally {
    if (submissionId === currentSubmission) { submissionInProgress = false; byId("saveStudentBtn").disabled = false; }
  }
}

function gradeFor(marks) {
  if (marks >= 90) return "A";
  if (marks >= 75) return "B";
  if (marks >= 50) return "C";
  return "F";
}

function rankOf(student) {
  return [...students].sort((a, b) => b.marks - a.marks).findIndex((entry) => entry === student) + 1;
}

function createAvatar(student, className = "avatar") {
  const image = document.createElement("img");
  image.className = className;
  image.src = student.photo || DEFAULT_PHOTO;
  image.alt = `${student.name} profile photo`;
  return image;
}

function makeAction(label, icon, studentName, handler, extraClass = "") {
  const button = document.createElement("button");
  button.type = "button"; button.className = `row-action ${extraClass}`.trim();
  button.textContent = icon; button.setAttribute("aria-label", `${label} ${studentName}`);
  button.title = label; button.addEventListener("click", handler);
  return button;
}

function visibleStudents() {
  let result = students.map((student, index) => ({ student, index }));
  const branch = byId("branchFilter").value;
  if (branch !== "All") result = result.filter(({ student }) => student.branch.toLocaleLowerCase() === branch.toLocaleLowerCase());
  if (activeSearch) result = result.filter(({ student }) => `${student.name} ${student.roll} ${student.branch}`.toLocaleLowerCase().includes(activeSearch));
  const sort = byId("sortSelect").value;
  if (sort === "name") result.sort((a, b) => a.student.name.localeCompare(b.student.name));
  if (sort === "high") result.sort((a, b) => b.student.marks - a.student.marks);
  if (sort === "low") result.sort((a, b) => a.student.marks - b.student.marks);
  if (sort === "rank") result.sort((a, b) => rankOf(a.student) - rankOf(b.student));
  return result;
}

function renderTable() {
  const tbody = byId("studentList"); tbody.replaceChildren();
  const filtered = visibleStudents();
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  currentPage = Math.min(currentPage, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const pageRows = filtered.slice(start, start + PAGE_SIZE);
  pageRows.forEach(({ student, index }) => {
    const row = document.createElement("tr");
    const identity = document.createElement("td"); identity.className = "student-cell";
    identity.append(createAvatar(student));
    const nameWrap = document.createElement("span"); nameWrap.className = "student-identity";
    const name = document.createElement("span"); name.className = "student-name"; name.textContent = student.name;
    const sub = document.createElement("small"); sub.className = "student-subtitle"; sub.textContent = student.branch;
    nameWrap.append(name, sub); identity.append(nameWrap);
    const rank = document.createElement("td"); rank.className = "rank-cell"; rank.textContent = `#${rankOf(student)}`;
    const roll = document.createElement("td"); roll.textContent = student.roll;
    const branch = document.createElement("td"); branch.textContent = student.branch;
    const marks = document.createElement("td"); marks.className = "marks-cell"; marks.textContent = `${student.marks}`;
    const grade = document.createElement("td"); const pill = document.createElement("span"); pill.className = "grade-pill"; pill.textContent = gradeFor(student.marks); grade.append(pill);
    const actionCell = document.createElement("td"); const actions = document.createElement("div"); actions.className = "row-actions";
    actions.append(
      makeAction("View", "◉", student.name, () => viewStudent(index)),
      makeAction("Edit", "✎", student.name, () => openStudentModal(index)),
      makeAction("Delete", "×", student.name, () => deleteStudent(index), "delete")
    );
    actionCell.append(actions); row.append(identity, rank, roll, branch, marks, grade, actionCell); tbody.append(row);
  });
  byId("tableCount").textContent = filtered.length;
  byId("emptyState").hidden = filtered.length > 0;
  byId("emptyTitle").textContent = students.length ? "No matching students" : "No students yet";
  byId("emptyDescription").textContent = students.length ? "Try another search or branch filter." : "Add a student to start building your roster.";
  byId("emptyAddBtn").hidden = students.length > 0;
  byId("paginationInfo").textContent = filtered.length ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} students` : "Showing 0 students";
  renderPagination(pageCount, filtered.length);
}

function renderPagination(pageCount, total) {
  const target = byId("pagination"); target.replaceChildren();
  if (total <= PAGE_SIZE) return;
  const previous = document.createElement("button"); previous.type = "button"; previous.className = "page-button"; previous.textContent = "‹"; previous.setAttribute("aria-label", "Previous page"); previous.disabled = currentPage === 1;
  previous.addEventListener("click", () => { currentPage--; renderTable(); }); target.append(previous);
  for (let page = 1; page <= pageCount; page++) {
    const button = document.createElement("button"); button.type = "button"; button.className = `page-button${page === currentPage ? " active" : ""}`; button.textContent = page; button.setAttribute("aria-label", `Page ${page}`); button.setAttribute("aria-current", page === currentPage ? "page" : "false");
    button.addEventListener("click", () => { currentPage = page; renderTable(); }); target.append(button);
  }
  const next = document.createElement("button"); next.type = "button"; next.className = "page-button"; next.textContent = "›"; next.setAttribute("aria-label", "Next page"); next.disabled = currentPage === pageCount;
  next.addEventListener("click", () => { currentPage++; renderTable(); }); target.append(next);
}

function renderStatistics() {
  const count = students.length;
  byId("studentCount").textContent = count;
  if (!count) {
    setScoreValue("average", "0");
    setScoreValue("highestMarks", "0");
    setScoreValue("lowestMarks", "0");
    byId("topper").textContent = "No topper yet";
    return;
  }
  const values = students.map((student) => student.marks);
  const highest = Math.max(...values); const lowest = Math.min(...values);
  const topper = students.find((student) => student.marks === highest);
  setScoreValue("average", (values.reduce((sum, value) => sum + value, 0) / count).toFixed(1));
  setScoreValue("highestMarks", highest);
  setScoreValue("lowestMarks", lowest);
  byId("topper").textContent = `🏆 ${topper.name}`;
}

function setScoreValue(id, value) {
  const target = byId(id);
  target.replaceChildren(document.createTextNode(String(value)));
  const suffix = document.createElement("span"); suffix.className = "value-suffix"; suffix.textContent = " / 100";
  target.append(suffix);
}

function chartColors() {
  const dark = document.body.classList.contains("dark");
  return { text: dark ? "#b8c6d9" : "#78869a", grid: dark ? "#2b3a52" : "#e7edf4", surface: dark ? "#172236" : "#fff" };
}

function buildChart(id, type, labels, dataset, options = {}) {
  if (typeof Chart === "undefined") return;
  if (charts[id]) charts[id].destroy();
  const colors = chartColors();
  charts[id] = new Chart(byId(id), {
    type,
    data: { labels, datasets: [dataset] },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: type === "doughnut", position: "bottom", labels: { color: colors.text, usePointStyle: true, boxWidth: 7, padding: 16, font: { family: "DM Sans", size: 10 } } }, tooltip: { backgroundColor: colors.surface, titleColor: colors.text, bodyColor: colors.text, borderColor: colors.grid, borderWidth: 1 } },
      scales: type === "bar" ? { x: { ticks: { color: colors.text, font: { family: "DM Sans", size: 9 } }, grid: { color: colors.grid } }, y: { beginAtZero: true, max: options.max || undefined, ticks: { color: colors.text, font: { family: "DM Sans", size: 9 } }, grid: { color: colors.grid } } } : undefined,
      ...options.chartOptions
    }
  });
}

function renderCharts() {
  if (typeof Chart === "undefined") return;
  const gradeLabels = ["A · 90–100", "B · 75–89", "C · 50–74", "F · Below 50"];
  const gradeCounts = ["A", "B", "C", "F"].map((grade) => students.filter((student) => gradeFor(student.marks) === grade).length);
  buildChart("gradeChart", "doughnut", gradeLabels, { data: gradeCounts, backgroundColor: ["#18a579", "#426fe8", "#e9a43b", "#d76b72"], borderWidth: 0, hoverOffset: 4 }, { chartOptions: { cutout: "68%" } });

  const branches = [...new Set(students.map((student) => student.branch))].sort((a, b) => a.localeCompare(b));
  const branchCounts = branches.map((branch) => students.filter((student) => student.branch === branch).length);
  buildChart("branchChart", "bar", branches.length ? branches : ["No data"], { data: branches.length ? branchCounts : [0], backgroundColor: "#7092ee", borderRadius: 5, maxBarThickness: 28 }, { max: Math.max(1, ...branchCounts), chartOptions: { indexAxis: "y", plugins: { legend: { display: false } }, scales: { x: { beginAtZero: true, ticks: { precision: 0, color: chartColors().text }, grid: { color: chartColors().grid } }, y: { ticks: { color: chartColors().text }, grid: { display: false } } } } });

  const top = [...students].sort((a, b) => b.marks - a.marks).slice(0, 8);
  buildChart("performanceChart", "bar", top.length ? top.map((student) => student.name) : ["No students"], { data: top.length ? top.map((student) => student.marks) : [0], backgroundColor: top.map((_, index) => index === 0 ? "#18a579" : "#8ba4ee"), borderRadius: 5, maxBarThickness: 30 }, { max: 100, chartOptions: { plugins: { legend: { display: false } } } });

  const averages = branches.map((branch) => {
    const branchMarks = students.filter((student) => student.branch === branch).map((student) => student.marks);
    return branchMarks.reduce((sum, value) => sum + value, 0) / branchMarks.length;
  });
  buildChart("averageChart", "bar", branches.length ? branches : ["No data"], { data: branches.length ? averages : [0], backgroundColor: "#54b99b", borderRadius: 5, maxBarThickness: 30 }, { max: 100, chartOptions: { plugins: { legend: { display: false } } } });
}

function renderLeaderboard() {
  const target = byId("leaderboardList"); target.replaceChildren();
  const top = [...students].sort((a, b) => b.marks - a.marks).slice(0, 3);
  byId("leaderboardEmpty").hidden = top.length > 0;
  top.forEach((student, index) => {
    const item = document.createElement("div"); item.className = "leaderboard-item";
    const medal = document.createElement("span"); medal.className = "medal"; medal.textContent = ["🥇", "🥈", "🥉"][index];
    const avatar = createAvatar(student);
    const copy = document.createElement("span"); copy.className = "leaderboard-copy";
    const name = document.createElement("strong"); name.textContent = student.name;
    const branch = document.createElement("small"); branch.textContent = `${student.branch} · Rank ${rankOf(student)}`;
    copy.append(name, branch);
    const score = document.createElement("span"); score.className = "leaderboard-score"; score.textContent = `${student.marks}`;
    item.append(medal, avatar, copy, score); target.append(item);
  });
}

function renderSelectors() {
  const currentBranch = byId("branchFilter").value;
  const branchFilter = byId("branchFilter"); branchFilter.replaceChildren();
  const all = document.createElement("option"); all.value = "All"; all.textContent = "All branches"; branchFilter.append(all);
  [...new Set(students.map((student) => student.branch))].sort((a, b) => a.localeCompare(b)).forEach((branch) => {
    const option = document.createElement("option"); option.value = branch; option.textContent = branch; branchFilter.append(option);
  });
  branchFilter.value = [...branchFilter.options].some((option) => option.value === currentBranch) ? currentBranch : "All";

  const select = byId("certificateStudent"); select.replaceChildren();
  const placeholder = document.createElement("option"); placeholder.value = ""; placeholder.textContent = "Select a student"; select.append(placeholder);
  students.forEach((student, index) => {
    const option = document.createElement("option"); option.value = index; option.textContent = `${student.name} · ${student.roll}`; select.append(option);
  });
  select.value = "";
  byId("certificateBtn").disabled = !students.length;
}

function render() {
  renderSelectors(); renderStatistics(); renderTable(); renderCharts(); renderLeaderboard();
}

function openStudentModal(index = null) {
  formRevision++; submissionInProgress = false; byId("saveStudentBtn").disabled = false;
  editingIndex = index;
  clearErrors(); showMessage(""); form.reset();
  const editing = index !== null;
  byId("modalTitle").textContent = editing ? "Edit student" : "Add student";
  byId("saveStudentBtn").textContent = editing ? "Save changes" : "Add student";
  if (editing) {
    const student = students[index];
    byId("name").value = student.name; byId("roll").value = student.roll;
    byId("branch").value = student.branch; byId("marks").value = student.marks;
    byId("modalTitle").focus?.();
  }
  if (!byId("studentModal").open) byId("studentModal").showModal();
}

function closeStudentModal() {
  formRevision++; currentSubmission++; submissionInProgress = false; byId("saveStudentBtn").disabled = false;
  if (byId("studentModal").open) byId("studentModal").close();
  form.reset(); clearErrors(); showMessage(""); editingIndex = null;
}

function viewStudent(index) {
  const student = students[index];
  byId("detailName").textContent = student.name;
  const target = byId("detailContent"); target.replaceChildren();
  const photoLine = document.createElement("div"); photoLine.className = "detail-photo";
  photoLine.append(createAvatar(student));
  const photoName = document.createElement("span");
  const name = document.createElement("strong"); name.textContent = student.name;
  const detailBranch = document.createElement("small"); detailBranch.textContent = student.branch;
  photoName.append(name, detailBranch); photoLine.append(photoName); target.append(photoLine);
  [["Roll number", student.roll], ["Branch", student.branch], ["Marks", `${student.marks} / 100`], ["Grade", gradeFor(student.marks)], ["Class rank", `#${rankOf(student)}`]].forEach(([label, value]) => {
    const fact = document.createElement("div"); fact.className = "detail-fact";
    const caption = document.createElement("small"); caption.textContent = label;
    const content = document.createElement("strong"); content.textContent = value;
    fact.append(caption, content); target.append(fact);
  });
  byId("detailModal").showModal();
}

function deleteStudent(index) {
  const [removed] = students.splice(index, 1);
  if (!saveData()) { students.splice(index, 0, removed); return; }
  if (editingIndex === index) closeStudentModal();
  setToast(`${removed.name} was removed from the roster.`);
}

function syncSearch(value) {
  activeSearch = value.trim().toLocaleLowerCase();
  byId("search").value = value; byId("tableSearch").value = value; currentPage = 1; renderTable();
}

function handleSearchInput(event) { syncSearch(event.currentTarget.value); }

function exportCSV() {
  const quote = (value) => {
    const text = String(value);
    const safeText = /^[\s]*[=+@-]/.test(text) ? `'${text}` : text;
    return `"${safeText.replaceAll('"', '""')}"`;
  };
  const rows = [["Name", "Roll", "Branch", "Marks"], ...students.map(({ name, roll, branch, marks }) => [name, roll, branch, marks])];
  const csv = rows.map((row) => row.map(quote).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a"); link.href = url; link.download = "students.csv"; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function generateCertificate(index) {
  const student = students[index];
  const certificateWindow = window.open("", "_blank");
  if (!certificateWindow) { setToast("Allow pop-ups to generate the certificate.", true); return; }
  const doc = certificateWindow.document; doc.title = "Certificate of Achievement";
  const style = doc.createElement("style");
  style.textContent = "body{font-family:Arial,sans-serif;text-align:center;padding:50px;color:#17365d;background:#f7f9fc}.certificate{max-width:850px;margin:auto;border:8px double #c9a54c;padding:42px;border-radius:15px;background:white}h1{color:#17365d}p{font-size:18px}.seal{color:#b08b31;font-size:42px}";
  doc.head.append(style);
  const card = doc.createElement("main"); card.className = "certificate";
  const seal = doc.createElement("div"); seal.className = "seal"; seal.textContent = "✦"; card.append(seal);
  const title = doc.createElement("h1"); title.textContent = "Certificate of Achievement"; card.append(title);
  const intro = doc.createElement("p"); intro.textContent = "This certificate is proudly presented to"; card.append(intro);
  const name = doc.createElement("h2"); name.textContent = student.name; card.append(name);
  [["Roll Number", student.roll], ["Branch", student.branch], ["Marks", student.marks], ["Grade", gradeFor(student.marks)]].forEach(([label, value]) => {
    const line = doc.createElement("p"); line.textContent = `${label}: ${value}`; card.append(line);
  });
  const footer = doc.createElement("h3"); footer.textContent = "Successfully Completed Student Evaluation"; card.append(footer);
  doc.body.append(card);
}

function setToast(message, isError = false) {
  const toast = document.createElement("div"); toast.className = `toast${isError ? " toast-error" : ""}`; toast.textContent = message; toast.setAttribute("role", "status");
  document.body.append(toast); requestAnimationFrame(() => toast.classList.add("show"));
  setTimeout(() => toast.remove(), 3200);
}

function applyTheme(dark) {
  document.body.classList.toggle("dark", dark);
  byId("themeBtn").textContent = dark ? "☀" : "☾";
  byId("themeBtn").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
  byId("themeSwitch").setAttribute("aria-checked", String(dark));
  try { localStorage.setItem(THEME_KEY, dark ? "dark" : "light"); }
  catch (error) { console.warn("Theme preference could not be saved:", error); }
  renderCharts();
}

function setSectionActive(section) {
  document.querySelectorAll(".nav-link[data-section]").forEach((link) => {
    const active = link.dataset.section === section;
    link.classList.toggle("active", active);
    if (active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
  });
  byId("currentSection").textContent = section ? section[0].toUpperCase() + section.slice(1) : "Dashboard";
}

function closeMobileNav() {
  byId("sidebar").classList.remove("open"); byId("mobileBackdrop").classList.remove("visible"); byId("menuBtn").setAttribute("aria-expanded", "false");
}

function initNavigation() {
  document.querySelectorAll(".nav-link[data-section]").forEach((link) => link.addEventListener("click", () => {
    setSectionActive(link.dataset.section); closeMobileNav();
  }));
  byId("menuBtn").addEventListener("click", () => {
    const open = byId("sidebar").classList.toggle("open");
    byId("mobileBackdrop").classList.toggle("visible", open); byId("menuBtn").setAttribute("aria-expanded", String(open));
  });
  byId("mobileBackdrop").addEventListener("click", closeMobileNav);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (visible) setSectionActive(visible.target.id);
    }, { rootMargin: "-18% 0px -68% 0px", threshold: [0, .2, .5, .8] });
    ["dashboard", "students", "analytics", "leaderboard", "certificates", "reports", "settings"].forEach((id) => observer.observe(byId(id)));
  }
}

function initDate() {
  const now = new Date();
  byId("todayDate").textContent = new Intl.DateTimeFormat(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" }).format(now);
  byId("todayDate").setAttribute("datetime", now.toISOString().slice(0, 10));
}

function initEvents() {
  form.addEventListener("submit", addStudent);
  byId("studentModal").addEventListener("close", () => {
    formRevision++; currentSubmission++; submissionInProgress = false; editingIndex = null; byId("saveStudentBtn").disabled = false;
  });
  ["openAddBtn", "openAddBtnSecondary", "emptyAddBtn"].forEach((id) => byId(id).addEventListener("click", () => openStudentModal()));
  ["closeModalBtn", "cancelModalBtn"].forEach((id) => byId(id).addEventListener("click", closeStudentModal));
  byId("closeDetailBtn").addEventListener("click", () => byId("detailModal").close());
  ["search", "tableSearch"].forEach((id) => byId(id).addEventListener("input", handleSearchInput));
  byId("branchFilter").addEventListener("change", () => { currentPage = 1; renderTable(); });
  byId("sortSelect").addEventListener("change", () => { currentPage = 1; renderTable(); });
  byId("exportBtn").addEventListener("click", exportCSV);
  byId("themeBtn").addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));
  byId("themeSwitch").addEventListener("click", () => applyTheme(!document.body.classList.contains("dark")));
  byId("certificateBtn").addEventListener("click", () => {
    const index = Number(byId("certificateStudent").value);
    if (byId("certificateStudent").value !== "" && students[index]) generateCertificate(index);
  });
  byId("search").addEventListener("keydown", (event) => { if (event.key === "Enter") { event.preventDefault(); byId("students").scrollIntoView({ behavior: "smooth" }); } });
  document.addEventListener("keydown", (event) => {
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); byId("search").focus(); }
    if (event.key === "Escape") closeMobileNav();
  });
}

initDate();
initEvents();
initNavigation();
try { applyTheme(localStorage.getItem(THEME_KEY) === "dark"); }
catch (_) { applyTheme(false); }
render();
