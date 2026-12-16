
(function () {
    "use strict";

    const events = [
        ["open_date", "Opening", "#34d399"],
        ["close_date", "Closing", "#f5b942"],
        ["allotment_date", "Allotment", "#60a5fa"],
        ["listing_date", "Listing", "#c084fc"]
    ];

    let records = [];
    let selected = new Date();
    selected.setDate(1);
    let filter = "all";

    function dateKey(value) {
        if (!value) return null;

        const text = String(value).trim();
        const iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);

        if (iso) return iso[0];

        const d = typeof parseIPODate === "function"
            ? parseIPODate(value, false)
            : new Date(value);

        if (!(d instanceof Date) || isNaN(d.getTime())) {
            return null;
        }

        return [
            d.getFullYear(),
            String(d.getMonth()+1).padStart(2,"0"),
            String(d.getDate()).padStart(2,"0")
        ].join("-");
    }

    function element(tag, text, cls) {
        const el = document.createElement(tag);
        if (text !== undefined) el.textContent = text;
        if (cls) el.className = cls;
        return el;
    }

    function initialize() {

        if (document.getElementById("ivCalendar")) return;

        const wrap = document.querySelector(".wrap");
        const market = document.getElementById("currentGmpTableView");

        if (!wrap || !market) return;

        const card = element("section", undefined, "ivCalendar");
        card.id = "ivCalendar";
        card.hidden = true;

        const header = element("div", undefined, "ivCalendarHeader");
        const title = element("h2", "IPO Calendar");
        const controls = element("div", undefined, "ivCalendarControls");

        const previous = element("button", "<");
        const next = element("button", ">");
        const today = element("button", "Today");
        const month = element("strong");

        const select = element("select");

        [["all","All events"], ...events.map(e => [e[0],e[1]])]
            .forEach(([value,label]) => {
                const option = element("option",label);
                option.value = value;
                select.appendChild(option);
            });

        controls.append(previous, month, next, today, select);
        header.append(title, controls);

        const legend = element("div", undefined, "ivCalendarLegend");

        events.forEach(e => {
            const label = element("span", e[1]);
            label.style.color = e[2];
            legend.appendChild(label);
        });

        const status = element("div", "", "ivCalendarStatus");
        const grid = element("div", undefined, "ivCalendarGrid");
        const agenda = element("div", undefined, "ivCalendarAgenda");

        card.append(header,legend,status,grid,agenda);

        const marketCard = market.closest(".card");

        if (!marketCard) return;

        marketCard.after(card);

        const toggle = element("button","Calendar","ivCalendarToggle");

        const toolbar = document.getElementById("iv7MarketToolbar");

        if (toolbar) toolbar.appendChild(toggle);
        else marketCard.before(toggle);

        function render() {

            grid.replaceChildren();
            agenda.replaceChildren();

            month.textContent = selected.toLocaleDateString(
                "en-IN",
                {month:"long",year:"numeric"}
            );

            const year = selected.getFullYear();
            const m = selected.getMonth();

            const first = new Date(year,m,1).getDay();
            const count = new Date(year,m+1,0).getDate();

            const all = [];

            records.forEach(record => {
                events.forEach(([field,label,color]) => {

                    if (filter !== "all" && field !== filter) return;

                    const date = dateKey(record[field]);

                    if (date) all.push({
                        date,label,color,
                        company: typeof currentGmpDisplayName === "function"
                            ? currentGmpDisplayName(record.company)
                            : record.company
                    });
                });
            });

            ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"]
                .forEach(day => grid.appendChild(
                    element("div",day,"ivCalendarWeekday")
                ));

            for(let i=0;i<first;i++){
                grid.appendChild(element("div","","ivCalendarEmpty"));
            }

            for(let day=1;day<=count;day++){

                const key = [
                    year,
                    String(m+1).padStart(2,"0"),
                    String(day).padStart(2,"0")
                ].join("-");

                const cell = element("div",undefined,"ivCalendarDay");
                cell.appendChild(element("strong",String(day)));

                const matching = all.filter(e => e.date === key);

                matching.forEach(e => {

                    const item = element(
                        "div",
                        e.company + " - " + e.label,
                        "ivCalendarEvent"
                    );

                    item.style.borderLeftColor = e.color;
                    item.title = item.textContent;
                    cell.appendChild(item);

                    const row = element(
                        "div",
                        day + " " + month.textContent + " | "
                        + e.company + " | " + e.label,
                        "ivCalendarAgendaRow"
                    );

                    row.style.borderLeftColor = e.color;
                    agenda.appendChild(row);
                });

                grid.appendChild(cell);
            }

            if (!agenda.children.length) {
                agenda.appendChild(element(
                    "p","No matching events in available data."
                ));
            }
        }

        async function load() {

            status.textContent = "Loading calendar data...";

            try {
                const response = await fetch(
                    "/api/ipos",
                    {cache:"no-store"}
                );

                if (!response.ok) {
                    throw new Error("HTTP " + response.status);
                }

                const data = await response.json();

                const rows = Array.isArray(data)
                    ? data
                    : data.ipos || data.items || data.data;

                if (!Array.isArray(rows)) {
                    throw new Error("Unexpected IPO response format");
                }

                const unique = new Map();

                rows.forEach(row => {
                    if (!row.company) return;

                    const key = String(
                        row.normalized_name || row.company
                    ).toLowerCase();

                    const previous = unique.get(key);

                    if (!previous ||
                        String(row.fetched_at || "") >
                        String(previous.fetched_at || "")) {
                        unique.set(key,row);
                    }
                });

                records = [...unique.values()];

                status.textContent =
                    records.length + " tracked companies";

                render();

            } catch(error) {
                status.textContent =
                    "Calendar unavailable: " + error.message;
            }
        }

        previous.onclick = () => {
            selected.setMonth(selected.getMonth()-1);
            render();
        };

        next.onclick = () => {
            selected.setMonth(selected.getMonth()+1);
            render();
        };

        today.onclick = () => {
            selected = new Date();
            selected.setDate(1);
            render();
        };

        select.onchange = () => {
            filter = select.value;
            render();
        };

        toggle.onclick = () => {
            card.hidden = !card.hidden;
            toggle.textContent = card.hidden
                ? "Calendar" : "Close calendar";

            if (!card.hidden) {
                load();
                card.scrollIntoView({
                    behavior:"smooth",
                    block:"start"
                });
            }
        };

    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded",initialize);
    } else {
        initialize();
    }

    setTimeout(initialize,1500);

})();
