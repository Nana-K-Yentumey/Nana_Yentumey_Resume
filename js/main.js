// ===== Visitor counter (AWS API Gateway -> Lambda -> DynamoDB) =====
(function loadVisits() {
    const el = document.getElementById("visit-count");
    fetch("https://vvwwl8x1gh.execute-api.us-east-1.amazonaws.com/visits")
        .then((res) => res.json())
        .then((data) => {
            const n = Number(data.visits);
            el.textContent = Number.isFinite(n) ? String(n).padStart(6, "0") : "------";
        })
        .catch(() => {
            el.textContent = "------";
        });
})();

// ===== Reveal sections as they scroll into view =====
(function reveal() {
    const items = document.querySelectorAll(".reveal");
    if (!("IntersectionObserver" in window)) {
        items.forEach((el) => el.classList.add("is-visible"));
        return;
    }
    const io = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add("is-visible");
                    io.unobserve(entry.target);
                }
            });
        },
        { threshold: 0.12 }
    );
    items.forEach((el) => io.observe(el));
})();

// ===== HUD: level indicator + scroll progress =====
(function hud() {
    const stages = Array.from(document.querySelectorAll("[data-level]"));
    const levelNow = document.getElementById("level-now");
    const levelMax = document.getElementById("level-max");
    const bar = document.getElementById("progress-bar");
    levelMax.textContent = stages.length;

    function update() {
        const doc = document.documentElement;
        const max = doc.scrollHeight - window.innerHeight;
        bar.style.width = (max > 0 ? (window.scrollY / max) * 100 : 0) + "%";

        const probe = window.innerHeight * 0.4;
        let current = 1;
        stages.forEach((s) => {
            if (s.getBoundingClientRect().top <= probe) current = Number(s.dataset.level);
        });
        levelNow.textContent = current;
    }
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
})();

// ===== Contact form: open the visitor's email app with the message =====
(function contact() {
    const form = document.getElementById("mission-form");
    const textFields = [form.elements.name, form.elements.message];

    // "required" alone accepts whitespace-only text
    const rejectBlank = (field) => {
        const isOnlySpaces = field.value !== "" && field.value.trim() === "";
        field.setCustomValidity(isOnlySpaces ? "Please fill in this field." : "");
    };
    textFields.forEach((field) => {
        rejectBlank(field); // browsers may restore typed text on reload
        field.addEventListener("input", () => rejectBlank(field));
    });

    form.addEventListener("submit", (e) => {
        e.preventDefault();
        const data = new FormData(form);
        const quest = data.get("quest") || "Hello";
        const name = data.get("name").trim();
        const message = data.get("message").trim();
        const subject = `${quest} - from ${name}`;
        const body = `${message}\n\n- ${name}`;
        window.location.href =
            "mailto:nana.esseney@gmail.com?subject=" +
            encodeURIComponent(subject) +
            "&body=" +
            encodeURIComponent(body);
    });
})();

document.getElementById("year").textContent = new Date().getFullYear();

// ===== Hero sprite: hover or tap to wave =====
(function player() {
    const btn = document.getElementById("player");
    if (!btn) return;
    const sprite = btn.querySelector(".sprite");
    let timer;
    const setWave = (on) => {
        sprite.classList.toggle("sprite--wave", on);
        sprite.classList.toggle("sprite--walk", !on);
    };
    btn.addEventListener("mouseenter", () => setWave(true));
    btn.addEventListener("mouseleave", () => { if (!btn.classList.contains("is-waving")) setWave(false); });
    btn.addEventListener("click", () => {
        clearTimeout(timer);
        btn.classList.add("is-waving");
        setWave(true);
        timer = setTimeout(() => {
            btn.classList.remove("is-waving");
            if (!btn.matches(":hover")) setWave(false);
        }, 1800);
    });
})();
