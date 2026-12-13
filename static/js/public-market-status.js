
(function () {
    "use strict";

    if (window.IPOQuantPublicStatus) return;
    window.IPOQuantPublicStatus = true;

    const state = {
        publishedAt: null,
        available: false
    };

    function formatAge(value) {
        const timestamp = Date.parse(value);

        if (!Number.isFinite(timestamp)) {
            return "Unknown";
        }

        const minutes = Math.floor(
            (Date.now() - timestamp) / 60000
        );

        if (minutes < 0) return "Timestamp unverified";
        if (minutes < 1) return "Less than a minute";
        if (minutes < 60) return minutes + " min ago";

        const hours = Math.floor(minutes / 60);

        if (hours < 24) {
            return hours + "h " + (minutes % 60) + "m ago";
        }

        return Math.floor(hours / 24) + " days ago";
    }

    function formatIST(value) {
        const date = new Date(value);

        if (!Number.isFinite(date.getTime())) {
            return "Unavailable";
        }

        return new Intl.DateTimeFormat("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true
        }).format(date) + " IST";
    }

    function updateStatus() {
        const clock = document.getElementById("iqMarketClock");
        const age = document.getElementById("iqSnapshotAge");
        const published = document.getElementById("iqPublishedAt");

        if (clock) clock.textContent = formatIST(Date.now());

        if (age) {
            age.textContent = state.available
                ? formatAge(state.publishedAt)
                : "Unavailable";
        }

        if (published) {
            published.textContent = state.available
                ? formatIST(state.publishedAt)
                : "Unavailable";
        }
    }

    function createStatus() {
        if (document.getElementById("iqPublicStatus")) return;

        const panel = document.createElement("section");
        panel.id = "iqPublicStatus";

        panel.innerHTML = `
            <div class="iq-status-heading">
                <span class="iq-status-dot"></span>
                <strong>Published Research Snapshot</strong>
                <span class="iq-status-mode">Not live</span>
            </div>

            <div class="iq-status-grid">
                <div>
                    <small>India time</small>
                    <strong id="iqMarketClock">--</strong>
                </div>

                <div>
                    <small>Snapshot published</small>
                    <strong id="iqPublishedAt">--</strong>
                </div>

                <div>
                    <small>Snapshot age</small>
                    <strong id="iqSnapshotAge">--</strong>
                </div>

                <div>
                    <small>Automatic updates</small>
                    <strong>Paused</strong>
                </div>
            </div>

            <div class="iq-status-note">
                IPO dates and market figures reflect published
                snapshots. Scheduled stages are not confirmation
                of exchange events.
            </div>
        `;

        document.body.prepend(panel);
        updateStatus();
    }

    async function initialize() {
        createStatus();

        try {
            const response = await fetch(
                "/data/manifest.json",
                {cache: "no-cache"}
            );

            if (!response.ok) throw new Error("Unavailable");

            const manifest = await response.json();

            state.publishedAt = manifest.exported_at || null;
            state.available = Number.isFinite(
                Date.parse(state.publishedAt)
            );

        } catch (error) {
            state.available = false;
        }

        updateStatus();

        setInterval(function () {
            if (!document.hidden) updateStatus();
        }, 60000);

        document.addEventListener(
            "visibilitychange",
            updateStatus
        );
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initialize,
            {once: true}
        );
    } else {
        initialize();
    }
})();
