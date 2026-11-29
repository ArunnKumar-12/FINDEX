
const API = "https://findex-kbud.onrender.com/api";

let token = localStorage.getItem("findexToken") || "";
let currentUser = null;
let allItems = [];
let activeFilter = "All";
let authMode = "login";

const $ = id => document.getElementById(id);

/* HELPERS */

function getSavedUser() {
    try {
        return JSON.parse(localStorage.getItem("findexUser") || "null");
    } catch {
        return null;
    }
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

function showToast(message) {
    const toast = $("toast");
    if (!toast) return;

    toast.textContent = message;
    toast.classList.add("show");

    clearTimeout(window.toastTimer);

    window.toastTimer = setTimeout(() => {
        toast.classList.remove("show");
    }, 3000);
}

function getImageUrl(image) {
    if (!image) return "";

    return image.startsWith("http")
        ? image
        : `https://findex-kbud.onrender.com${image}`;
}

/* NAVIGATION */

function updateNavigation() {
    token = localStorage.getItem("findexToken") || "";
    currentUser = getSavedUser();

    const loggedIn = Boolean(token && currentUser);

    const isAdmin = loggedIn &&
        String(currentUser.role || "").trim().toLowerCase() === "admin";

    document.querySelector(".nav-login")
        ?.classList.toggle("hidden", loggedIn);

    document.querySelector(".nav-register")
        ?.classList.toggle("hidden", loggedIn);

    $("claimsNav")?.classList.toggle("hidden", !loggedIn);
    $("logoutNav")?.classList.toggle("hidden", !loggedIn);
    $("adminNav")?.classList.toggle("hidden", !isAdmin);

    console.log("FINDEX navigation:", {
        loggedIn,
        role: currentUser?.role,
        isAdmin
    });
}

/* GENERAL NAVIGATION */

function hideSections() {
    [
        "authSection",
        "reportSection",
        "myClaimsSection",
        "adminSection"
    ].forEach(id => $(id)?.classList.add("hidden"));
}

function scrollToSection(id) {
    $(id)?.scrollIntoView({
        behavior: "smooth",
        block: "start"
    });
}

function toggleMenu() {
    $("mobileMenu")?.classList.toggle("active");
}

/* LOGIN AND REGISTER */

function showLogin() {
    authMode = "login";

    hideSections();

    $("authSection")?.classList.remove("hidden");

    $("authTitle").textContent = "Welcome Back";
    $("authSubtitle").textContent = "Login to continue to FINDEX";

    $("authNameGroup")?.classList.add("hidden");
    $("authSubmitBtn").textContent = "Login";

    $("authSwitch").innerHTML =
        `Don't have an account? <a href="#" onclick="showRegister();return false;">Create account</a>`;

    $("authForm")?.reset();

    $("mobileMenu")?.classList.remove("active");

    scrollToSection("authSection");
}

function showRegister() {
    authMode = "register";

    hideSections();

    $("authSection")?.classList.remove("hidden");

    $("authTitle").textContent = "Create Account";
    $("authSubtitle").textContent = "Join the FINDEX campus community";

    $("authNameGroup")?.classList.remove("hidden");
    $("authSubmitBtn").textContent = "Create Account";

    $("authSwitch").innerHTML =
        `Already have an account? <a href="#" onclick="showLogin();return false;">Login</a>`;

    $("authForm")?.reset();

    $("mobileMenu")?.classList.remove("active");

    scrollToSection("authSection");
}

function closeAuth() {
    $("authSection")?.classList.add("hidden");
}

/* LOGOUT */

function logout() {
    localStorage.removeItem("findexToken");
    localStorage.removeItem("findexUser");

    token = "";
    currentUser = null;

    updateNavigation();
    hideSections();

    showToast("Logged out successfully");

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

/* LOAD ITEMS */

async function loadItems() {
    try {
        const response = await fetch(`${API}/items`);
        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Unable to load items");
        }

        allItems = data.items || [];

        displayItems();
        updateStats();

    } catch (error) {
        console.error("Items error:", error);

        if ($("itemList")) {
            $("itemList").innerHTML =
                `<p class="empty-message">Unable to load items. Please check your backend.</p>`;
        }
    }
}

function updateStats() {
    if ($("totalItems")) {
        $("totalItems").textContent = allItems.length;
    }

    if ($("lostItems")) {
        $("lostItems").textContent =
            allItems.filter(item => item.status === "Lost").length;
    }

    if ($("foundItems")) {
        $("foundItems").textContent =
            allItems.filter(item => item.status === "Found").length;
    }
}

/* DISPLAY ITEMS */

function displayItems(searchText = "") {
    const container = $("itemList");

    if (!container) return;

    const search = searchText.toLowerCase();

    const filtered = allItems.filter(item => {
        const matchesFilter =
            activeFilter === "All" || item.status === activeFilter;

        const matchesSearch = [
            item.itemName,
            item.category,
            item.location
        ].some(value =>
            String(value || "").toLowerCase().includes(search)
        );

        return matchesFilter && matchesSearch;
    });

    if (filtered.length === 0) {
        container.innerHTML =
            `<p class="empty-message">No matching items found.</p>`;
        return;
    }

    container.innerHTML = filtered.map(item => `
        <div class="item-card" onclick="showItemDetails('${item._id}')">

            <div class="item-image">
                ${item.image
                    ? `<img src="${escapeHTML(getImageUrl(item.image))}" alt="${escapeHTML(item.itemName)}">`
                    : `<div class="no-image">FINDEX</div>`
                }

                <span class="status-badge ${item.status.toLowerCase()}">
                    ${escapeHTML(item.status)}
                </span>
            </div>

            <div class="item-content">

                <span class="item-category">
                    ${escapeHTML(item.category)}
                </span>

                <h3>${escapeHTML(item.itemName)}</h3>

                <p>⌖ ${escapeHTML(item.location)}</p>

                <button class="btn btn-outline" type="button"
                    onclick="event.stopPropagation();showItemDetails('${item._id}')">
                    View Details →
                </button>

            </div>
        </div>
    `).join("");
}

function searchItems() {
    displayItems($("searchInput")?.value || "");
}

function filterItems(status, button) {
    activeFilter = status;

    document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button?.classList.add("active");

    searchItems();
}

/* ITEM DETAILS AND CLAIM */

function showItemDetails(id) {
    const item = allItems.find(entry => entry._id === id);

    if (!item) return;

    $("itemDetails").innerHTML = `
        <div class="modal-item">

            ${item.image
                ? `<img src="${escapeHTML(getImageUrl(item.image))}" alt="${escapeHTML(item.itemName)}">`
                : ""
            }

            <span class="status-badge ${item.status.toLowerCase()}">
                ${escapeHTML(item.status)}
            </span>

            <h2>${escapeHTML(item.itemName)}</h2>

            <p><strong>Category:</strong> ${escapeHTML(item.category)}</p>
            <p><strong>Description:</strong> ${escapeHTML(item.description)}</p>
            <p><strong>Location:</strong> ${escapeHTML(item.location)}</p>
            <p><strong>Contact:</strong> ${escapeHTML(item.contact)}</p>

            ${item.status === "Found" && token ? `
                <form id="claimForm">

                    <h3>Claim this item</h3>

                    <label>Explain how you can identify this item</label>

                    <textarea id="claimDescription" required
                        placeholder="Enter identifying details..."></textarea>

                    <button class="primary-btn full-btn" type="submit">
                        Submit Claim
                    </button>

                </form>
            ` : item.status === "Found" ? `
                <button class="primary-btn full-btn"
                    onclick="closeItemModal();showLogin()">
                    Login to Claim
                </button>
            ` : ""}

        </div>
    `;

    $("itemModal")?.classList.remove("hidden");

    $("claimForm")?.addEventListener("submit", async event => {
        event.preventDefault();

        const description = $("claimDescription").value.trim();

        try {
            const response = await fetch(`${API}/claims/submit`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },
                body: JSON.stringify({
                    item: id,
                    description
                })
            });

            const data = await response.json();

            if (!response.ok) {
                throw new Error(data.message || "Claim submission failed");
            }

            showToast("Claim submitted successfully");

            closeItemModal();

        } catch (error) {
            showToast(error.message);
        }
    });
}

