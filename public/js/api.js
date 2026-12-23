
// ==========================
// FETCH API - MULTIPLE RECORDS
// ==========================

const loadApiButton = document.getElementById("loadApiData");
const apiResult = document.getElementById("apiResult");

if (loadApiButton && apiResult) {

    async function loadApiData() {

        loadApiButton.disabled = true;
        apiResult.textContent = "Loading posts...";

        try {

            // Request five posts
            const response = await fetch(
                "https://jsonplaceholder.typicode.com/posts?_limit=5"
            );

            if (!response.ok) {
                throw new Error(`HTTP Error: ${response.status}`);
            }

            // Convert JSON response into JavaScript data
            const posts = await response.json();

            // Verify that the response is an array
            if (!Array.isArray(posts)) {
                throw new Error("Unexpected API response format.");
            }

            // Create a container for the results
            const postList = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent = "Latest Posts";

            postList.appendChild(heading);

            // Loop through every post
            posts.forEach(post => {

                const postCard = document.createElement("div");

                const title = document.createElement("h4");
                title.textContent = post.title;

                const body = document.createElement("p");
                body.textContent = post.body;

                postCard.appendChild(title);
                postCard.appendChild(body);

                postList.appendChild(postCard);

            });

            // Display all posts
            apiResult.replaceChildren(postList);

        } catch (error) {

            console.error("API Error:", error);

            const errorMessage = document.createElement("p");
            errorMessage.textContent =
                "Unable to retrieve posts. Please try again.";

            const retryButton = document.createElement("button");
            retryButton.type = "button";
            retryButton.textContent = "Retry";

            retryButton.addEventListener("click", loadApiData);

            apiResult.replaceChildren(
                errorMessage,
                retryButton
            );

        } finally {

            loadApiButton.disabled = false;

        }

    }

    loadApiButton.addEventListener("click", loadApiData);

}
console.log("Sentinel IT Solutions loaded successfully.");

console.warn("This is a test warning.");

console.error("This is a test error.");
