import ReactECharts from "echarts-for-react";
import type {MatchMomentumPoint} from "@/services/api";
import type {MatchEvent} from "@/services/api";


// Inline SVG icons encoded as data URIs so ECharts can render them via `symbol: image://`
const footballSvg = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>
    <circle cx='12' cy='12' r='10.5' fill='#ffffff' stroke='#0F172A' stroke-width='1.2'/>
    <polygon points='12,7.2 15.3,9.6 14.1,13.3 9.9,13.3 8.7,9.6' fill='#0F172A'/>
    <line x1='12' y1='7.2' x2='12' y2='2.2' stroke='#0F172A' stroke-width='1'/>
    <line x1='15.3' y1='9.6' x2='19.8' y2='7.7' stroke='#0F172A' stroke-width='1'/>
    <line x1='14.1' y1='13.3' x2='16.4' y2='18.2' stroke='#0F172A' stroke-width='1'/>
    <line x1='9.9' y1='13.3' x2='7.6' y2='18.2' stroke='#0F172A' stroke-width='1'/>
    <line x1='8.7' y1='9.6' x2='4.2' y2='7.7' stroke='#0F172A' stroke-width='1'/>
  </svg>`
);

const yellowCardSvg = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>
    <rect x='5' y='2' width='14' height='20' rx='2.5' fill='#FACC15' stroke='#92730B' stroke-width='1.2'/>
  </svg>`
);

const redCardSvg = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>
    <rect x='5' y='2' width='14' height='20' rx='2.5' fill='#EF4444' stroke='#7F1D1D' stroke-width='1.2'/>
  </svg>`
);

const substitutionSvg = encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'>
    <text x='12' y='18' font-size='18' text-anchor='middle'>🔁</text>
  </svg>`
);

const footballIcon = `image://data:image/svg+xml;utf8,${footballSvg}`;
const yellowCardIcon = `image://data:image/svg+xml;utf8,${yellowCardSvg}`;
const redCardIcon = `image://data:image/svg+xml;utf8,${redCardSvg}`;
const substitutionIcon = `image://data:image/svg+xml;utf8,${substitutionSvg}`;

