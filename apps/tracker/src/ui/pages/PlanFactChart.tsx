"use client";

import { useState, type CSSProperties } from "react";
import type { BoardDay } from "../../application/usecase/load-board";
import { formatHoursMinutes } from "../../domain/minutes";
import { chartMaxMinutes, planFactBarHeights } from "./board-navigation";

export function PlanFactChart({
  days,
  factLabel,
  planLabel,
  onSelect,
}: {
  days: BoardDay[];
  factLabel: string;
  planLabel: string;
  onSelect: (date: string) => void;
}) {
  const max = chartMaxMinutes(days);
  const [activeDate, setActiveDate] = useState<string | null>(null);
  const active = days.find((day) => day.date === activeDate) ?? null;

  return (
    <div className="card chart overview-chart">
      <div className="between">
        <h2>За неделю</h2>
        <div className="row legend">
          <i className="dot" style={{ "--c": "#e4eaf0" } as CSSProperties} />
          План
          <i className="dot" style={{ "--c": "#119c87" } as CSSProperties} />
          Факт
        </div>
      </div>
      <div style={{ marginTop: 7 }}>
        <b className="big">{factLabel}</b> <small>из {planLabel}</small>
      </div>
      <div className="bars">
        {days.map((day) => {
          const heights = planFactBarHeights(
            day.planMinutes,
            day.factMinutes,
            max,
          );
          const numbers = `${day.weekday} · план ${formatHoursMinutes(day.planMinutes)}, факт ${formatHoursMinutes(day.factMinutes)}`;
          return (
            <button
              key={day.date}
              type="button"
              title={numbers}
              aria-label={numbers}
              disabled={!day.inPeriod}
              onClick={() => {
                setActiveDate(day.date);
                onSelect(day.date);
              }}
              onFocus={() => setActiveDate(day.date)}
              onMouseEnter={() => setActiveDate(day.date)}
            >
              <i className="plan" style={{ height: `${heights.plan}%` }} />
              <i className="fact" style={{ height: `${heights.fact}%` }} />
              <i
                className="plan-mark"
                style={{ bottom: `${heights.planMark}%` }}
                aria-hidden="true"
              />
              <span
                style={
                  day.selected
                    ? { color: "#07816d", fontWeight: "bold" }
                    : undefined
                }
              >
                {day.weekday}
              </span>
            </button>
          );
        })}
      </div>
      <p className="chart-readout" aria-live="polite">
        {active
          ? `${active.weekday}: план ${formatHoursMinutes(active.planMinutes)}, факт ${formatHoursMinutes(active.factMinutes)}`
          : "Наведите, нажмите или сфокусируйте столбец, чтобы увидеть числа"}
      </p>
    </div>
  );
}
