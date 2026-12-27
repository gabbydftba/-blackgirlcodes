document.addEventListener("DOMContentLoaded", function () {

  const menuButton = document.querySelector(".menu-toggle");
  const navigation = document.querySelector(".nav-links");

  if (menuButton && navigation) {
    menuButton.addEventListener("click", function () {
      const isOpen = navigation.classList.toggle("open");
      menuButton.setAttribute("aria-expanded", isOpen);
    });
  }

  // Booking and contact messages go to this address.
  const bookingEmail = "gabbydftba@gmail.com";

  document.querySelectorAll("form[data-mailto]").forEach(form => {

    form.addEventListener("submit", function(event) {
      event.preventDefault();

      const formData = new FormData(form);
      let message = "";

      for (const [key, value] of formData.entries()) {
        message += `${key}: ${value}\n`;
      }

      const subject = encodeURIComponent(
        form.dataset.subject || "Poux Productions Inquiry"
      );

      const body = encodeURIComponent(message);

      window.location.href =
        `mailto:${bookingEmail}?subject=${subject}&body=${body}`;
    });

  });

});
