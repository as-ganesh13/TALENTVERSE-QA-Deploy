const state = {
    applications: [],
    selectedId: null,
    activeStatus: "all",
    activeRole: "all",
    search: ""
};

const $ = (selector) => document.querySelector(selector);

const elements = {
    list: $("#applicationList"),
    search: $("#searchInput"),
    role: $("#roleFilter"),
    filters: $("#statusFilters"),
    reset: $("#resetFilters"),
    refresh: $("#refreshButton"),
    total: $("#totalCount"),
    heroTotal: $("#heroTotal"),
    pending: $("#pendingCount"),
    open: $("#openCount"),
    closed: $("#closedCount"),
    distributionTotal: $("#distributionTotal"),
    pendingBar: $("#pendingBar"),
    openBar: $("#openBar"),
    closedBar: $("#closedBar"),
    pendingLegend: $("#pendingLegend"),
    openLegend: $("#openLegend"),
    closedLegend: $("#closedLegend"),
    allFilterCount: $("#allFilterCount"),
    pendingFilterCount: $("#pendingFilterCount"),
    openFilterCount: $("#openFilterCount"),
    closedFilterCount: $("#closedFilterCount"),
    resultCount: $("#resultCount"),
    visibleCount: $("#visibleCount"),
    placeholder: $("#reviewPlaceholder"),
    details: $("#reviewDetails"),
    reviewId: $("#reviewApplicationId"),
    reviewStatus: $("#reviewStatusBadge"),
    reviewRole: $("#reviewRole"),
    reviewReviewer: $("#reviewReviewer"),
    reviewDate: $("#reviewDate"),
    newStatus: $("#newStatus"),
    updateButton: $("#updateStatusButton"),
    updateMessage: $("#updateMessage"),
    toast: $("#toast")
};

let toastTimer;

function authHeaders() {
    const token = sessionStorage.getItem("tv_access_token");
    return token ? { "Authorization": `Bearer ${token}` } : {};
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function capitalize(value) {
    if (!value) return "Unknown";
    return value.charAt(0).toUpperCase() + value.slice(1);
}

function showToast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("show");

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
        elements.toast.classList.remove("show");
    }, 3000);
}

function getStatusCounts() {
    return {
        total: state.applications.length,
        pending: state.applications.filter(app => app.status === "pending").length,
        open: state.applications.filter(app => app.status === "open").length,
        closed: state.applications.filter(app => app.status === "closed").length
    };
}

function renderStatistics() {
    const counts = getStatusCounts();
    const total = counts.total;

    elements.total.textContent = total;
    elements.heroTotal.textContent = total;

    elements.pending.textContent = counts.pending;
    elements.open.textContent = counts.open;
    elements.closed.textContent = counts.closed;

    elements.pendingLegend.textContent = counts.pending;
    elements.openLegend.textContent = counts.open;
    elements.closedLegend.textContent = counts.closed;

    elements.distributionTotal.textContent = `${total} RECORDS`;

    const percentage = value => total
        ? `${(value / total) * 100}%`
        : "0%";

    elements.pendingBar.style.width = percentage(counts.pending);
    elements.openBar.style.width = percentage(counts.open);
    elements.closedBar.style.width = percentage(counts.closed);

    elements.allFilterCount.textContent = total;
    elements.pendingFilterCount.textContent = counts.pending;
    elements.openFilterCount.textContent = counts.open;
    elements.closedFilterCount.textContent = counts.closed;
}

function getFilteredApplications() {
    return state.applications.filter(application => {
        const matchesStatus =
            state.activeStatus === "all" ||
            application.status === state.activeStatus;

        const matchesRole =
            state.activeRole === "all" ||
            application.role === state.activeRole;

        const searchText = String(application.application_id)
            .toLowerCase();

        const matchesSearch = searchText.includes(state.search);

        return matchesStatus && matchesRole && matchesSearch;
    });
}

