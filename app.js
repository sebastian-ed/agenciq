// Agency Feedback Intelligence
// Encuesta pública + backoffice privado con Supabase.

const DEFAULT_SURVEY_SCHEMA = [
  {
    id: "travel_stage", name: "travel_stage", label: "¿En qué etapa estás respecto a la experiencia o escapada?", type: "select",
    required: true, core: true,
    options: ["Ya participé de una experiencia", "Estoy evaluando una próxima salida", "Pedí información y todavía no decidí", "Solo estoy explorando ideas para más adelante"]
  },
  {
    id: "customer_type", name: "customer_type", label: "¿Qué tipo de viajero/a sos?", type: "select",
    required: true, core: true,
    options: ["Primera vez con Viajes y Escapadas", "Ya participé antes", "Llegué por recomendación", "Los sigo en redes y me interesan sus propuestas"]
  },
  {
    id: "trip_type", name: "trip_type", label: "¿Qué tipo de experiencia te interesa más?", type: "select",
    required: true, core: true,
    options: ["Escapada de día", "Turismo rural / agroturismo", "Experiencia gastronómica / slow food", "Turismo cultural", "Naturaleza y aire libre", "Salida grupal", "Itinerario personalizado", "Otra"]
  },
  {
    id: "service_quality", name: "service_quality", label: "Calidad general de la atención recibida", type: "rating",
    required: true, core: true, min: 1, max: 5,
    lowLabel: "Mala", highLabel: "Excelente",
    help: "1 Mala · 2 Regular · 3 Correcta · 4 Muy buena · 5 Excelente"
  },
  {
    id: "communication_quality", name: "communication_quality", label: "Claridad de la información sobre la experiencia", type: "rating",
    required: true, core: true, min: 1, max: 5,
    lowLabel: "Confusa", highLabel: "Muy clara",
    help: "1 Confusa · 2 Poco clara · 3 Aceptable · 4 Clara · 5 Muy clara"
  },
  {
    id: "trust_score", name: "trust_score", label: "Nivel de confianza que te transmitió la propuesta", type: "rating",
    required: true, core: true, min: 1, max: 5,
    lowLabel: "Baja", highLabel: "Muy alta",
    help: "1 Baja · 2 Regular · 3 Aceptable · 4 Alta · 5 Muy alta"
  },
  {
    id: "effort_score", name: "effort_score", label: "¿Qué tan simple fue consultar, reservar o entender cómo participar?", type: "rating",
    required: true, core: true, min: 1, max: 5,
    lowLabel: "Difícil", highLabel: "Muy simple",
    help: "1 Difícil · 2 Poco simple · 3 Aceptable · 4 Simple · 5 Muy simple"
  },
  {
    id: "main_friction", name: "main_friction", label: "¿Qué factor condicionó más tu decisión?", type: "select",
    required: true, core: true,
    options: ["Precio", "Fecha o disponibilidad", "Falta de información detallada", "Distancia / punto de salida", "Duración de la experiencia", "Forma de pago", "No tenía claro qué incluía", "Ninguno"]
  },
  {
    id: "improvement_area", name: "improvement_area", label: "¿Qué deberíamos mejorar primero?", type: "select",
    required: true, core: true,
    options: ["Más detalle sobre itinerario e incluidos", "Más fechas disponibles", "Más variedad de destinos", "Mejor comunicación previa a la salida", "Más opciones de pago", "Más contenido visual de las experiencias", "Seguimiento después de consultar", "Nada en particular"]
  },
  {
    id: "product_interest", name: "product_interest", label: "¿Qué tipo de propuesta te gustaría ver más seguido?", type: "select",
    required: true, core: true,
    options: ["Escapadas por Provincia de Buenos Aires", "Experiencias rurales y de campo", "Rutas gastronómicas", "Turismo cultural e histórico", "Experiencias de naturaleza", "Salidas para grupos reducidos", "Propuestas de fin de semana", "Experiencias personalizadas"]
  },
  {
    id: "price_sensitivity", name: "price_sensitivity", label: "¿Cómo evaluás el precio frente al valor de la experiencia?", type: "select",
    required: true, core: true,
    options: ["Muy conveniente", "Razonable", "Algo caro", "Caro para lo ofrecido", "Todavía no llegué a evaluar precio"]
  },
  {
    id: "nps", name: "nps", label: "¿Qué tan probable es que recomiendes Viajes y Escapadas?", type: "nps",
    required: true, core: true, min: 0, max: 10,
    lowLabel: "Nada probable", highLabel: "Muy probable",
    help: "0 Nada probable · 10 Muy probable"
  },
  {
    id: "open_feedback", name: "open_feedback", label: "En una frase: ¿qué haría que la experiencia o la propuesta sea mejor?", type: "textarea",
    required: false, core: true, rows: 3,
    placeholder: "Escribí una respuesta breve."
  }
];

const CORE_FIELD_IDS = new Set(DEFAULT_SURVEY_SCHEMA.map(q => q.id));
const NUMERIC_FIELDS = new Set(["service_quality", "communication_quality", "trust_score", "effort_score", "nps"]);

const state = {
  mode: "admin",
  user: null,
  profile: null,
  agency: null,
  publicAgency: null,
  surveySchema: null,
  editorSchema: null,
  responses: [],
  charts: {},
  filters: { startDate: "", endDate: "", stage: "", product: "" },
  dragSrcIndex: null
};

let supabaseClient = null;

const el = {
  adminRoot: document.getElementById("adminRoot"),
  publicSurveyRoot: document.getElementById("publicSurveyRoot"),
  appFooter: document.getElementById("appFooter"),
  authScreen: document.getElementById("authScreen"),
  appContent: document.getElementById("appContent"),
  toast: document.getElementById("toast"),
  viewTitle: document.getElementById("viewTitle"),
  viewSubtitle: document.getElementById("viewSubtitle"),
  sidebar: document.getElementById("sidebar"),
  backToDashboardBtn: document.getElementById("backToDashboardBtn"),
  datasetInfo: document.getElementById("datasetInfo"),
  datasetInfoMini: document.getElementById("datasetInfoMini"),
  agencyNameMini: document.getElementById("agencyNameMini"),
  publicAgencyName: document.getElementById("publicAgencyName"),
  publicBrandMark: document.getElementById("publicBrandMark"),
  publicSurveyForm: document.getElementById("publicSurveyForm"),
  publicThanks: document.getElementById("publicThanks"),
  publicError: document.getElementById("publicError"),
  responsesTableHead: document.getElementById("responsesTableHead"),
  responsesTableBody: document.getElementById("responsesTableBody"),
  insightsList: document.getElementById("insightsList"),
  executiveSummary: document.getElementById("executiveSummary"),
  reportsList: document.getElementById("reportsList"),
  questionList: document.getElementById("questionList"),
  schemaStatus: document.getElementById("schemaStatus"),
  adminSurveyPreview: document.getElementById("adminSurveyPreview"),
  publicLinkInput: document.getElementById("publicLinkInput"),
  openPublicLinkBtn: document.getElementById("openPublicLinkBtn"),
  filterStartDate: document.getElementById("filterStartDate"),
  filterEndDate: document.getElementById("filterEndDate"),
  filterStage: document.getElementById("filterStage"),
  filterProduct: document.getElementById("filterProduct")
};

const viewMeta = {
  dashboard: { title: "Dashboard", subtitle: "Lectura ejecutiva de satisfacción, fricción y oportunidades comerciales." },
  responses: { title: "Respuestas", subtitle: "Base de evidencia para análisis, exportación y seguimiento operativo." },
  survey: { title: "Encuesta", subtitle: "Diseño de la encuesta pública y link de distribución." },
  reports: { title: "Reportes", subtitle: "Síntesis accionable para dirección, producto y atención comercial." },
  settings: { title: "Configuración", subtitle: "Datos de la agencia, link público y seguridad." }
};

