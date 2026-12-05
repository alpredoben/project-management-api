import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    OneToMany,
    Index,
    Relation,
} from 'typeorm';
import { AuditBaseEntity } from './base.entity';
import { Task } from './task.entity';
import { User } from './user.entity';
import { SCHEMA_NAMES } from '../../shared/constants/schemaNames';
import { CommentLike } from './comment_likes.entity';

@Entity({ name: SCHEMA_NAMES.TASK_COMMENTS })
export class TaskComment extends AuditBaseEntity {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Index('idx_task_comments_task_id')
    @Column({ name: 'task_id', type: 'uuid', nullable: true })
    task_id!: string | null;

    @Index('idx_task_comments_parent_id')
    @Column({ name: 'parent_comment_id', type: 'uuid', nullable: true })
    parent_comment_id!: string | null;

    @Index('idx_task_comments_user_id')
    @Column({ name: 'user_id', type: 'uuid', nullable: true })
    user_id!: string | null;

    @Column({ type: 'text' })
    content!: string;

    @ManyToOne(() => Task, (t) => t.comments, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'task_id' })
    task!: Relation<Task> | null;

    @ManyToOne(() => User, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'user_id' })
    user!: Relation<User> | null;

    @ManyToOne(() => TaskComment, (c) => c.replies, { nullable: true, onDelete: 'CASCADE' })
    @JoinColumn({ name: 'parent_comment_id' })
    parent!: Relation<TaskComment> | null;

    @OneToMany(() => TaskComment, (c) => c.parent)
    replies!: Relation<TaskComment>[];

    @OneToMany(() => CommentLike, (l) => l.comment)
    likes!: Relation<CommentLike>[];
}
