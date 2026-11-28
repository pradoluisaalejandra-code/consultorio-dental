/* Capa de datos + validaciones + utilidades. Sin llaves en config.js => modo demo. */
const CFG = window.APP_CONFIG || {};
const DEMO = !CFG.SUPABASE_URL;
const sb = DEMO ? null : supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY);
const HORAS = Array.from({ length: 10 }, (_, i) => String(i + 8).padStart(2, "0") + ":00"); // 08:00 a 17:00

/* ---------- Utilidades ---------- */
// Sanitización: todo texto del usuario se escapa antes de insertarse como HTML (previene XSS)
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hoyISO = (n = 0) => {
  const d = new Date(); d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};
const avisar = (el, tipo, msg) => { el.className = `alert alert-${tipo}`; el.setAttribute("role", "alert"); el.textContent = msg; };

function validarCita(d) {
  const e = {};
  if (!d.paciente || d.paciente.trim().length < 3) e.paciente = "Escribe tu nombre completo.";
  if (!/^\d{10}$/.test(d.telefono || "")) e.telefono = "El teléfono debe tener 10 dígitos.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo || "")) e.correo = "Escribe un correo válido.";
  if (!d.servicio_id) e.servicio_id = "Elige un servicio.";
  if (!d.fecha) e.fecha = "Elige una fecha.";
  else if (d.fecha < hoyISO()) e.fecha = "Esa fecha ya pasó. Elige hoy o una fecha futura.";
  if (!d.hora) e.hora = "Elige un horario.";
  else if (!HORAS.includes(d.hora)) e.hora = "El horario debe estar entre 08:00 y 18:00.";
  return e;
}
function pintarErrores(form, errs) {
  form.querySelectorAll("[name]").forEach((el) => {
    const msg = errs[el.name];
    el.classList.toggle("is-invalid", !!msg);
    const fb = el.parentElement.querySelector(".invalid-feedback");
    if (fb) fb.textContent = msg || "";
  });
}
async function cargarHoras(sel, fecha, actual) {
  sel.innerHTML = '<option value="">Selecciona un horario</option>';
  if (!fecha) return;
  const ocupadas = await horasOcupadas(fecha);
  const ahora = new Date(), esHoy = fecha === hoyISO();
  HORAS.forEach((h) => {
    const pasada = esHoy && Number(h.slice(0, 2)) <= ahora.getHours();
    const ocupada = ocupadas.includes(h) && h !== actual;
    const o = new Option(h + (ocupada ? " (ocupado)" : ""), h);
    o.disabled = pasada || ocupada;
    sel.add(o);
  });
  if (actual) sel.value = actual;
}

/* ---------- Datos de demostración ---------- */
const SERVICIOS_DEMO = [
  [1, "Limpieza dental", "Eliminación de sarro y placa para mantener encías y dientes sanos.", 45, 600],
  [2, "Revisión general", "Valoración completa de dientes y encías con plan de tratamiento.", 30, 400],
  [3, "Ortodoncia", "Colocación y seguimiento de brackets para alinear los dientes.", 60, 1500],
  [4, "Endodoncia", "Tratamiento de conductos para salvar piezas dentales dañadas.", 90, 2800],
  [5, "Blanqueamiento", "Aclarado dental profesional en una sola sesión.", 60, 1800],
  [6, "Extracción", "Retiro de piezas dentales dañadas o muelas del juicio.", 45, 900],
  [7, "Resina (empaste)", "Reparación de caries con resina del color de tu diente.", 45, 700],
  [8, "Urgencia dental", "Atención prioritaria por dolor, fractura o inflamación.", 30, 500],
].map(([id, nombre, descripcion, duracion_min, precio_desde]) => ({ id, nombre, descripcion, duracion_min, precio_desde }));
const demo = {
  citas() {
    let c = JSON.parse(localStorage.getItem("citas_demo") || "null");
    if (!c) {
      c = [
        { id: 1, paciente: "María Fernanda López", telefono: "6140000001", correo: "maria.lopez@example.com", fecha: hoyISO(1), hora: "09:00", servicio_id: 1, motivo: "Limpieza semestral", estado: "programada" },
        { id: 2, paciente: "Carlos Hernández", telefono: "6140000002", correo: "carlos.h@example.com", fecha: hoyISO(1), hora: "11:00", servicio_id: 2, motivo: "Primera consulta", estado: "programada" },
        { id: 3, paciente: "Ana Sofía Ramírez", telefono: "6140000003", correo: "ana.ramirez@example.com", fecha: hoyISO(2), hora: "10:00", servicio_id: 3, motivo: "Ajuste de brackets", estado: "programada" },
      ];
      this.guardar(c);
    }
    return c;
  },
  guardar(c) { localStorage.setItem("citas_demo", JSON.stringify(c)); },
};
const traducir = (err) => new Error(err.code === "23505" ? "Ese horario ya fue reservado. Elige otro." : err.message);