function initSupabase() {
  if (!window.supabase || !window.SUPABASE_URL || !window.SUPABASE_ANON_KEY || window.SUPABASE_URL.includes("TU-PROYECTO")) {
    showToast("Configurá SUPABASE_URL y SUPABASE_ANON_KEY en supabase.js.");
    return false;
  }
  supabaseClient = window.supabase.createClient(window.SUPABASE_URL, window.SUPABASE_ANON_KEY);
  return true;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function showToast(message) {
  if (!el.toast) return;
  el.toast.textContent = message;
  el.toast.classList.remove("hidden");
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.toast.classList.add("hidden"), 3200);
}

function setButtonBusy(btn, busy, busyText, idleText) {
  if (!btn) return;
  btn.disabled = busy;
  btn.textContent = busy ? busyText : idleText;
}

function formatNumber(value, digits = 0) {
  return new Intl.NumberFormat("es-AR", { maximumFractionDigits: digits, minimumFractionDigits: digits }).format(Number(value || 0));
}

function formatDate(value) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString("es-AR");
}

function avg(values) {
  const nums = values.map(Number).filter(Number.isFinite);
  return nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0;
}

function countBy(rows, getter) {
  return rows.reduce((acc, row) => {
    const value = typeof getter === "function" ? getter(row) : row[getter];
    const label = value === undefined || value === null || value === "" ? "Sin dato" : String(value);
    acc[label] = (acc[label] || 0) + 1;
    return acc;
  }, {});
}

function topEntry(counts) {
  const entries = Object.entries(counts);
  if (!entries.length) return ["—", 0];
  return entries.sort((a, b) => b[1] - a[1])[0];
}

function slugify(value) {
  return String(value || "")
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64);
}

function generateId() {
  return "q_" + Math.random().toString(36).slice(2, 9);
}

function getActiveSchema() {
  return state.surveySchema || DEFAULT_SURVEY_SCHEMA;
}

function getPublicSlug() {
  const params = new URLSearchParams(window.location.search);
  const querySlug = params.get("s") || params.get("survey") || params.get("agencia");
  if (querySlug) return slugify(querySlug);
  const hash = decodeURIComponent(window.location.hash || "");
  const match = hash.match(/^#\/?s\/([a-zA-Z0-9-]+)/);
  return match ? slugify(match[1]) : "";
}

function publicUrlForAgency(agency = state.agency) {
  if (!agency?.slug) return "";
  const base = `${window.location.origin}${window.location.pathname}`;
  return `${base}#s/${encodeURIComponent(agency.slug)}`;
}

function downloadFile(filename, content, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function getFieldValue(source, id) {
  if (!source) return "";
  if (source[id] !== undefined && source[id] !== null) return source[id];
  return source.custom_fields?.[id] ?? "";
}

function buildDynamicField(q, options = {}) {
  const { prefix = "", readonly = false } = options;
  const domName = `${prefix}${q.name}`;
  const required = q.required ? "required" : "";
  const req = q.required ? `<span class="required-mark">*</span>` : "";
  const label = `${escapeHtml(q.label)} ${req}`;
  const help = q.help ? `<p class="field-help">${escapeHtml(q.help)}</p>` : "";
  const disabled = readonly ? "disabled" : "";

  if (q.type === "rating" || q.type === "nps") {
    const min = Number(q.min ?? (q.type === "nps" ? 0 : 1));
    const max = Number(q.max ?? (q.type === "nps" ? 10 : 5));
    const count = max - min + 1;
    const cls = q.type === "nps" ? "scale-options nps-options" : "scale-options";
    const optionsHtml = Array.from({ length: count }, (_, i) => min + i).map(value => `
      <label class="option-pill">
        <input type="radio" name="${escapeHtml(domName)}" value="${value}" ${required} ${disabled} />
        <span>${value}</span>
      </label>`).join("");
    return `
      <fieldset class="scale-fieldset">
        <legend class="scale-legend">${label}</legend>
        ${help}
        <div class="${cls}">${optionsHtml}</div>
        <div class="scale-caption"><span>${escapeHtml(q.lowLabel || "Bajo")}</span><span>${escapeHtml(q.highLabel || "Alto")}</span></div>
      </fieldset>`;
  }

  if (q.type === "select") {
    const opts = (q.options || []).map(opt => `<option value="${escapeHtml(opt)}">${escapeHtml(opt)}</option>`).join("");
    return `
      <label><span>${label}</span>${help}
        <select name="${escapeHtml(domName)}" ${required} ${disabled}>
          <option value="">${q.required ? "Seleccionar" : "Seleccionar (opcional)"}</option>
          ${opts}
        </select>
      </label>`;
  }

  if (q.type === "textarea") {
    return `
      <label class="span-2"><span>${label}</span>${help}
        <textarea name="${escapeHtml(domName)}" rows="${q.rows || 3}" placeholder="${escapeHtml(q.placeholder || "")}" ${required} ${disabled}></textarea>
      </label>`;
  }

  if (q.type === "number") {
    const attrs = [
      q.min !== undefined ? `min="${escapeHtml(q.min)}"` : "",
      q.max !== undefined ? `max="${escapeHtml(q.max)}"` : "",
      q.step !== undefined ? `step="${escapeHtml(q.step)}"` : "",
      q.placeholder ? `placeholder="${escapeHtml(q.placeholder)}"` : ""
    ].filter(Boolean).join(" ");
    return `
      <label><span>${label}</span>${help}
        <input type="number" name="${escapeHtml(domName)}" ${attrs} ${required} ${disabled} />
      </label>`;
  }

  return `
    <label><span>${label}</span>${help}
      <input type="text" name="${escapeHtml(domName)}" placeholder="${escapeHtml(q.placeholder || "")}" ${required} ${disabled} />
    </label>`;
}

function collectFormData(form) {
  const data = {};
  const fd = new FormData(form);
  for (const [key, value] of fd.entries()) data[key] = String(value).trim();
  return data;
}

function normalizeResponsePayload(formData, agencyId, schema) {
  const payload = {
    agency_id: agencyId,
    source: new URLSearchParams(window.location.search).get("source") || "public_survey",
    customer_type: "",
    travel_stage: "",
    trip_type: "",
    service_quality: 0,
    communication_quality: 0,
    trust_score: 0,
    effort_score: 0,
    nps: 0,
    main_friction: "",
    improvement_area: "",
    product_interest: "",
    price_sensitivity: "",
    open_feedback: "",
    custom_fields: {}
  };

  schema.forEach(q => {
    const value = formData[q.name] ?? "";
    if (CORE_FIELD_IDS.has(q.id)) {
      payload[q.id] = NUMERIC_FIELDS.has(q.id) ? Number(value) : String(value || "").trim();
    } else if (value !== "") {
      payload.custom_fields[q.id] = q.type === "number" ? Number(value) : value;
    }
  });

  return payload;
}

function validateSchemaResponse(formData, schema) {
  for (const q of schema) {
    if (q.required && !String(formData[q.name] ?? "").trim()) return `Completá: ${q.label}`;
  }
  const nps = Number(formData.nps);
  if (Number.isFinite(nps) && (nps < 0 || nps > 10)) return "La recomendación debe estar entre 0 y 10.";
  return null;
}

// PUBLIC ROUTE
async function startPublicSurvey(slug) {
  state.mode = "public";
  el.adminRoot.classList.add("hidden");
  el.publicSurveyRoot.classList.remove("hidden");
  el.appFooter.classList.add("hidden");

  if (!initSupabase()) return;

  try {
    const { data: agency, error: agencyError } = await supabaseClient
      .from("agencies")
      .select("id, name, slug, public_survey_enabled")
      .eq("slug", slug)
      .eq("public_survey_enabled", true)
      .single();
    if (agencyError || !agency) throw agencyError || new Error("Encuesta no disponible");

    state.publicAgency = agency;
    const { data: schemaRow } = await supabaseClient
      .from("survey_schemas")
      .select("schema_json")
      .eq("agency_id", agency.id)
      .single();

    state.surveySchema = parseSchema(schemaRow?.schema_json) || null;
    renderPublicSurvey();
  } catch (error) {
    console.error(error);
    el.publicError.classList.remove("hidden");
    el.publicSurveyForm.classList.add("hidden");
  }
}

function renderPublicSurvey() {
  const agency = state.publicAgency;
  const schema = getActiveSchema();
  el.publicAgencyName.textContent = agency.name || "Agencia de viajes";
  el.publicBrandMark.textContent = initials(agency.name || "AF");
  el.publicSurveyForm.innerHTML = schema.map(q => buildDynamicField(q)).join("") + `
    <div class="public-actions">
      <button class="btn btn-primary" id="submitPublicSurveyBtn" type="submit">Enviar respuesta</button>
      <p class="small-note">Usamos la respuesta para mejorar servicio, producto y comunicación. No pedimos datos sensibles.</p>
    </div>`;
  el.publicSurveyForm.onsubmit = handlePublicSurveySubmit;
}

async function handlePublicSurveySubmit(event) {
  event.preventDefault();
  const btn = document.getElementById("submitPublicSurveyBtn");
  setButtonBusy(btn, true, "Enviando...", "Enviar respuesta");
  try {
    const schema = getActiveSchema();
    const formData = collectFormData(event.currentTarget);
    const validationError = validateSchemaResponse(formData, schema);
    if (validationError) throw new Error(validationError);
    const payload = normalizeResponsePayload(formData, state.publicAgency.id, schema);
    const { error } = await supabaseClient.from("survey_responses").insert(payload);
    if (error) throw error;
    el.publicSurveyForm.classList.add("hidden");
    el.publicThanks.classList.remove("hidden");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo enviar la respuesta.");
  } finally {
    setButtonBusy(btn, false, "Enviando...", "Enviar respuesta");
  }
}

function initials(name) {
  return String(name || "AF").split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0]).join("").toUpperCase() || "AF";
}

