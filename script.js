const API_URL = "/.netlify/functions/rsvp";

const GRAD_CONFIG = {
  title: "MI GRADUACIÓN",
  name: "",
  quote: '"Entender lo que nos mueve es el comienzo de todo cambio."',
  dateText: "Sábado, 12 de diciembre de 2026",
  timeText: "4:00 p. m.",
  dressCode: "Formal",
  deadlineText: "Confirma antes del 6 de diciembre.",
  deadlineDate: new Date("2026-12-06T23:59:59-06:00").getTime(),
  eventStart: new Date("2026-12-12T16:00:00-06:00").getTime(),
  eventEnd: new Date("2026-12-12T20:00:00-06:00").getTime(),
  locationAddress: "2HWV+23R, Momostenango, Guatemala. Segundo nivel del banco azteca zona 2",
  songTitle: "🎶 Canción especial",
  songUrl: "cancion.mp3" // Sube cancion.mp3 a tu repo o pon una URL directa .mp3
};

// Aplicar textos base
if (GRAD_CONFIG.name) {
  document.getElementById("gradName").textContent = GRAD_CONFIG.name;
}
document.getElementById("mainQuote").textContent = GRAD_CONFIG.quote;
document.getElementById("eventDateText").textContent = GRAD_CONFIG.dateText;
document.getElementById("eventTimeText").textContent = GRAD_CONFIG.timeText;
document.getElementById("dressCodeText").textContent = GRAD_CONFIG.dressCode;
document.getElementById("rsvpDeadlineText").textContent = GRAD_CONFIG.deadlineText;
document.getElementById("songTitle").textContent = GRAD_CONFIG.songTitle;

// ===== MÚSICA =====
const btnMusic = document.getElementById("btnMusic");
const bgMusic = document.getElementById("bgMusic");

if (btnMusic && bgMusic) {
  bgMusic.src = GRAD_CONFIG.songUrl;

  btnMusic.addEventListener("click", async () => {
    try {
      if (bgMusic.paused) {
        await bgMusic.play();
        btnMusic.textContent = "⏸ Pausar canción";
      } else {
        bgMusic.pause();
        btnMusic.textContent = "▶ Reproducir canción";
      }
    } catch (err) {
      console.error("Error al reproducir audio:", err);
      btnMusic.textContent = "⚠️ Audio no disponible";
    }
  });

  bgMusic.addEventListener("ended", () => {
    btnMusic.textContent = "▶ Reproducir canción";
  });
}

// ===== CUENTA REGRESIVA =====
function updateCountdown() {
  const diff = Math.max(0, GRAD_CONFIG.eventStart - Date.now());

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  document.getElementById("days").textContent = String(days).padStart(2, "0");
  document.getElementById("hours").textContent = String(hours).padStart(2, "0");
  document.getElementById("minutes").textContent = String(minutes).padStart(2, "0");
  document.getElementById("seconds").textContent = String(seconds).padStart(2, "0");
}

updateCountdown();
setInterval(updateCountdown, 1000);

// ===== AGREGAR AL CALENDARIO (.ICS) =====
function formatICSDate(ms) {
  return new Date(ms).toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";
}

document.getElementById("btnCalendar").addEventListener("click", () => {
  const icsContent = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Graduacion Psicologia//ES",
    "BEGIN:VEVENT",
    "UID:graduacion-psicologia-2026@invitacion",
    `DTSTAMP:${formatICSDate(Date.now())}`,
    `DTSTART:${formatICSDate(GRAD_CONFIG.eventStart)}`,
    `DTEND:${formatICSDate(GRAD_CONFIG.eventEnd)}`,
    `SUMMARY:${GRAD_CONFIG.title} - Psicología`,
    `DESCRIPTION:${GRAD_CONFIG.quote}`,
    `LOCATION:${GRAD_CONFIG.locationAddress}`,
    "END:VEVENT",
    "END:VCALENDAR"
  ].join("\r\n");

  const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "graduacion-psicologia.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

// ===== RSVP POR GRUPO =====
const resultado = document.getElementById("resultado");
const grupoInfo = document.getElementById("grupoInfo");

function getGroupIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("g");
}

function cargarGrupo() {
  const groupId = getGroupIdFromUrl();
  const vencido = Date.now() > GRAD_CONFIG.deadlineDate;

  if (!groupId) {
    grupoInfo.textContent = "Abre tu enlace personalizado de invitación para confirmar.";
    return;
  }

  fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      accion: "grupo",
      id_grupo: groupId
    })
  })
    .then(res => res.json())
    .then(data => {
      resultado.innerHTML = "";

      if (!data.encontrado || !data.integrantes || data.integrantes.length === 0) {
        grupoInfo.textContent = "No encontramos invitados para este grupo.";
        return;
      }

      const totalPases = data.integrantes.reduce((acc, p) => acc + (Number(p.cantidad) || 1), 0);
      grupoInfo.innerHTML = `<strong>${totalPases} ${totalPases === 1 ? "invitado" : "invitados"}</strong>`;

      data.integrantes.forEach(persona => {
        const card = document.createElement("div");
        card.className = "result-card";

        let html = `
          <p class="result-name">${persona.nombre}</p>
          <p class="result-mesa">Invitados asignados: ${persona.cantidad}</p>
        `;

        if (persona.confirmado === "Sí" || persona.confirmado === "No") {
          html += `<span class="status-tag">Confirmación registrada: ${persona.confirmado}</span>`;
        } else if (vencido) {
          html += `<span class="status-tag">Fecha límite de confirmación cerrada</span>`;
        } else {
          html += `
            <div class="result-actions">
              <button type="button" class="btn-yes" data-fila="${persona.fila}" data-estado="Sí">Sí, asistiré</button>
              <button type="button" class="btn-no" data-fila="${persona.fila}" data-estado="No">No podré asistir</button>
            </div>
          `;
        }

        card.innerHTML = html;
        resultado.appendChild(card);
      });
    })
    .catch(err => {
      console.error(err);
      grupoInfo.textContent = "Ocurrió un error al cargar la invitación.";
    });
}

resultado.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-fila]");
  if (!btn) return;
  responder(btn.dataset.fila, btn.dataset.estado);
});

function responder(fila, estado) {
  fetch(API_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      accion: "responder",
      fila: Number(fila),
      estado
    })
  })
    .then(res => res.json())
    .then(data => {
      if (data.guardado || data.bloqueado) {
        cargarGrupo();
      }
    })
    .catch(err => console.error(err));
}

cargarGrupo();