/* ---------- API ---------- */
async function getServicios() {
  if (DEMO) return SERVICIOS_DEMO;
  const { data, error } = await sb.from("servicios").select("*").eq("activo", true).order("id");
  if (error) throw traducir(error);
  return data;
}
async function horasOcupadas(fecha) {
  if (DEMO) return demo.citas().filter((c) => c.fecha === fecha && c.estado === "programada").map((c) => c.hora);
  const { data, error } = await sb.rpc("horas_ocupadas", { p_fecha: fecha });
  if (error) throw traducir(error);
  return data.map((r) => r.hora.slice(0, 5));
}
async function crearCita(c) {
  if (DEMO) {
    const todas = demo.citas();
    if (todas.some((x) => x.fecha === c.fecha && x.hora === c.hora && x.estado === "programada")) throw new Error("Ese horario ya fue reservado. Elige otro.");
    todas.push({ ...c, id: Date.now(), estado: "programada" });
    return demo.guardar(todas);
  }
  const { error } = await sb.from("citas").insert(c);
  if (error) throw traducir(error);
}
async function login(email, pass) {
  if (DEMO) {
    if (email === "admin@demo.com" && pass === "demo1234") return sessionStorage.setItem("demo_sesion", "1");
    throw new Error("Correo o contraseña incorrectos.");
  }
  const { error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) throw new Error("Correo o contraseña incorrectos.");
}
async function haySesion() {
  if (DEMO) return !!sessionStorage.getItem("demo_sesion");
  const { data } = await sb.auth.getSession();
  return !!data.session;
}
async function logout() { DEMO ? sessionStorage.removeItem("demo_sesion") : await sb.auth.signOut(); }
async function listarCitas(f) {
  if (DEMO) {
    const nombre = (id) => SERVICIOS_DEMO.find((s) => s.id === id)?.nombre;
    return demo.citas()
      .filter((c) => (!f.fecha || c.fecha === f.fecha) && (!f.servicio || c.servicio_id === Number(f.servicio)) && (!f.estado || c.estado === f.estado) && (!f.paciente || c.paciente.toLowerCase().includes(f.paciente.toLowerCase())))
      .map((c) => ({ ...c, servicios: { nombre: nombre(c.servicio_id) } }))
      .sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  }
  let q = sb.from("citas").select("*, servicios(nombre)").order("fecha").order("hora");
  if (f.fecha) q = q.eq("fecha", f.fecha);
  if (f.paciente) q = q.ilike("paciente", `%${f.paciente}%`);
  if (f.servicio) q = q.eq("servicio_id", f.servicio);
  if (f.estado) q = q.eq("estado", f.estado);
  const { data, error } = await q;
  if (error) throw traducir(error);
  return data.map((c) => ({ ...c, hora: c.hora.slice(0, 5) }));
}
async function actualizarCita(id, cambios) {
  if (DEMO) {
    const todas = demo.citas(), c = todas.find((x) => x.id === id);
    if (cambios.fecha) {
      if (cambios.fecha < hoyISO()) throw new Error("La fecha seleccionada no es válida: ya pasó.");
      if (!HORAS.includes(cambios.hora)) throw new Error("El horario debe estar dentro de la jornada laboral (08:00 a 18:00).");
      if (todas.some((x) => x.id !== id && x.fecha === cambios.fecha && x.hora === cambios.hora && x.estado === "programada")) throw new Error("Ese horario ya fue reservado. Elige otro.");
    }
    Object.assign(c, cambios);
    return demo.guardar(todas);
  }
  const { error } = await sb.from("citas").update(cambios).eq("id", id);
  if (error) throw traducir(error);
}

if (DEMO) document.addEventListener("DOMContentLoaded", () => {
  const b = document.createElement("div");
  b.className = "bg-warning-subtle text-center small py-1";
  b.textContent = "Modo demostración: los datos se guardan solo en este navegador.";
  document.body.prepend(b);
});