function closeItemModal() {
    $("itemModal")?.classList.add("hidden");
}

/* REPORT ITEM */

function showReportForm() {
    if (!token) {
        showToast("Please login before reporting an item");
        showLogin();
        return;
    }

    hideSections();

    $("reportSection")?.classList.remove("hidden");

    $("reportForm")?.reset();
    $("imagePreview").innerHTML = "";

    $("mobileMenu")?.classList.remove("active");

    scrollToSection("reportSection");
}

function closeReportForm() {
    $("reportSection")?.classList.add("hidden");
}

/* MY CLAIMS */

async function showMyClaims() {
    updateNavigation();

    if (!token) {
        showLogin();
        return;
    }

    hideSections();

    $("myClaimsSection")?.classList.remove("hidden");

    $("myClaimsList").innerHTML =
        "<p>Loading your claims...</p>";

    $("mobileMenu")?.classList.remove("active");

    scrollToSection("myClaimsSection");

    try {
        const response = await fetch(`${API}/claims/my-claims`, {
            headers: {
                "Authorization": `Bearer ${token}`
            }
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load claims");
        }

        const claims = data.claims || [];

        $("pendingCount").textContent =
            claims.filter(c => c.status === "Pending").length;

        $("approvedCount").textContent =
            claims.filter(c => c.status === "Approved").length;

        $("rejectedCount").textContent =
            claims.filter(c => c.status === "Rejected").length;

        if (claims.length === 0) {
            $("myClaimsList").innerHTML =
                `<p class="empty-message">You have not submitted any claims yet.</p>`;
            return;
        }

        $("myClaimsList").innerHTML = claims.map(claim => `
            <div class="claim-card">

                <h3>${escapeHTML(claim.item?.itemName || "Item")}</h3>

                <p><strong>Your explanation:</strong>
                    ${escapeHTML(claim.description)}
                </p>

                <p><strong>Status:</strong>
                    ${escapeHTML(claim.status)}
                </p>

                <p><strong>Submitted:</strong>
                    ${new Date(claim.createdAt).toLocaleDateString()}
                </p>

            </div>
        `).join("");

    } catch (error) {
        $("myClaimsList").innerHTML =
            `<p class="empty-message">${escapeHTML(error.message)}</p>`;
    }
}

/* ADMIN DASHBOARD */

async function loadAdminClaims() {
    updateNavigation();

    const savedToken = localStorage.getItem("findexToken") || "";
    const savedUser = getSavedUser();

    if (!savedToken || !savedUser) {
        showToast("Please login first");
        showLogin();
        return;
    }

    if (
        String(savedUser.role || "").trim().toLowerCase() !== "admin"
    ) {
        showToast("Your account is not an admin");
        return;
    }

    token = savedToken;
    currentUser = savedUser;

    hideSections();

    $("adminSection")?.classList.remove("hidden");

    $("adminClaimsList").innerHTML =
        "<p>Loading claims...</p>";

    $("mobileMenu")?.classList.remove("active");

    scrollToSection("adminSection");

    try {
        const response = await fetch(`${API}/claims`, {
            method: "GET",
            headers: {
                "Authorization": `Bearer ${savedToken}`,
                "Content-Type": "application/json"
            }
        });

        const data = await response.json();

        console.log("Admin API response:", response.status, data);

        if (!response.ok) {
            throw new Error(data.message || `Server error: ${response.status}`);
        }

        const claims = data.claims || [];

        if (claims.length === 0) {
            $("adminClaimsList").innerHTML =
                `<p class="empty-message">No claims submitted yet.</p>`;
            return;
        }

        $("adminClaimsList").innerHTML = claims.map(claim => `
            <div class="claim-card">

                <h3>${escapeHTML(claim.item?.itemName || "Item")}</h3>

                <p><strong>Student:</strong>
                    ${escapeHTML(claim.claimantName)}
                </p>

                <p><strong>Email:</strong>
                    ${escapeHTML(claim.claimantEmail)}
                </p>

                <p><strong>Explanation:</strong>
                    ${escapeHTML(claim.description)}
                </p>

                <p><strong>Status:</strong>
                    ${escapeHTML(claim.status)}
                </p>

                ${claim.status === "Pending" ? `
                    <button class="approve-btn"
                        onclick="updateClaimStatus('${claim._id}', 'Approved')">
                        Approve
                    </button>

                    <button class="reject-btn"
                        onclick="updateClaimStatus('${claim._id}', 'Rejected')">
                        Reject
                    </button>
                ` : ""}

            </div>
        `).join("");

    } catch (error) {
        console.error("Admin dashboard error:", error);

        $("adminClaimsList").innerHTML =
            `<p class="empty-message">${escapeHTML(error.message)}</p>`;

        showToast(error.message);
    }
}

/* APPROVE OR REJECT CLAIM */

async function updateClaimStatus(id, status) {
    try {
        const response = await fetch(`${API}/claims/${id}/status`, {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to update claim");
        }

        showToast(`Claim ${status.toLowerCase()} successfully`);

        await loadAdminClaims();

    } catch (error) {
        showToast(error.message);
    }
}

/* AUTH FORM SUBMISSION */

$("authForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    const name = $("authName")?.value.trim();
    const email = $("authEmail").value.trim();
    const password = $("authPassword").value;

    if (authMode === "register" && !name) {
        showToast("Please enter your name");
        return;
    }

    const endpoint = authMode === "register" ? "register" : "login";

    const body = authMode === "register"
        ? { name, email, password }
        : { email, password };

    const submitButton = $("authSubmitBtn");

    submitButton.disabled = true;
    submitButton.textContent = "Please wait...";

    try {
        const response = await fetch(`${API}/auth/${endpoint}`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(body)
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Authentication failed");
        }

        if (authMode === "register") {
            showToast("Account created! Please login.");
            showLogin();
            return;
        }

        token = data.token;
        currentUser = data.user;

        localStorage.setItem("findexToken", token);

        localStorage.setItem(
            "findexUser",
            JSON.stringify(currentUser)
        );

        updateNavigation();

        closeAuth();

        showToast(`Welcome to FINDEX, ${currentUser.name}`);

        await loadItems();

        window.scrollTo({
            top: 0,
            behavior: "smooth"
        });

    } catch (error) {
        showToast(error.message);

    } finally {
        submitButton.disabled = false;

        submitButton.textContent =
            authMode === "register" ? "Create Account" : "Login";
    }
});

/* REPORT FORM SUBMISSION */

$("reportForm")?.addEventListener("submit", async event => {
    event.preventDefault();

    if (!token) {
        showLogin();
        return;
    }

    const formData = new FormData($("reportForm"));

    try {
        const response = await fetch(`${API}/items/report`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to report item");
        }

        showToast("Item reported successfully");

        closeReportForm();

        await loadItems();

        $("explore")?.scrollIntoView({
            behavior: "smooth"
        });

    } catch (error) {
        showToast(error.message);
    }
});

/* IMAGE PREVIEW */

$("image")?.addEventListener("change", event => {
    const file = event.target.files[0];
    const preview = $("imagePreview");

    if (!file || !preview) {
        if (preview) preview.innerHTML = "";
        return;
    }

    if (!file.type.startsWith("image/")) {
        showToast("Please select an image");

        event.target.value = "";
        preview.innerHTML = "";

        return;
    }

    preview.innerHTML = `
        <img src="${URL.createObjectURL(file)}" alt="Selected image">
    `;
});

/* INITIAL SETUP */

document.addEventListener("DOMContentLoaded", () => {
    updateNavigation();
    loadItems();
});
