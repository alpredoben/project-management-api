import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from "typeorm";
import { SCHEMA_NAMES } from "../../shared/constants/schemaNames";

@Entity({ name: SCHEMA_NAMES.TASK_STATUS_HISTORIES })
@Index("idx_task_status_histories_task", ["task_id", "changed_at"])
export class TaskStatusHistory {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "task_id", type: "uuid" })
  task_id!: string;

  @Column({ name: "from_status_id", type: "uuid", nullable: true })
  from_status_id!: string | null;

  @Column({ name: "to_status_id", type: "uuid", nullable: true })
  to_status_id!: string | null;

  @Column({ name: "changed_by", type: "uuid", nullable: true })
  changed_by!: string | null;

  @CreateDateColumn({ name: "changed_at", type: "timestamp with time zone" })
  changed_at!: Date;

  @Column({ name: "idempotency_key", type: "varchar", length: 64, nullable: true })
  idempotency_key!: string | null;
}