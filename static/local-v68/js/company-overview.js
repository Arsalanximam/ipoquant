
(function () {
    "use strict";

    function createTimeline(data) {

        const root = document.getElementById("resultBox");

        if (!root || !data) return;

        root.querySelector("#iv40Timeline")?.remove();

        const strip = root.querySelector(".ipo-info-strip");

        if (!strip) return;

        const section = document.createElement("section");

        section.id = "iv40Timeline";
        section.className = "iv40-timeline";

        const heading = document.createElement("h3");
        heading.textContent = "IPO Timeline";

        const track = document.createElement("div");
        track.className = "iv40-track";

        const dates = [
            ["Opening", data.open_date],
            ["Closing", data.close_date],
            ["Allotment", data.allotment_date],
            ["Listing", data.listing_date]
        ];

        dates.forEach(([label, value]) => {

            const step = document.createElement("div");
            step.className = "iv40-step";

            const title = document.createElement("small");
            title.textContent = label;

            const dot = document.createElement("i");

            const date = document.createElement("strong");

            date.textContent = value
                ? String(value)
                : "TBA";

            if (value) {
                const match = String(value).match(
                    /^(\d{4})-(\d{2})-(\d{2})$/
                );

                if (match) {
                    const parsed = new Date(
                        Number(match[1]),
                        Number(match[2])-1,
                        Number(match[3])
                    );

                    date.textContent =
                        parsed.toLocaleDateString("en-IN", {
                            day:"numeric",
                            month:"short",
                            year:"numeric"
                        });
                }
            }

            if (!value) {
                step.classList.add("pending");
            }

            step.append(title, dot, date);
            track.append(step);
        });

        section.append(heading, track);
        strip.after(section);
    }

    if (typeof renderResult !== "function") {
        console.warn("V40: Company renderer unavailable");
        return;
    }

    const original = renderResult;

    renderResult = function (...args) {

        const result = original.apply(this, args);

        try {
            createTimeline(args[0]);
        } catch (error) {
            console.warn("V40 timeline:", error);
        }

        return result;
    };

})();
