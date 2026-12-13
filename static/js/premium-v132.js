
(function () {
    function start() {
        if (document.getElementById("iqSnapshotFooter")) return;

        const footer = document.createElement("div");
        footer.id = "iqSnapshotFooter";
        footer.textContent = "Published data; not a live feed.";

        document.body.appendChild(footer);

        function compactBanner() {
            document.querySelectorAll("body *").forEach(node => {
                if (node.children.length) return;

                const text = node.textContent.trim();

                if (
                    text.startsWith("Published market snapshot | Updated:") &&
                    text.endsWith("Not live")
                ) {
                    footer.textContent = text;
                    node.hidden = true;
                    node.style.setProperty("display", "none", "important");
                }
            });
        }

        compactBanner();

        fetch("/data/manifest.json", {cache:"no-cache"})
            .then(r => {
                if (!r.ok) throw new Error("Manifest unavailable");
                return r.json();
            })
            .then(data => {
                const date = new Date(data.exported_at);

                if (Number.isFinite(date.getTime())) {
                    footer.textContent =
                        "Data snapshot: " +
                        date.toLocaleString("en-IN", {
                            timeZone: "Asia/Kolkata"
                        }) +
                        " IST | Not live";
                }
            })
            .catch(() => {});

        setTimeout(compactBanner, 1500);
        setTimeout(compactBanner, 5000);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", start);
    } else {
        start();
    }
})();