function renderApplications() {
    const filtered = getFilteredApplications();

    elements.visibleCount.textContent = filtered.length;
    elements.resultCount.textContent = `${filtered.length} RESULTS`;

    elements.list.innerHTML = "";

    if (filtered.length === 0) {
        elements.list.innerHTML = `
            <div class="empty-state">
                <span style="font-size:30px;">⌕</span>
                <strong>No applications found.</strong>
                <span>Try changing your filters or search.</span>
            </div>
        `;
        return;
    }

    elements.list.innerHTML = filtered.map(application => {
        const id = escapeHTML(application.application_id);
        const role = escapeHTML(capitalize(application.role));
        const reviewer = escapeHTML(capitalize(application.reviewer_role));
        const status = escapeHTML(application.status);

        const selected = state.selectedId === application.application_id;

        return `
            <article
                class="application-card ${selected ? "selected" : ""}"
                data-application-id="${id}"
                tabindex="0"
                role="button"
                aria-label="Review application ${id}"
                aria-pressed="${selected}"
            >
                <div class="app-card-icon">
                    ${role.charAt(0)}
                </div>

                <div class="app-card-main">
                    <span class="app-card-id">${id}</span>

                    <div class="app-card-meta">
                        <span>${role}</span>
                        <span>•</span>
                        <span>Reviewer: ${reviewer}</span>
                    </div>
                </div>

                <div class="app-card-side">
                    <span class="status-badge badge-${status}">
                        ${capitalize(status)}
                    </span>
                    <span class="app-card-arrow">↗</span>
                </div>
            </article>
        `;
    }).join("");
}

function renderReview() {
    const application = state.applications.find(
        item => item.application_id === state.selectedId
    );

    if (!application) {
        elements.placeholder.hidden = false;
        elements.details.hidden = true;
        return;
    }

    elements.placeholder.hidden = true;
    elements.details.hidden = false;

    elements.reviewId.textContent = application.application_id;
    elements.reviewRole.textContent = capitalize(application.role);
    elements.reviewReviewer.textContent = capitalize(application.reviewer_role);

    // Display the supplied date value without changing it.
    elements.reviewDate.textContent = application.submitted_date;

    elements.reviewStatus.textContent = capitalize(application.status);
    elements.reviewStatus.className =
        `status-badge badge-${application.status}`;

    elements.newStatus.value = application.status;
    elements.updateMessage.textContent = "";
}

function renderAll() {
    renderStatistics();
    renderAnalytics();
    renderApplications();
    renderReview();
}

async function loadApplications() {
    elements.list.innerHTML = `
        <div class="loading-state">
            <span class="loading-spinner"></span>
            <p>Loading your applications...</p>
        </div>
    `;

    try {
        const response = await fetch("/api/applications", { headers: authHeaders() });

        if (!response.ok) {
            throw new Error(`Server returned HTTP ${response.status}`);
        }

        const data = await response.json();

        if (!Array.isArray(data.applications)) {
            throw new Error("Unexpected application data received.");
        }

        state.applications = data.applications;

        if (
            state.selectedId &&
            !state.applications.some(
                item => item.application_id === state.selectedId
            )
        ) {
            state.selectedId = null;
        }

        renderAll();

    } catch (error) {
        console.error("Application loading failed:", error);

        elements.list.innerHTML = `
            <div class="empty-state">
                <strong>Unable to load applications.</strong>
                <span>${escapeHTML(error.message)}</span>
                <span>Check that the FastAPI server is running.</span>
            </div>
        `;

        elements.heroTotal.textContent = "!";
        elements.total.textContent = "!";
    }
}

function selectApplication(applicationId) {
    const exists = state.applications.some(
        item => item.application_id === applicationId
    );

    if (!exists) return;

    state.selectedId = applicationId;

    renderApplications();
    renderReview();

    document.querySelector("#review")?.scrollIntoView({
        behavior: "smooth",
        block: "nearest"
    });
}

