
(function () {
    "use strict";

    let busy = false;
    let indicator = null;

    const state = {
        status: "checking",
        ageMinutes: null,
        lastChecked: null,
        latestSnapshot: null
    };

    window.IPOVerdictFreshness = state;

    const colors = {
        fresh: "#22c55e",
        delayed: "#eab308",
        stale: "#ef4444",
        offline: "#94a3b8",
        unknown: "#94a3b8"
    };

    function findIndicator() {

        if (indicator?.isConnected) return indicator;

        const header = document.querySelector("header");

        if (!header) return null;

        indicator = Array.from(
            header.querySelectorAll("span,div,small")
        ).find(el =>
            el.children.length === 0 &&
            /^(LIVE DATA|FRESH DATA|DELAYED DATA|STALE DATA|API OFFLINE|DATA UNKNOWN)$/i
                .test(el.textContent.trim())
        );

        return indicator;
    }

    function render(status, label, detail) {

        state.status = status;

        const el = findIndicator();

        if (!el) return;

        el.textContent = label;
        el.style.setProperty(
            "color", colors[status], "important"
        );

        el.title = detail;
        el.setAttribute("aria-label", label + ". " + detail);
    }

    function parseTimestamp(value) {

        if (typeof value !== "string") return NaN;

        let text = value.trim().replace(" ", "T");

        if (!/(Z|[+-]\d{2}:?\d{2})$/i.test(text)) {
            text += "Z";
        }

        return Date.parse(text);
    }

    async function check() {

        if (busy || document.hidden) return;

        busy = true;

        const controller = new AbortController();

        const timeout = setTimeout(
            () => controller.abort(), 15000
        );

        try {

            const response = await window.IPOVerdictSharedMarket.request(controller.signal);

            if (!response.ok) {
                throw new Error("HTTP " + response.status);
            }

            const data = await response.json();

            const rows = Array.isArray(data)
                ? data
                : data.ipos || data.data;

            if (!Array.isArray(rows)) {
                throw new Error("Invalid API response");
            }

            state.lastChecked = new Date().toISOString();

            const timestamps = rows.map(
                row => parseTimestamp(row.fetched_at)
            ).filter(
                value => Number.isFinite(value) &&
                value <= Date.now() + 60000
            );

            if (!timestamps.length) {

                state.ageMinutes = null;
                state.latestSnapshot = null;

                render(
                    "unknown",
                    "DATA UNKNOWN",
                    "No valid snapshot timestamp available"
                );

                return;
            }

            const latest = Math.max(...timestamps);

            const age = Math.max(
                0, (Date.now() - latest) / 60000
            );

            state.ageMinutes = Math.floor(age);
            state.latestSnapshot =
                new Date(latest).toISOString();

            const detail =
                "Newest stored snapshot: " +
                Math.floor(age) + " minutes ago. " +
                "Individual IPO records may be older.";

            if (age <= 35) {

                render("fresh", "FRESH DATA", detail);

            } else if (age <= 60) {

                render("delayed", "DELAYED DATA", detail);

            } else {

                render("stale", "STALE DATA", detail);
            }

        } catch (error) {

            render(
                "offline",
                "API OFFLINE",
                "Market API request failed: " + error.message
            );

        } finally {

            clearTimeout(timeout);
            busy = false;
        }
    }

    function start() {

        setTimeout(check, 2000);

        setInterval(check, 60000);

        document.addEventListener(
            "visibilitychange",
            () => {
                if (!document.hidden) check();
            }
        );

        window.addEventListener("online", check);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }

})();
