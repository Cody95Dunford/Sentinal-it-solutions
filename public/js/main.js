
"use strict";

// ==========================
// CONTACT FORM VALIDATION
// ==========================

const contactForm = document.getElementById("contactForm");

if (contactForm) {

    // Retrieve form elements
    const nameInput = document.getElementById("name");
    const emailInput = document.getElementById("email");
    const subjectInput = document.getElementById("subject");
    const messageInput = document.getElementById("message");

    const feedback = document.getElementById("formFeedback");


    // Display validation errors
    function showError(input, errorId, message) {

        const errorElement = document.getElementById(errorId);

        errorElement.textContent = message;

        input.setAttribute("aria-invalid", "true");

    }


    // Clear validation errors
    function clearError(input, errorId) {

        const errorElement = document.getElementById(errorId);

        errorElement.textContent = "";

        input.removeAttribute("aria-invalid");

    }


    // Validate the form
    function validateForm() {

        let isValid = true;

        const name = nameInput.value.trim();
        const email = emailInput.value.trim();
        const subject = subjectInput.value;
        const message = messageInput.value.trim();


        // Validate name
        clearError(nameInput, "nameError");

        if (name.length === 0) {

            showError(
                nameInput,
                "nameError",
                "Please enter your name."
            );

            isValid = false;

        }


        // Validate email
        clearError(emailInput, "emailError");

        if (email.length === 0) {

            showError(
                emailInput,
                "emailError",
                "Please enter your email address."
            );

            isValid = false;

        } else if (!emailInput.validity.valid) {

            showError(
                emailInput,
                "emailError",
                "Please enter a valid email address."
            );

            isValid = false;

        }


        // Validate subject
        clearError(subjectInput, "subjectError");

        if (subject === "") {

            showError(
                subjectInput,
                "subjectError",
                "Please select a subject."
            );

            isValid = false;

        }


        // Validate message
        clearError(messageInput, "messageError");

        if (message.length < 10) {

            showError(
                messageInput,
                "messageError",
                "Message must contain at least 10 characters."
            );

            isValid = false;

        }


        return isValid;

    }


    // Handle form submission
    contactForm.addEventListener("submit", function(event) {

        event.preventDefault();

        feedback.textContent = "";

        if (validateForm()) {

            feedback.textContent =
                "Form validated successfully! Backend submission will be added later.";

            contactForm.reset();

        } else {

            feedback.textContent =
                "Please correct the errors before submitting.";

        }

    });


    // Clear errors when users edit fields
    nameInput.addEventListener("input", () => {
        clearError(nameInput, "nameError");
    });

    emailInput.addEventListener("input", () => {
        clearError(emailInput, "emailError");
    });

    subjectInput.addEventListener("change", () => {
        clearError(subjectInput, "subjectError");
    });

    messageInput.addEventListener("input", () => {
        clearError(messageInput, "messageError");
    });

}

console.log("Sentinel IT Solutions JavaScript loaded.");


// ==========================
// RESPONSIVE MOBILE NAVIGATION
// ==========================

const menuToggle = document.getElementById("menuToggle");
const navLinks = document.getElementById("navLinks");

if (menuToggle && navLinks) {

    // Open and close navigation
    menuToggle.addEventListener("click", () => {

        const isOpen = navLinks.classList.toggle("is-open");

        menuToggle.setAttribute(
            "aria-expanded",
            String(isOpen)
        );

        menuToggle.setAttribute(
            "aria-label",
            isOpen
                ? "Close navigation menu"
                : "Open navigation menu"
        );

        menuToggle.textContent = isOpen ? "✕" : "☰";

    });


    // Close navigation after selecting a link
    navLinks.querySelectorAll("a").forEach(link => {

        link.addEventListener("click", () => {

            navLinks.classList.remove("is-open");

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

            menuToggle.setAttribute(
                "aria-label",
                "Open navigation menu"
            );

            menuToggle.textContent = "☰";

        });

    });


    // Close navigation when Escape is pressed
    document.addEventListener("keydown", event => {

        if (event.key === "Escape") {

            navLinks.classList.remove("is-open");

            menuToggle.setAttribute(
                "aria-expanded",
                "false"
            );

            menuToggle.setAttribute(
                "aria-label",
                "Open navigation menu"
            );

            menuToggle.textContent = "☰";

            menuToggle.focus();

        }

    });

}