export function MomentumChart({
  data,
  events,
}: {
  data: MatchMomentumPoint[];
  events: MatchEvent[];
}) {
  const minutes = data.map((d) => d.minute);

  const homeBars = data.map((d) => d.home_momentum);

  const awayBars = data.map((d) => -d.away_momentum);

  const curve = data.map(
    (d) => d.home_momentum - d.away_momentum
  );

  const eventMarkers = events.map((event: any) => {
    const isYellowCard =
      event.event_type === "Bad Behaviour" &&
      event.detail?.bad_behaviour?.card?.name === "Yellow Card";

    const isRedCard =
      event.event_type === "Bad Behaviour" &&
      event.detail?.bad_behaviour?.card?.name === "Red Card";

    let symbol: string = "circle";
    let symbolSize: number | number[] = 10;
    let color = "#94A3B8"; // default: neutral grey dot for anything unhandled

    let label = event.event_type;

    if (isYellowCard) {
      symbol = yellowCardIcon;
      symbolSize = [12, 17];
      label = "Yellow Card";
    } else if (isRedCard) {
      symbol = redCardIcon;
      symbolSize = [12, 17];
      label = "Red Card";
    } else if (event.event_type === "Shot") {
      // Mirrors the match-events list: Shot is rendered as a Goal
      symbol = footballIcon;
      symbolSize = [18, 18];
      label = "Goal";
    } else if (event.event_type === "Substitution") {
      symbol = substitutionIcon;
      symbolSize = [18, 18];
      label = "Substitution";
    }

    return {
      name: label,
      value: label,
      xAxis: event.minute,
      yAxis: 1.2,
      symbol,
      symbolSize,
      symbolOffset: [0, -8],
      itemStyle: {
        color,
      },
    };
  });


  const option = {
    backgroundColor: "transparent",
    animationDuration: 900,

    grid: {
      top: 55,
      left: 50,
      right: 20,
      bottom: 60,
    },

    tooltip: {
      trigger: "axis",
      backgroundColor: "#0B1220",
      borderColor: "#334155",
      textStyle: {
        color: "#F8FAFC",
      },

      formatter: (params: any) => {
        const i = params?.[0]?.dataIndex ?? 0;
        const p = data[i];

        if (!p) return "";

        const row = (k: string, v: string) =>
          `<div style="display:flex;justify-content:space-between;gap:16px">
            <span style="color:#94A3B8">${k}</span>
            <b>${v}</b>
          </div>`;

        return `
        <div style="min-width:200px;font-size:12px;line-height:1.6">
          <div style="font-weight:600;margin-bottom:6px">
            Minute ${p.minute}'
          </div>

          ${row(
            "Home Momentum",
            p.home_momentum.toFixed(2)
          )}

          ${row(
            "Away Momentum",
            p.away_momentum.toFixed(2)
          )}

          ${row(
            "Net Momentum",
            (p.home_momentum - p.away_momentum).toFixed(2)
          )}
        </div>
        `;
      },
    },

    legend: {
      bottom: 8,
      textStyle: {
        color: "#94A3B8",
      },

      data: [
        {
          name: "Home Momentum",
          icon: "roundRect",
        },
        {
          name: "Away Momentum",
          icon: "roundRect",
        },
        {
          name: "Momentum Curve",
          icon: "roundRect",
        },
      ],
    },

    xAxis: {
      type: "category",
      data: minutes,
      name: "Minute",
      nameLocation: "middle",
      nameGap: 28,
      nameTextStyle: {
        color: "#94A3B8",
      },

      axisLine: {
        lineStyle: {
          color: "#334155",
        },
      },

      axisLabel: {
        color: "#94A3B8",
        interval: 4,
      },

      splitLine: {
        show: false,
      },
    },

    yAxis: {
      type: "value",
      min: -1,
      max: 1.35,
      name: "Momentum",

      nameTextStyle: {
        color: "#94A3B8",
      },

      axisLine: {
        lineStyle: {
          color: "#334155",
        },
      },

      splitLine: {
        lineStyle: {
          color: "#1E293B",
          type: "dashed",
        },
      },

      axisLabel: {
        color: "#94A3B8",
      },
    },

    dataZoom: [
      {
        type: "inside",
        start: 0,
        end: 100,
      },

      {
        type: "slider",
        start: 0,
        end: 100,
        height: 16,
        bottom: 32,
        borderColor: "#334155",
        backgroundColor: "#0B1220",
        fillerColor: "rgba(56,189,248,0.15)",

        handleStyle: {
          color: "#38BDF8",
        },

        textStyle: {
          color: "#94A3B8",
        },
      },
    ],

    series: [
      {
        name: "Home Momentum",
        type: "bar",
        stack: "m",
        barCategoryGap: "20%",
        data: homeBars,

        itemStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,

            colorStops: [
              {
                offset: 0,
                color: "#38BDF8",
              },
              {
                offset: 1,
                color: "rgba(56,189,248,0.35)",
              },
            ],
          },

          borderRadius: [3, 3, 0, 0],
        },
      },

      {
        name: "Away Momentum",
        type: "bar",
        stack: "m",
        data: awayBars,

        itemStyle: {
          color: {
            type: "linear",
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,

            colorStops: [
              {
                offset: 0,
                color: "rgba(239,68,68,0.35)",
              },
              {
                offset: 1,
                color: "#EF4444",
              },
            ],
          },

          borderRadius: [0, 0, 3, 3],
        },
      },

      {
        name: "Momentum Curve",
        type: "line",
        smooth: 0.5,
        symbol: "none",
        data: curve,

        lineStyle: {
          color: "#F8FAFC",
          width: 2,
          shadowColor: "rgba(255,255,255,0.35)",
          shadowBlur: 8,
        },

        z: 5,
      },
      {
        type: "line",
        data: minutes.map(() => null),
        symbol: "none",

        markPoint: {
          symbolKeepAspect: true,
          label: {
            show: false,
          },
          data: eventMarkers,
        },

        silent: true,
        tooltip: {
          show: false,
        },
      },


      {
        name: "Zero Line",
        type: "line",
        data: minutes.map(() => 0),
        symbol: "none",

        lineStyle: {
          color: "#94A3B8",
          width: 1,
          type: "solid",
          opacity: 0.5,
        },

        tooltip: {
          show: false,
        },

        legendHoverLink: false,
        silent: true,
      },

      // EVENTS ON THE GRAPH
      {
        name: "Match Events",
        type: "scatter",
        data: eventMarkers,
        z: 10,
      },
    ],
  };

  return (
    <div className="glass-card rounded-2xl p-4 md:p-6">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-lg font-semibold">
          Match Momentum
        </h3>

        <div className="text-xs text-muted-foreground">
          Scroll to zoom · Drag to pan
        </div>
      </div>

      <ReactECharts
        option={option}
        style={{
          height: 460,
          width: "100%",
        }}
        notMerge
        lazyUpdate
      />
    </div>
  );
}