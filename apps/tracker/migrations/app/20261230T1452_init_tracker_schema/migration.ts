#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/5ccf07d869a91945e0d85425515cf606516532d8caa2bb1d3240764364664431/contract';
import endContract from '../../snapshots/5ccf07d869a91945e0d85425515cf606516532d8caa2bb1d3240764364664431/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  lit,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<never, End> {
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createSchema({ schema: 'public' }),
      this.createTable({
        schema: 'public',
        table: 'assessment',
        columns: [
          col('assessedOn', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('evidence', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('kind', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('outcome', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('prompt', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('taskId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'assessment_kind_check_9b8e1292',
            sql`"kind" IN ('question', 'experiment')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'assessment_result',
        columns: [
          col('assessmentId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('score', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('skillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('assessment_result_score_range_dda75186', sql`score >= 1 AND score <= 7`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'plan',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('endsOn', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('startGrade', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('startsOn', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('targetGrade', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('timeZone', 'text', {
            notNull: true,
            default: lit('Europe/Moscow'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('totalBudgetMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('plan_budget_non_negative_ff1190ac', sql`"totalBudgetMinutes" >= 0`),
          checkExpression('plan_period_order_269c72b7', sql`"startsOn" <= "endsOn"`),
          checkExpression(
            'plan_startGrade_check_73bb9b87',
            sql`"startGrade" IN ('junior', 'junior_plus', 'middle_minus', 'middle', 'middle_plus', 'senior', 'staff')`,
          ),
          checkExpression(
            'plan_targetGrade_check_0f2ab5b2',
            sql`"targetGrade" IN ('junior', 'junior_plus', 'middle_minus', 'middle', 'middle_plus', 'senior', 'staff')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'plan_day',
        columns: [
          col('date', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('planId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'plan_month_budget',
        columns: [
          col('budgetMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('month', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('planId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('year', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression(
            'plan_month_budget_month_range_f19edd4f',
            sql`month >= 1 AND month <= 12`,
          ),
          checkExpression('plan_month_budget_non_negative_80207163', sql`"budgetMinutes" >= 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'pull_request',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('number', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('owner', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('repo', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('taskId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('title', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('url', 'text', { codecRef: { codecId: 'pg/text@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('pull_request_number_positive_77f13beb', sql`number > 0`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'skill',
        columns: [
          col('budgetMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('planId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('startScore', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('targetScore', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('skill_budget_non_negative_80207163', sql`"budgetMinutes" >= 0`),
          checkExpression(
            'skill_start_score_range_a9b72042',
            sql`"startScore" >= 1 AND "startScore" <= 7`,
          ),
          checkExpression(
            'skill_target_score_range_428b8fe3',
            sql`"targetScore" >= 1 AND "targetScore" <= 7`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'task',
        columns: [
          col('acceptanceCriteria', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('description', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('estimateMinutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('key', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('notes', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('planDayId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('primarySkillId', 'uuid', { codecRef: { codecId: 'pg/uuid@1' } }),
          col('result', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('status', 'text', {
            notNull: true,
            default: lit('planned'),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('title', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('task_estimate_positive_7449633f', sql`"estimateMinutes" > 0`),
          checkExpression('task_key_format_10631ec4', sql`key ~ '^DEV-[0-9]+$'`),
          checkExpression(
            'task_status_check_106d8935',
            sql`"status" IN ('planned', 'in_progress', 'done')`,
          ),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'task_key_counter',
        columns: [
          col('id', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('nextValue', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('task_key_counter_positive_bbe83fe1', sql`"nextValue" >= 1`),
        ],
      }),
      this.createTable({
        schema: 'public',
        table: 'task_skill',
        columns: [
          col('skillId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('taskId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
        ],
        constraints: [primaryKey(['taskId', 'skillId'])],
      }),
      this.createTable({
        schema: 'public',
        table: 'worklog',
        columns: [
          col('comment', 'text', {
            notNull: true,
            default: lit(''),
            codecRef: { codecId: 'pg/text@1' },
          }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('minutes', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('taskId', 'uuid', { notNull: true, codecRef: { codecId: 'pg/uuid@1' } }),
          col('updatedAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('workedOn', 'date', { notNull: true, codecRef: { codecId: 'pg/date-string@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('worklog_minutes_positive_f1e39f32', sql`minutes > 0`),
        ],
      }),
      this.addUnique({
        schema: 'public',
        table: 'assessment_result',
        constraint: 'assessment_result_assessmentId_skillId_key',
        columns: ['assessmentId', 'skillId'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'plan_day',
        constraint: 'plan_day_planId_date_key',
        columns: ['planId', 'date'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'plan_month_budget',
        constraint: 'plan_month_budget_planId_year_month_key',
        columns: ['planId', 'year', 'month'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'pull_request',
        constraint: 'pull_request_owner_repo_number_key',
        columns: ['owner', 'repo', 'number'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'skill',
        constraint: 'skill_planId_name_key',
        columns: ['planId', 'name'],
      }),
      this.addUnique({
        schema: 'public',
        table: 'task',
        constraint: 'task_key_key',
        columns: ['key'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assessment',
        index: 'assessment_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assessment_result',
        index: 'assessment_result_assessmentId_idx_1fe05216',
        columns: ['assessmentId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'assessment_result',
        index: 'assessment_result_skillId_idx_6e19993d',
        columns: ['skillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'plan_day',
        index: 'plan_day_planId_idx_5b32079a',
        columns: ['planId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'plan_month_budget',
        index: 'plan_month_budget_planId_idx_5b32079a',
        columns: ['planId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'pull_request',
        index: 'pull_request_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'skill',
        index: 'skill_planId_idx_5b32079a',
        columns: ['planId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'task',
        index: 'task_planDayId_idx_2b83cf1a',
        columns: ['planDayId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'task',
        index: 'task_primarySkillId_idx_d7947513',
        columns: ['primarySkillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'task_skill',
        index: 'task_skill_skillId_idx_6e19993d',
        columns: ['skillId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'task_skill',
        index: 'task_skill_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.createIndex({
        schema: 'public',
        table: 'worklog',
        index: 'worklog_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assessment',
        foreignKey: {
          name: 'assessment_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'task', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assessment_result',
        foreignKey: {
          name: 'assessment_result_assessmentId_fkey',
          columns: ['assessmentId'],
          references: { schema: 'public', table: 'assessment', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'assessment_result',
        foreignKey: {
          name: 'assessment_result_skillId_fkey',
          columns: ['skillId'],
          references: { schema: 'public', table: 'skill', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'plan_day',
        foreignKey: {
          name: 'plan_day_planId_fkey',
          columns: ['planId'],
          references: { schema: 'public', table: 'plan', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'plan_month_budget',
        foreignKey: {
          name: 'plan_month_budget_planId_fkey',
          columns: ['planId'],
          references: { schema: 'public', table: 'plan', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'pull_request',
        foreignKey: {
          name: 'pull_request_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'task', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'skill',
        foreignKey: {
          name: 'skill_planId_fkey',
          columns: ['planId'],
          references: { schema: 'public', table: 'plan', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'task',
        foreignKey: {
          name: 'task_planDayId_fkey',
          columns: ['planDayId'],
          references: { schema: 'public', table: 'plan_day', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'task',
        foreignKey: {
          name: 'task_primarySkillId_fkey',
          columns: ['primarySkillId'],
          references: { schema: 'public', table: 'skill', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'task_skill',
        foreignKey: {
          name: 'task_skill_skillId_fkey',
          columns: ['skillId'],
          references: { schema: 'public', table: 'skill', columns: ['id'] },
          onDelete: 'restrict',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'task_skill',
        foreignKey: {
          name: 'task_skill_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'task', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'worklog',
        foreignKey: {
          name: 'worklog_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'task', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
