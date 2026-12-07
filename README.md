# Student Management System

A responsive student records dashboard built with HTML, CSS, and JavaScript. The CampusFlow-style interface brings student management, academic summaries, analytics, certificates, and CSV reporting into one browser-based application.

## Table of Contents

- [Project Overview](#project-overview)
- [Modern Dashboard](#modern-dashboard)
- [Features](#features)
- [Technologies Used](#technologies-used)
- [Project Folder Structure](#project-folder-structure)
- [How to Run in VS Code](#how-to-run-in-vs-code)
- [Using the Dashboard](#using-the-dashboard)
- [Screenshots](#screenshots)
- [Future Improvements](#future-improvements)
- [Author](#author)

## Project Overview

The Student Management System helps a college administrator keep student names, roll numbers, branches, marks, and profile photos organized. It calculates grades and class rankings from the saved records, then presents the results in a dashboard with statistics and charts.

The application runs in the browser and stores student records in `localStorage`. It does not require a backend or a package installation.

## Modern Dashboard

The interface uses the **CampusFlow** student portal identity, with a fixed sidebar, section navigation, a date-aware header, student search, and responsive layouts. Summary cards provide a quick academic overview, while the roster, analytics, leaderboard, certificates, reports, and appearance settings are grouped into dedicated sections.

The dashboard supports light and dark themes. Its charts and student summaries refresh when records change.

## Features

| Feature | What it does |
| --- | --- |
| Student records | Add, edit, view, and delete student details through dialogs and table actions. |
| Search and filters | Search by name, roll number, or branch; filter the roster by branch. |
| Sorting and pagination | Sort by rank, name, or marks; browse the roster in pages of eight students. |
| Automatic grades | Assign grades from marks: A (90–100), B (75–89), C (50–74), and F (below 50). |
| Ranking and leaderboard | Calculate student ranks and show the three highest performers with medals. |
| Dashboard statistics | Show student count, average marks, highest marks and topper, and lowest marks. |
| Analytics | Display grade distribution, student counts by branch, marks for the top students, and average marks by branch. |
| Profile photos | Upload optional JPEG, PNG, or WebP photos up to 2 MB. Images are stored with the student record; a default avatar is used when no photo is set. |
| Certificates | Generate an achievement certificate for a selected student in a new browser window. |
| CSV export | Download student names, roll numbers, branches, and marks as a CSV file. |
| Appearance | Switch between light and dark themes; the selected theme is saved for the next visit. |
| Local persistence | Save and reload student records with browser `localStorage`. Invalid stored entries are backed up when possible before being excluded from the active roster. |

## Technologies Used

| Technology | Use in this project |
| --- | --- |
| HTML5 | Dashboard structure, forms, navigation, dialogs, and tables. |
| CSS3 | Responsive layout, dashboard styling, and light/dark themes. |
| JavaScript | Student validation, record management, statistics, search, sorting, and exports. |
| Chart.js | Dashboard analytics charts, loaded from jsDelivr. |
| Web Storage (`localStorage`) | Persists student records and the selected theme in the current browser. |
| Google Fonts | DM Sans and Manrope typography, with local system-font fallbacks. |

## Project Folder Structure

```text
Student-Management-System/
├── index.html    # Dashboard markup and page sections
├── style.css     # Responsive layout, components, and themes
├── script.js     # Student workflows, persistence, charts, and exports
└── README.md     # Project documentation
```

## How to Run in VS Code

1. Open **Visual Studio Code**.
2. Select **File → Open Folder…** and choose the `Student-Management-System` project folder.
3. Open `index.html` and launch it in a browser:
   - For convenient local development, install the **Live Server** extension, right-click `index.html`, and select **Open with Live Server**.
   - Alternatively, open `index.html` directly in a web browser.
4. Keep an internet connection available for Chart.js and Google Fonts, which are loaded from external CDNs.

There is no build step, backend, or npm dependency to install.

## Using the Dashboard

1. Select **Add student**, enter a name, unique roll number, branch, and marks from 0 to 100, then optionally choose a photo.
2. Search, filter by branch, or select a sort order in the student roster. Use the row actions to view, edit, or delete a record.
3. Review the automatically updated statistics, charts, and leaderboard.
4. In **Certificates**, select a student and generate their certificate. Allow pop-ups for the certificate window.
5. In **Export reports**, download the roster as CSV. Use the theme button in the header or the **Settings** section to switch appearance.

Student records and photos are saved in the browser profile that runs the app. They are not synced between browsers or devices. Browser storage may be cleared by the user or browser settings.

## Screenshots

Add screenshots to a `screenshots/` folder when available, then replace each placeholder with a Markdown image link.

### Dashboard overview

> 📸 **Screenshot placeholder:** Add the dashboard screenshot at `screenshots/dashboard.png`.

### Student management

> 📸 **Screenshot placeholder:** Add the student roster screenshot at `screenshots/student-management.png`.

## Future Improvements

- Add an optional backend and database for shared access across devices.
- Add role-based access and administrator sign-in.
- Support bulk student import and downloadable PDF reports.
- Add configurable grading bands and academic-term filters.
- Add automated tests for validation, calculations, persistence, and exports.

## Author

**Godaba Vishnu Vardhan**

B.Tech Computer Science
