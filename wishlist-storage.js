(function () {
    function getAuthUser() {
        const raw = localStorage.getItem("authUser") || sessionStorage.getItem("authUser");

        if (!raw) {
            return null;
        }

        try {
            return JSON.parse(raw);
        } catch (error) {
            return null;
        }
    }

    function getStorageKey() {
        const authUser = getAuthUser();
        const userIdentifier =
            authUser &&
            typeof authUser.email === "string" &&
            authUser.email.trim()
                ? authUser.email.trim().toLowerCase()
                : "guest";

        return `wishlist:${userIdentifier}`;
    }

    function getItems() {
        const raw = localStorage.getItem(getStorageKey());

        if (!raw) {
            return [];
        }

        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }

    function setItems(items) {
        const normalizedItems = Array.isArray(items) ? items : [];
        localStorage.setItem(getStorageKey(), JSON.stringify(normalizedItems));
        updateBadge(normalizedItems.length);
        window.dispatchEvent(
            new CustomEvent("wishlist:changed", {
                detail: {
                    items: normalizedItems
                }
            })
        );
    }

    function hasItem(name) {
        return getItems().some((item) => item && item.name === name);
    }

    function addItem(item) {
        const items = getItems();
        const exists = items.some((entry) => entry && entry.name === item.name);

        if (exists) {
            return false;
        }

        items.push(item);
        setItems(items);
        return true;
    }

    function removeByIndex(index) {
        const items = getItems();

        if (index < 0 || index >= items.length) {
            return items;
        }

        items.splice(index, 1);
        setItems(items);
        return items;
    }

    function removeByName(name) {
        const items = getItems().filter((item) => item && item.name !== name);
        setItems(items);
        return items;
    }

    function updateBadge(count) {
        const badgeCount = typeof count === "number" ? count : getItems().length;
        document.querySelectorAll('a[href="wishlist.html"] span.absolute').forEach((badge) => {
            badge.textContent = badgeCount;
        });
    }

    window.WishlistStorage = {
        addItem,
        count: function () {
            return getItems().length;
        },
        getItems,
        getStorageKey,
        hasItem,
        removeByIndex,
        removeByName,
        setItems,
        updateBadge
    };
})();