function parseSchema(value) {
  if (!value) return null;
  if (Array.isArray(value)) return value;
  if (typeof value === "string") {
    try { return JSON.parse(value); } catch { return null; }
  }
  return null;
}

// ADMIN AUTH + DATA
async function startAdmin() {
  state.mode = "admin";
  el.publicSurveyRoot.classList.add("hidden");
  el.adminRoot.classList.remove("hidden");
  el.appFooter.classList.remove("hidden");
  bindUi();
  if (!initSupabase()) return;

  supabaseClient.auth.onAuthStateChange((_event, session) => {
    state.user = session?.user || null;
    if (_event === "PASSWORD_RECOVERY") {
      el.authScreen.classList.add("hidden");
      el.appContent.classList.remove("hidden");
      setTimeout(async () => {
        await syncAll(false);
        setActiveView("settings");
        showToast("Ingresá tu nueva contraseña en Seguridad.");
      }, 0);
      return;
    }
    setTimeout(fetchSessionAndData, 0);
  });

  await fetchSessionAndData();
}

async function fetchSessionAndData() {
  if (!supabaseClient) return;
  const { data: { session } } = await supabaseClient.auth.getSession();
  state.user = session?.user || null;
  if (!state.user) {
    state.profile = null;
    state.agency = null;
    state.responses = [];
    state.surveySchema = null;
    state.editorSchema = null;
    destroyCharts();
    el.authScreen.classList.remove("hidden");
    el.appContent.classList.add("hidden");
    return;
  }
  el.authScreen.classList.add("hidden");
  el.appContent.classList.remove("hidden");
  await syncAll(false);
}

async function fetchProfileAndAgency() {
  const { data: profile, error: profileError } = await supabaseClient
    .from("profiles")
    .select("id, agency_id, role")
    .eq("id", state.user.id)
    .single();
  if (profileError) throw profileError;
  state.profile = profile;

  const { data: agency, error: agencyError } = await supabaseClient
    .from("agencies")
    .select("*")
    .eq("id", profile.agency_id)
    .single();
  if (agencyError) throw agencyError;
  state.agency = agency;
}

async function fetchSurveySchema() {
  try {
    const { data } = await supabaseClient
      .from("survey_schemas")
      .select("schema_json")
      .eq("agency_id", state.profile.agency_id)
      .single();
    state.surveySchema = parseSchema(data?.schema_json) || null;
  } catch {
    state.surveySchema = null;
  }
  state.editorSchema = JSON.parse(JSON.stringify(getActiveSchema()));
}

async function fetchResponses() {
  const { data, error } = await supabaseClient
    .from("survey_responses")
    .select("*")
    .eq("agency_id", state.profile.agency_id)
    .order("submitted_at", { ascending: false });
  if (error) throw error;
  state.responses = data || [];
}

async function syncAll(showMessage = false) {
  if (!state.user) return;
  try {
    await fetchProfileAndAgency();
    await Promise.all([fetchSurveySchema(), fetchResponses()]);
    renderAll();
    if (showMessage) showToast("Datos sincronizados.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo sincronizar.");
  }
}

function renderAll() {
  populateFilters();
  renderAgencyInfo();
  renderPublicLink();
  renderPreview();
  renderSchemaEditor();
  renderTables();
  renderDashboard();
  renderSettings();
  updateSchemaStatus();
}

function renderAgencyInfo() {
  el.agencyNameMini.textContent = state.agency?.name || "—";
}

function renderPublicLink() {
  const url = publicUrlForAgency();
  if (el.publicLinkInput) el.publicLinkInput.value = url;
  if (el.openPublicLinkBtn) el.openPublicLinkBtn.href = url || "#";
}

function renderSettings() {
  if (!state.agency) return;
  document.getElementById("agencyNameInput").value = state.agency.name || "";
  document.getElementById("agencySlugInput").value = state.agency.slug || "";
  document.getElementById("agencyEmailInput").value = state.agency.public_contact_email || "";
  document.getElementById("agencySegmentInput").value = state.agency.segment || "";
  document.getElementById("publicSurveyEnabledInput").checked = !!state.agency.public_survey_enabled;
}

function getFilteredResponses() {
  return state.responses.filter(row => {
    const date = String(row.submitted_at || "").slice(0, 10);
    if (state.filters.startDate && date < state.filters.startDate) return false;
    if (state.filters.endDate && date > state.filters.endDate) return false;
    if (state.filters.stage && row.travel_stage !== state.filters.stage) return false;
    if (state.filters.product && row.product_interest !== state.filters.product) return false;
    return true;
  });
}

function populateFilters() {
  const stages = [...new Set(state.responses.map(r => r.travel_stage).filter(Boolean))].sort();
  const products = [...new Set(state.responses.map(r => r.product_interest).filter(Boolean))].sort();
  el.filterStage.innerHTML = `<option value="">Todas</option>` + stages.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
  el.filterProduct.innerHTML = `<option value="">Todos</option>` + products.map(v => `<option value="${escapeHtml(v)}">${escapeHtml(v)}</option>`).join("");
  el.filterStage.value = state.filters.stage;
  el.filterProduct.value = state.filters.product;
}

function renderPreview() {
  if (!el.adminSurveyPreview) return;
  el.adminSurveyPreview.innerHTML = getActiveSchema().map(q => buildDynamicField(q, { readonly: true })).join("") + `
    <div class="public-actions"><button class="btn btn-primary" type="button" disabled>Enviar respuesta</button></div>`;
}

