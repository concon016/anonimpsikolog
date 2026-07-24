// Scroll progress bar
const scrollProgress = document.createElement("div");
scrollProgress.className = "scroll-progress";
document.body.prepend(scrollProgress);
window.addEventListener("scroll", () => {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? (scrollTop / docHeight) * 100 : 0;
  scrollProgress.style.width = pct + "%";
}, { passive: true });

// Tab title trick
const originalTitle = document.title;
document.addEventListener("visibilitychange", () => {
  document.title = document.hidden ? "Size buradayız." : originalTitle;
});

// Dark mode toggle
const themeToggle = document.getElementById("themeToggle");
const root = document.documentElement;

function applyTheme(theme) {
  root.setAttribute("data-theme", theme);
  if (themeToggle) themeToggle.setAttribute("aria-checked", theme === "dark" ? "true" : "false");
}

const savedTheme = localStorage.getItem("theme");
const systemPrefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
applyTheme(savedTheme || (systemPrefersDark ? "dark" : "light"));

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    applyTheme(next);
    localStorage.setItem("theme", next);
  });
}

// Mobile menu toggle
const menuToggle = document.getElementById("menuToggle");
const navMobile = document.getElementById("navMobile");

if (menuToggle && navMobile) {
  menuToggle.addEventListener("click", () => {
    navMobile.classList.toggle("open");
  });
  navMobile.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => navMobile.classList.remove("open"));
  });
}

// Scroll reveal
const revealEls = document.querySelectorAll(".reveal");
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.15 }
);
revealEls.forEach((el) => revealObserver.observe(el));

// Confetti burst
function fireConfetti(originEl) {
  const rect = originEl.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top;
  const colors = ["#74896a", "#c2704f", "#e3e9da", "#9cbf8a"];

  for (let i = 0; i < 24; i++) {
    const piece = document.createElement("div");
    piece.className = "confetti-piece";
    piece.style.left = `${originX}px`;
    piece.style.top = `${originY}px`;
    piece.style.background = colors[i % colors.length];
    piece.style.setProperty("--x", `${(Math.random() - 0.5) * 260}px`);
    piece.style.setProperty("--y", `${Math.random() * -180 - 40}px`);
    piece.style.setProperty("--r", `${Math.random() * 360}deg`);
    document.body.appendChild(piece);
    setTimeout(() => piece.remove(), 1200);
  }
}

// Randevu talebi formu — gerçek backend'e bağlı (bkz. api/messages.js), admin panelinde görünür.
const contactForm = document.getElementById("contactForm");
const formStatus = document.getElementById("formStatus");

if (contactForm) {
  contactForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const submitBtn = document.getElementById("submitBtn");
    const originalLabel = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Gönderiliyor...";
    formStatus.textContent = "";
    formStatus.className = "form-status";

    const fd = new FormData(contactForm);
    const area = fd.get("area");
    let message = fd.get("message") || "";
    if (area) {
      message = `[İlgilenilen Alan: ${area}]\n${message}`;
    }

    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: fd.get("name"),
          phone: fd.get("phone"),
          email: fd.get("email"),
          message,
          botcheck: fd.get("botcheck") ? true : false,
        }),
      });
      if (!res.ok) throw new Error("Gönderilemedi");

      formStatus.textContent = "Talebiniz alındı, ekibimiz en kısa sürede sizinle iletişime geçecek.";
      formStatus.classList.add("success");
      fireConfetti(submitBtn);
      contactForm.reset();
    } catch (err) {
      formStatus.textContent = "Bir sorun oluştu, lütfen tekrar deneyin veya telefonla ulaşın.";
      formStatus.classList.add("error");
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = originalLabel;
    }
  });
}

// Stres ve Tükenmişlik Öz-Değerlendirme Testi
// Not: Bu bir ön farkındalık aracıdır, tıbbi/psikolojik teşhis niteliği taşımaz.
const calcForm = document.getElementById("calcForm");

if (calcForm) {
  const calcResult = document.getElementById("calcResult");
  const calcResultNum = document.getElementById("calcResultNum");
  const calcResultNote = document.getElementById("calcResultNote");

  calcForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const fd = new FormData(calcForm);
    let total = 0;
    for (let i = 1; i <= 5; i++) {
      total += Number(fd.get("q" + i)) || 0;
    }

    let seviye, not_;
    if (total <= 4) {
      seviye = "Düşük";
      not_ = "Şu an görece dengeli bir dönemdeyseniz de, düzenli bir destek görüşmesi bu dengeyi korumanıza yardımcı olabilir.";
    } else if (total <= 9) {
      seviye = "Orta";
      not_ = "Belirtileriniz orta düzeyde; bir uzmanla yapacağınız ilk görüşme, yükü hafifletecek somut adımlar bulmanıza yardımcı olabilir.";
    } else {
      seviye = "Yüksek";
      not_ = "Puanınız yüksek düzeyde stres/tükenmişliğe işaret ediyor. Bir uzmanla en kısa sürede görüşmenizi öneririz.";
    }

    calcResultNum.textContent = seviye + " (" + total + "/15)";
    calcResultNote.textContent = not_ + " Bu test tıbbi teşhis niteliği taşımaz, yalnızca ön farkındalık amaçlıdır.";

    calcResult.classList.add("visible");
    fireConfetti(calcForm.querySelector(".calc-submit"));
    calcResult.scrollIntoView({ behavior: "smooth", block: "nearest" });
  });
}
