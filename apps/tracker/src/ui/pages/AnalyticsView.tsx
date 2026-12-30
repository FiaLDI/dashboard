"use client";

import { useState, type CSSProperties } from "react";
import Link from "next/link";
import type {
  AnalyticsMonthRow,
  AnalyticsScreen,
} from "../../application/usecase/screen-models";
import { EmptyState } from "../states/ScreenStates";
import { chartMaxMinutes, planFactBarHeights } from "./board-navigation";
import { PageChrome } from "./PageChrome";

function MonthChart({ months }: { months: AnalyticsMonthRow[] }) {
  const max = chartMaxMinutes(months);
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const active =
    months.find((month) => `${month.year}-${month.month}` === activeKey) ?? null;

  return (
    <div className="card chart">
      <div className="between">
        <h2>По месяцам</h2>
        <div className="row legend">
          <i className="dot" style={{ "--c": "#e4eaf0" } as CSSProperties} />
          План
          <i className="dot" style={{ "--c": "#119c87" } as CSSProperties} />
          Факт
        </div>
      </div>
      <div className="bars analytics-month-bars">
        {months.map((month) => {
          const heights = planFactBarHeights(
            month.planMinutes,
            month.factMinutes,
            max,
          );
          const key = `${month.year}-${month.month}`;
          const numbers = `${month.label} · план ${month.planLabel}, факт ${month.factLabel}, бюджет ${month.budgetLabel}`;
          return (
            <Link
              key={key}
              href={`/calendar?date=${month.calendarDate}`}
              title={numbers}
              aria-label={numbers}
              onFocus={() => setActiveKey(key)}
              onMouseEnter={() => setActiveKey(key)}
            >
              <i className="plan" style={{ height: `${heights.plan}%` }} />
              <i className="fact" style={{ height: `${heights.fact}%` }} />
              <span>{month.label.slice(0, 3)}</span>
            </Link>
          );
        })}
      </div>
      <p className="chart-readout" aria-live="polite">
        {active
          ? `${active.label}: план ${active.planLabel}, факт ${active.factLabel} из бюджета ${active.budgetLabel}${active.overrun ? " · перерасход" : ""}`
          : "Наведите или сфокусируйте месяц, чтобы увидеть числа"}
      </p>
    </div>
  );
}

export function AnalyticsView({ data }: { data: AnalyticsScreen }) {
  return (
    <PageChrome title={data.title} subtitle={data.subtitle}>
      <div className="grid analytics-grid">
        <div className="card">
          <h2>Время по направлениям</h2>
          {data.directions.length === 0 ? (
            <EmptyState>{data.emptyDirections}</EmptyState>
          ) : (
            data.directions.map((direction) => (
              <div className="space" key={direction.skillId ?? "none"}>
                <div className="between" style={{ marginBottom: 7 }}>
                  <b>{direction.name}</b>
                  <small>
                    {direction.factLabel} / {direction.budgetLabel} ·{" "}
                    {direction.percentLabel}
                    {direction.overrun ? " · перерасход" : ""}
                  </small>
                </div>
                <p className="note">План {direction.planLabel}</p>
                <div className="track">
                  <i style={{ width: `${direction.barPercent}%` }} />
                </div>
              </div>
            ))
          )}
        </div>
        <div>
          <div className="card">
            <div className="between">
              <h2>Бюджет периода</h2>
              <strong>{data.budgetPercentLabel}</strong>
            </div>
            <div className="track">
              <i style={{ width: `${data.budgetBarPercent}%` }} />
            </div>
            <small>
              <b>{data.totalFactLabel}</b> из {data.totalBudgetLabel}
              {data.budgetOverrun ? " · перерасход" : ""}
            </small>
            <p className="note">План {data.totalPlanLabel}</p>
          </div>
          {data.months.length === 0 ? (
            <div className="card chart space">
              <h2>По месяцам</h2>
              <EmptyState>{data.emptyMonths}</EmptyState>
            </div>
          ) : (
            <div className="space">
              <MonthChart months={data.months} />
            </div>
          )}
          <div className="card space">
            <h2>Месяцы и бюджет</h2>
            {data.months.length === 0 ? (
              <EmptyState>{data.emptyMonths}</EmptyState>
            ) : (
              data.months.map((month) => (
                <div className="space" key={`${month.year}-${month.month}`}>
                  <div className="between">
                    <b>{month.label}</b>
                    <small>
                      {month.percentLabel}
                      {month.overrun ? " · перерасход" : ""}
                    </small>
                  </div>
                  <p className="note">
                    {month.factLabel} из {month.budgetLabel} · план{" "}
                    {month.planLabel}
                  </p>
                  <div className="track">
                    <i style={{ width: `${month.barPercent}%` }} />
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="card space">
            <h2>По неделям</h2>
            {data.weeks.length === 0 ? (
              <EmptyState>{data.emptyWeeks}</EmptyState>
            ) : (
              <div className="analytics-weeks">
                {data.weeks.map((week) => (
                  <div className="analytics-week" key={week.start}>
                    <span>{week.label}</span>
                    <small>
                      факт {week.factLabel} · план {week.planLabel}
                    </small>
                  </div>
                ))}
              </div>
            )}
          </div>
          <div className="card space">
            <h2>Выполнение задач</h2>
            <div className="metric">{data.completionLabel}</div>
            {data.completionStatus === "no_plan" ? (
              <small>По плановым минутам</small>
            ) : (
              <small>
                По плановым минутам · {data.completedMinutesLabel} из{" "}
                {data.plannedMinutesLabel} · закрыто {data.doneTaskCount} из{" "}
                {data.taskCount}
              </small>
            )}
          </div>
        </div>
      </div>
    </PageChrome>
  );
}