function renderTables() {
  const rows = getFilteredResponses();
  const customFields = getActiveSchema().filter(q => !q.core);
  const baseHeaders = ["Fecha", "Etapa", "Cliente", "Viaje", "Atención", "Claridad", "Confianza", "Esfuerzo", "NPS", "Fricción", "Mejora", "Producto", "Precio", "Comentario"];
  const extraHeaders = customFields.map(q => q.label);
  const headers = [...baseHeaders, ...extraHeaders];
  el.responsesTableHead.innerHTML = `<tr>${headers.map(h => `<th>${escapeHtml(h)}</th>`).join("")}</tr>`;

  const colCount = headers.length;
  el.responsesTableBody.innerHTML = rows.map(row => {
    const baseCells = [
      formatDate(row.submitted_at),
      row.travel_stage,
      row.customer_type,
      row.trip_type,
      row.service_quality,
      row.communication_quality,
      row.trust_score,
      row.effort_score,
      row.nps,
      row.main_friction,
      row.improvement_area,
      row.product_interest,
      row.price_sensitivity,
      row.open_feedback || "—"
    ].map(v => `<td>${escapeHtml(v ?? "—")}</td>`).join("");
    const customCells = customFields.map(q => `<td>${escapeHtml(getFieldValue(row, q.id) || "—")}</td>`).join("");
    return `<tr>${baseCells}${customCells}</tr>`;
  }).join("") || `<tr><td colspan="${colCount}">Todavía no hay respuestas. Sin datos, el dashboard es decoración.</td></tr>`;
}

function destroyCharts() {
  Object.values(state.charts).forEach(chart => chart.destroy());
  state.charts = {};
}

function buildChart(canvasId, label, counts) {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  state.charts[canvasId] = new Chart(canvas, {
    type: "bar",
    data: { labels: Object.keys(counts), datasets: [{ label, data: Object.values(counts), borderWidth: 1 }] },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { ticks: { color: "#66635d" }, grid: { color: "rgba(0,0,0,.04)" } },
        y: { beginAtZero: true, ticks: { color: "#66635d", precision: 0 }, grid: { color: "rgba(0,0,0,.06)" } }
      }
    }
  });
}

function npsBucket(score) {
  const n = Number(score);
  if (n >= 9) return "Promotores";
  if (n >= 7) return "Pasivos";
  return "Detractores";
}

function computeMetrics(rows) {
  const total = rows.length;
  const npsScores = rows.map(r => Number(r.nps)).filter(Number.isFinite);
  const promoters = npsScores.filter(v => v >= 9).length;
  const detractors = npsScores.filter(v => v <= 6).length;
  const nps = npsScores.length ? Math.round(((promoters - detractors) / npsScores.length) * 100) : 0;
  const experience = avg(rows.flatMap(r => [r.service_quality, r.communication_quality, r.trust_score]));
  const effort = avg(rows.map(r => r.effort_score));
  const frictionTop = topEntry(countBy(rows, "main_friction"));
  const productTop = topEntry(countBy(rows, "product_interest"));
  return { total, nps, experience, effort, frictionTop, productTop, promoters, detractors };
}

function renderDashboard() {
  const rows = getFilteredResponses();
  const metrics = computeMetrics(rows);
  document.getElementById("kpiResponses").textContent = formatNumber(metrics.total);
  document.getElementById("kpiNps").textContent = formatNumber(metrics.nps);
  document.getElementById("kpiExperience").textContent = formatNumber(metrics.experience, 1);
  document.getElementById("kpiEffort").textContent = formatNumber(metrics.effort, 1);
  document.getElementById("kpiFriction").textContent = metrics.frictionTop[0];
  document.getElementById("kpiProduct").textContent = metrics.productTop[0];
  el.datasetInfo.textContent = `${formatNumber(rows.length)} visibles / ${formatNumber(state.responses.length)} totales`;
  el.datasetInfoMini.textContent = `${formatNumber(state.responses.length)} respuestas`;

  destroyCharts();
  buildChart("npsChart", "NPS", countBy(rows, r => npsBucket(r.nps)));
  buildChart("frictionChart", "Fricción", countBy(rows, "main_friction"));
  buildChart("productChart", "Producto", countBy(rows, "product_interest"));
  buildChart("stageChart", "Etapa", countBy(rows, "travel_stage"));

  const messages = buildInsights(rows, metrics);
  el.insightsList.innerHTML = messages.map(msg => `<li>${escapeHtml(msg)}</li>`).join("");
  el.executiveSummary.innerHTML = buildExecutiveSummary(rows, metrics).map(block => `<div class="report-block">${block}</div>`).join("");
  el.reportsList.innerHTML = [...buildExecutiveSummary(rows, metrics), ...messages.map(m => `<strong>Hallazgo:</strong> ${escapeHtml(m)}`)].map(block => `<div class="report-block">${block}</div>`).join("");
}

function percentage(count, total) {
  if (!total) return 0;
  return Math.round((Number(count || 0) / total) * 100);
}

function sampleQualityLabel(total) {
  if (total === 0) return { label: "sin base", minNext: 10 };
  if (total < 10) return { label: "exploratoria", minNext: 10 };
  if (total < 30) return { label: "indicativa", minNext: 30 };
  if (total < 100) return { label: "operativa", minNext: 100 };
  return { label: "robusta", minNext: null };
}

function fivePointBand(value) {
  const n = Number(value || 0);
  if (n >= 4.5) return "excelente";
  if (n >= 4.0) return "favorable";
  if (n >= 3.4) return "aceptable con margen de mejora";
  if (n >= 2.8) return "riesgosa";
  return "crítica";
}

function npsBand(value) {
  const n = Number(value || 0);
  if (n >= 50) return "muy favorable";
  if (n >= 20) return "favorable";
  if (n >= 0) return "neutral";
  return "crítico";
}

function actionForFriction(friction) {
  const value = String(friction || "").toLowerCase();
  if (value.includes("precio")) return "Auditar la propuesta de valor antes de descontar: mostrar incluidos, diferencial, cupos y prueba social. Si el precio sigue siendo barrera, testear financiación o paquetes escalonados.";
  if (value.includes("fecha") || value.includes("disponibilidad")) return "Publicar calendario de salidas, cupos reales, lista de espera y alternativas cercanas. La disponibilidad debe operar como producto, no como conversación manual.";
  if (value.includes("información") || value.includes("incluía") || value.includes("incluia")) return "Estandarizar ficha comercial: itinerario, horarios, punto de salida, incluidos/no incluidos, política de cambios y preguntas frecuentes.";
  if (value.includes("distancia") || value.includes("salida")) return "Segmentar campañas por zona, explicitar puntos de encuentro y validar alternativas de pickup cuando el margen lo permita.";
  if (value.includes("duración") || value.includes("duracion")) return "Crear variantes por duración: salida corta, jornada completa y fin de semana. La objeción puede ser de formato, no de interés.";
  if (value.includes("pago")) return "Hacer visibles medios de pago, señas, cuotas y vencimientos. Si el método de pago aparece tarde, baja conversión.";
  if (value.includes("ninguno")) return "No sobreactuar cambios. Mantener el estándar y buscar oportunidades en producto, recurrencia o referidos.";
  return "Convertir esta fricción en una mejora concreta del proceso comercial y medir si baja en la próxima tanda de respuestas.";
}

