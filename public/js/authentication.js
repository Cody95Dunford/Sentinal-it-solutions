// ==========================
// CSRF PROTECTION
// ==========================

async function getCsrfToken() {
    const response = await fetch("/api/users/csrf-token", {
        method: "GET",
        credentials: "same-origin"
    });

    if (!response.ok) {
        throw new Error("Unable to retrieve CSRF token.");
    }

    const result = await response.json();

    return result.csrfToken;
}

// Send requests with a valid CSRF token
async function csrfFetch(url, options = {}) {
    const csrfToken = await getCsrfToken();

    const headers = new Headers(options.headers || {});

    headers.set("x-csrf-token", csrfToken);

    return fetch(url, {
        ...options,
        headers,
        credentials: "same-origin"
    });
}
// ==========================
// PASSWORD VISIBILITY TOGGLE
// ==========================

const passwordToggles = document.querySelectorAll(
    ".password-toggle"
);

passwordToggles.forEach((button) => {

    button.addEventListener("click", () => {

        const targetId = button.dataset.passwordTarget;
        const passwordInput = document.getElementById(targetId);

        if (!passwordInput) {
            return;
        }

        const isHidden = passwordInput.type === "password";

        passwordInput.type = isHidden ? "text" : "password";

        button.textContent = isHidden ? "Hide" : "Show";

        button.setAttribute(
            "aria-label",
            isHidden ? "Hide password" : "Show password"
        );

        button.setAttribute(
            "aria-pressed",
            String(isHidden)
        );

    });

});


// ==========================
// PASSWORD STRENGTH
// ==========================

const registerPassword = document.getElementById(
    "registerPassword"
);

if (registerPassword) {

    const strengthBar = document.getElementById("strengthBar");
    const strengthText = document.getElementById("strengthText");

    const requirements = {

        length: document.getElementById("reqLength"),
        upper: document.getElementById("reqUpper"),
        lower: document.getElementById("reqLower"),
        number: document.getElementById("reqNumber"),
        special: document.getElementById("reqSpecial")

    };


    function evaluatePassword(password) {

        return {

            length: password.length >= 12,
            upper: /[A-Z]/.test(password),
            lower: /[a-z]/.test(password),
            number: /[0-9]/.test(password),
            special: /[^A-Za-z0-9]/.test(password)

        };

    }


    registerPassword.addEventListener("input", () => {

        const password = registerPassword.value;

        const results = evaluatePassword(password);

        let score = 0;

        Object.entries(results).forEach(([key, passed]) => {

            if (passed) {
                score++;
            }

            requirements[key].classList.toggle(
                "met",
                passed
            );

        });


        const strengthLevels = {

            0: "Not entered",
            1: "Very weak",
            2: "Weak",
            3: "Fair",
            4: "Strong",
            5: "Very strong"

        };

        strengthBar.style.width = `${score * 20}%`;

        strengthText.textContent =
            `Password strength: ${strengthLevels[score]}`;

        strengthBar.style.backgroundColor =
            score <= 1 ? "#FF6B6B" :
            score === 2 ? "#F5A623" :
            score === 3 ? "#E6C84A" :
            score === 4 ? "#36C98F" :
            "#16A36A";

    });

}


// ==========================
// LOGIN FORM VALIDATION
// ==========================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    const username = document.getElementById("loginUsername");
    const password = document.getElementById("loginPassword");
    const feedback = document.getElementById("loginFeedback");


    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        let isValid = true;

        const usernameValue = username.value.trim();
        const passwordValue = password.value;

        document.getElementById("loginUsernameError").textContent = "";
        document.getElementById("loginPasswordError").textContent = "";

        username.removeAttribute("aria-invalid");
        password.removeAttribute("aria-invalid");

        feedback.textContent = "";


        if (usernameValue.length === 0) {

            document.getElementById("loginUsernameError").textContent =
                "Please enter your username or email.";

            username.setAttribute("aria-invalid", "true");

            isValid = false;

        }


        if (passwordValue.length === 0) {

            document.getElementById("loginPasswordError").textContent =
                "Please enter your password.";

            password.setAttribute("aria-invalid", "true");

            isValid = false;

        }

        if (isValid) {

            feedback.textContent = "Signing in...";

            try {

                const response = await csrfFetch("/api/users/login", {
                    method: "POST",

                    headers: {
                        "Content-Type": "application/json"
                    },

                    credentials: "same-origin",

                    body: JSON.stringify({
                        identifier: usernameValue,
                        password: passwordValue
                    })
                });

                const result = await response.json();

                if (!response.ok) {

                    feedback.textContent =
                        result.message || "Login failed. Please try again.";

                    return;
                }

                feedback.textContent =
                    "Welcome back, " + result.user.username + "!";

                loginForm.reset();

            } catch (error) {

                console.error("Login request failed:", error);

                feedback.textContent =
                    "Unable to connect to the server. Please try again.";

            }

        } else {

    feedback.textContent =
        "Please correct the errors above.";

}

    });

}

