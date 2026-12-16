function renderHistoryCharts(history){

  const chart = document.getElementById("historyChart");
  const badge = document.getElementById("historyTrendBadge");
  const summary = document.getElementById("historySummary");
  const subChart = document.getElementById("subscriptionHistoryChart");

  if(!history){
    return;
  }

  // -------------------------------------------------------
  // GMP HISTORY
  // -------------------------------------------------------

  const gmpRows = (history.gmp_history || [])
    .filter(s =>
      s.value !== null &&
      s.value !== undefined &&
      Number.isFinite(Number(s.value))
    );

  const analytics = history.analytics || {};

  if(badge){
    badge.textContent =
      String(analytics.trend || "unknown")
        .replaceAll("_"," ")
        .toUpperCase();
  }

  if(summary){
    const current = analytics.current_gmp;
    const previous = analytics.previous_gmp;
    const high = analytics.highest_gmp;
    const low = analytics.lowest_gmp;
    const change = analytics.gmp_change;
    const totalChange = analytics.gmp_change_total;

    summary.innerHTML = `
      <div class="history-stat">
        <span>Current</span>
        <strong>${money(current)}</strong>
      </div>
      <div class="history-stat">
        <span>Previous</span>
        <strong>${money(previous)}</strong>
      </div>
      <div class="history-stat">
        <span>High</span>
        <strong>${money(high)}</strong>
      </div>
      <div class="history-stat">
        <span>Low</span>
        <strong>${money(low)}</strong>
      </div>
      <div class="history-stat">
        <span>Last Change</span>
        <strong class="${
          Number(change) > 0
            ? "history-up"
            : Number(change) < 0
              ? "history-down"
              : ""
        }">
          ${
            change === null || change === undefined
              ? "—"
              : `${Number(change) > 0 ? "+" : ""}₹${change}`
          }
        </strong>
      </div>
      <div class="history-stat">
        <span>Total Change</span>
        <strong class="${
          Number(totalChange) > 0
            ? "history-up"
            : Number(totalChange) < 0
              ? "history-down"
              : ""
        }">
          ${
            totalChange === null || totalChange === undefined
              ? "—"
              : `${Number(totalChange) > 0 ? "+" : ""}₹${totalChange}`
          }
        </strong>
      </div>
      <div class="history-stat">
        <span>Snapshots</span>
        <strong>${analytics.gmp_snapshot_count ?? gmpRows.length}</strong>
      </div>
    `;
  }

  if(chart){

    if(!gmpRows.length){

      chart.innerHTML =
        `<div class="empty">No GMP history available.</div>`;

    }else{

      const values =
        gmpRows.map(s => Number(s.value));

      const width = 900;
      const height = 250;
      const left = 52;
      const right = 20;
      const top = 18;
      const bottom = 34;

      const plotWidth =
        width - left - right;

      const plotHeight =
        height - top - bottom;

      const max =
        Math.max(...values, 1);

      const min =
        Math.min(...values, 0);

      const range =
        max - min || 1;

      const points =
        values.map((value,index) => ({
          x:
            left +
            (
              index /
              Math.max(values.length - 1,1)
            ) *
            plotWidth,

          y:
            top +
            (
              1 -
              (value - min) / range
            ) *
            plotHeight
        }));

      const line =
        points
          .map(p => `${p.x},${p.y}`)
          .join(" ");

      const area = [
        `${left},${height-bottom}`,
        ...points.map(
          p => `${p.x},${p.y}`
        ),
        `${left+plotWidth},${height-bottom}`
      ].join(" ");

      const grid =
        [0,.25,.5,.75,1]
          .map(level => {

            const y =
              top +
              level * plotHeight;

            const value =
              max -
              level * range;

            return `
              <line
                x1="${left}"
                y1="${y}"
                x2="${width-right}"
                y2="${y}"
                class="history-grid"
              />

              <text
                x="${left-8}"
                y="${y+4}"
                text-anchor="end"
                class="history-label"
              >
                ₹${Math.round(value)}
              </text>
            `;
          })
          .join("");

      const dots =
        points
          .map((point,index) => `
            <circle
              cx="${point.x}"
              cy="${point.y}"
              r="4"
              class="history-dot"
            >
              <title>
                ${formatDate(gmpRows[index].fetched_at)}
                · ₹${values[index]}
                ${
                  gmpRows[index].pct !== null &&
                  gmpRows[index].pct !== undefined
                    ? ` · ${gmpRows[index].pct}%`
                    : ""
                }
              </title>
            </circle>
          `)
          .join("");

      chart.innerHTML = `
        <svg
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="none"
        >
          ${grid}

          <polygon
            points="${area}"
            class="history-area"
          />

          <polyline
            points="${line}"
            class="history-line"
          />

          ${dots}
        </svg>
      `;
    }
  }

  // -------------------------------------------------------
  // SUBSCRIPTION HISTORY
  // -------------------------------------------------------

  if(subChart){

    const subRows =
      history.subscription_history || [];

    const series = [
      {
        key:"overall",
        label:"Overall",
        cls:"overall"
      },
      {
        key:"qib",
        label:"QIB",
        cls:"qib"
      },
      {
        key:"nii",
        label:"NII",
        cls:"nii"
      },
      {
        key:"ind",
        label:"IND",
        cls:"ind"
      },
      {
        key:"retail",
        label:"Retail",
        cls:"retail"
      }
    ];

    const availableSeries =
      series.filter(seriesItem =>
        subRows.some(row =>
          row[seriesItem.key] !== null &&
          row[seriesItem.key] !== undefined &&
          Number.isFinite(
            Number(row[seriesItem.key])
          )
        )
      );

    if(!subRows.length || !availableSeries.length){

      subChart.innerHTML =
        `<div class="empty">
          No subscription history available.
        </div>`;

    }else{

      const width = 900;
      const height = 250;
      const left = 52;
      const right = 20;
      const top = 18;
      const bottom = 34;

      const plotWidth =
        width - left - right;

      const plotHeight =
        height - top - bottom;

      const allValues = [];

      availableSeries.forEach(seriesItem => {
        subRows.forEach(row => {

          const value =
            row[seriesItem.key];

          if(
            value !== null &&
            value !== undefined &&
            Number.isFinite(Number(value))
          ){
            allValues.push(
              Number(value)
            );
          }

        });
      });

      const max =
        Math.max(...allValues, 1);

      const min = 0;

      const range =
        max - min || 1;

      const grid =
        [0,.25,.5,.75,1]
          .map(level => {

            const y =
              top +
              level * plotHeight;

            const value =
              max -
              level * range;

            return `
              <line
                x1="${left}"
                y1="${y}"
                x2="${width-right}"
                y2="${y}"
                class="history-grid"
              />

              <text
                x="${left-8}"
                y="${y+4}"
                text-anchor="end"
                class="history-label"
              >
                ${Number(value).toFixed(1)}x
              </text>
            `;
          })
          .join("");

      let lines = "";
      let dots = "";

      availableSeries.forEach(seriesItem => {

        const validIndexes =
          subRows
            .map((row,index) => ({
              row,
              index,
              value: row[seriesItem.key]
            }))
            .filter(item =>
              item.value !== null &&
              item.value !== undefined &&
              Number.isFinite(
                Number(item.value)
              )
            );

        if(!validIndexes.length){
          return;
        }

        const points =
          validIndexes.map((item,pointIndex) => ({
            x:
              left +
              (
                item.index /
                Math.max(subRows.length - 1,1)
              ) *
              plotWidth,

            y:
              top +
              (
                1 -
                (
                  Number(item.value) - min
                ) /
                range
              ) *
              plotHeight,

            item
          }));

        const line =
          points
            .map(point =>
              `${point.x},${point.y}`
            )
            .join(" ");

        lines += `
          <polyline
            points="${line}"
            class="sub-history-line ${seriesItem.cls}"
          />
        `;

        dots += points.map(point => `
          <circle
            cx="${point.x}"
            cy="${point.y}"
            r="4"
            class="sub-history-dot ${seriesItem.cls}"
          >
            <title>
              ${seriesItem.label}
              · ${point.item.value}x
              · ${formatDate(
                point.item.row.fetched_at
              )}
            </title>
          </circle>
        `).join("");
      });

      subChart.innerHTML = `
        <svg
          viewBox="0 0 ${width} ${height}"
          preserveAspectRatio="none"
        >
          ${grid}
          ${lines}
          ${dots}
        </svg>

        <div class="history-legend">
          ${availableSeries.map(seriesItem => `
            <span class="${seriesItem.cls}">
              <i></i>
              ${seriesItem.label}
            </span>
          `).join("")}
        </div>
      `;
    }
  }
}