function actionForProduct(product) {
  const value = String(product || "").toLowerCase();
  if (value.includes("gastron")) return "Armar un test comercial de rutas gastronómicas con 2 o 3 fechas, precio objetivo, cupos limitados y campaña a base caliente.";
  if (value.includes("rural") || value.includes("campo")) return "Validar experiencias rurales con foco en autenticidad, fotos reales, anfitriones y logística clara.";
  if (value.includes("cultural") || value.includes("hist")) return "Diseñar paquetes culturales con storytelling fuerte y contenido previo que eleve percepción de valor.";
  if (value.includes("naturaleza")) return "Ofrecer propuestas de naturaleza segmentadas por exigencia física, distancia y duración.";
  if (value.includes("fin de semana")) return "Construir paquetes de fin de semana con reserva anticipada y calendario trimestral.";
  if (value.includes("personalizadas")) return "Usar el interés para capturar briefs y convertirlos en paquetes privados o de mayor ticket.";
  if (value.includes("grupos reducidos")) return "Testear grupos reducidos como propuesta premium, no como reducción de escala operativa.";
  return "Crear una hipótesis de oferta, lanzarla con preventa controlada y medir consultas, reservas y margen antes de escalar.";
}

function actionForImprovement(area) {
  const value = String(area || "").toLowerCase();
  if (value.includes("itinerario") || value.includes("incluidos")) return "Crear una plantilla única de cotización con bloque de incluidos/no incluidos, tiempos y condiciones.";
  if (value.includes("fechas")) return "Planificar calendario visible por mes y capturar lista de espera para nuevas salidas.";
  if (value.includes("variedad")) return "Ordenar roadmap de productos por demanda, margen y facilidad operativa.";
  if (value.includes("comunicación previa")) return "Implementar secuencia previa a la salida: confirmación, recordatorio, punto de encuentro y checklist.";
  if (value.includes("pago")) return "Reducir fricción de pago mostrando opciones desde el primer contacto.";
  if (value.includes("contenido visual")) return "Priorizar fotos, videos cortos y testimonios. En turismo, lo visual reduce incertidumbre.";
  if (value.includes("seguimiento")) return "Crear follow-up de cotización a 24/48 horas con respuesta a objeciones frecuentes.";
  if (value.includes("nada")) return "Mantener el proceso actual y buscar crecimiento por referidos, recompra o nuevos productos.";
  return "Convertir esta mejora en una tarea con responsable, fecha y métrica de control.";
}

function actionForStage(stage) {
  const value = String(stage || "").toLowerCase();
  if (value.includes("participé") || value.includes("participe")) return "La muestra está midiendo postventa. Usarla para recompra, referidos y mejora de experiencia.";
  if (value.includes("evaluando")) return "La muestra está midiendo preventa activa. Priorizar objeciones, claridad de propuesta y cierre comercial.";
  if (value.includes("pedí información") || value.includes("pedi informacion") || value.includes("todavía no decidí") || value.includes("todavia no decidi")) return "La muestra está midiendo leads indecisos. Revisar velocidad de respuesta, propuesta de valor y seguimiento.";
  if (value.includes("explorando")) return "La muestra está midiendo demanda temprana. Usarla para contenido, educación y nurturing, no para forecast inmediato.";
  return "Separar análisis por etapa para no mezclar postventa, preventa y pérdida comercial.";
}

function buildInsights(rows, metrics) {
  if (!rows.length) return ["No hay respuestas bajo los filtros activos. Acción inmediata: validar link público, momento de envío y canal de distribución antes de interpretar el dashboard."];

  const messages = [];
  const total = rows.length;
  const quality = sampleQualityLabel(total);
  const [friction, frictionCount] = metrics.frictionTop;
  const [product, productCount] = metrics.productTop;
  const improvement = topEntry(countBy(rows, "improvement_area"));
  const price = topEntry(countBy(rows, "price_sensitivity"));
  const stage = topEntry(countBy(rows, "travel_stage"));
  const passives = rows.map(r => Number(r.nps)).filter(v => Number.isFinite(v) && v >= 7 && v <= 8).length;
  const lowEffort = rows.filter(r => Number(r.effort_score) <= 3).length;
  const lowTrust = rows.filter(r => Number(r.trust_score) <= 3).length;
  const lowCommunication = rows.filter(r => Number(r.communication_quality) <= 3).length;

  messages.push(`Base analizada: ${formatNumber(total)} respuestas. Nivel de lectura: ${quality.label}.${quality.minNext ? ` Próximo hito recomendado: ${quality.minNext} respuestas antes de tomar decisiones estructurales.` : " La base ya permite seguimiento por tendencia y segmentación."}`);
  messages.push(`Riesgo prioritario: "${friction}" concentra ${formatNumber(frictionCount)} respuestas (${percentage(frictionCount, total)}%). Acción: ${actionForFriction(friction)}`);
  messages.push(`Oportunidad de crecimiento: "${product}" concentra ${formatNumber(productCount)} respuestas (${percentage(productCount, total)}%). Acción: ${actionForProduct(product)}`);
  messages.push(`Mejora más solicitada: "${improvement[0]}" (${percentage(improvement[1], total)}%). Acción: ${actionForImprovement(improvement[0])}`);
  messages.push(`Etapa dominante: "${stage[0]}" (${percentage(stage[1], total)}%). Implicancia: ${actionForStage(stage[0])}`);
  messages.push(`Lectura comercial: experiencia ${formatNumber(metrics.experience, 1)}/5 (${fivePointBand(metrics.experience)}), esfuerzo ${formatNumber(metrics.effort, 1)}/5 (${fivePointBand(metrics.effort)}) y NPS ${formatNumber(metrics.nps)} (${npsBand(metrics.nps)}). No leer satisfacción sin cruzarla con fricción: ahí está la pérdida de conversión.`);
  messages.push(`NPS operativo: ${formatNumber(metrics.promoters)} promotores, ${formatNumber(passives)} pasivos y ${formatNumber(metrics.detractors)} detractores. Los pasivos no son crisis, pero tampoco son motor de referidos.`);
  messages.push(`Fricción de proceso: ${percentage(lowEffort, total)}% reporta esfuerzo medio/bajo (≤3), ${percentage(lowTrust, total)}% confianza media/baja (≤3) y ${percentage(lowCommunication, total)}% claridad media/baja (≤3). Si alguno supera 25%, hay pérdida comercial silenciosa.`);
  messages.push(`Precio: la percepción dominante es "${price[0]}" (${percentage(price[1], total)}%). Decisión: cruzar esta señal con producto y etapa antes de tocar margen.`);

  const customInsights = buildCustomInsights(rows).slice(0, 5);
  return [...messages, ...customInsights];
}

function buildCustomInsights(rows) {
  const schema = getActiveSchema().filter(q => !q.core);
  const insights = [];
  schema.forEach(q => {
    const values = rows.map(r => r.custom_fields?.[q.id]).filter(v => v !== undefined && v !== null && String(v).trim() !== "");
    if (!values.length) return;
    if (q.type === "number") {
      const nums = values.map(Number).filter(Number.isFinite);
      if (nums.length) insights.push(`Campo personalizado "${q.label}": promedio ${formatNumber(avg(nums), 1)} sobre ${formatNumber(nums.length)} registros. Usarlo solo si tiene responsable y decisión asociada.`);
      return;
    }
    if (q.type === "select") {
      const top = topEntry(countBy(values, v => v));
      insights.push(`Campo personalizado "${q.label}": domina "${top[0]}" con ${formatNumber(top[1])} respuestas (${percentage(top[1], values.length)}%).`);
      return;
    }
    insights.push(`Campo personalizado "${q.label}": ${formatNumber(values.length)} registros con información cualitativa para revisión manual.`);
  });
  return insights;
}

