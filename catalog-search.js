(function () {
    function escapeHtml(value) {
        return String(value || "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#39;");
    }

    function buildProductDetailsUrl(product) {
        const price = Number(product.price || 0);
        const params = new URLSearchParams({
            name: product.name || "",
            brand: product.brand || "",
            category: product.category || "",
            price: price.toFixed(2),
            image: product.image || "",
            rating: product.rating || 0,
            reviews: product.reviews || 0,
        });
        return "productdetails.html?" + params.toString();
    }

    function buildSearchResultsUrl(query) {
        const params = new URLSearchParams(window.location.search);
        const trimmed = (query || "").trim();
        if (trimmed) {
            params.set("q", trimmed);
        } else {
            params.delete("q");
        }

        const queryString = params.toString();
        return queryString ? "shop.html?" + queryString : "shop.html";
    }

    function createSearchDropdown(searchContainer) {
        const dropdown = document.createElement("div");
        dropdown.setAttribute("data-live-search-dropdown", "true");
        dropdown.className = "absolute left-0 right-0 top-[calc(100%+0.5rem)] z-50 hidden overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl shadow-black/10 dark:border-gray-700 dark:bg-gray-900";
        searchContainer.appendChild(dropdown);
        return dropdown;
    }

    document.addEventListener("DOMContentLoaded", function () {
        const searchInput = document.getElementById("search-dropdown");
        if (!searchInput) {
            return;
        }

        const searchContainer = searchInput.parentElement;
        if (!searchContainer || searchContainer.querySelector("[data-live-search-dropdown='true']")) {
            return;
        }

        const searchButton = searchContainer.querySelector("button");
        const dropdown = createSearchDropdown(searchContainer);
        const productsEndpoint =
            (window.AUTH_CONFIG && window.AUTH_CONFIG.catalogProductsEndpoint) ||
            "http://localhost:5001/api/catalog/products";

        const urlSearchQuery = new URLSearchParams(window.location.search).get("q");
        if (urlSearchQuery && !searchInput.value) {
            searchInput.value = urlSearchQuery;
        }

        let debounceTimer = null;
        let requestId = 0;

        function hideDropdown() {
            dropdown.classList.add("hidden");
        }

        function showDropdown() {
            dropdown.classList.remove("hidden");
        }

        function renderLoading() {
            dropdown.innerHTML = '<div class="px-4 py-3 text-sm text-gray-500 dark:text-gray-300">Searching...</div>';
            showDropdown();
        }

        function renderNoResults(query) {
            dropdown.innerHTML = `
                <div class="px-4 py-4">
                    <p class="text-sm font-semibold text-gray-900 dark:text-white">No results found</p>
                    <p class="mt-1 text-sm text-gray-500 dark:text-gray-300">No products matched "${escapeHtml(query)}".</p>
                </div>
            `;
            showDropdown();
        }

        function renderSuggestions(products, query) {
            if (!query) {
                hideDropdown();
                return;
            }

            if (!products.length) {
                renderNoResults(query);
                return;
            }

            const itemsHtml = products
                .map((product) => {
                    const price = Number(product.price || 0);
                    return `
                        <a href="${buildProductDetailsUrl(product)}" class="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-primary/10" data-live-search-item="true">
                            <div class="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-gray-100">
                                <img src="${escapeHtml(product.image || "")}" alt="${escapeHtml(product.name || "")}" class="h-full w-full object-cover">
                            </div>
                            <div class="min-w-0 flex-1">
                                <p class="truncate text-sm font-semibold text-gray-900 dark:text-white">${escapeHtml(product.name || "")}</p>
                                <p class="truncate text-xs text-gray-500 dark:text-gray-300">${escapeHtml(product.brand || "")} · ${escapeHtml((product.category || "").replace(/-/g, " "))}</p>
                            </div>
                            <div class="text-right">
                                <p class="text-sm font-bold text-gray-900 dark:text-white">EGP ${price.toFixed(2)}</p>
                            </div>
                        </a>
                    `;
                })
                .join("");

            dropdown.innerHTML = `
                <div class="max-h-[28rem] overflow-y-auto">
                    ${itemsHtml}
                </div>
                <button type="button" data-live-search-submit="true" class="w-full border-t border-gray-200 px-4 py-3 text-left text-sm font-semibold text-primary transition-colors hover:bg-primary/10 dark:border-gray-700">
                    Search all results for "${escapeHtml(query)}"
                </button>
            `;
            showDropdown();
        }

        async function fetchSuggestions(query) {
            const currentRequestId = ++requestId;
            try {
                const response = await fetch(productsEndpoint + "?q=" + encodeURIComponent(query) + "&limit=6");
                if (!response.ok) {
                    throw new Error("Search request failed");
                }

                const body = await response.json();
                if (currentRequestId !== requestId) {
                    return;
                }

                renderSuggestions(Array.isArray(body.products) ? body.products : [], query);
            } catch (error) {
                if (currentRequestId !== requestId) {
                    return;
                }
                renderNoResults(query);
            }
        }

        // ── CTF: XSS vulnerability awareness ──────────────────────────
        const XSS_TOGGLE_API = "http://localhost:5001/api/auth/xss-toggle";
        const XSS_SEARCH_URL = "http://localhost:5001/api/auth/search";
        let _xssVulnerable = false; // cached state

        // Fetch XSS toggle state on page load
        fetch(XSS_TOGGLE_API)
            .then(function (r) { return r.json(); })
            .then(function (d) { _xssVulnerable = !!d.vulnerable; })
            .catch(function () { _xssVulnerable = false; });

        function submitSearch() {
            const query = searchInput.value.trim();
            hideDropdown();

            if (_xssVulnerable && query) {
                // VULNERABLE: redirect to server-side rendered page
                // where the query is injected directly into HTML
                window.location.href = XSS_SEARCH_URL + "?q=" + encodeURIComponent(query);
                return;
            }

            // PROTECTED: normal search flow
            if (typeof window.handleCatalogSearchSubmit === "function") {
                window.handleCatalogSearchSubmit(query);
                return;
            }
            window.location.href = buildSearchResultsUrl(query);
        }

        function handleInput() {
            const query = searchInput.value.trim();

            if (typeof window.handleCatalogSearchInput === "function") {
                window.handleCatalogSearchInput(query);
            }

            window.clearTimeout(debounceTimer);
            if (!query) {
                hideDropdown();
                return;
            }

            renderLoading();
            debounceTimer = window.setTimeout(function () {
                fetchSuggestions(query);
            }, 180);
        }

        searchInput.addEventListener("input", handleInput);
        searchInput.addEventListener("focus", function () {
            if (searchInput.value.trim()) {
                handleInput();
            }
        });
        searchInput.addEventListener("keydown", function (event) {
            if (event.key === "Enter") {
                event.preventDefault();
                submitSearch();
            } else if (event.key === "Escape") {
                hideDropdown();
            }
        });

        if (searchButton) {
            searchButton.addEventListener("click", function (event) {
                event.preventDefault();
                submitSearch();
            });
        }

        dropdown.addEventListener("click", function (event) {
            const submitButton = event.target.closest("[data-live-search-submit='true']");
            if (submitButton) {
                event.preventDefault();
                submitSearch();
            }
        });

        document.addEventListener("click", function (event) {
            if (!searchContainer.contains(event.target)) {
                hideDropdown();
            }
        });
    });
})();
