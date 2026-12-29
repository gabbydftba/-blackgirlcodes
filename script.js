document.addEventListener("DOMContentLoaded", function () {

  // Booking and contact messages go to this address.
  const bookingEmail = "gabbydftba@gmail.com";

  // Days nobody can pick, written like "2027-01-15". Weekdays: 0 is Sunday, 6 is Saturday.
  const daysOff = [];
  const weekdaysOff = [];

  // Inside the Wix site: tell the page how tall the form is, so there is no second scrollbar.
  if (document.documentElement.classList.contains("embed") && window.parent !== window) {
    const tell = function () {
      window.parent.postMessage({ pouxFormHeight: document.body.offsetHeight }, "https://gabbydftba.wixsite.com");
    };
    new ResizeObserver(tell).observe(document.body);
    tell();
  }

  // Phone menu
  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".nav-links");
  menuButton.addEventListener("click", function () {
    menuButton.setAttribute("aria-expanded", navigation.classList.toggle("open"));
  });
  navigation.addEventListener("click", function () {
    navigation.classList.remove("open");
    menuButton.setAttribute("aria-expanded", "false");
  });

  // Collects every question, with all ticked boxes for it on one line.
  function readAnswers(form) {
    const answers = {};
    form.querySelectorAll("[name]").forEach(function (field) {
      const name = field.name;
      if (name === "Age Confirmed" && field.closest("[hidden]")) return;
      if (!(name in answers)) answers[name] = [];
      const choice = field.type === "checkbox" || field.type === "radio";
      if ((!choice || field.checked) && field.value.trim()) answers[name].push(field.value.trim());
    });
    Object.keys(answers).forEach(function (name) {
      answers[name] = answers[name].join(" + ") || "Not answered";
    });
    return answers;
  }

  // Month calendar: tomorrow up to six months ahead.
  function setUpCalendar(form) {
    const chosen = document.getElementById("f-date");
    const picked = document.getElementById("picked");
    const days = document.getElementById("cal-days");
    const back = document.getElementById("cal-back");
    const next = document.getElementById("cal-next");
    const now = new Date();
    const first = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
    const last = new Date(now.getFullYear(), now.getMonth() + 6, now.getDate());
    let month = new Date(first.getFullYear(), first.getMonth(), 1);
    const long = { weekday: "long", month: "long", day: "numeric", year: "numeric" };
    const code = function (d) {
      return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };

    const say = function () {
      const time = form.querySelector('[name="Time"]:checked');
      picked.classList.remove("missing");
      picked.textContent = chosen.value ? "Your pick: " + chosen.value + (time ? " at " + time.value : "") : "No day picked yet.";
    };

    const draw = function () {
      document.getElementById("cal-month").textContent = month.toLocaleDateString("en-US", { month: "long", year: "numeric" });
      back.disabled = month <= first;
      next.disabled = new Date(month.getFullYear(), month.getMonth() + 1, 1) > last;
      days.textContent = "";
      for (let i = 0; i < month.getDay(); i++) days.append(document.createElement("span"));
      const count = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
      for (let n = 1; n <= count; n++) {
        const day = new Date(month.getFullYear(), month.getMonth(), n);
        const button = document.createElement("button");
        button.type = "button";
        button.className = "cal-day";
        button.textContent = n;
        const words = day.toLocaleDateString("en-US", long);
        button.setAttribute("aria-label", words);
        button.disabled = day < first || day > last || daysOff.includes(code(day)) || weekdaysOff.includes(day.getDay());
        button.setAttribute("aria-pressed", chosen.value === words);
        button.addEventListener("click", function () {
          chosen.value = words;
          chosen.dataset.code = code(day);
          days.querySelectorAll(".cal-day").forEach(function (b) { b.setAttribute("aria-pressed", b === button); });
          say();
        });
        days.append(button);
      }
    };
    back.addEventListener("click", function () { month = new Date(month.getFullYear(), month.getMonth() - 1, 1); draw(); });
    next.addEventListener("click", function () { month = new Date(month.getFullYear(), month.getMonth() + 1, 1); draw(); });
    form.addEventListener("change", say);
    form.addEventListener("reset", function () {
      chosen.value = "";
      setTimeout(function () { draw(); say(); });
    });
    draw();
    say();
  }

  // One tap in Gabby's email puts the request on her Google Calendar, held for two hours.
  function calendarLink(form, answers) {
    const chosen = form.querySelector("#f-date");
    if (!chosen || !chosen.value || !answers.Time) return "";
    const part = answers.Time.match(/^(\d+):(\d+) (AM|PM|Midnight)$/);
    if (!part) return "";
    // Midnight means the end of the chosen day, so it counts as hour 24.
    const hour = part[3] === "Midnight" ? 24 : Number(part[1]) % 12 + (part[3] === "PM" ? 12 : 0);
    const on = chosen.dataset.code.split("-").map(Number);
    const two = function (n) { return String(n).padStart(2, "0"); };
    const at = function (h) {
      const d = new Date(on[0], on[1] - 1, on[2] + Math.floor(h / 24));
      return d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + "T" + two(h % 24) + part[2] + "00";
    };
    return "https://calendar.google.com/calendar/render?action=TEMPLATE&text=" +
      encodeURIComponent("Photoshoot: " + answers["First Name"]) + "&dates=" + at(hour) + "/" + at(hour + 2);
  }

  // Booking form extras
  const shoot = document.getElementById("shoot");
  if (shoot) {
    const form = shoot.closest("form");
    const adult = document.getElementById("adult");
    const adultBox = adult.querySelector("input");
    const shootBoxes = shoot.querySelectorAll("input");
    const check = function () {
      const comfort = form.querySelector('[name="Comfort Level"]:checked');
      const needsAdult = form.querySelector('[value="Boudoir"]').checked ||
        Boolean(comfort && comfort.value !== "Conservative");
      adult.hidden = !needsAdult;
      adultBox.required = needsAdult;
      if (!needsAdult) adultBox.checked = false;
      const any = Array.from(shootBoxes).some(function (box) { return box.checked; });
      shootBoxes[0].setCustomValidity(any ? "" : "Pick at least one type of shoot.");
    };
    form.addEventListener("change", check);
    check();

    const wanted = new URLSearchParams(location.search).get("package");
    const list = document.getElementById("f-package");
    if (wanted && Array.from(list.options).some(function (o) { return o.value === wanted; })) list.value = wanted;

    const info = document.getElementById("package-info");
    const describe = function () {
      info.textContent = list.selectedOptions[0].dataset.info || "";
      info.hidden = !info.textContent;
    };
    form.addEventListener("change", describe);
    describe();

    setUpCalendar(form);
  }

  // Sends the answers to Gabby's free Wix form, and Wix emails them to her.
  // The client id is public: it only gives the access any visitor to her site has.
  const wixClient = "a815186f-3747-419d-ad73-ca94dc1a154c";
  const wixForm = "cefc791b-926b-4539-bedb-62019435c0f5";

  async function post(url, body, token, signal) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers.Authorization = token;
    const reply = await fetch("https://www.wixapis.com/" + url, {
      method: "POST", headers: headers, body: JSON.stringify(body), signal: signal
    });
    if (!reply.ok) throw new Error("Wix answered " + reply.status);
    return reply.json();
  }

  async function sendToGabby(subject, answers) {
    const get = function (name) { return answers[name] && answers[name] !== "Not answered" ? answers[name] : ""; };
    const lines = function (names) {
      return names.filter(get).map(function (name) { return name + ": " + get(name); }).join("\n");
    };
    const all = {
      first_name_b001: get("First Name"),
      last_name_b002: get("Last Name"),
      email_b003: get("Email"),
      phone_b004: get("Phone"),
      shoot_b005: get("Shoot Type") || subject,
      when_b006: get("Date") && get("Date") + " at " + get("Time"),
      package_b007: get("Package"),
      style_b008: lines(["Location", "Makeup", "Vibe", "Comfort Level", "Age Confirmed"]),
      notes_b009: get("Notes") || get("Message"),
      calendar_b010: get("Add to Google Calendar")
    };
    Object.keys(all).forEach(function (key) { if (!all[key]) delete all[key]; });
    const stop = new AbortController();
    const timer = setTimeout(function () { stop.abort(); }, 25000);
    try {
      const pass = await post("oauth2/token", { clientId: wixClient, grantType: "anonymous" }, "", stop.signal);
      const saved = await post("form-submission-service/v4/submissions",
        { submission: { formId: wixForm, submissions: all } }, pass.access_token, stop.signal);
      if (!saved.submission || !saved.submission.id) throw new Error("Not saved");
    } finally {
      clearTimeout(timer);
    }
  }

  document.querySelectorAll("form[data-send]").forEach(function (form) {
    const status = form.querySelector(".status");
    const send = form.querySelector('button[type="submit"]');
    const label = send.textContent;

    const show = function (parts) {
      status.replaceChildren.apply(status, parts);
      status.hidden = false;
      status.scrollIntoView({ block: "center" });
    };
    const make = function (tag, text) {
      const item = document.createElement(tag);
      item.textContent = text;
      return item;
    };

    // Only if sending fails: let the visitor email the same answers instead.
    const emailInstead = function (subject, answers) {
      const text = Object.keys(answers).filter(function (k) { return answers[k] !== "Not answered"; })
        .map(function (k) { return k + ": " + answers[k]; }).join("\r\n");
      const button = function (name, href, target) {
        const link = make("a", name);
        link.className = "button";
        link.href = href;
        link.target = target;
        link.rel = "noopener";
        return link;
      };
      const words = "subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
      const row = document.createElement("div");
      row.className = "send-row";
      row.append(
        button("OPEN MY EMAIL", "mailto:" + bookingEmail + "?" + words, "_top"),
        button("USE GMAIL", "https://mail.google.com/mail/?view=cm&fs=1&to=" + bookingEmail + "&su=" + words.slice(8), "_blank")
      );
      show([
        make("strong", "That didn't go through. Your answers are still here."),
        make("p", "Tap the button to try again, or email them to " + bookingEmail + ":"),
        row
      ]);
    };

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      if (send.disabled) return;
      const day = form.querySelector("#f-date");
      if (day && !day.value) {
        const picked = document.getElementById("picked");
        picked.textContent = "Please tap a day on the calendar.";
        picked.classList.add("missing");
        document.getElementById("calendar").scrollIntoView({ block: "center" });
        return;
      }
      const answers = readAnswers(form);
      const hold = calendarLink(form, answers);
      if (hold) answers["Add to Google Calendar"] = hold;
      const subject = form.dataset.subject + ": " + answers["First Name"] + " " + answers["Last Name"];

      send.disabled = true;
      send.textContent = "SENDING...";
      try {
        await sendToGabby(form.dataset.subject, answers);
        show([make("strong", form.dataset.done), make("p", "Gabby will email you at " + answers.Email + ".")]);
        form.reset();
      } catch (error) {
        emailInstead(subject, answers);
      }
      send.disabled = false;
      send.textContent = label;
    });
  });

  // Full-size photos
  const shots = Array.from(document.querySelectorAll(".shot"));
  if (shots.length && window.HTMLDialogElement) {
    const big = document.createElement("dialog");
    big.id = "big";
    big.setAttribute("aria-label", "Photo");
    big.innerHTML = '<img alt=""><div><button type="button" aria-label="Previous photo">←</button><button type="button">Close</button><button type="button" aria-label="Next photo">→</button></div>';
    document.body.append(big);
    const picture = big.querySelector("img");
    const buttons = big.querySelectorAll("button");
    let at = 0;
    const show = function (n) {
      at = (n + shots.length) % shots.length;
      picture.src = shots[at].href;
      picture.alt = shots[at].querySelector("img").alt;
    };
    shots.forEach(function (shot, n) {
      shot.addEventListener("click", function (event) {
        event.preventDefault();
        show(n);
        big.showModal();
      });
    });
    buttons[0].onclick = function () { show(at - 1); };
    buttons[1].onclick = function () { big.close(); };
    buttons[2].onclick = function () { show(at + 1); };
    big.addEventListener("click", function (event) { if (event.target === big) big.close(); });
    big.addEventListener("keydown", function (event) {
      if (event.key === "ArrowLeft") show(at - 1);
      if (event.key === "ArrowRight") show(at + 1);
    });
  }
});