function buildExecutiveSummary(rows, metrics) {
  if (!rows.length) return ["No hay respuestas bajo los filtros activos.<span>Acción sugerida: validar link público, QR, canal de envío y fecha del filtro.</span>"];

  const total = rows.length;
  const quality = sampleQualityLabel(total);
  const [friction, frictionCount] = metrics.frictionTop;
  const [product, productCount] = metrics.productTop;
  const improvement = topEntry(countBy(rows, "improvement_area"));
  const stage = topEntry(countBy(rows, "travel_stage"));
  const price = topEntry(countBy(rows, "price_sensitivity"));
  const passives = rows.map(r => Number(r.nps)).filter(v => Number.isFinite(v) && v >= 7 && v <= 8).length;

  return [
    `<strong>Validez de lectura:</strong> ${formatNumber(total)} respuestas; base ${quality.label}.<span>${quality.minNext ? `Usar como señal, no como sentencia. Objetivo mínimo recomendado: ${quality.minNext} respuestas comparables.` : "La muestra permite gestionar tendencia, segmentar y priorizar acciones."}</span>`,
    `<strong>Performance comercial:</strong> experiencia ${formatNumber(metrics.experience, 1)}/5 (${fivePointBand(metrics.experience)}), esfuerzo ${formatNumber(metrics.effort, 1)}/5 (${fivePointBand(metrics.effort)}) y NPS ${formatNumber(metrics.nps)} (${npsBand(metrics.nps)}).<span>Distribución NPS: ${formatNumber(metrics.promoters)} promotores, ${formatNumber(passives)} pasivos y ${formatNumber(metrics.detractors)} detractores.</span>`,
    `<strong>Principal cuello de botella:</strong> ${escapeHtml(friction)} (${percentage(frictionCount, total)}%).<span>${escapeHtml(actionForFriction(friction))}</span>`,
    `<strong>Palanca de crecimiento:</strong> ${escapeHtml(product)} (${percentage(productCount, total)}%).<span>${escapeHtml(actionForProduct(product))}</span>`,
    `<strong>Prioridad operativa:</strong> ${escapeHtml(improvement[0])} (${percentage(improvement[1], total)}%).<span>${escapeHtml(actionForImprovement(improvement[0]))}</span>`,
    `<strong>Contexto de embudo:</strong> ${escapeHtml(stage[0])} (${percentage(stage[1], total)}%).<span>${escapeHtml(actionForStage(stage[0]))}</span>`,
    `<strong>Lectura de precio:</strong> ${escapeHtml(price[0])} (${percentage(price[1], total)}%).<span>No ajustar precios sin cruzar esta señal con producto, fricción y etapa. El descuento sin diagnóstico erosiona margen y no necesariamente aumenta conversión.</span>`,
    `<strong>Plan de 7 días:</strong> resolver la fricción principal, lanzar una prueba controlada sobre el producto con mayor señal y medir variación en NPS, esfuerzo y conversión.<span>Responsable sugerido: comercial/producto. Métrica de control: caída de la fricción dominante en la próxima muestra.</span>`
  ];
}

function updateSchemaStatus() {
  const isCustom = !!state.surveySchema;
  el.schemaStatus.textContent = isCustom ? "Encuesta personalizada" : "Encuesta estándar";
  el.schemaStatus.className = isCustom ? "status-badge success" : "status-badge";
}

// SCHEMA EDITOR
function renderQuestionCard(q, idx) {
  const typeLabel = { select: "Opciones", text: "Texto", number: "Número", textarea: "Texto largo", rating: "Escala", nps: "NPS" }[q.type] || q.type;
  const optionsHtml = q.type === "select" ? `
    <div>
      <span class="label-text">Opciones</span>
      <div class="options-list">
        ${(q.options || []).map((opt, optIdx) => `
          <div class="option-row">
            <input type="text" value="${escapeHtml(opt)}" data-qidx="${idx}" data-oidx="${optIdx}" class="option-input" />
            <button class="btn btn-danger remove-option-btn" type="button" data-qidx="${idx}" data-oidx="${optIdx}">Quitar</button>
          </div>`).join("")}
      </div>
      <button class="btn btn-secondary add-option-btn" type="button" data-qidx="${idx}">Agregar opción</button>
    </div>` : "";

  return `
    <article class="question-card" draggable="true" data-qidx="${idx}">
      <div class="question-card-header">
        <span class="drag-handle" title="Arrastrar">⠿</span>
        <span class="question-title">${escapeHtml(q.label || "Sin título")}</span>
        <span class="question-type">${escapeHtml(typeLabel)}</span>
        ${q.core ? `<span class="core-tag">Campo base</span>` : ""}
        <div class="question-actions">
          <button class="icon-action" type="button" data-action="expand" data-qidx="${idx}">✎</button>
          <button class="icon-action danger" type="button" data-action="remove" data-qidx="${idx}" ${q.core ? "disabled" : ""}>×</button>
        </div>
      </div>
      <div class="question-body hidden" id="questionBody_${idx}">
        <label><span>Texto de la pregunta</span><input class="q-label-input" data-qidx="${idx}" value="${escapeHtml(q.label || "")}" /></label>
        <label><span>Obligatoriedad</span>
          <select class="q-required-input" data-qidx="${idx}">
            <option value="true" ${q.required ? "selected" : ""}>Obligatoria</option>
            <option value="false" ${!q.required ? "selected" : ""}>Opcional</option>
          </select>
        </label>
        ${(q.type === "text" || q.type === "textarea") ? `<label><span>Placeholder</span><input class="q-placeholder-input" data-qidx="${idx}" value="${escapeHtml(q.placeholder || "")}" /></label>` : ""}
        ${optionsHtml}
      </div>
    </article>`;
}

function renderSchemaEditor() {
  if (!el.questionList) return;
  const schema = state.editorSchema || [];
  el.questionList.innerHTML = schema.length ? schema.map(renderQuestionCard).join("") : `<div class="empty-state"><p>No hay preguntas.</p></div>`;
  bindSchemaEditorEvents();
}

function bindSchemaEditorEvents() {
  el.questionList.querySelectorAll("[data-action='expand']").forEach(btn => {
    btn.addEventListener("click", () => document.getElementById(`questionBody_${btn.dataset.qidx}`)?.classList.toggle("hidden"));
  });

  el.questionList.querySelectorAll("[data-action='remove']").forEach(btn => {
    btn.addEventListener("click", () => {
      const idx = Number(btn.dataset.qidx);
      if (state.editorSchema[idx]?.core) return showToast("Ese campo alimenta KPIs y no se puede eliminar.");
      if (!confirm("¿Eliminar este campo?")) return;
      state.editorSchema.splice(idx, 1);
      renderSchemaEditor();
    });
  });

  el.questionList.querySelectorAll(".q-label-input").forEach(input => {
    input.addEventListener("input", () => {
      const idx = Number(input.dataset.qidx);
      state.editorSchema[idx].label = input.value;
      el.questionList.querySelector(`.question-card[data-qidx='${idx}'] .question-title`).textContent = input.value || "Sin título";
    });
  });

  el.questionList.querySelectorAll(".q-required-input").forEach(input => {
    input.addEventListener("change", () => {
      state.editorSchema[Number(input.dataset.qidx)].required = input.value === "true";
    });
  });

  el.questionList.querySelectorAll(".q-placeholder-input").forEach(input => {
    input.addEventListener("input", () => {
      state.editorSchema[Number(input.dataset.qidx)].placeholder = input.value;
    });
  });

  el.questionList.querySelectorAll(".option-input").forEach(input => {
    input.addEventListener("input", () => {
      const qi = Number(input.dataset.qidx);
      const oi = Number(input.dataset.oidx);
      state.editorSchema[qi].options[oi] = input.value;
    });
  });

  el.questionList.querySelectorAll(".remove-option-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const qi = Number(btn.dataset.qidx);
      const oi = Number(btn.dataset.oidx);
      state.editorSchema[qi].options.splice(oi, 1);
      renderSchemaEditor();
      document.getElementById(`questionBody_${qi}`)?.classList.remove("hidden");
    });
  });

  el.questionList.querySelectorAll(".add-option-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const qi = Number(btn.dataset.qidx);
      state.editorSchema[qi].options = state.editorSchema[qi].options || [];
      state.editorSchema[qi].options.push("Nueva opción");
      renderSchemaEditor();
      document.getElementById(`questionBody_${qi}`)?.classList.remove("hidden");
    });
  });

  el.questionList.querySelectorAll(".question-card").forEach(card => {
    card.addEventListener("dragstart", () => {
      state.dragSrcIndex = Number(card.dataset.qidx);
      card.classList.add("dragging");
    });
    card.addEventListener("dragend", () => {
      state.dragSrcIndex = null;
      card.classList.remove("dragging");
      el.questionList.querySelectorAll(".question-card").forEach(c => c.classList.remove("drag-over"));
    });
    card.addEventListener("dragover", e => {
      e.preventDefault();
      el.questionList.querySelectorAll(".question-card").forEach(c => c.classList.remove("drag-over"));
      card.classList.add("drag-over");
    });
    card.addEventListener("drop", e => {
      e.preventDefault();
      const targetIdx = Number(card.dataset.qidx);
      if (state.dragSrcIndex === null || state.dragSrcIndex === targetIdx) return;
      const moved = state.editorSchema.splice(state.dragSrcIndex, 1)[0];
      state.editorSchema.splice(targetIdx, 0, moved);
      renderSchemaEditor();
    });
  });
}