// ==========================
// REGISTRATION FORM VALIDATION
// ==========================

const registerForm = document.getElementById("registerForm");

if (registerForm) {

    const username = document.getElementById("registerUsername");
    const email = document.getElementById("registerEmail");
    const password = document.getElementById("registerPassword");
    const confirmPassword = document.getElementById("confirmPassword");

    const feedback = document.getElementById("registerFeedback");
    const submitButton = registerForm.querySelector(".auth-submit");

    registerForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        let isValid = true;

        const usernameValue = username.value.trim();
        const emailValue = email.value.trim();
        const passwordValue = password.value;
        const confirmValue = confirmPassword.value;

        const errors = {
            username: document.getElementById("registerUsernameError"),
            email: document.getElementById("registerEmailError"),
            password: document.getElementById("registerPasswordError"),
            confirm: document.getElementById("confirmPasswordError")
        };

        // Clear previous errors
        Object.values(errors).forEach(error => {
            error.textContent = "";
        });

        [username, email, password, confirmPassword].forEach(input => {
            input.removeAttribute("aria-invalid");
        });

        feedback.textContent = "";

        // Validate username
        if (!/^[A-Za-z0-9_]{3,50}$/.test(usernameValue)) {

            errors.username.textContent =
                "Username must be 3-50 characters and contain only letters, numbers, or underscores.";

            username.setAttribute("aria-invalid", "true");
            isValid = false;
        }

        // Validate email
        if (
            emailValue.length === 0 ||
            emailValue.length > 255 ||
            !email.validity.valid
        ) {

            errors.email.textContent =
                "Please enter a valid email address.";

            email.setAttribute("aria-invalid", "true");
            isValid = false;
        }

        // Validate password requirements
        const passwordResults = {
            length: passwordValue.length >= 12 && passwordValue.length <= 128,
            upper: /[A-Z]/.test(passwordValue),
            lower: /[a-z]/.test(passwordValue),
            number: /[0-9]/.test(passwordValue),
            special: /[^A-Za-z0-9]/.test(passwordValue)
        };

        const passwordValid =
            Object.values(passwordResults).every(Boolean);

        if (!passwordValid) {

            errors.password.textContent =
                "Password must be 12-128 characters and include uppercase, lowercase, number, and special characters.";

            password.setAttribute("aria-invalid", "true");
            isValid = false;
        }

        // Validate password confirmation
        if (
            confirmValue.length === 0 ||
            confirmValue !== passwordValue
        ) {

            errors.confirm.textContent =
                "Passwords do not match.";

            confirmPassword.setAttribute("aria-invalid", "true");
            isValid = false;
        }

        // Stop if validation fails
        if (!isValid) {

            feedback.textContent =
                "Please correct the errors above.";

            return;
        }

        // Send registration request to backend
        submitButton.disabled = true;
        submitButton.textContent = "Creating Account...";
        feedback.textContent = "Creating your account...";

        try {

            const response = await csrfFetch("/api/users/register", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username: usernameValue,
                    email: emailValue,
                    password: passwordValue
                })
            });

            const result = await response.json();

            if (!response.ok) {

                feedback.textContent =
                    result.message || "Unable to create account.";

                return;
            }

            feedback.textContent =
                "Account created successfully! You can now sign in.";

            registerForm.reset();

            // Refresh password strength indicator
            password.dispatchEvent(new Event("input"));

        } catch (error) {

            console.error("Registration request failed:", error);

            feedback.textContent =
                "Unable to connect to the server. Please try again.";

        } finally {

            submitButton.disabled = false;
            submitButton.textContent = "Create Account";

        }

    });

}

// ==========================
// AUTHENTICATION NAVIGATION
// ==========================

const authNavLink = document.getElementById("authNavLink");

async function updateAuthenticationNavigation() {

    if (!authNavLink) {
        return;
    }

    try {

        const response = await fetch("/api/users/me", {
            credentials: "same-origin"
        });

        if (!response.ok) {

            authNavLink.textContent = "Login";
            authNavLink.href = "login.html";

            return;
        }

        const result = await response.json();

        authNavLink.textContent = "Logout";
        authNavLink.href = "#";

        authNavLink.addEventListener("click", async (event) => {

            event.preventDefault();

            try {

                const logoutResponse = await csrfFetch("/api/users/logout", {
                    method: "POST",
                    credentials: "same-origin"
                });

                if (!logoutResponse.ok) {
                    throw new Error("Logout request failed.");
                }

                window.location.href = "login.html";

            } catch (error) {

                console.error("Logout error:", error);

                alert("Unable to log out. Please try again.");

            }

        }, { once: true });

    } catch (error) {

        console.error("Authentication status check failed:", error);

        authNavLink.textContent = "Login";
        authNavLink.href = "login.html";

    }

}

// Check authentication status when the page loads
updateAuthenticationNavigation();

console.log("Sentinel IT Solutions authentication scripts loaded.");

