## Documentation

### How to Run the Project
This application is built using vanilla HTML, CSS, and JavaScript, meaning there is no need for complex backend servers, package managers, or build tools. 

1. Download or extract the project folder containing `index.html`, `style.css`, and `app.js`.
2. Open the project folder on your computer.
3. Double-click the `index.html` file to open it directly in any modern web browser (like Chrome, Firefox, or Edge). 
4. Ensure you have an active internet connection so the application can fetch live data from the API.

### The API Used
This project integrates the **Open Library API** (`https://openlibrary.org`), a robust, public API that provides comprehensive data about books and authors. 

*   **Endpoints Used:** We utilized the `/subjects.json` endpoint to fetch curated lists like "Trending" and "Classics," and the `/search.json` endpoint to allow users to search the entire database. 
*   **Images:** We also connected to the Open Library Covers API (`https://covers.openlibrary.org`) to dynamically load standard and high-resolution book cover graphics. 
*   **Authentication:** The Open Library API is completely public and does not require an API key or complex OAuth setup, making it highly reliable for this application.

### Challenges Faced
*   **Inconsistent API Responses:** The biggest technical challenge was that different API endpoints returned data in completely different formats. For example, the subject category API nested author names under an `authors` array, while the search API used a flat `author_name` array. We had to write separate parsing functions (`formatBookData` and `formatSearchData`) to normalize this data before it reached the UI.
*   **State Management without a Framework:** Keeping track of the user's active view, search history, and loaded books using only vanilla JavaScript required careful organization of the `app_state` object to prevent data from being lost when switching between pages.
*   **Responsive UI Complexities:** Designing a sidebar that smoothly transitions into a mobile-friendly bottom navigation bar while managing the z-index of overlapping elements (like the image viewer and the details inspector) required precise CSS planning.

---

## Website Features & How to Use Them

**1. Dynamic Home & Category Exploration**
*   **How it's used:** When you open the app, you are greeted with curated "Trending" and "Classics" sections. You can scroll horizontally through the book cards or click a specific genre from the sidebar (like Sci-Fi or Horror) to load an endless grid of books in that category.

**2. Live Search Engine**
*   **How it's used:** Use the search bar at the top of the screen to find specific books or authors. The app automatically waits for you to stop typing before fetching results to prevent overloading the API, and provides a clear button to quickly reset your search.

**3. The Inspector Panel**
*   **How it's used:** Clicking on any book card slides open a detailed "Inspector" panel on the right side of the screen. This allows you to read the title, author, and publication year without losing your place in the main browsing grid. 

**4. Personal Collections (Favorites & Reading List)**
*   **How it's used:** Inside the Inspector panel, you can click "Add to Favorites" or "Add to Reading List." You can access these saved lists anytime from the sidebar. The app automatically saves this data to your browser's local storage, so your collection remains intact even if you close and reopen the page.

**5. High-Resolution Image Viewer**
*   **How it's used:** Hovering over a book cover reveals a small magnifying glass icon. Clicking this dims the screen and opens a high-resolution version of the book's cover art in a cinematic modal window.

**6. Customizable Themes & Accents**
*   **How it's used:** At the bottom of the sidebar, you can click the sun/moon icon to seamlessly toggle the entire application between Dark Mode and Light Mode. Below that, you can click the colored dots to instantly change the app's accent color across the full ROYGBIV spectrum (Red, Orange, Yellow, Green, Blue, Indigo, Violet).