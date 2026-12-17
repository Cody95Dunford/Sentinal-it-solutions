// ==========================
// LIGHT / DARK THEME SWITCHER
// ==========================

const themeToggle = document.getElementById("themeToggle");

// Load saved theme or default to dark
const savedTheme = localStorage.getItem("sentinelTheme") || "dark";

// Apply saved theme
document.documentElement.setAttribute("data-theme", savedTheme);

// Update button appearance
function updateThemeButton(theme) {

    if (!themeToggle) return;

    if (theme === "light") {
        themeToggle.textContent = "🌙 Dark Mode";
        themeToggle.setAttribute(
            "aria-label",
            "Switch to dark theme"
        );
    } else {
        themeToggle.textContent = "☀️ Light Mode";
        themeToggle.setAttribute(
            "aria-label",
            "Switch to light theme"
        );
    }
}

updateThemeButton(savedTheme);

// Toggle theme when button is clicked
if (themeToggle) {

    themeToggle.addEventListener("click", () => {

        const currentTheme =
            document.documentElement.getAttribute("data-theme");

        const newTheme =
            currentTheme === "light" ? "dark" : "light";

        document.documentElement.setAttribute(
            "data-theme",
            newTheme
        );

        localStorage.setItem("sentinelTheme", newTheme);

        updateThemeButton(newTheme);

    });

}