function addNewQuestion(type) {
  const id = generateId();
  const q = { id, name: id, label: "Nueva pregunta", type, required: false, core: false };
  if (type === "select") q.options = ["Opción 1", "Opción 2"];
  if (type === "number") q.min = 0;
  if (type === "textarea") { q.rows = 3; q.placeholder = ""; }
  if (type === "text") q.placeholder = "";
  state.editorSchema.push(q);
  renderSchemaEditor();
  document.getElementById(`questionBody_${state.editorSchema.length - 1}`)?.classList.remove("hidden");
}

async function saveSchema() {
  const btn = document.getElementById("saveSchemaBtn");
  setButtonBusy(btn, true, "Guardando...", "Guardar encuesta");
  try {
    const agencyId = state.profile.agency_id;
    const payload = { agency_id: agencyId, schema_json: state.editorSchema, updated_at: new Date().toISOString() };
    const { data: existing } = await supabaseClient.from("survey_schemas").select("id").eq("agency_id", agencyId).maybeSingle();
    let error;
    if (existing?.id) {
      ({ error } = await supabaseClient.from("survey_schemas").update(payload).eq("id", existing.id));
    } else {
      ({ error } = await supabaseClient.from("survey_schemas").insert(payload));
    }
    if (error) throw error;
    state.surveySchema = JSON.parse(JSON.stringify(state.editorSchema));
    renderAll();
    showToast("Encuesta guardada y publicada.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo guardar la encuesta.");
  } finally {
    setButtonBusy(btn, false, "Guardando...", "Guardar encuesta");
  }
}

async function resetSchema() {
  if (!confirm("¿Restaurar la encuesta estándar? Se reemplaza el diseño actual.")) return;
  const btn = document.getElementById("resetSchemaBtn");
  setButtonBusy(btn, true, "Restaurando...", "Restaurar estándar");
  try {
    await supabaseClient.from("survey_schemas").delete().eq("agency_id", state.profile.agency_id);
    state.surveySchema = null;
    state.editorSchema = JSON.parse(JSON.stringify(DEFAULT_SURVEY_SCHEMA));
    renderAll();
    showToast("Encuesta estándar restaurada.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo restaurar.");
  } finally {
    setButtonBusy(btn, false, "Restaurando...", "Restaurar estándar");
  }
}

// HANDLERS
async function handleLogin(event) {
  event.preventDefault();
  const btn = document.getElementById("loginSubmitBtn");
  setButtonBusy(btn, true, "Ingresando...", "Ingresar");
  try {
    const fd = new FormData(event.currentTarget);
    const { error } = await supabaseClient.auth.signInWithPassword({
      email: String(fd.get("email") || "").trim(),
      password: String(fd.get("password") || "")
    });
    if (error) throw error;
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo iniciar sesión.");
  } finally {
    setButtonBusy(btn, false, "Ingresando...", "Ingresar");
  }
}

async function handleSignup(event) {
  event.preventDefault();
  const btn = document.getElementById("signupSubmitBtn");
  setButtonBusy(btn, true, "Creando...", "Crear agencia");
  try {
    const fd = new FormData(event.currentTarget);
    const agencyName = String(fd.get("agency_name") || "").trim();
    const agencySlug = slugify(fd.get("agency_slug") || agencyName);
    if (!agencySlug) throw new Error("Definí un slug público válido.");
    const { error, data } = await supabaseClient.auth.signUp({
      email: String(fd.get("email") || "").trim(),
      password: String(fd.get("password") || ""),
      options: { data: { agency_name: agencyName, agency_slug: agencySlug } }
    });
    if (error) throw error;
    showToast(data?.session ? "Agencia creada." : "Agencia creada. Revisá tu email si Supabase pide confirmación.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo crear la agencia.");
  } finally {
    setButtonBusy(btn, false, "Creando...", "Crear agencia");
  }
}

async function handleLogout() {
  try {
    await supabaseClient.auth.signOut({ scope: "local" });
    state.user = null;
    state.profile = null;
    state.agency = null;
    state.responses = [];
    destroyCharts();
    setActiveView("dashboard");
    showToast("Sesión cerrada.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo cerrar sesión.");
  }
}

async function handleForgotPassword(event) {
  event.preventDefault();
  const btn = document.getElementById("forgotPasswordSubmitBtn");
  setButtonBusy(btn, true, "Enviando...", "Enviar recuperación");
  try {
    const email = String(document.getElementById("recoveryEmailInput").value || "").trim();
    if (!email) throw new Error("Ingresá el email.");
    const { error } = await supabaseClient.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + window.location.pathname });
    if (error) throw error;
    document.getElementById("forgotPasswordPanel").classList.add("hidden");
    showToast("Enlace de recuperación enviado.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo enviar recuperación.");
  } finally {
    setButtonBusy(btn, false, "Enviando...", "Enviar recuperación");
  }
}

async function handleAgencySubmit(event) {
  event.preventDefault();
  const btn = document.getElementById("saveAgencyBtn");
  setButtonBusy(btn, true, "Guardando...", "Guardar cambios");
  try {
    const payload = {
      name: document.getElementById("agencyNameInput").value.trim(),
      slug: slugify(document.getElementById("agencySlugInput").value),
      public_contact_email: document.getElementById("agencyEmailInput").value.trim() || null,
      segment: document.getElementById("agencySegmentInput").value.trim() || null,
      public_survey_enabled: document.getElementById("publicSurveyEnabledInput").checked
    };
    if (!payload.name || !payload.slug) throw new Error("Nombre y slug son obligatorios.");
    const { error } = await supabaseClient.from("agencies").update(payload).eq("id", state.profile.agency_id);
    if (error) throw error;
    showToast("Configuración guardada.");
    await syncAll(false);
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo guardar.");
  } finally {
    setButtonBusy(btn, false, "Guardando...", "Guardar cambios");
  }
}

async function handleChangePassword(event) {
  event.preventDefault();
  const btn = document.getElementById("changePasswordBtn");
  setButtonBusy(btn, true, "Guardando...", "Cambiar contraseña");
  try {
    const pass = document.getElementById("newPasswordInput").value;
    const confirm = document.getElementById("confirmPasswordInput").value;
    if (pass.length < 6) throw new Error("La contraseña debe tener al menos 6 caracteres.");
    if (pass !== confirm) throw new Error("Las contraseñas no coinciden.");
    const { error } = await supabaseClient.auth.updateUser({ password: pass });
    if (error) throw error;
    event.currentTarget.reset();
    showToast("Contraseña actualizada.");
  } catch (error) {
    console.error(error);
    showToast(error.message || "No se pudo cambiar la contraseña.");
  } finally {
    setButtonBusy(btn, false, "Guardando...", "Cambiar contraseña");
  }
}

