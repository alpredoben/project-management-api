import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from "typeorm";
import { User } from "./user.entity";
import { SCHEMA_NAMES } from "../../shared/constants/schemaNames";
import { AuditBaseEntity } from "./base.entity";
import { Project } from "./project.entity";

@Entity({ name: SCHEMA_NAMES.PROJECT_MEMBERS })
@Index(["project_id"])
export class ProjectMembers extends AuditBaseEntity {
  @PrimaryGeneratedColumn("uuid")
  id!: string;

  @Column({ name: "project_id", type: "uuid" })
  project_id!: string;

  @ManyToOne(() => Project, (item) => item.project_members, {
    onDelete: "CASCADE",
  })
  @JoinColumn({ name: "project_id" })
  project!: Project;

   @Column({ name: 'user_id', type: 'uuid' })
  user_id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user!: User;

  @Column({ name: 'person_in_charge', type: 'boolean', default: false })
  person_in_charge!: boolean;
}
