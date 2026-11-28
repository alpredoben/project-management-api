import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  OneToMany,
} from "typeorm";
import { AuditBaseEntity } from "./base.entity";
import { Project } from "./project.entity";
import { SCHEMA_NAMES } from "../../shared/constants/schemaNames";
import { Task } from "./task.entity";

@Entity({ name: SCHEMA_NAMES.MILESTONES })
@Index(["project_id"])
export class Milestone extends AuditBaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "project_id", type: "uuid" })
  project_id!: string;

  @ManyToOne(() => Project, (project) => project.milestones, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "project_id" })
  project!: Project;

  @Column({
    name: "title",
    type: "varchar",
    length: 150,
    nullable: false,
  })
  title!: string;

  @Column({ name: "description", type: "text", nullable: true })
  description!: string | null;

  @Column({ name: "status", type: "varchar", length: 50, default: "open" })
  status!: string;

  @OneToMany(() => Task, (task) => task.milestone)
  tasks!: Task[];
}