function exportCsv() {
  const rows = getFilteredResponses();
  const schema = getActiveSchema();
  const headers = ["submitted_at", "travel_stage", "customer_type", "trip_type", "service_quality", "communication_quality", "trust_score", "effort_score", "nps", "main_friction", "improvement_area", "product_interest", "price_sensitivity", "open_feedback", ...schema.filter(q => !q.core).map(q => q.id)];
  const csvCell = value => `"${String(value ?? "").replaceAll('"', '""')}"`;
  const lines = rows.map(row => headers.map(h => csvCell(getFieldValue(row, h))).join(","));
  downloadFile("agency_feedback_respuestas.csv", [headers.join(","), ...lines].join("\n"), "text/csv;charset=utf-8;");
}

function exportJson() {
  downloadFile("agency_feedback_respuestas.json", JSON.stringify(getFilteredResponses(), null, 2), "application/json");
}

function downloadReportJson() {
  const payload = {
    generated_at: new Date().toISOString(),
    agency: state.agency,
    filters: state.filters,
    metrics: computeMetrics(getFilteredResponses()),
    schema: getActiveSchema(),
    responses: getFilteredResponses()
  };
  downloadFile("agency_feedback_reporte.json", JSON.stringify(payload, null, 2), "application/json");
}

async function downloadDashboardPdf() {
  const btn = document.getElementById("downloadDashboardPdfBtn");
  setButtonBusy(btn, true, "Generando...", "Descargar dashboard PDF");
  try {
    const current = document.querySelector(".nav-link.active")?.dataset.view || "dashboard";
    setActiveView("dashboard");
    await new Promise(r => setTimeout(r, 350));
    const node = document.getElementById("dashboardView");
    const canvas = await html2canvas(node, { scale: 1.6, backgroundColor: "#f6f5f1", useCORS: true, logging: false });
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
    const width = 210;
    const height = (canvas.height * width) / canvas.width;
    const pageHeight = pdf.internal.pageSize.getHeight();
    const img = canvas.toDataURL("image/png");
    const pages = Math.ceil(height / pageHeight);
    for (let i = 0; i < pages; i++) {
      if (i) pdf.addPage();
      pdf.addImage(img, "PNG", 0, -i * pageHeight, width, height);
    }
    pdf.save(`agency_feedback_${state.agency?.slug || "reporte"}_${new Date().toISOString().slice(0,10)}.pdf`);
    setActiveView(current);
  } catch (error) {
    console.error(error);
    showToast("No se pudo generar el PDF.");
  } finally {
    setButtonBusy(btn, false, "Generando...", "Descargar dashboard PDF");
  }
}

function copyPublicLink() {
  const url = publicUrlForAgency();
  if (!url) return showToast("No hay link público.");
  navigator.clipboard?.writeText(url).then(() => showToast("Link copiado."), () => {
    if (el.publicLinkInput) {
      el.publicLinkInput.select();
      document.execCommand("copy");
      showToast("Link copiado.");
    }
  });
}

function setActiveView(viewName) {
  document.querySelectorAll(".nav-link").forEach(btn => btn.classList.toggle("active", btn.dataset.view === viewName));
  document.querySelectorAll(".view").forEach(view => view.classList.add("hidden"));
  document.getElementById(`${viewName}View`)?.classList.remove("hidden");
  el.viewTitle.textContent = viewMeta[viewName].title;
  el.viewSubtitle.textContent = viewMeta[viewName].subtitle;
  el.backToDashboardBtn.classList.toggle("hidden", viewName === "dashboard");
  el.sidebar.classList.remove("open");
}

function bindFilters() {
  el.filterStartDate.addEventListener("change", e => { state.filters.startDate = e.target.value; renderAll(); });
  el.filterEndDate.addEventListener("change", e => { state.filters.endDate = e.target.value; renderAll(); });
  el.filterStage.addEventListener("change", e => { state.filters.stage = e.target.value; renderAll(); });
  el.filterProduct.addEventListener("change", e => { state.filters.product = e.target.value; renderAll(); });
  document.getElementById("clearFiltersBtn").addEventListener("click", () => {
    state.filters = { startDate: "", endDate: "", stage: "", product: "" };
    el.filterStartDate.value = "";
    el.filterEndDate.value = "";
    el.filterStage.value = "";
    el.filterProduct.value = "";
    renderAll();
  });
}

function bindUi() {
  document.getElementById("loginForm").addEventListener("submit", handleLogin);
  document.getElementById("signupForm").addEventListener("submit", handleSignup);
  document.getElementById("logoutBtn").addEventListener("click", handleLogout);
  document.getElementById("forgotPasswordBtn").addEventListener("click", () => document.getElementById("forgotPasswordPanel").classList.toggle("hidden"));
  document.getElementById("cancelForgotBtn").addEventListener("click", () => document.getElementById("forgotPasswordPanel").classList.add("hidden"));
  document.getElementById("forgotPasswordForm").addEventListener("submit", handleForgotPassword);
  document.getElementById("agencyForm").addEventListener("submit", handleAgencySubmit);
  document.getElementById("changePasswordForm").addEventListener("submit", handleChangePassword);
  document.getElementById("syncBtn").addEventListener("click", () => syncAll(true));
  document.getElementById("copyPublicLinkBtn").addEventListener("click", copyPublicLink);
  document.getElementById("copyPublicLinkBtn2").addEventListener("click", copyPublicLink);
  document.getElementById("exportCsvBtn").addEventListener("click", exportCsv);
  document.getElementById("exportJsonBtn").addEventListener("click", exportJson);
  document.getElementById("downloadReportJsonBtn").addEventListener("click", downloadReportJson);
  document.getElementById("printReportBtn").addEventListener("click", () => window.print());
  document.getElementById("downloadDashboardPdfBtn").addEventListener("click", downloadDashboardPdf);
  document.getElementById("saveSchemaBtn").addEventListener("click", saveSchema);
  document.getElementById("resetSchemaBtn").addEventListener("click", resetSchema);
  document.getElementById("menuBtn").addEventListener("click", () => el.sidebar.classList.toggle("open"));
  el.backToDashboardBtn.addEventListener("click", () => setActiveView("dashboard"));

  document.querySelectorAll(".nav-link").forEach(btn => btn.addEventListener("click", () => setActiveView(btn.dataset.view)));
  document.querySelectorAll("[data-add-question]").forEach(btn => btn.addEventListener("click", () => addNewQuestion(btn.dataset.addQuestion)));
  document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
      document.querySelectorAll(".tab").forEach(t => t.classList.remove("active"));
      tab.classList.add("active");
      const target = tab.dataset.surveyTab;
      document.querySelectorAll(".survey-tab").forEach(panel => panel.classList.add("hidden"));
      document.getElementById(`surveyTab_${target}`)?.classList.remove("hidden");
    });
  });

  const agencyName = document.querySelector("input[name='agency_name']");
  const agencySlug = document.querySelector("input[name='agency_slug']");
  agencyName.addEventListener("input", () => {
    if (!agencySlug.dataset.touched) agencySlug.value = slugify(agencyName.value);
  });
  agencySlug.addEventListener("input", () => {
    agencySlug.dataset.touched = "true";
    agencySlug.value = slugify(agencySlug.value);
  });

  bindFilters();
}

window.addEventListener("hashchange", () => {
  const slug = getPublicSlug();
  if (slug && state.mode !== "public") window.location.reload();
});

(async function start() {
  const slug = getPublicSlug();
  if (slug) await startPublicSurvey(slug);
  else await startAdmin();
})();
