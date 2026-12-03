import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  OneToMany,
  Index,
  VersionColumn,
} from "typeorm";
import { AuditBaseEntity } from "./base.entity";
import { SCHEMA_NAMES } from "../../shared/constants/schemaNames";
import { Project } from "./project.entity";
import { Milestone } from "./milestone.entity";
import { TaskType } from "./task_type.entity";
import { TaskStatus } from "./task_status.entity";
import { TaskAssignee } from "./task_assignees.entity";
import { TaskAttachments } from "./task_attachments.entity";

@Entity({ name: SCHEMA_NAMES.TASKS })
@Index(["project_id"])
@Index(["milestone_id"])
@Index(["task_status_id"])
@Index(["task_key"])
@Index("idx_tasks_project_status", ["project_id", "task_status_id"])
export class Task extends AuditBaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "project_id", type: "uuid" })
  project_id!: string;

  @ManyToOne(() => Project, { onDelete: "CASCADE" })
  @JoinColumn({ name: "project_id" })
  project!: Project;

  @Column({ name: "milestone_id", type: "uuid", nullable: true })
  milestone_id!: string;

  @ManyToOne(() => Milestone, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "milestone_id" })
  milestone!: Milestone;

  @Column({ name: "task_type_id", type: "uuid", nullable: true })
  task_type_id!: string;

  @ManyToOne(() => TaskType, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "task_type_id" })
  task_type!: TaskType;

  @Column({ name: "task_status_id", type: "uuid", nullable: true })
  task_status_id!: string;

  @ManyToOne(() => TaskStatus, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "task_status_id" })
  task_status!: TaskStatus;

  @Column({ name: "task_key", type: "varchar", length: 50, nullable: false })
  task_key!: string;

  @Column({ type: "varchar", length: 255, nullable: false })
  title!: string;

  @Column({ type: "text", nullable: true })
  description!: string;

  @Column({ type: "varchar", length: 50, default: "medium" })
  priority!: string;

  @Column({
    name: "estimated_hours",
    type: "numeric",
    precision: 5,
    scale: 2,
    default: 0.0,
  })
  estimated_hours!: number;

  @Column({
    name: "start_date",
    type: "timestamp with time zone",
    nullable: true,
  })
  start_date!: Date;

  @Column({
    name: "end_date",
    type: "timestamp with time zone",
    nullable: true,
  })
  end_date!: Date;

  @Column({ name: "mom_number", type: "varchar", length: 100, nullable: true })
  mom_number!: string;

  @Column({ name: "mom_date", type: "date", nullable: true })
  mom_date!: string;

  /** Dipakai untuk optimistic concurrency; otomatis +1 setiap save(). */
  @VersionColumn({ type: "int", default: 1 })
  version!: number;

  @OneToMany(() => TaskAssignee, (item) => item.task)
  task_assigners!: TaskAssignee[];


  @OneToMany(() => TaskAttachments, (item) => item.task)
  task_attachments!: TaskAttachments[];

  

}