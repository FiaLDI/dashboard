#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/8a9f853af3ee58ed338e8c3877871c1f1d9cc1b0f6a03f09c75daf47b072b3c7/contract';
import startContract from '../../snapshots/8a9f853af3ee58ed338e8c3877871c1f1d9cc1b0f6a03f09c75daf47b072b3c7/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/b5972ff10fa04cab84fa7fe36de2ee430d7a11201858b692732cbcae0df325c3/contract';
import endContract from '../../snapshots/b5972ff10fa04cab84fa7fe36de2ee430d7a11201858b692732cbcae0df325c3/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'task',
        column: col('type', 'text', {
          notNull: true,
          default: lit('practice'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'task',
        constraint: 'task_type_check_6f8be0aa',
        expression: sql`"type" IN ('theory', 'practice', 'design', 'experiment', 'review')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
