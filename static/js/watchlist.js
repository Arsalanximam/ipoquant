

// V7 PERSONAL RESEARCH WORKSPACE

(function () {

    const KEY = "ipo-verdict-research-v7";

    let records = [];

    try {

        const saved = JSON.parse(
            localStorage.getItem(KEY) || "[]"
        );

        if (Array.isArray(saved)) {
            records = saved.filter(row =>
                row &&
                typeof row.company === "string"
            );
        }

    } catch (error) {
        console.warn("Research storage unavailable", error);
    }

    function el(tag, text, cls) {

        const node = document.createElement(tag);

        if (text !== undefined) {
            node.textContent = String(text);
        }

        if (cls) node.className = cls;

        return node;
    }

    function save() {

        try {

            localStorage.setItem(
                KEY, JSON.stringify(records)
            );

            return true;

        } catch (error) {

            alert("Unable to save research locally.");
            return false;
        }
    }

    function addCompany(company) {

        company = String(company || "").trim();

        if (!company) return;

        if (!records.some(row =>
            row.company.toLowerCase() ===
            company.toLowerCase()
        )) {

            records.unshift({
                company,
                notes: "",
                status: "Not reviewed",
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
            });

            save();
        }

        render();
    }

    function render() {

        const root = document.getElementById(
            "iv7ResearchRecords"
        );

        if (!root) return;

        root.replaceChildren();

        const summary = el(
            "div", undefined, "iv7-watch-summary"
        );

        [
            ["Saved Companies", records.length],
            [
                "Reviewing",
                records.filter(
                    r => r.status === "Reviewing"
                ).length
            ],
            [
                "Reviewed",
                records.filter(
                    r => r.status === "Reviewed"
                ).length
            ]
        ].forEach(([label,value]) => {

            const card = el(
                "div", undefined, "iv7-watch-stat"
            );

            card.append(
                el("small", label),
                el("strong", value)
            );

            summary.appendChild(card);
        });

        root.appendChild(summary);

        if (!records.length) {

            root.appendChild(
                el("p", "No companies saved yet.")
            );

            return;
        }

        records.forEach(record => {

            const card = el(
                "details", undefined, "iv7-watch-card"
            );

            const title = el(
                "summary",
                record.company + " | " + record.status
            );

            const content = el("div");

            const status = el("select");

            [
                "Not reviewed",
                "Reviewing",
                "Reviewed"
            ].forEach(value => {

                const option = el("option", value);

                option.value = value;

                status.appendChild(option);
            });

            status.value = record.status;

            const notes = el("textarea");

            notes.placeholder =
                "Business observations, financial questions, " +
                "valuation notes and source references...";

            notes.value = record.notes || "";
            notes.rows = 5;
            notes.maxLength = 20000;

            const message = el("small");

            const actions = el(
                "div", undefined, "iv7-watch-actions"
            );

            const saveButton = el("button", "Save notes");
            const removeButton = el("button", "Remove");

            saveButton.type = "button";
            removeButton.type = "button";

            saveButton.onclick = () => {

                record.notes = notes.value;
                record.status = status.value;
                record.updated_at =
                    new Date().toISOString();

                if (save()) {

                    title.textContent =
                        record.company + " | " +
                        record.status;

                    message.textContent =
                        "Research notes saved.";

                    summary.children[1]
                        .querySelector("strong")
                        .textContent = records.filter(
                            r => r.status === "Reviewing"
                        ).length;

                    summary.children[2]
                        .querySelector("strong")
                        .textContent = records.filter(
                            r => r.status === "Reviewed"
                        ).length;
                }
            };

            removeButton.onclick = () => {

                if (!confirm(
                    "Remove " + record.company +
                    " and its research notes?"
                )) return;

                records = records.filter(
                    row => row !== record
                );

                save();
                render();
            };

            actions.append(
                saveButton, removeButton, message
            );

            content.append(
                el("small", "Research status"),
                status,
                notes,
                actions,
                el(
                    "small",
                    "Last saved: " +
                    new Date(
                        record.updated_at
                    ).toLocaleString()
                )
            );

            card.append(title, content);

            root.appendChild(card);
        });
    }

    function initialize() {

        if (document.getElementById(
            "iv7PersonalResearch"
        )) return;

        const panel = el("section");

        panel.id = "iv7PersonalResearch";

        panel.appendChild(
            el("h2", "My Research Workspace")
        );

        panel.appendChild(
            el(
                "p",
                "Save companies and organize your research. " +
                "Notes are stored locally in this browser."
            )
        );

        const toolbar = el(
            "div", undefined, "iv7-watch-actions"
        );

        const input = el("input");

        input.placeholder = "Enter company name";
        input.maxLength = 200;

        const add = el("button", "Add company");
        const exportButton = el("button", "Export research");

        add.type = "button";
        exportButton.type = "button";

        add.onclick = () => {

            addCompany(input.value);
            input.value = "";
        };

        input.addEventListener("keydown", event => {

            if (event.key === "Enter") {
                event.preventDefault();
                add.click();
            }
        });

        exportButton.onclick = () => {

            const blob = new Blob(
                [JSON.stringify(records, null, 2)],
                {type: "application/json"}
            );

            const url = URL.createObjectURL(blob);

            const link = el("a");

            link.href = url;
            link.download = "ipo-verdict-research.json";

            document.body.appendChild(link);
            link.click();
            link.remove();

            setTimeout(
                () => URL.revokeObjectURL(url), 1000
            );
        };

        toolbar.append(input, add, exportButton);

        const output = el("div");

        output.id = "iv7ResearchRecords";

        panel.append(toolbar, output);

        const historical = document.getElementById(
            "iv7HistoricalExplorer"
        );

        if (historical) {
            historical.before(panel);
        } else {

            const footer = document.querySelector("footer");

            if (footer) {
                footer.before(panel);
            } else {
                document.body.appendChild(panel);
            }
        }

        render();

        if (typeof renderResult === "function") {

            const original = renderResult;

            renderResult = function (...args) {

                const result = original.apply(this, args);

                const data = args[0] || {};

                const company = data.company;

                const root = document.getElementById(
                    "resultBox"
                );

                if (!root || !company) return result;

                root.querySelector(
                    ".iv7-save-company"
                )?.remove();

                const button = el(
                    "button",
                    "Save to Research",
                    "iv7-save-company"
                );

                button.type = "button";

                button.onclick = () => {

                    addCompany(company);

                    button.textContent =
                        "Saved to Research";
                };

                const hero = root.querySelector(
                    ".analysis-hero"
                );

                if (hero) {
                    hero.appendChild(button);
                } else {
                    root.prepend(button);
                }

                return result;
            };
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded", initialize
        );
    } else {
        initialize();
    }

})();