async function updateSelectedStatus() {
    if (sessionStorage.getItem("tv_role") !== "recruiter") {
        showToast("Viewer accounts have read-only access.");
        return;
    }

    if (!state.selectedId) {
        showToast("Please select an application first.");
        return;
    }

    const selected = state.applications.find(
        item => item.application_id === state.selectedId
    );

    if (!selected) return;

    const newStatus = elements.newStatus.value;

    if (newStatus === selected.status) {
        elements.updateMessage.textContent =
            "The application already has this status.";
        return;
    }

    elements.updateButton.disabled = true;
    elements.updateButton.textContent = "Updating...";

    try {
        const response = await fetch(
            `/api/applications/${encodeURIComponent(state.selectedId)}/status`,
            {
                method: "PATCH",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json",
                    ...authHeaders()
                },
                body: JSON.stringify({
                    status: newStatus
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            const detail = Array.isArray(result.detail)
                ? result.detail.map(item => item.msg).join(", ")
                : result.detail || "Status update failed.";

            throw new Error(detail);
        }

        const updatedApplication = result.application;

        state.applications = state.applications.map(application =>
            application.application_id === updatedApplication.application_id
                ? updatedApplication
                : application
        );

        renderAll();

        elements.updateMessage.textContent =
            "Status updated and saved successfully.";

        showToast("Application status updated successfully.");

    } catch (error) {
        console.error("Status update failed:", error);
        elements.updateMessage.textContent = error.message;
        showToast(error.message);

    } finally {
        elements.updateButton.disabled = false;
        elements.updateButton.innerHTML =
            'Save status update <span>↗</span>';
    }
}

/* STATUS FILTERS */

elements.filters.addEventListener("click", event => {
    const button = event.target.closest("[data-status]");

    if (!button) return;

    state.activeStatus = button.dataset.status;

    elements.filters.querySelectorAll(".status-tab").forEach(tab => {
        const active = tab === button;

        tab.classList.toggle("active", active);
        tab.setAttribute("aria-pressed", String(active));
    });

    renderApplications();
});

/* SEARCH */

elements.search.addEventListener("input", event => {
    state.search = event.target.value.trim().toLowerCase();
    renderApplications();
});

/* ROLE FILTER */

elements.role.addEventListener("change", event => {
    state.activeRole = event.target.value;
    renderApplications();
});

/* RESET FILTERS */

elements.reset.addEventListener("click", () => {
    state.activeStatus = "all";
    state.activeRole = "all";
    state.search = "";

    elements.search.value = "";
    elements.role.value = "all";

    elements.filters.querySelectorAll(".status-tab").forEach(tab => {
        const active = tab.dataset.status === "all";

        tab.classList.toggle("active", active);
        tab.setAttribute("aria-pressed", String(active));
    });

    renderApplications();
    showToast("All filters have been reset.");
});

/* APPLICATION SELECTION */

elements.list.addEventListener("click", event => {
    const card = event.target.closest("[data-application-id]");

    if (card) {
        selectApplication(card.dataset.applicationId);
    }
});

elements.list.addEventListener("keydown", event => {
    const card = event.target.closest("[data-application-id]");

    if (card && (event.key === "Enter" || event.key === " ")) {
        event.preventDefault();
        selectApplication(card.dataset.applicationId);
    }
});

/* SAVE STATUS */

elements.updateButton.addEventListener(
    "click",
    updateSelectedStatus
);

/* REFRESH DATA */

elements.refresh.addEventListener("click", async () => {
    await loadApplications();
    showToast("Application data refreshed.");
});

/* INITIAL AUTH CHECK */

initializeAuth();

/* ==========================================
   TALENTVERSE - LIVE DATA ANALYTICS
========================================== */

function renderAnalytics() {
    const applications = state.applications;
    const total = applications.length;

    const donut = $("#statusDonut");
    const donutTotal = $("#donutTotal");
    const legend = $("#statusChartLegend");
    const roleChart = $("#roleChart");
    const reviewerChart = $("#reviewerChart");
    const insightHeadline = $("#insightHeadline");
    const insightDescription = $("#insightDescription");

    if (!donut || !donutTotal || !legend) return;

    donutTotal.textContent = total;

    const statusGroups = [
        { key: "pending", label: "Pending", color: "var(--amber)" },
        { key: "open", label: "Open", color: "var(--blue)" },
        { key: "closed", label: "Closed", color: "#85b88d" }
    ];

    const statusCounts = getStatusCounts();

    const pendingAngle = total
        ? statusCounts.pending / total * 360 : 0;

    const openAngle = total
        ? statusCounts.open / total * 360 : 0;

    const closedAngle = pendingAngle + openAngle;

    donut.style.background = total
        ? `conic-gradient(
            var(--amber) 0deg ${pendingAngle}deg,
            var(--blue) ${pendingAngle}deg ${closedAngle}deg,
            #85b88d ${closedAngle}deg 360deg
        )`
        : "#e8e3d9";

    legend.innerHTML = statusGroups.map(group => `
        <div class="chart-legend-item">
            <span class="chart-legend-label">
                <i class="chart-legend-dot ${
                    group.key === "pending" ? "pending-chart-color" :
                    group.key === "open" ? "open-chart-color" :
                    "closed-chart-color"
                }"></i>
                ${group.label}
            </span>
            <strong>${statusCounts[group.key]}</strong>
        </div>
    `).join("");

    const roles = ["owner", "agent", "requester"];

    const roleCounts = Object.fromEntries(
        roles.map(role => [
            role,
            applications.filter(app => app.role === role).length
        ])
    );

    const roleColors = {
        owner: "role-owner",
        agent: "role-agent",
        requester: "role-requester"
    };

    roleChart.innerHTML = roles.map(role => {
        const count = roleCounts[role];
        const width = total ? count / total * 100 : 0;

        return `
            <div class="metric-row">
                <div class="metric-top">
                    <span class="metric-label">${capitalize(role)}</span>
                    <span class="metric-value">${count} / ${total}</span>
                </div>
                <div class="metric-track">
                    <div class="metric-fill ${roleColors[role]}"
                         style="width:${width}%"></div>
                </div>
            </div>
        `;
    }).join("");

    const reviewers = ["recruiter", "viewer"];

    const reviewerColors = {
        recruiter: "reviewer-recruiter",
        viewer: "reviewer-viewer"
    };

    reviewerChart.innerHTML = reviewers.map(reviewer => {
        const count = applications.filter(
            app => app.reviewer_role === reviewer
        ).length;

        const width = total ? count / total * 100 : 0;

        return `
            <div class="metric-row">
                <div class="metric-top">
                    <span class="metric-label">${capitalize(reviewer)}</span>
                    <span class="metric-value">${count} / ${total}</span>
                </div>
                <div class="metric-track">
                    <div class="metric-fill ${reviewerColors[reviewer]}"
                         style="width:${width}%"></div>
                </div>
            </div>
        `;
    }).join("");

    if (total === 0) {
        insightHeadline.textContent = "No applications to analyse yet.";
        insightDescription.textContent =
            "Application insights will appear when records are available.";
        return;
    }

    const highestStatus = statusGroups.reduce((best, item) =>
        statusCounts[item.key] > statusCounts[best.key] ? item : best
    );

    const highestRole = roles.reduce((best, role) =>
        roleCounts[role] > roleCounts[best] ? role : best
    );

    insightHeadline.textContent =
        `${highestStatus.label} is the largest application group.`;

    insightDescription.textContent =
        `${statusCounts[highestStatus.key]} of ${total} applications are ${highestStatus.label.toLowerCase()}. ` +
        `${capitalize(highestRole)} is the most represented role with ${roleCounts[highestRole]} applications.`;
}



/* ==========================================
   TALENTVERSE - INTERACTIVE CHART FILTERS
========================================== */

state.activeReviewer = "all";

function getFilteredApplications() {
    return state.applications.filter(application => {
        const matchesStatus =
            state.activeStatus === "all" ||
            application.status === state.activeStatus;

        const matchesRole =
            state.activeRole === "all" ||
            application.role === state.activeRole;

        const matchesReviewer =
            state.activeReviewer === "all" ||
            application.reviewer_role === state.activeReviewer;

        const matchesSearch =
            String(application.application_id)
                .toLowerCase()
                .includes(state.search);

        return matchesStatus &&
            matchesRole &&
            matchesReviewer &&
            matchesSearch;
    });
}

function renderAnalytics() {
    const applications = state.applications;
    const total = applications.length;

    const donut = $("#statusDonut");
    const donutTotal = $("#donutTotal");
    const legend = $("#statusChartLegend");
    const roleChart = $("#roleChart");
    const reviewerChart = $("#reviewerChart");

    if (!donut || !legend || !roleChart || !reviewerChart) return;

    const counts = getStatusCounts();

    donutTotal.textContent = total;

    const pendingAngle = total ? counts.pending / total * 360 : 0;
    const openAngle = total ? counts.open / total * 360 : 0;
    const closedAngle = pendingAngle + openAngle;

    donut.style.background = total
        ? `conic-gradient(
            var(--amber) 0deg ${pendingAngle}deg,
            var(--blue) ${pendingAngle}deg ${closedAngle}deg,
            #85b88d ${closedAngle}deg 360deg
        )`
        : "#e8e3d9";

    const statuses = [
        { key: "pending", label: "Pending", color: "pending-chart-color" },
        { key: "open", label: "Open", color: "open-chart-color" },
        { key: "closed", label: "Closed", color: "closed-chart-color" }
    ];

    legend.innerHTML = statuses.map(item => `
        <button type="button"
            class="chart-legend-item chart-filter-button"
            data-chart-status="${item.key}"
            aria-pressed="${state.activeStatus === item.key}">
            <span class="chart-legend-label">
                <i class="chart-legend-dot ${item.color}"></i>
                ${item.label}
            </span>
            <strong>${counts[item.key]}</strong>
        </button>
    `).join("");

    const roles = ["owner", "agent", "requester"];

    const roleColors = {
        owner: "role-owner",
        agent: "role-agent",
        requester: "role-requester"
    };

    roleChart.innerHTML = roles.map(role => {
        const count = applications.filter(
            app => app.role === role
        ).length;

        const width = total ? count / total * 100 : 0;

        return `
            <button type="button"
                class="metric-row chart-filter-button"
                data-chart-role="${role}"
                aria-pressed="${state.activeRole === role}">

                <span class="metric-top">
                    <span class="metric-label">${capitalize(role)}</span>
                    <span class="metric-value">${count} / ${total}</span>
                </span>

                <span class="metric-track">
                    <span class="metric-fill ${roleColors[role]}"
                        style="width:${width}%"></span>
                </span>
            </button>
        `;
    }).join("");

    const reviewers = ["recruiter", "viewer"];

    const reviewerColors = {
        recruiter: "reviewer-recruiter",
        viewer: "reviewer-viewer"
    };

    reviewerChart.innerHTML = reviewers.map(reviewer => {
        const count = applications.filter(
            app => app.reviewer_role === reviewer
        ).length;

        const width = total ? count / total * 100 : 0;

        return `
            <button type="button"
                class="metric-row chart-filter-button"
                data-chart-reviewer="${reviewer}"
                aria-pressed="${state.activeReviewer === reviewer}">

                <span class="metric-top">
                    <span class="metric-label">${capitalize(reviewer)}</span>
                    <span class="metric-value">${count} / ${total}</span>
                </span>

                <span class="metric-track">
                    <span class="metric-fill ${reviewerColors[reviewer]}"
                        style="width:${width}%"></span>
                </span>
            </button>
        `;
    }).join("");

    const highest = statuses.reduce((best, item) =>
        counts[item.key] > counts[best.key] ? item : best
    );

    const headline = $("#insightHeadline");
    const description = $("#insightDescription");

    if (total === 0) {
        headline.textContent = "No applications available.";
        description.textContent = "Add applications to generate insights.";
        return;
    }

    const largestRole = roles.reduce((best, role) => {
        const current = applications.filter(
            app => app.role === role
        ).length;

        const previous = applications.filter(
            app => app.role === best
        ).length;

        return current > previous ? role : best;
    });

    headline.textContent =
        `${highest.label} is the largest application group.`;

    description.textContent =
        `${counts[highest.key]} of ${total} applications are ${highest.label.toLowerCase()}. ` +
        `${capitalize(largestRole)} is the most represented role.`;
}

/* Update active status tab appearance */

function syncTalentverseStatusTabs() {
    elements.filters.querySelectorAll(".status-tab").forEach(tab => {
        const active = tab.dataset.status === state.activeStatus;

        tab.classList.toggle("active", active);
        tab.setAttribute("aria-pressed", String(active));
    });
}

/* Reviewer dropdown */

const talentverseReviewerFilter = $("#reviewerFilter");

if (talentverseReviewerFilter) {
    talentverseReviewerFilter.addEventListener("change", event => {
        state.activeReviewer = event.target.value;
        renderApplications();
        showToast("Reviewer filter applied.");
    });
}

/* Interactive charts */

document.addEventListener("click", event => {
    const statusButton = event.target.closest("[data-chart-status]");

    if (statusButton) {
        state.activeStatus = statusButton.dataset.chartStatus;
        syncTalentverseStatusTabs();
        renderApplications();
        showToast("Status chart filter applied.");
        return;
    }

    const roleButton = event.target.closest("[data-chart-role]");

    if (roleButton) {
        state.activeRole = roleButton.dataset.chartRole;
        elements.role.value = state.activeRole;
        renderApplications();
        showToast("Role chart filter applied.");
        return;
    }

    const reviewerButton = event.target.closest("[data-chart-reviewer]");

    if (reviewerButton) {
        state.activeReviewer = reviewerButton.dataset.chartReviewer;

        if (talentverseReviewerFilter) {
            talentverseReviewerFilter.value = state.activeReviewer;
        }

        renderApplications();
        showToast("Reviewer chart filter applied.");
    }
});

/* Reset reviewer selection along with other filters */

elements.reset.addEventListener("click", () => {
    state.activeReviewer = "all";

    if (talentverseReviewerFilter) {
        talentverseReviewerFilter.value = "all";
    }

    renderApplications();
});



/* ==========================================
   TALENTVERSE - AUTHENTICATION UI
========================================== */

function showLogin(message = "") {
    $("#loginScreen").hidden = false;
    $("#appShell").hidden = true;

    $("#loginError").textContent = message;
}

function showWorkspace(role) {
    $("#loginScreen").hidden = true;
    $("#appShell").hidden = false;

    $("#sessionRole").textContent = role.toUpperCase();

    const reviewPanel = $("#review");
    reviewPanel.classList.toggle("viewer-mode", role === "viewer");
}

function initializeAuth() {
    const token = sessionStorage.getItem("tv_access_token");
    const role = sessionStorage.getItem("tv_role");

    if (
        token &&
        (role === "recruiter" || role === "viewer")
    ) {
        showWorkspace(role);
        loadApplications();
    } else {
        sessionStorage.removeItem("tv_access_token");
        sessionStorage.removeItem("tv_role");
        showLogin();
    }
}


/* LOGIN FORM */

$("#loginForm").addEventListener("submit", async event => {
    event.preventDefault();

    const username = $("#loginUsername").value.trim();
    const password = $("#loginPassword").value;

    const button = $("#loginButton");
    const error = $("#loginError");

    button.disabled = true;
    button.textContent = "Authenticating...";
    error.textContent = "";

    try {
        const response = await fetch("/api/auth/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Accept": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Login failed. Please try again."
            );
        }

        if (
            !result.access_token ||
            !["recruiter", "viewer"].includes(result.role)
        ) {
            throw new Error("Invalid authentication response.");
        }

        sessionStorage.setItem(
            "tv_access_token",
            result.access_token
        );

        sessionStorage.setItem(
            "tv_role",
            result.role
        );

        $("#loginPassword").value = "";

        showWorkspace(result.role);

        showToast(
            `${result.role === "recruiter" ? "Recruiter" : "Viewer"} login successful.`
        );

        await loadApplications();

    } catch (loginError) {
        error.textContent = loginError.message;

    } finally {
        button.disabled = false;
        button.innerHTML = 'Enter workspace <span>?</span>';
    }
});


/* SIGN OUT */

$("#logoutButton").addEventListener("click", () => {
    sessionStorage.removeItem("tv_access_token");
    sessionStorage.removeItem("tv_role");

    state.applications = [];
    state.selectedId = null;

    $("#loginForm").reset();

    showLogin("You have signed out successfully.");
});


/* HANDLE EXPIRED OR INVALID SESSIONS */

