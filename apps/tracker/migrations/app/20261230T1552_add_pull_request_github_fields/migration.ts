#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/4bc578d653b5682a7f633501c388be2b207e1be3efff8153314fd9f244afbabd/contract';
import startContract from '../../snapshots/4bc578d653b5682a7f633501c388be2b207e1be3efff8153314fd9f244afbabd/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/8a9f853af3ee58ed338e8c3877871c1f1d9cc1b0f6a03f09c75daf47b072b3c7/contract';
import endContract from '../../snapshots/8a9f853af3ee58ed338e8c3877871c1f1d9cc1b0f6a03f09c75daf47b072b3c7/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'pull_request',
        column: col('githubState', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'pull_request',
        column: col('headRef', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'pull_request',
        column: col('linkSource', 'text', {
          notNull: true,
          default: lit('manual'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'pull_request',
        constraint: 'pull_request_githubState_check_25229c69',
        expression: sql`"githubState" IN ('open', 'closed', 'merged')`,
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'pull_request',
        constraint: 'pull_request_linkSource_check_dd7a9c47',
        expression: sql`"linkSource" IN ('manual', 'github')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
