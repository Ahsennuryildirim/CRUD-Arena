let studentName = "",
  currentStage = 1,
  latestState = null,
  elapsed = 0;

const $ = (id) => document.getElementById(id);

function escapeHtml(s) {
  return String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
}

function renderRows(rows) {
  if (!Array.isArray(rows)) {
    $("rows").innerHTML =
      '<p class="muted">Kayıtlar yüklenemedi.</p>';
    return;
  }

  if (!rows.length) {
    $("rows").innerHTML = '<p class="muted">Tablo boş.</p>';
    return;
  }

  $("rows").innerHTML =
    "<table><thead><tr><th>ID</th><th>Ad</th><th>Soyad</th><th>Departman</th></tr></thead><tbody>" +
    rows
      .map(
        (r) =>
          `<tr><td>${r.id}</td><td>${escapeHtml(r.ad)}</td><td>${escapeHtml(r.soyad)}</td><td>${escapeHtml(r.departman)}</td></tr>`,
      )
      .join("") +
    "</tbody></table>";
}

function renderScore(state) {
  const list = state.students || [];

  $("scoreboard").innerHTML = list.length
    ? list
        .sort((a, b) => b.score - a.score)
        .map(
          (s) =>
            `<div class="score"><span>${escapeHtml(s.name)}</span><span>${s.score}/5</span></div>`,
        )
        .join("")
    : '<p class="muted">Henüz katılan yok.</p>';
}

function showStage(state) {
  currentStage = state.stage;

  $("phaseBadge").textContent = "Açık aşama: " + state.stage + "/5";

  if (studentName) {
    const t = state.tasks[state.stage - 1];

    if (t) {
      $("stageLabel").textContent = "AŞAMA " + state.stage + " / 5";
      $("taskTitle").textContent = t.title;
      $("prompt").textContent = t.prompt;

      if ($("code").dataset.stage !== String(state.stage)) {
        $("code").value = t.starter;
        $("code").dataset.stage = String(state.stage);
        $("feedback").className = "feedback";
        $("feedback").textContent = "";
      }
    }
  }

  renderScore(state);
}

async function refresh() {
  try {
    const s = await fetch("/api/state").then((r) => r.json());

    latestState = s;
    showStage(s);
  } catch (e) {
    console.error("Durum yenilenemedi:", e);
  }
}

$("join").onclick = async () => {
  const name = $("name").value.trim();

  if (!name) {
    alert("Adını yaz.");
    return;
  }

  try {
    const r = await fetch("/api/join", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });

    const d = await r.json();

    if (!r.ok) {
      alert(d.error);
      return;
    }

    studentName = name;

    $("login").hidden = true;
    $("lab").hidden = false;

    await refresh();
    await fetchRows();
  } catch (e) {
    alert("Sunucuya bağlanılamadı.");
  }
};

async function fetchRows() {
  try {
    const r = await fetch("/api/rows");
    const d = await r.json();

    renderRows(d);
  } catch (e) {
    $("rows").innerHTML =
      '<p class="muted">Veritabanı bağlantısı kurulamadı.</p>';
  }
}

$("run").onclick = async () => {
  if (!studentName) {
    alert("Önce giriş yap.");
    return;
  }

  const fb = $("feedback");

  fb.className = "feedback";
  fb.textContent = "Sorgu kontrol ediliyor…";

  try {
    const r = await fetch("/api/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: studentName,
        stage: currentStage,
        code: $("code").value,
      }),
    });

    const d = await r.json();

    if (d.ok) {
      fb.className = "feedback show good";

      fb.innerHTML =
        escapeHtml(d.message) +
        "<br><pre>" +
        escapeHtml(JSON.stringify(d.result, null, 2)) +
        "</pre>";

      renderRows(d.rows);
      renderScore(d.state);
      refresh();
    } else {
      fb.className = "feedback show bad";

      fb.textContent =
        d.message || d.error || "Kod koşulları karşılanmadı.";

      if (d.checks) {
        fb.textContent +=
          " Eksik kod parçaları: " +
          d.checks
            .filter((x) => !x.ok)
            .map((x) => x.fragment)
            .join(", ");
      }
    }
  } catch (e) {
    fb.className = "feedback show bad";

    fb.textContent =
      "Sunucuya ulaşılamadı. Terminalde npm start çalışıyor mu?";
  }
};

// ÖĞRETMEN GİRİŞİ

let adminPin = "";

$("teacherLoginBtn").onclick = async () => {
  const pin = $("teacherPin").value.trim();

  if (!pin) {
    $("loginFeedback").textContent = "PIN gir.";
    return;
  }

  try {
    const r = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin }),
    });

    const d = await r.json();

    if (r.ok) {
      adminPin = pin;

      $("teacherPanel").style.display = "block";
      $("teacherLogin").style.display = "none";

      $("loginFeedback").textContent =
        "Öğretmen girişi başarılı.";
    } else {
      $("loginFeedback").textContent =
        d.error || "PIN yanlış.";
    }
  } catch (e) {
    $("loginFeedback").textContent =
      "Sunucuya bağlanılamadı.";
  }
};

// AŞAMA AÇMA

for (const b of document.querySelectorAll("[data-stage]")) {
  b.onclick = async () => {
    const stage = Number(b.dataset.stage);

    try {
      const r = await fetch("/api/admin/open", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: adminPin, stage }),
      });

      const d = await r.json();

      $("adminFeedback").textContent = r.ok
        ? `${stage}. aşama sınıfa açıldı.`
        : d.error || "Aşama açılamadı.";

      if (r.ok) {
        await refresh();
      }
    } catch (e) {
      $("adminFeedback").textContent =
        "Sunucuya bağlanılamadı.";
    }
  };
}

// SINIFI SIFIRLAMA

$("reset").onclick = async () => {
  if (
    !confirm(
      "Sınıf ilerlemesi sıfırlansın mı? Veritabanı kayıtları silinmez.",
    )
  ) {
    return;
  }

  try {
    const r = await fetch("/api/admin/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ pin: adminPin }),
    });

    const d = await r.json();

    $("adminFeedback").textContent = r.ok
      ? "Sınıf ilerlemesi sıfırlandı."
      : d.error || "Sıfırlama başarısız.";

    if (r.ok) {
      await refresh();
    }
  } catch (e) {
    $("adminFeedback").textContent =
      "Sunucuya bağlanılamadı.";
  }
};

// ÖĞRETMEN PANELİ BAŞLANGIÇTA GİZLİ

$("teacherPanel").style.display = "none";

// OTOMATİK YENİLEME

setInterval(refresh, 2500);

// SÜRE SAYACI

setInterval(() => {
  elapsed++;

  const m = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const s = String(elapsed % 60).padStart(2, "0");

  $("clock").textContent = m + ":" + s;
}, 1000);

refresh();