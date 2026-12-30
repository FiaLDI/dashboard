#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/4bc578d653b5682a7f633501c388be2b207e1be3efff8153314fd9f244afbabd/contract';
import endContract from '../../snapshots/4bc578d653b5682a7f633501c388be2b207e1be3efff8153314fd9f244afbabd/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/5ccf07d869a91945e0d85425515cf606516532d8caa2bb1d3240764364664431/contract';
import startContract from '../../snapshots/5ccf07d869a91945e0d85425515cf606516532d8caa2bb1d3240764364664431/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'assessment',
        column: col('cadence', 'text', {
          notNull: true,
          default: lit('adhoc'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'plan_month_budget',
        column: col('topic', 'text', {
          notNull: true,
          default: lit(''),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'assessment',
        constraint: 'assessment_cadence_check_7a1a648d',
        expression: sql`"cadence" IN ('monthly', 'quarterly', 'adhoc')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
