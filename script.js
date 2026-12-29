document.addEventListener("DOMContentLoaded", function () {

  // Booking and contact messages go to this address.
  const bookingEmail = "gabbydftba@gmail.com";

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
      if (name.startsWith("_")) return;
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

    const now = new Date();
    const today = new Date(now - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    form.querySelectorAll("[data-future]").forEach(function (d) { d.min = today; });
  }

  // Sends a form to Gabby's inbox. If that fails, offers the visitor's own email app instead.
  document.querySelectorAll("form[data-send]").forEach(function (form) {
    const button = form.querySelector('button[type="submit"]');
    const status = form.querySelector(".status");
    const label = button.textContent;

    form.addEventListener("submit", async function (event) {
      event.preventDefault();
      const answers = readAnswers(form);
      const subject = form.dataset.subject + ": " + answers["First Name"] + " " + answers["Last Name"];
      button.disabled = true;
      button.textContent = "SENDING...";
      status.hidden = true;

      try {
        const stop = new AbortController();
        const timer = setTimeout(function () { stop.abort(); }, 20000);
        const reply = await fetch("https://formsubmit.co/ajax/" + bookingEmail, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          signal: stop.signal,
          body: JSON.stringify(Object.assign({}, answers, {
            _subject: subject,
            _replyto: answers.Email,
            _template: "table",
            _honey: form.elements._honey.value
          }))
        });
        clearTimeout(timer);
        const result = await reply.json();
        if (!reply.ok || String(result.success) !== "true") throw new Error(result.message || "HTTP " + reply.status);
        status.textContent = form.dataset.done;
        form.reset();
        form.dispatchEvent(new Event("change"));
      } catch (error) {
        const text = Object.keys(answers).map(function (k) { return k + ": " + answers[k]; }).join("\n");
        const link = document.createElement("a");
        link.href = "mailto:" + bookingEmail + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(text);
        link.target = "_top";
        link.textContent = "Send it from your email app";
        status.textContent = "That didn't go through. Your answers are still here. ";
        status.append(link, " or try again.");
        status.title = "Reason: " + error.message;
      }
      status.hidden = false;
      button.disabled = false;
      button.textContent = label;
      status.scrollIntoView({ block: "center" });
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
