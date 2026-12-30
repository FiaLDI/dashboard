"use client";

import { useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import type { OverviewScreen } from "../../application/usecase/screen-models";
import { EmptyState } from "../states/ScreenStates";
import { Icon } from "../svg/Icon";
import { MountainArt } from "../svg/MountainArt";
import { boardDateHref } from "./board-navigation";
import { DayTasksCard } from "./DayTasksCard";
import { PageChrome } from "./PageChrome";
import { PlanFactChart } from "./PlanFactChart";
import { TaskDialog } from "./TaskDialog";

export function OverviewView({ data }: { data: OverviewScreen }) {
  const router = useRouter();
  const [editorOpen, setEditorOpen] = useState(false);

  function selectDate(date: string) {
    router.push(boardDateHref("/", date));
  }

  return (
    <PageChrome
      title={data.title}
      subtitle={data.subtitle}
      actionLabel="Новая задача"
      onAction={() => setEditorOpen(true)}
    >
      <div className="grid overview-grid">
        <div className="card hero overview-hero">
          <MountainArt />
          <article>
            <div className="eyebrow">Цель на полгода</div>
            <div className="row grade">
              {data.startGradeLabel} <Icon name="arrow" /> {data.targetGradeLabel}
            </div>
            <small>{data.periodLabel}</small>
            <div className="between">
              <b>План по часам</b>
              <strong>{data.budgetPercentLabel}</strong>
            </div>
            <div className="track">
              <i style={{ width: `${data.budgetPercent}%` }} />
            </div>
            <small>
              <b>{data.budgetSpentLabel}</b> из {data.budgetTotalLabel}
              {data.budgetOverrun ? " · перерасход" : ""}
            </small>
          </article>
        </div>
        <PlanFactChart
          days={data.week}
          factLabel={data.weekFactLabel}
          planLabel={data.weekPlanLabel}
          onSelect={selectDate}
        />
        <DayTasksCard
          weekTitle={data.weekTitle}
          week={data.week}
          selectedDate={data.selectedDate}
          periodStartsOn={data.periodStartsOn}
          periodEndsOn={data.periodEndsOn}
          dayTasks={data.dayTasks}
          dayDoneCount={data.dayDoneCount}
          dayTaskCount={data.dayTaskCount}
          emptyDay={data.emptyDay}
          skills={data.listedSkills}
          onSelectDate={selectDate}
        />
        <div className="overview-side">
          <div className="card">
            <div className="between">
              <h2>Компетенции</h2>
              <small>Уровень / цель</small>
            </div>
            {data.skills.length === 0 ? (
              <EmptyState>{data.emptySkills}</EmptyState>
            ) : (
              data.skills.map((skill) => (
                <div
                  key={skill.id}
                  className="row skill"
                  style={{ "--c": skill.color } as CSSProperties}
                >
                  <span className="tile">
                    <Icon name={skill.icon} />
                  </span>
                  <div className="grow">
                    <div className="between">
                      <b>{skill.name}</b>
                      <small>
                        <b style={{ color: "var(--ink)" }}>{skill.currentScore}</b>{" "}
                        / {skill.targetScore}
                      </small>
                    </div>
                    <div className="track">
                      <i
                        style={{
                          width: `${Math.min(100, (skill.currentScore / skill.targetScore) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
          <div className="card space">
            <div className="between">
              <h2>Проверка знаний</h2>
            </div>
            {data.nearestAssessment ? (
              <>
                <p className="note">{data.nearestAssessment.prompt}</p>
                <small>{data.nearestAssessment.assessedOn}</small>
              </>
            ) : (
              <EmptyState>{data.emptyCheck}</EmptyState>
            )}
          </div>
        </div>
      </div>
      <TaskDialog
        key={editorOpen ? "new" : "closed"}
        open={editorOpen}
        task={null}
        skills={data.listedSkills}
        defaultPlannedOn={data.selectedDate}
        periodStartsOn={data.periodStartsOn}
        periodEndsOn={data.periodEndsOn}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          setEditorOpen(false);
          router.refresh();
        }}
        onChanged={() => router.refresh()}
      />
    </PageChrome>
  );
}
