// ==========================
// EXPANDABLE SERVICE DETAILS
// ==========================

const serviceButtons = document.querySelectorAll(".service-toggle");

serviceButtons.forEach(button => {

    button.addEventListener("click", () => {

        // Find the service card containing this button
        const serviceContent = button.closest(".service-detail-content");

        // Find the additional information
        const extraContent = serviceContent.querySelector(".service-extra");

        // Determine whether the content is currently hidden
        const isExpanded = button.getAttribute("aria-expanded") === "true";

        // Toggle visibility
        extraContent.hidden = isExpanded;

        // Update accessibility state
        button.setAttribute("aria-expanded", String(!isExpanded));

        // Update button text
        button.textContent = isExpanded ? "Learn More" : "Show Less";

    });

});